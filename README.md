# TurfSage SI

*See turf problems before they spread.*

**Version 2.0 — December 2026.** This app was called **SpectralTurf AI** before Version 2.0. Only
the name, logo and interface colors changed in the rebrand; the science and the data colors (NDVI /
NDMI maps, inspection map, charts) are the same. Some internal names still say "SpectralTurf" on
purpose, because renaming them could break things: the project folder, the GitHub repository,
`START_SPECTRALTURF.bat`, the database file `spectralturf.db`, the Render service names in
`render.yaml`, browser storage keys, and code names such as `AskSpectralTurf.jsx`.

### Changing the logo

The logo is ONE file: `frontend/public/logo.svg`. It is used in the top bar, the footer, the
homepage and the browser tab. To use your own logo, replace that file with your own SVG of the
same name. If your logo is a PNG or has another name, put it in `frontend/public/` and change two
lines: `LOGO_SRC` in `frontend/src/Icons.jsx` and the `<link rel="icon" ...>` line in
`frontend/index.html`. (The earlier logo is still there as `frontend/public/logo.png`.)

### Changing the colors

All interface colors are CSS variables at the top of `frontend/src/theme.css` (background `#F8FAFC`,
text `#0B1D2A`, main accent `#2563EB`, good results `#22C55E`, warning `#EAB308`, red for flagged
items). Data colors are separate and should not be changed. `node scripts/check_contrast.mjs` (in
`frontend`) checks that the text colors are readable (WCAG AA).

---

**Find the parts of a sports field that may need a closer look, using real Sentinel-2 satellite data.**

A Congressional App Challenge 2026 project. You search for a park or school in Colorado, draw an
outline around the turf, and the app downloads real satellite measurements for that exact area.
It calculates two vegetation indices (NDVI and NDMI), shows them as color maps over the field, and
points out spots that are notably less green than the rest of the field, so a person knows **where to
go and look**.

> **What it does not do:** it does not diagnose plant disease, prove drought, say how much to water,
> or control sprinklers. A satellite can show *that* a spot is less green, not *why*.

---

## How it works

```
Browser (React + Leaflet)                 Backend (Python FastAPI)                 Copernicus Data Space
------------------------------            --------------------------------         ----------------------
1. Search a place  ──► OpenStreetMap
                       Nominatim
2. Draw an outline (GeoJSON polygon)
3. Click Analyze  ─────────────────────►  4. Check the polygon
                                          5. Catalog API: find least-cloudy  ───►   Sentinel-2 L2A
                                             image in the date range               scene list
                                          6. Process API: download raw bands ───►   B02 B03 B04 B08
                                             for that day, inside the polygon       B8A B11 SCL
                                          7. Remove cloud/shadow pixels (SCL)
                                          8. NDVI, NDMI, statistics, warnings,
                                             inspection rule, map pictures
9. Show results, color maps, legend ◄────
```

The secret login for Copernicus lives **only in the backend** (`backend/.env`). The website never
sees it.

---

## Installation

You need **Python 3.11+** and **Node.js 20+** (the project was built with Python 3.13 and Node 24 on
Windows). The commands below are for Windows PowerShell.

### 1. Backend

```powershell
cd backend
python -m venv venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass   # lets PowerShell run the venv script
venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Environment variables (Copernicus login)

1. Create a free account at the [Copernicus Data Space Ecosystem](https://dataspace.copernicus.eu/).
2. Open the [Sentinel Hub dashboard](https://shapps.dataspace.copernicus.eu/dashboard/) →
   **User settings** → **OAuth clients** → **Create**.
3. Copy `backend/.env.example` to `backend/.env` and fill in your values:

| Variable | Required | Meaning |
|---|---|---|
| `CDSE_CLIENT_ID` | yes | OAuth client ID from the dashboard |
| `CDSE_CLIENT_SECRET` | yes | OAuth client secret (keep private) |
| `FRONTEND_ORIGINS` | no | Website addresses allowed to call the backend. Default: `http://localhost:5173,http://127.0.0.1:5173` |

`.env` is listed in `.gitignore`, so it is never uploaded to GitHub.

The frontend has one optional setting, `VITE_API_URL` (where the backend runs). The default is
`http://localhost:8000`.

### 3. Frontend

```powershell
cd frontend
npm.cmd install
```

