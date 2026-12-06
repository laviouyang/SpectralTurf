"""
test_ranges.py - Checks for Stage 12 (Version 2.0, 2026-12-06): prediction ranges.

  1-9    the math in ml/ranges.py: band calculation, clipping, coverage
  10-14  the real model file carries "range_80", and it matches ml/results_ranges.md
  15-22  the range appears wherever the backend gives a forecast number (weather check,
         next-week risk, cloudy-day estimate, chart data, What-If), and in the API
  23-28  the AI agent's tool returns the range, and the number check allows range numbers
         (but still blocks invented ones)

No network: downloads are replaced by small MADE-UP inputs that only test the rules.
The website side is checked by frontend/scripts/test_range_text.mjs.

Run from the backend folder:   python test_ranges.py
"""

import json
import os
import re
import tempfile
from datetime import date, timedelta
from pathlib import Path

os.environ.setdefault("DATABASE_PATH", str(Path(tempfile.mkdtemp()) / "test_ranges.db"))

import joblib  # noqa: E402
import numpy as np  # noqa: E402

import assistant  # noqa: E402
import predict  # noqa: E402
from ranges import LEVEL, conformal_half_width, coverage, make_range, out_of_ten, range_sentence  # noqa: E402

passed = 0


def check(name, condition):
    global passed
    assert condition, name
    passed += 1
    print("PASS", name)


# ---- 1-9. The math ----
errors = [0.01 * k for k in range(1, 11)]  # 0.01 ... 0.10
check("1. band = the 80th-percentile error (split-conformal rank ceil((n+1) x 0.8))",
      abs(conformal_half_width(errors, 0.8) - 0.09) < 1e-12)
check("2. the order of the errors does not matter",
      conformal_half_width(list(reversed(errors)), 0.8) == conformal_half_width(errors, 0.8))
check("3. with very few errors the band is the largest error (never narrower than the data allows)",
      conformal_half_width([0.02, 0.05, 0.03], 0.8) == 0.05)
check("4. missing values are ignored", conformal_half_width(errors + [float("nan")], 0.8) == conformal_half_width(errors, 0.8))
try:
    conformal_half_width([], 0.8)
    empty_refused = False
except ValueError:
    empty_refused = True
check("5. no calibration errors -> an error, not a made-up band", empty_refused)
low, high = make_range(0.69, 0.06)
check("6. range = prediction - band ... prediction + band", abs(low - 0.63) < 1e-12 and abs(high - 0.75) < 1e-12)
check("7. the range is clipped to valid NDVI (-1 to 1)",
      make_range(0.97, 0.09)[1] == 1.0 and make_range(-0.98, 0.09)[0] == -1.0)
actual = np.array([0.70, 0.60, 0.50, 0.80, 0.95])
predicted = np.array([0.72, 0.75, 0.50, 0.90, 0.99])
cov, width = coverage(actual, predicted, 0.10)  # errors 0.02, 0.15, 0, 0.10, 0.04 -> 4 of 5 inside
check("8. coverage = share of real values inside their range; a value exactly on the edge counts",
      cov == 0.8)
check("9. average width uses the clipped ranges (0.99 + 0.10 is cut at 1)",
      abs(width - (0.2 * 4 + (1.0 - 0.89)) / 5) < 1e-12)

# ---- 10-14. The real model file ----
bundle = joblib.load(predict.MODEL_V3_FILE)
r80 = bundle.get("range_80")
check("10. the model file has 'range_80' with the level, band and calibration details",
      r80 is not None and r80["level"] == LEVEL == 0.8 and 0 < r80["half_width"] < 0.5
      and r80["calibration"]["rows"] > 0 and r80["calibration"]["fields"])
check("11. calibration fields and test fields do not overlap (split BY FIELD)",
      not set(r80["calibration"]["fields"]) & set(r80["test"]["fields"])
      and len(r80["calibration"]["fields"]) + len(r80["test"]["fields"]) == bundle["fields"])
