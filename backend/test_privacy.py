"""
test_privacy.py - Checks for Version 2.0 Part C (2026-12-06): safety & privacy.

  1-8    "Download my data": login needed, the file has the user's own data and nothing secret
         or belonging to anyone else
  9-22   "Delete my account": login needed, wrong password refused (nothing deleted), the right
         password removes the user + saved fields/analyses + every session, another user's data
         is untouched, lockout after repeated wrong passwords on the public site
  23-30  Photos are never stored: classifying a photo writes no file and changes no database row
  31-32  The website says so

Everything runs on THROWAWAY databases in a temporary folder (never the real spectralturf.db).
The photo checks use the real photo model on a made-up picture. No internet.

Run from the backend folder:   python test_privacy.py
"""

import builtins
import hashlib
import io
import json
import os
import sqlite3
import tempfile
from pathlib import Path

# Throwaway folders, set BEFORE the app is imported: the accounts database, the usage-limits
# database, and the temporary folder that Python (and any library) would use for scratch files.
WORK = Path(tempfile.mkdtemp(prefix="turfsage_privacy_test_"))
SCRATCH = WORK / "scratch"
SCRATCH.mkdir()
os.environ["DATABASE_PATH"] = str(WORK / "accounts.db")
os.environ["LIMITS_DB_PATH"] = str(WORK / "usage_limits.db")
os.environ["TMP"] = os.environ["TEMP"] = os.environ["TMPDIR"] = str(SCRATCH)
tempfile.tempdir = str(SCRATCH)
os.environ.pop("RENDER", None)
os.environ["USAGE_LIMITS"] = "off"

import numpy as np  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402

import accounts  # noqa: E402
import assistant  # noqa: E402
import limits  # noqa: E402
import main  # noqa: E402
import photo_classifier  # noqa: E402
import privacy  # noqa: E402

passed = 0


def check(name, condition):
    global passed
    assert condition, name
    passed += 1
    print("PASS", name)


def square(west, south, size=0.002):
    ring = [[west, south], [west + size, south], [west + size, south + size], [west, south + size], [west, south]]
    return {"type": "Polygon", "coordinates": [ring]}


def rows(table, where="", args=()):
    db = sqlite3.connect(os.environ["DATABASE_PATH"])
    try:
        return db.execute(f"SELECT COUNT(*) FROM {table} {where}", args).fetchone()[0]
    finally:
        db.close()


def user_id(name):
    db = sqlite3.connect(os.environ["DATABASE_PATH"])
    try:
        row = db.execute("SELECT id FROM users WHERE username = ?", (name,)).fetchone()
        return row[0] if row else None
    finally:
        db.close()


client = TestClient(main.app)
ALICE_PW, BOB_PW, CAROL_PW = "alice-test-password-1", "bob-test-password-2", "carol-test-password-3"


def sign_up(name, password):
    return client.post("/api/auth/signup", json={"username": name, "password": password}).json()["token"]


def auth(token):
    return {"Authorization": f"Bearer {token}"}


alice = sign_up("alice_test", ALICE_PW)
bob = sign_up("bob_test", BOB_PW)
alice_phone = client.post("/api/auth/login", json={"username": "alice_test", "password": ALICE_PW}).json()["token"]
alice_id, bob_id = user_id("alice_test"), user_id("bob_test")
for name, west in (("Alice North Field", -104.88), ("Alice South Field", -104.87)):
    assert client.post("/api/fields", json={"name": name, "geometry": square(west, 39.63)},
                       headers=auth(alice)).status_code == 200
assert client.post("/api/fields", json={"name": "Bob Secret Field", "geometry": square(-104.95, 39.70)},
                   headers=auth(bob)).status_code == 200
# One saved ANALYSIS for Alice too (made-up numbers; only checks that it is exported and deleted).
db = accounts.connect()
accounts.save_analysis(db, alice_id, "Alice Analyzed Field", square(-104.86, 39.63), [], "2026-08-01", "2026-08-15",
                       {"status": "ok", "observation": {"date": "2026-08-05", "tile_cloud_cover": 0.0},
                        "pixels": {"valid_after_masking": 120, "valid_fraction": 1.0},
                        "ndvi": {"median": 0.71}, "ndmi": {"median": 0.2}, "ngrdi": {"median": 0.2},
                        "inspection": {"status": "no_area_stands_out"}, "warnings": []})
