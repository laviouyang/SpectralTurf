# Stage 12 — Prediction ranges: "how sure is the AI?" (Version 2.0, 2026-12-06)

Before this stage, the Weather AI gave one number ("expected NDVI 0.69"). Now every forecast
number also has a **likely range** ("expected 0.69, likely 0.60–0.78"), and the app says how often
the real value actually landed inside that range when it was tested.

All numbers below come from `ml/results_ranges.md`, written by `ml/calibrate_ranges.py`
(run once on 2026-12-06). Nothing here was typed in by hand or adjusted afterwards.

## 1. Method: split conformal intervals

In plain words:

1. Let the model predict data it never saw, and write down how far off each prediction was
   (the absolute error, `|real − predicted|`).
2. Sort those errors. The **80th percentile** is the band's half-width: 80% of the errors were
   that size or smaller.
3. Range = `prediction − band` to `prediction + band`, cut off at −1 and 1 (NDVI cannot go
   outside those).

The model itself is **not changed or retrained**. The band is one extra entry, `range_80`, saved
in the model file `ml/model/ndvi_model_v3.joblib` together with the calibration details.

Exact rule for the percentile: the `ceil((n + 1) × 0.8)`-th smallest of the `n` calibration
errors. This is the standard split-conformal rule; with 21,123 errors it is practically the same
as the plain 80th percentile.

Code: `ml/ranges.py` (the math, shared by everything), `ml/calibrate_ranges.py` (measuring),
`backend/predict.py` (`likely_range`, `range_info`), `frontend/src/rangeText.js` (showing it).

## 2. Calibration set and test set (split BY FIELD)

"Held-out" means the model that made the prediction never saw that row:

- **A. Unseen fields** — 5 rounds, each leaving out about 20% of the fields (the same procedure as
  `ml/evaluate_v3.py`). Every one of the 38,342 rows is predicted once by a model that never saw
  its field. All years 2019–2025.
- **B. Unseen year** — a model trained on 2019–2023 predicts every 2025 row.

The 22 fields were split **once, by field**, into two groups with the same mix of field types.
The split uses a fixed seed (2026) that was set before any result was looked at.

| Group | Fields | Rows |
|---|---|---|
| Calibration | 12 (4 sports, 3 baseball, 5 park) | 21,123 |
| Test | 10 (3 sports, 2 baseball, 5 park) | 17,219 |

- **The band** is computed only from the calibration fields' errors in A. A is used (not B)
  because in the app the user's field is always one the AI never saw.
- **The test** uses only the test fields. No row of a test field helped choose the band.

## 3. Results

**Band half-width: 0.0927 NDVI** (so a full range is about 0.185 wide). For comparison, the median
error on the calibration fields was 0.0419.

| Test (test fields only) | Coverage | Rows | Average band width |
|---|---|---|---|
| (a) 2025, model trained on 2019–2023 | **82.5%** | 2,576 | 0.1853 |
| (b) Fields the AI never saw, all years | **81.4%** | 17,219 | 0.1854 |

The range aims for 80%, and both tests came out slightly above it. Coverage was not below 75% in
either test, so no warning is shown in the app. (If it had been, `range_sentence` in
`ml/ranges.py` adds a plain warning; test 14 in `backend/test_ranges.py` checks that.)

The sentence the app shows, built from these stored numbers:

> The "likely" range is the prediction ± 0.09 NDVI. In tests on data the AI never saw, the real
> value landed inside it 82% of the time on 2025 images (about 8 out of 10 times) and 81% of the
> time on fields it never saw (about 8 out of 10 times). It aims for 80%.

## 4. Where the range is shown

- **AI Weather Check**: "AI expected 0.690, likely 0.60–0.78", the next-week forecast, and the
  cloudy-day estimate.
- **Chart**: a shaded gray band around the dashed "AI expected" line.
- **My Fields ranking** and the **What-If Simulator**: next to each estimate.
- **AI agent**: the expected-vs-observed tool returns the range and what it means; the agent may
  only quote range and coverage numbers that are in the tool result (the existing number check
  enforces this; tests 26–28).
- Under each of these: "How sure is the AI?" with the sentence above.

## 5. Limitations (please read)

- **It is an average over fields, not a promise for one field.** Among the 10 test fields,
  coverage ranged from **69.2% to 93.3%**. Four of the ten were below 75% (three parks and one
  sports field). For a field like those, the real value is outside the range more often than
  "8 out of 10" suggests. Parks are the hardest (their error is also the largest in
  `ml/results_v3.md`).
- **One band for everything.** The same ±0.0927 is used for 7 days ahead and 20 days ahead, for
  every field type and every month. Measured coverage on the test fields by days ahead: 7–10 days
  84.7%, 11–14 days 81.2%, 15–20 days 79.2%. So the range is a little too wide for short
  forecasts and a little too narrow for long ones.
- **Only 22 fields, all in the Denver area.** Ten test fields is a small test. The numbers say
  nothing about other regions, other grasses, or weather unlike 2019–2025.
- **Rows from one field are not independent** (many overlapping image pairs), so 17,219 rows is
  far less evidence than it sounds. That is why the per-field numbers above matter.
- **Test (a) is not a pure "new field in a new year" test.** The 2025 model had seen the test
  fields' earlier years. No test here has both an unseen field and an unseen year at once, which
  is the real situation in the app (a user's field in 2026).
- **The model in the app is not exactly the one that was tested.** The app's model is trained on
  all the data; the errors were measured on models trained on parts of it (that is the only way to
  have held-out data). This is normal practice but it is an approximation.
- **The range is about the satellite number, not the grass.** It says where the field's mean NDVI
  will probably be. It does not say whether the turf is healthy, and it is never a diagnosis.
- **"Slightly optimistic" still applies.** As `ml/results_v3.md` says, the version 3 model design
  was made after seeing earlier test results. The ranges inherit that.
- **What-If Simulator:** the range was measured on real weather. For made-up weather it shows the
  model's usual uncertainty, not extra uncertainty from the scenario being unreal.

## 6. How to run it again

```
python ml/calibrate_ranges.py        # writes ml/results_ranges.md, adds range_80 to the model file
cd backend; python test_ranges.py    # 28 checks
cd ../frontend; node scripts/test_range_text.mjs   # 10 checks
```

Run `calibrate_ranges.py` again after `train_v3.py`, because training writes a new model file
without the range (the app then simply shows no range). If the model or data change, update the
numbers in this file from the new `ml/results_ranges.md`.
