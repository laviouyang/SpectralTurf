# Stage 12: 80% prediction ranges (2026-12-06)

Made by ml/calibrate_ranges.py (run once). Method and limits: docs/STAGE_12_RANGES.md.
NDVI units. 'Coverage' = how often the real value was inside prediction ± band.

## Split (by field, fixed seed, same mix of field types)
```
calibration  12 fields (4 sports, 3 baseball, 5 park), 21123 rows
test         10 fields (3 sports, 2 baseball, 5 park), 17219 rows
```

## Band (calibration fields only)
```
calibration rows                       21123
80th percentile of absolute error      0.0927   <- band half-width (range_80)
full band width (2 x half-width)       0.1855
for comparison, median absolute error  0.0419
```

## Test (test fields only; aim: 80%)
```
(a) 2025, model trained 2019-2023      coverage 82.5%   2576 rows   average band width 0.1853
(b) unseen fields, all years           coverage 81.4%   17219 rows   average band width 0.1854
```
Coverage of each test field (b):
```
osm_way_1159246149      sports      1693 rows   81.2%
osm_way_1452729595      park        1728 rows   83.7%
osm_way_242558634       sports      1753 rows   74.3%
osm_way_289133077       baseball    1739 rows   93.3%
osm_way_326980901       park        1665 rows   74.4%
osm_way_45538471        park        1756 rows   86.3%
osm_way_525745397       park        1699 rows   71.5%
osm_way_54365782        baseball    1850 rows   88.6%
osm_way_552171907       sports      1595 rows   91.4%
osm_way_978256327       park        1741 rows   69.2%
```
Coverage by days ahead, test fields (b):
```
 7-10 days   5847 rows   84.7%
11-14 days   2943 rows   81.2%
15-20 days   8429 rows   79.2%
```

## The sentence the app shows
The "likely" range is the prediction ± 0.09 NDVI. In tests on data the AI never saw, the real value landed inside it 82% of the time on 2025 images (about 8 out of 10 times) and 81% of the time on fields it never saw (about 8 out of 10 times). It aims for 80%.