db.close()

# ---- 1-8. Download my data ----
check("1. export needs a login (401)", client.get("/api/account/export").status_code == 401)
r = client.get("/api/account/export", headers=auth(alice))
data = r.json()
check("2. export works when logged in and is offered as a file to download",
      r.status_code == 200 and "attachment" in r.headers["content-disposition"]
      and privacy.EXPORT_FILE_NAME in r.headers["content-disposition"])
check("3. export has the account: username and when it was made",
      data["account"]["username"] == "alice_test" and data["account"]["created_at"][:2] == "20"
      and data["account"]["active_login_sessions"] == 2)
names = [item["name"] for item in data["saved_fields_and_analyses"]]
check("4. export has every saved field and analysis of this user (3)",
      data["saved_count"] == 3 and sorted(names) == ["Alice Analyzed Field", "Alice North Field", "Alice South Field"])
analyzed = next(i for i in data["saved_fields_and_analyses"] if i["name"] == "Alice Analyzed Field")
only_saved = next(i for i in data["saved_fields_and_analyses"] if i["name"] == "Alice North Field")
check("5. each item has its outline, dates and result numbers (or 'not_analyzed' for a saved-only field)",
      analyzed["geometry"]["type"] == "Polygon" and analyzed["observation_date"] == "2026-08-05"
      and analyzed["summary"]["ndvi_median"] == 0.71 and only_saved["summary"] == {"status": "not_analyzed"})
text = r.text
db = sqlite3.connect(os.environ["DATABASE_PATH"])
secret = db.execute("SELECT password_hash, salt FROM users WHERE id = ?", (alice_id,)).fetchone()
db.close()
check("6. export never contains the password, its hash, its salt or a session token",
      ALICE_PW not in text and secret[0] not in text and secret[1] not in text
      and alice not in text and alice_phone not in text and "password_hash" not in text)
check("7. export contains nothing of another user",
      "Bob" not in text and "bob_test" not in text and "-104.95" not in text)
check("8. export says what is NOT in it (password, photos never stored)",
      any("Photos" in line and "never saved" in line for line in data["not_included"]))

# ---- 9-22. Delete my account ----
check("9. delete needs a login (401)",
      client.post("/api/account/delete", json={"password": ALICE_PW}).status_code == 401)
check("10. delete needs the password field (422)",
      client.post("/api/account/delete", json={}, headers=auth(alice)).status_code == 422)
before = (rows("users"), rows("saved_analyses"), rows("sessions"))
r = client.post("/api/account/delete", json={"password": "not-the-password"}, headers=auth(alice))
check("11. a wrong password is refused (403) with a clear message",
      r.status_code == 403 and r.json()["detail"] == privacy.WRONG_PASSWORD)
check("12. ... and nothing at all was deleted; the user is still logged in",
      (rows("users"), rows("saved_analyses"), rows("sessions")) == before
      and client.get("/api/auth/me", headers=auth(alice)).status_code == 200)
r = client.post("/api/account/delete", json={"password": ALICE_PW}, headers=auth(bob))
check("13. Bob typing ALICE's password can't delete anything (403): you can only delete your own account",
      r.status_code == 403 and (rows("users"), rows("saved_analyses"), rows("sessions")) == before)
check("14. an empty password is refused",
      client.post("/api/account/delete", json={"password": ""}, headers=auth(alice)).status_code == 403)

# usage counters kept under the users' ids (only exist on the public site)
ldb = limits.connect()
ldb.executemany("INSERT INTO daily_counts (day, kind, who, count) VALUES ('2026-12-06', 'chat', ?, 7)",
                [(f"user:{alice_id}",), (f"user:{bob_id}",)])
ldb.commit()
ldb.close()

r = client.post("/api/account/delete", json={"password": ALICE_PW}, headers=auth(alice))
check("15. the right password deletes the account (200) and says what was removed",
      r.status_code == 200 and r.json()["status"] == "deleted"
      and r.json()["deleted"] == {"saved_fields_and_analyses": 3, "login_sessions": 2, "account": 1})
check("16. the user row is gone", rows("users", "WHERE id = ?", (alice_id,)) == 0 and user_id("alice_test") is None)
check("17. all of the user's saved fields and analyses are gone",
      rows("saved_analyses", "WHERE user_id = ?", (alice_id,)) == 0)
