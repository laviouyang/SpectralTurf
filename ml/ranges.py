"""
ranges.py - Stage 12 (Version 2.0, 2026-12-06): prediction ranges, "how sure is the AI?"

The small pieces of math, kept in one place so the calibration script (calibrate_ranges.py),
the app (backend/predict.py) and the tests all use exactly the same code. No downloads here.

Method: SPLIT CONFORMAL intervals.
  1. Take predictions the model made for data it never saw, on a CALIBRATION set.
  2. Look at how far off each one was (the absolute error, |real - predicted|).
  3. The 80th percentile of those errors is the band's half-width.
  4. Range = prediction - half-width ... prediction + half-width, cut off at the valid NDVI
     limits (-1 and 1).
If new data behaves like the calibration data, about 80% of real values land inside the range.
That is checked on a separate TEST set, never assumed.
"""

import math

import numpy as np

LEVEL = 0.80                    # the range aims to hold 80% of real values (student's choice)
NDVI_MIN, NDVI_MAX = -1.0, 1.0  # NDVI can never be outside these


def conformal_half_width(absolute_errors, level=LEVEL):
    """The band half-width: the `level` percentile of the calibration errors.
    Uses the split-conformal rule (the ceil((n + 1) * level)-th smallest error), which is a tiny
    bit wider than the plain percentile so that small calibration sets are not overconfident."""
    errors = np.sort(np.asarray(absolute_errors, dtype=float))
    errors = errors[~np.isnan(errors)]
    n = len(errors)
    if n == 0:
        raise ValueError("No calibration errors: cannot make a range.")
    rank = math.ceil((n + 1) * level)  # 1-based position in the sorted errors
    return float(errors[min(rank, n) - 1])


def make_range(prediction, half_width):
    """(low, high) = prediction -/+ half_width, clipped to valid NDVI."""
    low = max(NDVI_MIN, prediction - half_width)
    high = min(NDVI_MAX, prediction + half_width)
    return low, high


def coverage(actual, predicted, half_width):
    """Fraction of real values inside their range (0-1), and the average width of the ranges."""
    actual, predicted = np.asarray(actual, dtype=float), np.asarray(predicted, dtype=float)
    low = np.clip(predicted - half_width, NDVI_MIN, NDVI_MAX)
    high = np.clip(predicted + half_width, NDVI_MIN, NDVI_MAX)
    inside = (actual >= low) & (actual <= high)
    return float(inside.mean()), float((high - low).mean())


def out_of_ten(fraction):
    """0.83 -> 'about 8 out of 10 times'. Only a rounded way to say the measured number."""
    return f"about {round(fraction * 10)} out of 10 times"


def range_sentence(range_80):
    """One plain-English line built from the REAL measured test coverage stored with the model.
    Says so plainly if the coverage came out lower than the range aims for."""
    test = range_80["test"]
    year, fields = test["coverage_2025"], test["coverage_unseen_fields"]
    aim = round(range_80["level"] * 100)
    text = (f"The \"likely\" range is the prediction ± {range_80['half_width']:.2f} NDVI. In tests on data "
            f"the AI never saw, the real value landed inside it {year:.0%} of the time on 2025 images "
            f"({out_of_ten(year)}) and {fields:.0%} of the time on fields it never saw "
            f"({out_of_ten(fields)}). It aims for {aim}%.")
    low = min(year, fields)
    if low < 0.75:
        text += (f" Be careful: {low:.0%} is clearly below the {aim}% it aims for, so the real value falls "
                 "outside the range more often than the range suggests.")
    return text