(`npm.cmd` instead of `npm` avoids Windows' "running scripts is disabled" error.)

---

## Running the app

Use two PowerShell windows.

**Window 1, backend:**
```powershell
cd backend
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
venv\Scripts\activate
uvicorn main:app --reload
```
API documentation: http://localhost:8000/docs

**Window 2, website:**
```powershell
cd frontend
npm.cmd run dev
```
Open **http://localhost:5173**.

**Using it:** search for a place → zoom to the field → draw a polygon or rectangle around the
turf → use **Exclude a rectangle / polygon** to cut out anything inside that is not supposed to be
grass (dirt infields, tracks, paths) → choose dates → **Analyze**.

**Why exclusions are drawn by the user:** to the satellite, a dirt infield and a patch of dead grass
look almost the same. If the app ignored "dirt-looking" pixels automatically, it would also hide dead
grass, which is exactly what it is meant to find. So the user says what *should* be turf, and the
satellite measures how green it *is*. Excluded pixels are treated exactly like pixels outside the
outline (a pixel is excluded if its center falls inside an excluded shape).

### Tests

Added in Version 2.0: `python test_privacy.py` (in `backend`: delete account, download data, photos
never stored), `python test_ranges.py` (in `backend`, prediction ranges) and
`node scripts/test_range_text.mjs` + `node scripts/check_contrast.mjs` (in `frontend`). How the
ranges were measured: [docs/STAGE_12_RANGES.md](docs/STAGE_12_RANGES.md).

```powershell
cd backend
python test_indices.py
```
These tests need no internet or login. They check the index math, cloud masking, the
insufficient-evidence rule, pixels outside the outline, data-quality warnings, map colors, and the
inspection rule.

```powershell
python test_accounts.py
```
Checks accounts with a throwaway database: passwords and tokens are never stored as plain text,
wrong passwords are refused, and one user can't see or delete another user's saved analyses.

```powershell
python test_regions.py
```
Checks the grass regions: the two data copies match, only Region 3 is validated, 21 well-known
places land in the expected region, and a Denver-area analysis has exactly the same numbers as
before (only a region label is added).

### Opening it on your phone (same Wi-Fi)

1. Windows must treat your home Wi-Fi as **Private** (Settings → Network & internet → Wi-Fi →
   your network → Private network). Only do this on your own home network.
2. Start the backend as usual. In `frontend`, run `npm.cmd run phone` instead of `npm.cmd run dev`.
   If Windows Firewall asks about Node.js, allow it on **private** networks only.
3. Vite prints a `Network:` address such as `http://10.0.0.118:5173`. Open it on the phone.

The phone talks only to the website; Vite passes `/api/...` to the backend, which stays
reachable from this computer only.

### Putting it online (Render)

Step-by-step guide: [docs/DEPLOY_RENDER.md](docs/DEPLOY_RENDER.md) (uses `render.yaml`).
When deployed, login lockout and daily limits switch on (`backend/limits.py`).

### Sharing a link (temporary, from your own computer)

To let a few people open the app without hosting it anywhere, use a free Cloudflare
"quick tunnel". It gives a random `https://….trycloudflare.com` link that leads to your computer.
It works only while your computer and the three windows below are running.

One-time install: `winget install --id Cloudflare.cloudflared`

1. Start the backend as usual (`uvicorn main:app --reload` in `backend`).
2. In `frontend`: `npm.cmd run share` (builds the finished site and serves it on port 4173).
3. In a third window: `cloudflared tunnel --url http://localhost:4173`. Copy the
   `https://….trycloudflare.com` link it prints, and send it to the people who need it.

The page sends its requests to `/api/...` on the same address, and Vite passes them to the
backend on port 8000 (`vite.config.js`). Your Copernicus keys stay on your computer.
**Anyone with the link can use the app** (and your Copernicus free quota) while it is running,
so only share it with people you trust, and press `Ctrl + C` in the tunnel window when done.
Each start gives a new link.

### Accounts (optional)

**Version 2.0, safety & privacy.** In the app's account menu (top right, when logged in):
*Download My Data* saves one JSON file with everything stored about your account
(`GET /api/account/export`), and *Delete My Account* permanently removes the account, its saved
fields and analyses and every login session after you type your password again
(`POST /api/account/delete`). Code: `backend/privacy.py`, `frontend/src/PrivacyControls.jsx`.
Photos are never stored; `backend/test_privacy.py` checks that classifying one writes no file and
no database row. The About page ("Safety & Privacy") lists what is and is not stored.

Visitors can analyze without an account. A **free account** (username + password, no email)
saves every analysis you run: the field outline, excluded areas, dates, satellite image date,
and the main numbers. **Show on map** puts a saved field back on the map so you can analyze it
again, for example later in the season.

- Data lives in `backend/spectralturf.db`, a SQLite file on the computer running the backend.
  It is git-ignored. Delete it to remove all accounts.
- Passwords are stored only as scrypt hashes with a random salt. Login tokens are stored only as
  SHA-256 hashes and expire after 30 days.
- Saved numbers come from the backend's own analysis, not from the browser. Map pictures are
  not saved (too large); run Analyze again to see them.
- **Not ready for a public website as-is:** it needs HTTPS and a limit on login attempts first.
  There is no password reset, because no email is collected.

---

## The science

| Index | Formula | Bands (resolution) | What it measures |
|---|---|---|---|
| **NDVI** | (B08 − B04) / (B08 + B04) | near-infrared, red (10 m) | Greenness: living leaves reflect much more near-infrared than red |
| **NDMI** | (B8A − B11) / (B8A + B11) | narrow near-infrared, shortwave infrared (20 m) | Leaf water: water in leaves absorbs shortwave infrared |

* **Cloud masking:** Sentinel-2 L2A includes a Scene Classification Layer (SCL) for every pixel.
  Pixels classed as no data, saturated, dark/shadow, cloud shadow, cloud (medium/high), thin cirrus,
  or snow are removed. The scene's overall cloud percentage is for a whole ~110 km tile, so this
  per-pixel step is still needed.
* **Only real values:** if a calculation is impossible (for example, dividing by zero), the pixel is
  marked "no value", never filled in with a guess.
* **Resolution:** the 20 m bands are copied into 2×2 blocks on the 10 m grid (nearest neighbor).
  This adds no detail, and the map shows NDMI as blocks so it doesn't look sharper than it is.
* **Map pictures** are made from exactly the same pixels as the statistics, and are drawn as sharp
  squares (no smoothing).

### "May warrant inspection" indicator

A preliminary, rule-based check with **three parts**. All three skip the outer ring of pixels,
because those mix turf with whatever is outside the outline.

**1. Color: does the turf look deep green?**
- NGRDI = (Green − Red) / (Green + Red) uses Sentinel-2's 10 m visible bands B03 and B04. It is a
  published visible-light greenness index (Tucker 1979).
- What the values mean:
  - **below 0:** more red than green light, so the turf looks yellow, tan, or brown
  - **0 to 0.15:** pale green
  - **above 0.15:** deep green
- A pixel is flagged **yellow** if NGRDI is under **0.15**, so only deep green counts as good.
- This was added because pale spots that people can see (Gates North, Aurora) passed the NDVI
  checks.

**2. Healthy-turf baseline: compares the field with healthy turf.**
- A pixel is **below the baseline** if its NDVI is under **0.5** or its NDMI is under **0.0**.
  These show as **orange** on the map.

If at least **50%** of the checked turf fails check 1 or check 2, the result is **"Most of this
field may warrant inspection"**.

**3. Within-field: compares each spot with the rest of the same field on the same day.** This
finds **patches**.
- A pixel is **notably low** if its NDVI is more than **0.20** below the field's median.
  These show as **pink** on the map.

Otherwise, any check reports an area if it covers at least **5%** of the checked turf and at least
**5 pixels** (500 m²). The result is then **"Some areas may warrant inspection"**.

**Why 0.15 for color (a strict choice):** we measured the share of pixels below each possible
line:

| Field | below 0 | below 0.05 | below 0.10 | **below 0.15** |
|---|---|---|---|---|
| Memorial Park, deep green (2026-08-05) | 0% | 0–1% | 1–4% | **1–5%** |
| DSG Park south (2026-08-20) | 1% | 4% | 12% | **20%** |
| Gates North, pale spots (2025-06-01) | 0% | 7% | 20% | **36%** |
| Gates North (2026-08-05) | 5% | 17% | 33% | **52%** |
| DSG Park east (2026-08-20) | 7% | 26% | 48% | **64%** |
| Village Greens (2026-08-05) | 22% | 51% | 81% | **96%** |

At 0.15, only very lush turf passes. Many fields that NDVI says are actively growing get flagged
because they *look* pale. The app shows the NDVI numbers too, so a person can see both.

**Why both checks:** at first we only had the within-field check. But a field that is dry
*everywhere* has nothing to compare against, so it always said "No area stands out". It also
failed when most of a field was dry and only a few spots were green, because the field's
median was dry too.

**Why 0.5 and 0.0:** we measured real pixels (summer 2026, interior pixels only):
- **Healthy watered turf at six Colorado fields:** 95% of pixels had NDVI 0.57 or higher and
  NDMI 0.10 or higher.
- **A dry, unwatered meadow:** median NDVI 0.18, NDMI −0.14.
- **Artificial turf:** NDVI 0.19.

The cutoffs sit in the gap between healthy turf and dry ground.

**Why 0.20:** on turf that looked uniformly healthy at Village Greens (2026-08-05), NDVI varied
from pixel to pixel by about 0.05–0.08 (standard deviation), so 0.20 is roughly three times
normal variation.

### Project choices (not published standards)

| Setting | Value | Where |
|---|---|---|
| Minimum clear pixels for results | 20 (2,000 m²) | `indices.py` `MIN_VALID_PIXELS` |
| Largest area | 5 km per side | `sentinel.py` `MAX_PIXELS_PER_SIDE` |
| Notably low NDVI | 0.20 below field median | `indices.py` `LOW_NDVI_MARGIN` |
| Flag an area | ≥5% and ≥5 pixels | `indices.py` `FLAG_MIN_FRACTION`, `FLAG_MIN_PIXELS` |
| "Looks deep green" color line | NGRDI 0.15 (student's choice) | `indices.py` `YELLOW_NGRDI` |
| Healthy-turf baseline | NDVI 0.5, NDMI 0.0 | `indices.py` `BASELINE_NDVI`, `BASELINE_NDMI` |
| Whole-field problem | ≥50% below baseline | `indices.py` `WHOLE_FIELD_FRACTION` |
| Season the baseline applies to | May–October (warning otherwise) | `indices.py` `BASELINE_MONTHS` |
| Warnings | <80% clear, tile >10% cloudy, <20 NDMI measurements, median NDVI <0.3 | `indices.py` `WARN_*` |
| Map color scales | NDVI 0→0.8, NDMI −0.4→0.4 | `render.py` |

### Grass regions (added 2026-11-25)

The homepage has a map of **7 US grass regions**. When a field is drawn, the app detects its region
from the middle of the field (and the user can change it). The region is only a **label** on the
results and in Ask SpectralTurf: the satellite math is the same everywhere.

| Region | Name | Common grasses (source) | Status |
|---|---|---|---|
| 1 | Pacific Northwest coast | perennial ryegrass, fine fescues, Kentucky bluegrass, bentgrass, tall fescue ([OSU Extension EC 1521](https://extension.oregonstate.edu/catalog/pub/ec-1521-practical-lawn-care-western-oregon)) | Coming soon |
| 2 | Intermountain West | Kentucky bluegrass, tall fescue, fine fescues, perennial ryegrass, wheatgrass ([USU Extension](https://extension.usu.edu/yardandgarden/research/turfgrass-cultivars-for-utah.php)) | Coming soon |
| 3 | Northern & Central Plains (Denver) | Kentucky bluegrass, tall fescue, buffalograss, blue grama, fine fescues, perennial ryegrass ([CSU Extension](https://extension.colostate.edu/resource/turfgrass-species-selection-guidelines)) | **Validated** (Denver-area fields) |
| 4 | Upper Midwest & Northeast | Kentucky bluegrass, fine fescues, perennial ryegrass, tall fescue ([UMN Extension](https://extension.umn.edu/lawn-care/buying-turfgrass-seed-minnesota-lawns)) | Coming soon |
| 5 | Southwest | bermudagrass, zoysiagrass, St. Augustinegrass, buffalograss in cooler, higher areas ([U of Arizona Extension](https://extension.arizona.edu/publication/turfgrass-maintenance-guide-residential-and-commercial-lawns-low-elevation-Arizona)) | Coming soon |
| 6 | Transition zone | tall fescue, Kentucky bluegrass, perennial ryegrass, zoysiagrass, bermudagrass ([NC State TurfFiles](https://www.turffiles.ncsu.edu/grasses)) | Coming soon |
| 7 | Southeast & Gulf Coast | St. Augustinegrass, bahiagrass, centipedegrass, zoysiagrass, bermudagrass ([UF/IFAS LH005](https://edis.ifas.ufl.edu/publication/LH005)) | Coming soon |

* **Approximate boundaries, not an official map.** The region layout follows the "Grass Types USA"
  map by Simple Lawn Solutions (a lawn-care company; used as a visual reference only, their image
  is not used), redrawn by hand. State shapes: U.S. Census Bureau cartographic boundaries via
  [us-atlas](https://github.com/topojson/us-atlas) (`frontend/scripts/make_us_map.mjs` ->
  `frontend/src/usMap.json`). The split into cool-season, transition and warm-season areas matches
  the zone maps of the
  [University of Maryland Extension](https://extension.umd.edu/resource/lawn-grasses-grown-maryland)
  and [Kansas State University](https://www.k-state.edu/news/turf/articles/2026/07/summer-turf-wars-battling-drought-heat-and-seasonal-pests-part-one-dought-and-heat-stress.html)
  (its map shows "the approximate boundaries" of the transition zone). Region zones:
  `scripts/make_turf_regions.py`.
* **Only Region 3 is validated**, with Denver-area fields: the healthy-turf baseline, the color
  cutoff and the AI model were made from them. Elsewhere the app shows "Not validated for this
  region yet"; the within-field check still works anywhere.
* Data: `frontend/src/turfRegions.json` (the website) and an identical copy
  `backend/turf_regions.json` (the backend; `test_regions.py` checks they match). Both are written by
  `python scripts/make_turf_regions.py .`

---

## Limitations

* **Resolution:** NDVI pixels are 10 m × 10 m and NDMI pixels are 20 m × 20 m. Small dry patches
  can be missed.
* **Mixed pixels:** a pixel can contain turf plus dirt, pavement, trees, or cars. A parking lot
  with trees measured NDVI ≈ 0.3, a bare one ≈ 0.1.
* **One snapshot:** each analysis uses one satellite image. It is not a trend over time.
* **Cloud masking is imperfect:** thin haze or small shadows can slip through. Check the
  true-color layer.
* **The baseline is local and seasonal:** it was measured on watered Colorado sports turf in
  summer 2026.
  - Other grass types may sit naturally below it.
  - So may grass that is still greening up in spring or dormant in winter. Village Greens turf
    in early April 2026 had a median NDVI of 0.53, and 33% of it was below the baseline.
  - The app warns when an image is from outside May–October.
* **Artificial turf** looks green in photos but has low NDVI (Cherry Creek HS stadium: 0.17). The
  app warns about this but cannot evaluate artificial turf.
* **Color is strict and can be fooled:**
  - The yellow check flags pale-but-growing grass, by design.
  - Grass also looks paler for harmless reasons: seed heads in late spring, fresh mowing, the
    sun angle, or haze.
  - Sprinkler gaps smaller than a 10 m pixel blend with green turf around them.
* **Not a diagnosis:** dormancy, mowing, wear, disease, and irrigation problems can look the same
  from space. The app shows where to look; a person decides what is wrong.
* **Grass regions:** region boundaries are approximate, and only Region 3 (Denver-area fields) is
  validated. Outside it, the baseline, color cutoff and AI results may not be accurate.
* **Map alignment:** the analysis picture is placed using longitude/latitude. This is accurate for
  field-sized areas, but may stretch slightly near the 5 km maximum.

---

## Testing results

Real data, summer 2026 (June 1 – August 31; the app picks the least-cloudy image):

| Field | Image date | Clear pixels | NDVI | NDMI | Indicator |
|---|---|---|---|---|---|
| Village Greens Park, Greenwood Village (turf only) | 2026-08-05 | 112/112 | 0.70 | 0.20 | Most of this field (96% pale by color; NDVI checks pass) |
| Village Greens, ball fields **including** dirt infields | 2026-08-05 | n/a | 0.69 median | n/a | May warrant inspection: pink exactly on the 4 infields |
| Same ball fields, 4 infields **excluded** | 2026-08-05 | 561/561 (175 excluded) | n/a | n/a | No area stands out (4% low, was 15–16%); not re-run with the color check |
| Dick's Sporting Goods Park, Commerce City (south fields) | 2026-08-20 | 306/306 | 0.84 | 0.26 | Some areas (20% pale by color) |
| Dick's Sporting Goods Park (east fields) | 2026-08-20 | 289/289 | 0.75 | 0.27 | Most of this field (64% pale by color) |
| Memorial Park, Colorado Springs (NW field) | 2026-08-05 | 160/160 | 0.88 | 0.29 | Some areas (5% pale, right at the line) |
| Memorial Park (middle field) | 2026-08-05 | 208/208 | 0.90 | 0.33 | No area stands out (1% pale) |
| Gates North, Aurora (turf near 6743 S Chambers Way) | 2025-06-01 | n/a | 0.82 median | 0.35 median | Some areas (36% pale, on the east side, matching the pale area in the June 2025 aerial photo) |
| Gates North (same box) | 2026-08-05 | n/a | 0.78 median | 0.30 median | Most of this field (52% pale) |
| Cherry Creek HS stadium (artificial turf) | 2026-08-05 | 65/65 | 0.17 | −0.09 | Artificial-turf warning |
| Village Greens North Park dry meadow | 2026-08-05 | n/a | 0.18 | −0.14 | Most of this field may warrant inspection (100% below baseline) |
| Dry meadow + watered turf at its south end | 2026-08-05 | n/a | 0.23 median | −0.11 median | Most of this field (77% below baseline; the turf stays unflagged) |
| Village Greens turf, early spring | 2026-04-05 | n/a | 0.53 median | 0.08 median | Some areas (33% below baseline) + season warning |
| Parking lot (Stage 3 check) | 2026-08-05 | 108/108 | 0.10 | −0.03 | n/a |
| Cherry Creek Reservoir (water) | 2026-08-05 | 360/360 | −0.69 | −0.55 | n/a |

**Cloudy case:** on 2026-08-13, 2026-09-07 and 2026-08-08 a cloud covered Village Greens. Every
pixel was rejected, the app reported **Insufficient evidence**, showed no averages, and drew an
all-gray map. The true-color picture showed solid white cloud.

**Polygon check:** a triangle that is half of a rectangle gave 259 pixels inside, compared with 476
for the rectangle, so only pixels inside the drawn outline are analyzed.

---

## Code map

| File | What it does |
|---|---|
| `backend/main.py` | Web server: `/api/analyze`, test endpoints, polygon checks, CORS |
| `backend/sentinel.py` | Copernicus login (cached token), Catalog search, Process API downloads |
| `backend/indices.py` | The science: NDVI, NDMI, cloud mask, excluded areas, statistics, warnings, inspection rule (no internet) |
| `backend/render.py` | Turns index values into the map pictures (display only) |
| `backend/accounts.py` | Accounts (SQLite): password hashing, login tokens, saved analyses |
| `backend/regions.py`, `backend/turf_regions.json` | Grass regions: detect a field's region, "validated or not" label |
| `backend/test_indices.py`, `backend/test_accounts.py`, `backend/test_regions.py` | Offline tests |
| `frontend/src/App.jsx` | Page layout, state, Analyze button |
| `frontend/src/MapView.jsx` | Leaflet map, drawing tools, analysis picture overlay |
| `frontend/src/SearchBox.jsx` | Place search (Nominatim) |
| `frontend/src/polygonCheck.js` | Area size checks before sending |
| `frontend/src/api.js` | The only file that talks to the backend |
| `frontend/src/AccountPanel.jsx` | Log in / sign up form and the saved-analyses list |
| `frontend/src/Results.jsx` | Inspection card, legends, numbers, data quality, limitations |
| `frontend/src/leafletSetup.js` | Makes Leaflet available to the Leaflet.draw plugin |
| `frontend/src/RegionMap.jsx`, `frontend/src/turfRegions.js(on)` | Homepage grass-region map; region detection for a drawn field |
| `scripts/make_turf_regions.py` | Writes the region data (approximate region zones, grass lists, sources) |
| `frontend/scripts/make_us_map.mjs` | Builds `src/usMap.json`: US Census state shapes + region zones on one Albers map projection |

---

## Data sources and credits

* **Satellite data:** Copernicus Sentinel-2 Level-2A, accessed through the
  [Copernicus Data Space Ecosystem](https://dataspace.copernicus.eu/) Sentinel Hub APIs.
  Contains modified Copernicus Sentinel data 2026.
* **Place search:** [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/), © OpenStreetMap
  contributors (ODbL). The app searches only when the user presses Search (at most one request per
  second), as its [usage policy](https://operations.osmfoundation.org/policies/nominatim/) requires.
* **Background maps (for drawing only, not analyzed):** Esri World Imagery (© Esri, Maxar,
  Earthstar Geographics, and the GIS User Community) and OpenStreetMap tiles.
* **Libraries:** FastAPI, NumPy, tifffile, Pillow, Requests, React, Vite, Leaflet, Leaflet.draw.
* **Further turf advice:** [Colorado State University Extension](https://extension.colostate.edu/).
* **Grass regions:** see "Grass regions" above for the university extension sources (UMD, K-State,
  OSU, USU, CSU, UMN, University of Arizona, NC State, UF/IFAS).