check("18. EVERY session is ended (this browser and the other device)",
      rows("sessions", "WHERE user_id = ?", (alice_id,)) == 0
      and client.get("/api/auth/me", headers=auth(alice)).status_code == 401
      and client.get("/api/auth/me", headers=auth(alice_phone)).status_code == 401
      and client.get("/api/history", headers=auth(alice)).status_code == 401)
check("19. logging in again is impossible (the account does not exist)",
      client.post("/api/auth/login", json={"username": "alice_test", "password": ALICE_PW}).status_code == 401)
bob_fields = client.get("/api/history", headers=auth(bob)).json()["analyses"]
check("20. ANOTHER user's data is untouched: Bob's account, session and saved field are all still there",
      rows("users", "WHERE id = ?", (bob_id,)) == 1 and client.get("/api/auth/me", headers=auth(bob)).status_code == 200
      and [f["name"] for f in bob_fields] == ["Bob Secret Field"] and rows("saved_analyses") == 1)
ldb = limits.connect()
left = [w for (w,) in ldb.execute("SELECT who FROM daily_counts")]
ldb.close()
check("21. the deleted user's usage counters are gone too; Bob's are kept", left == [f"user:{bob_id}"])
again = sign_up("alice_test", "a-brand-new-password-9")
check("22. the username is free again, and a new account with it starts EMPTY (inherits nothing)",
      client.get("/api/history", headers=auth(again)).json()["analyses"] == []
      and client.get("/api/account/export", headers=auth(again)).json()["saved_count"] == 0)

# Lockout on the public site: wrong passwords on delete count like wrong passwords at login.
carol = sign_up("carol_test", CAROL_PW)
os.environ["USAGE_LIMITS"] = "on"
codes = [client.post("/api/account/delete", json={"password": f"guess-{k}"}, headers=auth(carol)).status_code
         for k in range(limits.MAX_FAILS_PER_USERNAME)]
locked = client.post("/api/account/delete", json={"password": CAROL_PW}, headers=auth(carol))
os.environ["USAGE_LIMITS"] = "off"
check("22b. public site: after 5 wrong passwords the delete button is locked (429), even with the right "
      "password, and the account is still there",
      codes == [403] * limits.MAX_FAILS_PER_USERNAME and locked.status_code == 429
      and user_id("carol_test") is not None)

# ---- 23-30. Photos are never stored ----
def picture(color=(60, 140, 50), size=(640, 480), fmt="JPEG"):
    rng = np.random.default_rng(1)
    pixels = np.clip(np.array(color) + rng.normal(0, 25, (size[1], size[0], 3)), 0, 255).astype("uint8")
    out = io.BytesIO()
    Image.fromarray(pixels).save(out, fmt)
    return out.getvalue()


def folder_listing(folder):
    """{path: (size, modified time)} of every file under a folder (Python's own caches left out)."""
    found = {}
    for path in Path(folder).rglob("*"):
        if path.is_file() and "__pycache__" not in path.parts and path.suffix != ".pyc":
            info = path.stat()
            found[str(path)] = (info.st_size, info.st_mtime_ns)
    return found


def database_fingerprint():
    """The accounts database: the bytes of the file and the number of rows in every table."""
    data = Path(os.environ["DATABASE_PATH"]).read_bytes()
    return hashlib.sha256(data).hexdigest(), tuple(rows(t) for t in ("users", "sessions", "saved_analyses"))


class WriteWatcher:
    """While active, records every file that Python code opens for writing (open(), os.open())."""

    def __enter__(self):
        self.written = []
        self._open, self._os_open = builtins.open, os.open
        watcher = self

        def watched_open(file, mode="r", *args, **kwargs):
            if any(c in mode for c in "wax+"):
                watcher.written.append(str(file))
            return watcher._open(file, mode, *args, **kwargs)

        def watched_os_open(path, flags, *args, **kwargs):
            if flags & (os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_APPEND | os.O_TRUNC):
                watcher.written.append(str(path))
            return watcher._os_open(path, flags, *args, **kwargs)

        builtins.open, io.open, os.open = watched_open, watched_open, watched_os_open
        return self

    def __exit__(self, *exc):
        builtins.open, io.open, os.open = self._open, self._open, self._os_open


