"""
privacy.py - Version 2.0 Part C (2026-12-06): "Delete my account" and "Download my data".

Two things a user can do with their own account, and only their own:
  export_data(db, user_id)               -> everything we store about them, as one dictionary
  delete_account(db, user_id, password)  -> removes the user, their saved fields / analyses and
                                            every login session. Needs the password again, so a
                                            borrowed phone or a stolen session can't do it.

accounts.py itself is unchanged; this file only uses its tables and its password hashing.

What is stored about a user (and therefore exported / deleted): a username, the date the account
was made, a scrypt hash of the password (never exported), login sessions (only a SHA-256 of each
token), and their saved fields / analyses. There is no email address. Photos are never stored.
"""

import hmac
import os
import sqlite3

import accounts
import limits

WRONG_PASSWORD = "Wrong password. Your account was NOT deleted."
EXPORT_FILE_NAME = "turfsage-si-my-data.json"
NOT_INCLUDED = [
    "Your password: only a scrypt hash of it is stored, and it is never exported.",
    "Login sessions: only a SHA-256 hash of each session token is stored.",
    "Photos: a photo you check is classified and then discarded. It is never saved.",
    "Questions to the AI agent and its answers: they are not saved.",
]


def password_is_right(db, user_id, password):
    """True if `password` is this user's password (same check as logging in)."""
    user = db.execute("SELECT password_hash, salt FROM users WHERE id = ?", (user_id,)).fetchone()
    if user is None or not isinstance(password, str) or len(password) > accounts.MAX_PASSWORD_LENGTH:
        return False
    return hmac.compare_digest(accounts.hash_password(password, user["salt"]), user["password_hash"])


def export_data(db, user_id):
    """Everything stored about ONE user. Every query is limited to user_id, so nothing of
    another user can end up in the file."""
    user = db.execute("SELECT username, created_at FROM users WHERE id = ?", (user_id,)).fetchone()
    if user is None:
        raise accounts.AccountError("That account does not exist.")
    saved = accounts.list_analyses(db, user_id)  # newest first; only this user's rows
    sessions = db.execute("SELECT COUNT(*) FROM sessions WHERE user_id = ?", (user_id,)).fetchone()[0]
    return {
        "app": "TurfSage SI",
        "what_this_is": "All the data TurfSage SI stores about your account.",
        "exported_at": accounts.now().isoformat(),
        "account": {"username": user["username"], "created_at": user["created_at"],
                    "active_login_sessions": sessions},
        "saved_fields_and_analyses": saved,
        "saved_count": len(saved),
        "how_to_read_it": {
            "geometry": "the field outline you drew (GeoJSON, longitude/latitude)",
            "exclusions": "the areas you cut out of the field",
            "summary": "the numbers of a saved analysis, or {'status': 'not_analyzed'} for a field "
                       "that was only saved",
            "start / end / observation_date": "the dates you chose and the satellite image date "
                                              "(empty for a field that was only saved)",
        },
        "not_included": NOT_INCLUDED,
    }


def forget_usage_counts(user_id, username):
    """Remove the public-site usage counters kept under this user's id / username (limits.py),
    so nothing is left that points at the deleted account. Does nothing if that small database
    can't be opened (for example on a read-only disk): the account itself is still deleted."""
    if not os.path.exists(limits.db_path()):
        return  # limits were never switched on here, so there are no counters (and no file is made)
    try:
        db = limits.connect()
    except sqlite3.Error:
        return
    try:
        db.execute("DELETE FROM daily_counts WHERE who = ?", (f"user:{user_id}",))
        db.execute("DELETE FROM login_failures WHERE who = ?", (f"name:{username.lower()}",))
        db.commit()
    except sqlite3.Error:
        pass
    finally:
        db.close()


def delete_account(db, user_id, password):
    """Permanently delete one user: saved fields / analyses, every login session, the account.
    Raises AccountError (and deletes NOTHING) if the password is wrong. Returns what was removed."""
    if not password_is_right(db, user_id, password):
        raise accounts.AccountError(WRONG_PASSWORD)
    username = db.execute("SELECT username FROM users WHERE id = ?", (user_id,)).fetchone()["username"]
    # One transaction: either everything of this user goes, or (on an error) nothing does.
    with db:
        saved = db.execute("DELETE FROM saved_analyses WHERE user_id = ?", (user_id,)).rowcount
        sessions = db.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,)).rowcount
        db.execute("DELETE FROM users WHERE id = ?", (user_id,))
    forget_usage_counts(user_id, username)
    return {"saved_fields_and_analyses": saved, "login_sessions": sessions, "account": 1}