results = (predict.ML_DIR / "results_ranges.md").read_text(encoding="utf-8")
shown_2025 = float(re.search(r"\(a\) 2025.*?coverage ([0-9.]+)%", results).group(1))
shown_fields = float(re.search(r"\(b\) unseen fields.*?coverage ([0-9.]+)%", results).group(1))
check("12. the coverage stored with the model is the one printed in ml/results_ranges.md",
      abs(r80["test"]["coverage_2025"] * 100 - shown_2025) < 0.06
      and abs(r80["test"]["coverage_unseen_fields"] * 100 - shown_fields) < 0.06)
sentence = range_sentence(r80)
check("13. the plain-English line uses the REAL measured coverage",
      f"{r80['test']['coverage_2025']:.0%}" in sentence and f"{r80['test']['coverage_unseen_fields']:.0%}" in sentence
      and "never saw" in sentence)
weak = {"level": 0.8, "half_width": 0.09, "test": {"coverage_2025": 0.70, "coverage_unseen_fields": 0.81}}
check("14. coverage below 75% is said plainly, not hidden",
      "below" in range_sentence(weak) and "below" not in range_sentence(
          {"level": 0.8, "half_width": 0.09, "test": {"coverage_2025": 0.80, "coverage_unseen_fields": 0.81}})
      and out_of_ten(0.825) == "about 8 out of 10 times")

# ---- 15-22. The range next to every forecast number (fake model, fake downloads) ----
from build_dataset_v3 import ALL_FEATURES  # noqa: E402


class FakeModelV3:
    """Predicts start NDVI + `change`."""
    change = 0.0

    def predict(self, X):
        return X[:, ALL_FEATURES.index("start_ndvi")] + self.change


fake = FakeModelV3()
FAKE_RANGE = {"level": 0.8, "half_width": 0.06,
              "test": {"coverage_2025": 0.82, "coverage_unseen_fields": 0.81}}
fake_bundle = {"version": 3, "model": fake, "features": ALL_FEATURES,
               "used_features": [f for f in ALL_FEATURES if not f.startswith("own_")],
               "typical_error": 0.06, "weather_cutoff": 0.12,
               "feature_ranges": {name: [-1e9, 1e9] for name in ALL_FEATURES},
               "weather_normal": {d: (1.0, 25.0, 4.0) for d in range(1, 367)},
               "range_80": FAKE_RANGE}
predict.load_model = lambda: fake_bundle
weather = {(date(2025, 5, 1) + timedelta(days=k)).isoformat(): (1.0, 25.0, 4.0) for k in range(200)}
ndvi_rows = []
predict.fetch_ndvi = lambda geometry, start, end: [r for r in ndvi_rows if str(start) <= r["date"] <= str(end)]
predict.fetch_weather = lambda lon, lat, start, end: (weather, "fake weather")
ring = [[-104.88, 39.63], [-104.878, 39.63], [-104.878, 39.632], [-104.88, 39.632], [-104.88, 39.63]]
field = {"type": "Polygon", "coordinates": [ring]}


def row(day, ndvi):
    return {"date": day, "ndvi_mean": ndvi, "ndvi_std": 0.05, "clear_fraction": 1.0}


ndvi_rows[:] = [row("2025-07-01", 0.70), row("2025-07-10", 0.69), row("2025-07-19", 0.68)]
fake.change = 0.0
r = predict.weather_check(field, [], date(2025, 7, 20))
check("15. weather check: the expected value comes with its range (expected 0.69 -> 0.63 to 0.75)",
      r["check"]["expected_ndvi"] == 0.69 and r["check"]["expected_range"] == [0.63, 0.75])
check("16. next-week risk: the predicted value comes with its range",
      r["risk_next_week"]["predicted_ndvi"] == 0.68 and r["risk_next_week"]["predicted_range"] == [0.62, 0.74])
check("17. chart data: every expected point has a range around it (for the shaded band)",
      len(r["expected_series"]) == 2 and all(
          p["expected_range"] == [round(p["expected_ndvi"] - 0.06, 3), round(p["expected_ndvi"] + 0.06, 3)]
          for p in r["expected_series"]))
check("18. the answer explains the range with the measured coverage",
      r["range_info"]["half_width"] == 0.06 and r["range_info"]["coverage_2025"] == 0.82
      and "82%" in r["range_info"]["sentence"])