with WriteWatcher() as probe:
    with open(SCRATCH / "probe.txt", "w") as f:
        f.write("x")
check("23. (the test's own tools work: a real file write IS noticed)",
      len(probe.written) == 1 and (SCRATCH / "probe.txt").exists())
(SCRATCH / "probe.txt").unlink()

JPEG = {"Content-Type": "image/jpeg"}
# Warm-up: the first photo loads the model into memory (reading only). Then the real check.
assert client.post("/api/photo/classify", content=picture((90, 90, 40)), headers={**JPEG, **auth(bob)}).status_code == 200
BACKEND = Path(__file__).resolve().parent
watched = [BACKEND / "photo_model", BACKEND / "ai_cache", WORK]
files_before = {str(f): folder_listing(f) for f in watched}
top_before = sorted(p.name for p in BACKEND.iterdir() if p.name != "__pycache__")
db_before = database_fingerprint()
photo = picture()
with WriteWatcher() as watch:
    r = client.post("/api/photo/classify", content=photo, headers={**JPEG, **auth(bob)})
check("24. the photo was really classified (200, 6 categories adding up to 100%)",
      r.status_code == 200 and len(r.json()["classes"]) == 6 and sum(c["percent"] for c in r.json()["classes"]) == 100)
check("25. classifying a photo opened NO file for writing", watch.written == [])
check("26. no file was created, changed or removed (photo model folder, AI cache, the database folder "
      "and the temporary folder)",
      {str(f): folder_listing(f) for f in watched} == files_before and list(SCRATCH.iterdir()) == []
      and sorted(p.name for p in BACKEND.iterdir() if p.name != "__pycache__") == top_before)
check("27. nothing was saved to the database: the file is byte-for-byte the same and no table has a new row",
      database_fingerprint() == db_before)
check("28. no table of the database even has a column that could hold a photo",
      not any("photo" in col.lower() or "image" in col.lower() or "blob" in (ctype or "").lower()
              for table in ("users", "sessions", "saved_analyses")
              for _, col, ctype, *_ in sqlite3.connect(os.environ["DATABASE_PATH"]).execute(f"PRAGMA table_info({table})")))
db_before = database_fingerprint()
with WriteWatcher() as watch:
    result = photo_classifier.classify(photo)
    shrunk = assistant.clean_photo(__import__("base64").b64encode(photo).decode())
check("29. the same holds for a photo attached to a question for the AI agent (cleaned and classified in memory only)",
      result["status"] == "ok" and watch.written == [] and database_fingerprint() == db_before
      and list(SCRATCH.iterdir()) == [] and len(shrunk) > 0)
os.environ["USAGE_LIMITS"] = "on"
r = client.post("/api/photo/classify", content=photo, headers={**JPEG, **auth(bob)})
os.environ["USAGE_LIMITS"] = "off"
ldb = limits.connect()
counted = ldb.execute("SELECT who, count FROM daily_counts WHERE kind = 'photo'").fetchall()
ldb.close()
limits_bytes = Path(os.environ["LIMITS_DB_PATH"]).read_bytes()
check("30. on the public site only a COUNT of photo checks is kept (a number per day), never the photo",
      r.status_code == 200 and sorted(counted) == sorted([(f"user:{bob_id}", 1), ("total", 1)])
      and photo[:64] not in limits_bytes and len(limits_bytes) < len(photo))

# ---- 31-32. The website says so ----
SRC = BACKEND.parent / "frontend" / "src"
check("31. under the photo upload: 'Your photo is checked and then discarded — it is never saved.'",
      "Your photo is checked and then discarded — it is never saved." in (SRC / "PhotoCheck.jsx").read_text(encoding="utf-8"))
about = (SRC / "AboutPage.jsx").read_text(encoding="utf-8")
check("32. the About page has the Safety & Privacy section (stored, never stored, Gemini, limits, checks, controls)",
      all(part in about for part in ("Safety &amp; Privacy", "What Is Stored", "What Is Never Stored",
                                     "What Is Sent to Gemini", "Limits That Protect the Site",
                                     "Checks on the AI", "Download My Data", "Delete My Account", "scrypt")))

print(f"\nAll {passed} privacy tests passed.")
