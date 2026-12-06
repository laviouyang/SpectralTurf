"""
calibrate_ranges.py - Stage 12 (Version 2.0, 2026-12-06): measure the 80% prediction range and
save it in the model file as "range_80". See ranges.py for the method (split conformal).

It does NOT retrain or change the model. It only adds one entry to ml/model/ndvi_model_v3.joblib.

Held-out predictions (the model never saw the row it predicts):
  A. UNSEEN FIELDS: 5 rounds, each holding out ~20% of the fields (same as evaluate_v3.py),
     so every row is predicted once by a model that never saw that field. All years.
  B. UNSEEN YEAR:   a model trained on 2019-2023 predicts every 2025 row.

The 22 fields are split ONCE, BY FIELD, into a CALIBRATION half and a TEST half (same mix of
field types in both; fixed seed chosen before looking at any result):
  - Band:  80th percentile of the absolute errors of the CALIBRATION fields in A.
           (A is used because in the app the user's field is always one the AI never saw.)
  - Test (a) 2025:          the TEST fields' 2025 rows from B.
  - Test (b) unseen fields: the TEST fields' rows from A.
No row of a test field is used to choose the band, and nothing is tuned on the test numbers.
This file was run once; if coverage comes out low, that is reported, not fixed.

Run from the project folder:   python ml/calibrate_ranges.py
Writes ml/results_ranges.md and updates ml/model/ndvi_model_v3.joblib.
(Run it again after train_v3.py, because training writes a new model file without the range.)
"""

import random
import sys
from datetime import date
from pathlib import Path

import joblib
import numpy as np
from sklearn.model_selection import GroupKFold

ML_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(ML_DIR))
from evaluate import FIELD_GROUPS  # noqa: E402
from ranges import LEVEL, conformal_half_width, coverage, range_sentence  # noqa: E402
from train import TEST_YEAR, TRAIN_YEARS  # noqa: E402
from train_v3 import INPUT_SETS, MODEL_V3_FILE, ChangeModelV3, col, load_dataset_v3  # noqa: E402

RESULTS_FILE = ML_DIR / "results_ranges.md"
SPLIT_SEED = 2026  # fixed before running; never changed after seeing results


def split_fields(info, seed=SPLIT_SEED):
    """(calibration field ids, test field ids): within each field type, shuffle with a fixed
    seed and deal the fields out alternately, so both halves have sports, baseball and parks."""
    kind_of = dict(zip(info["field_id"], info["kind"]))
    calibration, test = [], []
    for kind in sorted(set(kind_of.values())):
        ids = sorted(f for f, k in kind_of.items() if k == kind)
        random.Random(seed).shuffle(ids)
        calibration += ids[0::2]
        test += ids[1::2]
    return sorted(calibration), sorted(test)


def held_out_predictions(X, y, info, bundle):
    """(A, B): A = every row predicted by a model that never saw its field;
    B = 2025 rows predicted by a model trained on 2019-2023 (NaN for other years)."""
    inputs, base, settings = INPUT_SETS[bundle["input_set"]], bundle["base"], bundle["settings"]
    unseen_field = np.full(len(y), np.nan)
    n_fields = len(set(info["field_id"]))
    for tr, te in GroupKFold(n_splits=min(FIELD_GROUPS, n_fields)).split(X, y, info["field_id"]):
        unseen_field[te] = ChangeModelV3(settings, inputs, base).fit(X[tr], y[tr]).predict(X[te])
    train = np.isin(info["year"], list(TRAIN_YEARS))
    test_year = info["year"] == TEST_YEAR
    unseen_year = np.full(len(y), np.nan)
    unseen_year[test_year] = ChangeModelV3(settings, inputs, base).fit(X[train], y[train]).predict(X[test_year])
    return unseen_field, unseen_year