ndvi_rows[:] = [row("2025-07-01", 0.70), row("2025-07-10", 0.96)]
r = predict.weather_check(field, [], date(2025, 7, 19))  # 9 days without a clear image
est = r["cloudy_estimate"]
check("19. cloudy-day estimate has a range too, clipped at NDVI 1",
      est["status"] == "ok" and est["estimated_ndvi"] == 0.96 and est["estimated_range"] == [0.9, 1.0])
ndvi_rows[:] = [row("2025-07-20", 0.70)]
fake.change = -0.05
w = predict.what_if(field, [], date(2025, 7, 25), {"dry_days": 7, "rain_mm": 10.0, "avg_high_c": 30.0})
check("20. What-If Simulator: the scenario estimate comes with its range",
      w["status"] == "ok" and w["predicted_ndvi"] == 0.65 and w["predicted_range"] == [0.59, 0.71]
      and "sentence" in w["range_info"])
old_bundle = {k: v for k, v in fake_bundle.items() if k != "range_80"}
fake.change = 0.0
predict.load_model = lambda: old_bundle
ndvi_rows[:] = [row("2025-07-01", 0.70), row("2025-07-10", 0.69), row("2025-07-19", 0.68)]
r = predict.weather_check(field, [], date(2025, 7, 20))
check("21. a model file without a measured range -> no range (never made up); the rest still works",
      r["status"] == "ok" and r["check"]["expected_ndvi"] == 0.69 and r["check"]["expected_range"] is None
      and r["range_info"] is None)
predict.load_model = lambda: fake_bundle

from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402

main.app.dependency_overrides[main.required_user] = lambda: {"id": 1, "username": "range_tester"}
client = TestClient(main.app)
fake.change = 0.0
api = client.post("/api/ai/weather-check", json={"geometry": field, "as_of": "2025-07-20"}).json()
fake.change = -0.05
ndvi_rows[:] = [row("2025-07-20", 0.70)]
api_w = client.post("/api/ai/what-if", json={"geometry": field, "as_of": "2025-07-25", "dry_days": 7,
                                              "rain_mm": 10, "avg_high_c": 30}).json()
check("22. the API returns the ranges (POST /api/ai/weather-check and /api/ai/what-if)",
      api["check"]["expected_range"] == [0.63, 0.75] and api["risk_next_week"]["predicted_range"] == [0.62, 0.74]
      and api["range_info"]["sentence"] and api_w["current_field"]["predicted_range"] == [0.59, 0.71])
main.app.dependency_overrides.pop(main.required_user, None)

# ---- 23-28. The AI agent ----
fake.change = 0.0
ndvi_rows[:] = [row("2025-07-01", 0.70), row("2025-07-10", 0.69), row("2025-07-19", 0.68)]
facts = assistant.check_facts(predict.weather_check(field, [], date(2025, 7, 20)))
check("23. the agent's expected-vs-observed tool returns the range for the AI estimate and the forecast",
      facts["ai_estimate"]["expected_likely_range"] == [0.63, 0.75]
      and facts["forecast"]["predicted_likely_range"] == [0.62, 0.74])
check("24. ... and what the range means, with the measured coverage",
      facts["likely_range_meaning"]["band_half_width"] == 0.06
      and facts["likely_range_meaning"]["measured_coverage_2025"] == 0.82)
check("25. the agent is told to give the range with the number (rule 13)",
      "13. Ranges" in assistant.SYSTEM_PROMPT and "likely range" in assistant.SYSTEM_PROMPT)
sources = [json.dumps(facts)]
good = ("AI estimate for 2025-07-19: expected NDVI 0.69, likely 0.63 to 0.75 (the observation was 0.68). "
        "Forecast for 2025-07-27: 0.68, likely 0.62-0.74. In tests the real value was inside the range 82% of "
        "the time on 2025 images and 81% on unseen fields, about 8 out of 10 times. Confirm in person.")
check("26. an answer that quotes the range numbers passes the number check",
      assistant.unsupported_numbers(good, sources) == [])
check("27. a range that is NOT in the tool result is still blocked",
      assistant.unsupported_numbers("Expected NDVI 0.69, likely 0.55 to 0.85.", sources) == ["0.55", "0.85"])
check("28. a made-up coverage figure is still blocked",
      assistant.unsupported_numbers("The range is right 95% of the time.", sources) == ["95"])

print(f"\nAll {passed} range tests passed.")