def main():
    X, y, info = load_dataset_v3()
    bundle = joblib.load(MODEL_V3_FILE)
    cal_fields, test_fields = split_fields(info)
    is_cal = np.isin(info["field_id"], cal_fields)
    is_test = np.isin(info["field_id"], test_fields)
    assert not (is_cal & is_test).any() and (is_cal | is_test).all()
    unseen_field, unseen_year = held_out_predictions(X, y, info, bundle)

    # ---- Band: calibration fields only ----
    cal_errors = np.abs(y[is_cal] - unseen_field[is_cal])
    half_width = conformal_half_width(cal_errors, LEVEL)

    # ---- Honest test: test fields only ----
    year_rows = is_test & (info["year"] == TEST_YEAR)
    cov_year, width_year = coverage(y[year_rows], unseen_year[year_rows], half_width)
    cov_field, width_field = coverage(y[is_test], unseen_field[is_test], half_width)
    per_field = {f: coverage(y[info["field_id"] == f], unseen_field[info["field_id"] == f], half_width)[0]
                 for f in test_fields}
    kind_of = dict(zip(info["field_id"], info["kind"]))
    ahead = X[:, col("days_ahead")]
    by_days = []
    for low, high in ((7, 10), (11, 14), (15, 20)):
        r = is_test & (ahead >= low) & (ahead <= high)
        by_days.append((low, high, int(r.sum()), coverage(y[r], unseen_field[r], half_width)[0]))

    range_80 = {
        "level": LEVEL,
        "half_width": round(half_width, 4),
        "method": "split conformal: 80th percentile of absolute errors on calibration fields "
                  "(predictions by models that never saw the field), prediction +/- that, clipped to [-1, 1]",
        "calibration": {"fields": cal_fields, "rows": int(is_cal.sum()), "split_seed": SPLIT_SEED,
                        "split": "by field, alternating within each field type"},
        "test": {"fields": test_fields,
                 "coverage_2025": round(cov_year, 4), "rows_2025": int(year_rows.sum()),
                 "average_width_2025": round(width_year, 4),
                 "coverage_unseen_fields": round(cov_field, 4), "rows_unseen_fields": int(is_test.sum()),
                 "average_width_unseen_fields": round(width_field, 4),
                 "lowest_field_coverage": round(min(per_field.values()), 4),
                 "highest_field_coverage": round(max(per_field.values()), 4)},
        "created": date.today().isoformat(),
    }
    before = bundle["model"].predict(X[:200])
    bundle["range_80"] = range_80
    joblib.dump(bundle, MODEL_V3_FILE)
    assert np.array_equal(before, joblib.load(MODEL_V3_FILE)["model"].predict(X[:200])), "model changed!"

    out = []

    def say(line=""):
        print(line)
        out.append(line)

    say(f"# Stage 12: 80% prediction ranges ({date.today().isoformat()})")
    say()
    say("Made by ml/calibrate_ranges.py (run once). Method and limits: docs/STAGE_12_RANGES.md.")
    say("NDVI units. 'Coverage' = how often the real value was inside prediction ± band.")
    say()
    say("## Split (by field, fixed seed, same mix of field types)")
    say("```")
    for name, fields in (("calibration", cal_fields), ("test", test_fields)):
        kinds = [kind_of[f] for f in fields]
        say(f"{name:<12}{len(fields):>3} fields ({kinds.count('sports')} sports, {kinds.count('baseball')} "
            f"baseball, {kinds.count('park')} park), {int(np.isin(info['field_id'], fields).sum())} rows")
    say("```")
    say()
    say("## Band (calibration fields only)")
    say("```")
    say(f"calibration rows                       {int(is_cal.sum())}")
    say(f"80th percentile of absolute error      {half_width:.4f}   <- band half-width (range_80)")
    say(f"full band width (2 x half-width)       {2 * half_width:.4f}")
    say(f"for comparison, median absolute error  {float(np.median(cal_errors)):.4f}")
    say("```")
    say()
    say("## Test (test fields only; aim: 80%)")
    say("```")
    say(f"(a) 2025, model trained 2019-2023      coverage {cov_year:.1%}   {int(year_rows.sum())} rows   "
        f"average band width {width_year:.4f}")
    say(f"(b) unseen fields, all years           coverage {cov_field:.1%}   {int(is_test.sum())} rows   "
        f"average band width {width_field:.4f}")
    say("```")
    say("Coverage of each test field (b):")
    say("```")
    for f in test_fields:
        say(f"{f:<24}{kind_of[f]:<10}{int((info['field_id'] == f).sum()):>6} rows   {per_field[f]:.1%}")
    say("```")
    say("Coverage by days ahead, test fields (b):")
    say("```")
    for low, high, rows, cov in by_days:
        say(f"{low:>2}-{high:<2} days {rows:>6} rows   {cov:.1%}")
    say("```")
    say()
    say("## The sentence the app shows")
    say(range_sentence(range_80))
    RESULTS_FILE.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"\nSaved {RESULTS_FILE}; added range_80 to {MODEL_V3_FILE}")
    return 0


if __name__ == "__main__":
    # Imported as module "train_v3" above, so the model file keeps referring to train_v3.ChangeModelV3.
    sys.exit(main())
