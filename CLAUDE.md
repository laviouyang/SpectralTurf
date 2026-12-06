# TurfSage SI (was SpectralTurf AI) — project context for Claude Code

**VERSION 2.0 (2026-12-06, branch `v3`, for the Presidential SI Challenge):** the app is now called
**TurfSage SI**, tagline "See turf problems before they spread.", footer "Version 2.0 — December
2026". Interface colors (ONE place: `:root` in frontend/src/theme.css): background #F8FAFC, text
#0B1D2A, accent #2563EB, good #22C55E, warning #EAB308, red kept for flags. DATA colors (map pixels,
legends, charts, photo bars, region map) must NOT change. Logo = frontend/public/logo.svg
(`LOGO_SRC` in Icons.jsx). Internal names (folder, repo, .bat, spectralturf.db, render.yaml
services, storage keys, AskSpectralTurf.jsx) keep the old name. Details: docs/STATUS.md (top).
Older notes below still say "SpectralTurf AI".

High school project, first for the **Congressional App Challenge** (deadline October 26, 2026,
passed), now extended for **WAICY** (due **November 29, 2026**). Author: Yuanzhi (Lavi) Ouyang.
The student must be able to explain every major part to judges, so keep code simple,
beginner-readable, and scientifically honest. Do not overengineer. Explain things simply.

## Current status (updated 2026-11-25, later) — read this first in a new conversation
- Branch `main` (GitHub): 2026-11-25 the student asked to merge Version 2 -> main = merge commit
  53b4197 of version-2 up to 0cf5953 (grass-region map) ONLY; Stage 11 commits (d0f14e8, 0bb8588)
  deliberately NOT merged. Pushed main; pushed 0cf5953 to GitHub ui-redesign. All tests + build
  passed first. render.yaml, requirements.txt and env vars unchanged (only frontend devDependencies).
- Branch `version-2` (= the old `ui-redesign`, renamed LOCALLY 2026-11-25 at the student's
  request; it tracks GitHub's `ui-redesign`, which the STUDENT pushed on 2026-11-25 up to a15cc79;
  the GitHub name was not changed): new homepage,
  /about page, redesigned map app + the Version 2 changes below. **NOT merged — the student must
  approve before merging into main.** Never merge it without being asked.
- Render: the student DEPLOYED it themselves (told Claude 2026-11-25). Claude must not deploy.
- VERSION 2 CHANGES (2026-11-25, student requests, on `version-2`): homepage nav shows
  "Logged in as <name>" (SiteChrome.jsx calls currentUser); map starts on the OSM street map;
  My Fields / AI Check / Ask AI need an account (frontend lock + 🔒 on tabs; since 2026-11-25
  the backend ALSO requires login: POST /api/ai/weather-check, /api/ai/what-if, /api/ai/ask use
  required_user -> 401 "Please log in first." for visitors; GET /api/ai/what-if/limits stays public;
  tests backend/test_ai_login.py 12/12; existing tests given a login where they tested other
  things, test_predict 56 renamed "works when logged in", test_limits 17 now expects visitor 401); dates default To = yesterday, From = To − 14 days; moving
  From past To moves To to the same day, moving To before From moves From to 14 days before;
  FieldPicker.jsx (new) = drop-down of "Field on the map" + distinct saved fields for AI Weather
  Check, What if? and Ask AI; Ask AI requires picking ONE field first -> POST /api/ai/ask
  optional `field` ("screen" or a saved analysis id) -> assistant.Context(focus=...) refuses
  every other field and the ranking. Tests backend/test_ask_focus.py 15/15. Checked in Chrome
  with a THROWAWAY database (DATABASE_PATH in the scratchpad, deleted after): street map, dates,
  locks, homepage login, AI Weather Check on a saved field (real data), Ask AI on a saved field
  (real Gemini). What-if drop-down not clicked in a browser; no real phone test.
- VERSION 2, ROUND 2 (2026-11-25, student requests, on `version-2`): place search moved from the
  top bar to the TOP OF THE ANALYZE TAB (.panel-search; student clarified "under the Analyze tab";
  top bar = logo + account only; checked in Chrome: search, results list, zoom); separate /login page (LoginPage.jsx, uses the exported LoginForm) between home
  and app - homepage "Try it" / "Open the app" (logged out) and the app's "Log in" go there, with
  "Continue without an account"; SAVING IS SEPARATE: logged-in users get "Save & analyze" (needs
  a name) and "Analyze only (don't save)"; POST /api/analyze new optional `save` (default true =
  old behavior; website always sends it); a name can be used once - Modal.jsx pop-up "Replace
  it / Don't replace"; replace deletes the old same-name saves only AFTER the new one is saved
  (frontend check, not enforced in the backend); map note bottom right: background map for
  drawing only, Esri photo ~June 1, 2025 (date checked at ONE field, Gates North - worded so,
  can differ by place); AI Check panels titled "1. AI Weather Check" / "2. What if?"; footer
  credits linked (Copernicus, Open-Meteo, OSM copyright, Nominatim, Esri); search works for ANY
  address (Colorado still preferred via viewbox) and region.js pops up an outside-Colorado
  warning (+ a notice on fields outside CO); homepage StatePicker: all 50 states, only Colorado
  selectable, others "coming soon", with a disclaimer why. Tests backend/test_analyze_save.py 4/4.
  Checked in Chrome with a throwaway DB (deleted): homepage, login page sign-up -> app, search
  left, outside-CO pop-up (Central Park NY), Analyze only saves nothing, Save & analyze ->
  replace pop-up -> old entry deleted, new real result saved (Grass B box NDVI median 0.777,
  image 2026-08-05), AI Check numbering, logged-out "Log in" -> /login.
- VERSION 2, ROUND 3 (2026-11-25, student request) - REPLACES round 2's "Save & analyze":
  two separate buttons. "Save to My Fields" (in the Your field card; needs a name; no dates, no
  analysis) -> NEW POST /api/fields {name, geometry, exclude} (login) -> NEW backend/saved_fields.py
  inserts into saved_analyses with start/end/observation_date "" and summary
  {"status": "not_analyzed"} (NO numbers; accounts.py unchanged). Same-name -> replace pop-up
  (deletes old after the new save). "Analyze" (Satellite analysis card) NEVER saves (sends
  save:false). "Show on map" no longer changes the dates and switches to the Analyze tab, so
  Analyze works right after it. assistant.saved_facts returns "saved outline only / not_analyzed"
  (no numbers) for such rows; HistoryItem shows "Saved field · not analyzed yet"; "Saved
  analyses" panel renamed "Saved fields". Tests backend/test_save_field.py 8/8. Checked in Chrome
  on SEPARATE ports (backend 8001 with a throwaway DB + VITE_API_URL vite on 5175, because the
  student's own servers were running on 8000/5173): draw -> Save (no numbers stored) -> Clear ->
  My Fields -> Show on map -> Analyze (real image 2026-11-20, Insufficient evidence; nothing
  saved) -> Save same name -> replace pop-up -> old row deleted.
  ROUND 3b (student): saving must feel OPTIONAL -> the name box + "Save to My Fields" moved
  out of the Your field card to just UNDER the Analyze button ("Save this field (optional)",
  secondary button, "You don't have to save to analyze"). Analyze never needs a name. Checked
  in Chrome (ports 8001/5175, throwaway DB): Analyze enabled with an empty name, Save disabled
  until a name is typed.
- GRASS REGIONS (2026-11-25, student request; replaces the homepage state picker). 7 US
  turfgrass regions; ONLY Region 3 (Northern & Central Plains, Denver-area fields) validated.
  Data: scripts/make_turf_regions.py writes frontend/src/turfRegions.json + identical
  backend/turf_regions.json (simplified hand-drawn 48-state outline; region ZONES tile the box
  126-66 W / 24-50 N; approximate). SOURCES: no single public source draws these 7 regions ->
  framework = UMD Extension zone map + K-State "approximate boundaries" transition-zone map; the
  7-way split and lines are OUR approximation (said on the page). Grass lists checked per region:
  OSU EC1521, USU, CSU, UMN, U of Arizona, NC State TurfFiles, UF/IFAS LH005. Dropped from the
  student's lists as NOT confirmed by those sources: bentgrass (2, 4), zoysia (3), blue grama (5);
  added blue grama + fine fescues (3, CSU), tall fescue (1, 4). References/Grasstypes.jpg = a
  company image, used only as a loose reference, git-ignored, never on the site.
  RegionMap.jsx (homepage section #regions): original SVG (zones clipped to the outline),
  clickable/keyboard regions, info panel, legend, text list, "Validated"/"Coming soon" (striped).
  App: region detected from the field center (turfRegions.js) + "Wrong region? Change it";
  non-3 -> "Not validated for this region yet" notice (Your field card, Results, AI Check).
  Backend regions.py: POST /api/analyze optional `region` -> result.grass_region (label only;
  numbers unchanged, tested); POST /api/ai/ask optional `region` -> Context.grass_region, added
  to every tool result + intro; prompt rule 12. About page + README updated.
  Tests backend/test_regions.py 16/16 (21 cities). Checked in Chrome: map, click/keyboard, 390 px
  (no sideways scroll), app detect Village Greens -> Region 3, change -> Region 7 warning.
  NOT live-tested: a real analysis/Ask with a region (backend tested with fakes).
  MAP REDO (2026-11-25, student: "the map isn't that accurate... copy the picture"): Claude did
  NOT copy the company image; instead (a) real state shapes: U.S. Census via us-atlas 3.0.1
  (devDependencies us-atlas, topojson-client, topojson-simplify, d3-geo; only used by
  frontend/scripts/make_us_map.mjs -> src/usMap.json, Albers projection, AK/HI dropped, state
  lines drawn); (b) region zones REDRAWN to follow the picture's layout (2 wraps west CO/WY;
  6 = band NE NM/S KS/OK/MO/KY/VA/MD/NJ; 7 includes NC; 1 = WA/OR west of Cascades only; CA
  coast = 5); (c) credit right under the map: "Region layout adapted from the 'Grass Types USA'
  map by Simple Lawn Solutions (visual reference only)" + Census/us-atlas + extensions.
  The old hand-drawn outline (us_outline) was removed. Re-run BOTH scripts after changing zones:
  python scripts/make_turf_regions.py .  then  cd frontend; node scripts/make_us_map.mjs
- STAGE 11 PHOTO AI (2026-11-25, student request): PLAN ONLY, nothing built. docs/STAGE_11_PHOTO_AI.md
  (CLIP + logistic regression baseline on CPU, then Colab fine-tune; split BY SITE; Unsure cutoff
  chosen on CV, never on test). photo_data/<6 label folders> local only; git tracks only
  photo_data/README.md + metadata.csv header (.gitignore photo_data/* with ! exceptions).
  REFERENCE PDFs (2026-11-25): reference_articles/ (48 PDFs from the student's dad; git-ignored,
  copyrighted) read with PyMuPDF (installed in backend venv only; NOT in requirements.txt) ->
  docs/disease_references.csv (57 rows, own-words symptoms, permission "not asked") +
  ml_photo/class_descriptions.md (CLIP prompts). Plan folder renamed photo_ai/ -> ml_photo/.
  No images extracted.
  STAGE 11 v1 TRAINED (2026-11-25): ml_photo/check_dataset.py (split BY GROUP = site > recording time
  in file name > source article; fewest-group class picks first; <30/class = warning only, student
  request) -> photo_data/split.csv; ml_photo/train_v1.py (CLIP ViT-B/32 CPU, torch/transformers in
  backend venv but NOT requirements.txt; embeddings cache ml_photo/cache/, model ml_photo/model/ both
  git-ignored). Student asked to put ALL insect-PDF images in insect_damage (59: mostly insect
  close-ups/weeds/cereal crops, named ref_<kind>_NNN.jpg). RESULTS (test, results_v1.md): baseline 41.7%;
  zero-shot 2.9% (predicts fungal for almost all); logreg 90.0% acc / 69.3% balanced, Uncertain 27.4%
  (cutoff 0.75 from train CV), 97.1% on answered. Each class = a different photo source -> likely
  learns the source; wear/dormant 2 test photos each. healthy/drought = robot-camera video frames
  2022-10-18 with no metadata rows; photo_data/grass/ (660) not a class.
  OPEN DECISION: disease/insect labels conflict with the "no diagnosis" rule -> research-only or
  "looks most similar to... not a diagnosis" wording; ask the student before any app step.
- 2026-11-26 (student requests, on `version-2`, then merged into main):
  FIELD LIST = one entry per saved NAME (trimmed, case ignored; same name twice -> newest; unnamed
  saves fall back to same-outline rule) in FieldPicker.distinctFields AND predict.distinct_saved_fields
  (drop-down, My Fields ranking, What-if, Ask). Shared cases backend/field_list_cases.json; tests
  backend/test_field_list.py 10/10 + frontend/scripts/test_field_picker.mjs 7/7 (node); test_predict
  15 updated (same outline under 2 names -> both). AIWeatherCheck button "Check again" -> "Check".
  STAGE 11 ON THE WEBSITE ("Check a photo", AI Check tab panel 3): ml_photo/export_onnx.py -> CLIP
  ViT-B/32 image encoder ONNX, WEIGHT-ONLY int8 (MatMulNBits 8 bit, block 128; dynamic int8 was tried
  first: only 96.8%/94.7% agreement) = backend/photo_model/clip_image_int8.onnx (98.3 MB, committed;
  GitHub limit 100 MB) + photo_classifier_v1.json (logreg 6x512, cutoff 0.75, test results).
  vs original on the 379 test photos (ml_photo/results_onnx.md): same top class 99.7%, same final
  answer incl. Uncertain 98.9% (4 differ); accuracy 90.0% / balanced 69.3% / Uncertain 27.4% /
  answered 96.7% (original 97.1%). The server re-saves photos as lossless PNG (a JPEG re-save changed
  CLIP's answers: cosine 0.88). backend/photo_classifier.py (numpy + onnxruntime only; torch never
  loaded; model loaded on first photo). Memory (Windows, whole backend): idle 154 MB, after a photo
  ~290 MB, peak 320 MB; worst allowed upload ~352 MB (big JPEGs decoded at reduced size with draft;
  PNG/WebP max 4 MP because a 49 MP WebP needed ~1 GB). NOT measured on Render itself.
  POST /api/photo/classify (login; raw image body; jpg/png/webp <= 10 MB; 10/min per user + limits.py
  kind "photo" 50/user/day, 1000 total; never stored) -> % per class (sum exactly 100), top class,
  "Uncertain — inspect in person" below 75%, notes "Not a diagnosis — confirm with an expert." +
  Nov-Mar "Brown grass may be normal winter dormancy.", accuracy facts. PhotoCheck.jsx (upload / take
  photo; sends the original file if within limits, else a 1600 px PNG). requirements.txt +
  onnxruntime==1.32.0. ASK: chat photos are NO LONGER sent to Gemini; main.ask runs the classifier,
  ctx.photo_result -> new tool classify_photo; prompt rule 11 rewritten (approved wording only);
  checks: photo_problems (mention needs "not a diagnosis" + "expert") and SPECIFIC_NAME_RE (no specific
  disease/pest names, always). Chat photos are still shrunk to a 1600 px JPEG in the browser
  (ChatExtras), so chat answers can differ slightly from "Check a photo". Tests
  backend/test_photo_classify.py 31/31; test_assistant 43-45 updated (photo not sent). Checked in
  Chrome (ports 8001/5175, throwaway DB, deleted): upload -> Uncertain + bars + notes + accuracy.
  NOT verified: a real Gemini answer with a photo (Gemini returned 503 "busy" twice), camera button
  on a phone, Render memory/onnxruntime install.
- 2026-11-26 later (student + mentor, on `version-2`): tab "Ask AI" -> "AI Diagnosis" (same id 'ask');
  inside it "Check a photo" panel FIRST, then "Ask SpectralTurf — AI agent" panel (was a card), then a
  disclaimer at the bottom (.ai-disclaimer, PhotoCheck.AI_DISCLAIMER). Photo panel removed from AI
  Check; AI Check titles lost "1."/"2.". photo_classifier.NOT_A_DIAGNOSIS (name kept) = new wording;
  assistant photo check now needs "preliminary" + "expert" (prompt rule 11, required_wording, retry
  text). Other "not a diagnosis" text (weather check, site footer, README) NOT changed.
  test_photo_classify 32/32 (24b: old wording alone blocked). Checked in Chrome (8001/5175, throwaway DB).
  HOMEPAGE/ABOUT/FOOTER (student): target audience named = sports-field managers, park and school
  grounds crews, city parks departments (new homepage "Who it's for" section; "Built for" only, no
  claim they use it); photo AI added (feature card, How it works step 4, trust block with the real
  photo_classifier_v1.json results + limits; About "The photo AI" section, assistant/privacy updated:
  photos not sent to Gemini; CLIP credited). Checked in Chrome desktop + 390 px iframe.
- 2026-11-27 (student, on `version-2`): site tweaks ("Get started" buttons, nav = About only, short
  About page, water-stats section removed, darker selected region, "Plains" label, name "SpectralTurf
  AI" in all user-visible text; code names/storage keys/comments unchanged).
  FIELD IN SEVERAL SHAPES (student: parks have fields with walkways between; excluding every walkway
  was inconvenient): drawing another outline shape now ADDS it to the field (used to replace it;
  "Clear area" starts over; exclusions are kept). frontend/src/fieldShapes.js merges overlapping/
  touching shapes with polygon-clipping 0.15.7 (MIT, exact pin, a runtime dependency); enclosed gaps
  become excluded areas. GeoJSON: 1 shape = Polygon (unchanged), several = MultiPolygon. Backend
  NEW field_shape.py + main.clean_field (used for every FIELD outline: analyze, fields, weather-check,
  what-if, ask; exclusions still clean_polygon): max 20 pieces, each piece = old Polygon rules,
  pieces must not overlap (touching OK). sentinel.geometry_bbox, predict.field_geometry(_multi) +
  centroid, regions.center_of, turfRegions.regionOfPolygon, region.polygonCenter handle MultiPolygon.
  Map buttons in order: draw polygon (+), draw rectangle (+), exclude polygon (-), exclude rectangle
  (-) (SVG icons in App.css, badge bottom right). Tests backend/test_multipart.py 25/25 +
  frontend/scripts/test_field_shapes.mjs 8/8 (writes backend/field_shape_cases.json: 300 random
  merged fields, all accepted by the backend). REAL API (2026-08-05): grass_A 40 px NDVI 0.628 +
  grass_B 30 px 0.754 -> as one 2-piece field 70 px (130 in box; gap not counted), mean 0.682 =
  weighted average; AI weather check on the 2-piece field OK (Statistical API). Checked in Chrome
  (8001/5175, throwaway DB deleted): 2 rectangles -> 2 pieces, overlapping rectangle merged, exclude,
  Analyze (image only inside pieces), Save -> 1 field (MultiPolygon), Edit -> overlap merged on
  Save shape, Clear, Show on map restores pieces, AI Weather Check on saved 2-piece field, polygon
  tool adds a 3rd piece. NOT tested: a real phone; Ask with real Gemini on a multi-piece field.
- 2026-11-27 later (student, on `version-2`): top nav = How it works, Features, About, Sources.
  NEW pages HowItWorksPage.jsx (/how-it-works: the 4 steps from the homepage + methodology moved from
  About: satellite data, inspection flag, weather AI, photo AI, assistant) and SourcesPage.jsx
  (/sources: data, science refs Rouse 1974 / Gao 1996 / Tucker 1979, region sources from
  turfRegions.json, AI models, links to results files on GitHub main, software). "Features" =
  link to the homepage section #features (was #ai; scrolls also when opened from another page).
  Homepage: steps section + "Built on open data" strip removed. About = project, regions (sources
  -> Sources page), limitations, privacy, GitHub. Footer Explore links updated. Checked in Chrome
  (port 5175, no backend): nav, Features scroll from home and from /sources, pages, 390 px menu.
- 2026-11-27 UI round (student, on `version-2`): LOGO = the student's own References/logo.jpg, cut to
  a circle with a transparent outside -> frontend/public/logo.png (favicon too; Icons.Logo is now an
  <img>; public/logo.svg removed). Nav order How It Works, Features, Sources, About. TITLE CASE for all
  headings, tabs, buttons, card/panel titles, nav (site + app); feature names capitalized in prose
  (Photo AI, Weather AI, What-If Simulator). App panel titles now "What-If Simulator", "Photo AI Check",
  "Ask SpectralTurf AI — Agent". Top right shows only the username (tooltip "Logged in as ...").
  Homepage: eyebrow "For Turf Teams · Satellite + AI Analysis"; h1 "Find Turf Damage Early With
  Satellite, Weather and Photo AI"; lead says the AI is tested on local Denver-area fields (TRUE for
  the Weather AI only; the Photo AI test photos are mostly public datasets/articles) and ends "to
  locate damage"; "Validated in the Denver Area" (no "validated in Colorado" anywhere); audience title
  "Built for Teams Who Look After Large, Continuous Turf (2+ Acres)"; regions lead mentions climates
  and environments; Features section = 12 cards in the order you use the app. How It Works steps:
  step 1 no "in Colorado", step 3 "the grounds crew", step 4 "preliminary analysis".
- 2026-11-29 (student, on `version-2`): nav order Features, How It Works, Sources, About; homepage h1
  "Find Turf Damage Early, Learn Its Likely Cause and Fix It Sooner"; lead mentions the Photo AI
  showing the most likely cause and exploring with the AI agent; AI Weather Check card "avoids cloudy
  days"; What-If card describes the sliders + month limit; region-3 note reworded (validated only
  after an honest test); About/Sources "my own approximation"; How It Works step 5 "Ask the AI Agent
  and Explore" (.steps-5 grid: 3 + 2 cards). Checked in Chrome (5175, no backend).
- 2026-12-06 VERSION 2.0, PART A (student, NEW local branch `v3` from version-2 94ecafa; not pushed,
  not merged): rebrand to TurfSage SI (see the top of this file + docs/STATUS.md). Rename done by
  replacing the visible text "SpectralTurf AI" (code names untouched); assistant SYSTEM_PROMPT says
  'You are "TurfSage SI"'. theme.css keeps the old variable names (--forest etc.) pointing at the new
  palette. frontend/scripts/check_contrast.mjs (WCAG AA on 20 pairs, all pass). Homepage section
  "What's New in Version 2.0" (WHATS_NEW in HomePage.jsx: only list what is built). Checked in Chrome
  (5175, no backend): homepage, footer, app top bar.
- 2026-12-06 VERSION 2.0, PART B = STAGE 12 PREDICTION RANGES (branch `v3`; docs/STAGE_12_RANGES.md).
  Split conformal. ml/ranges.py (math), ml/calibrate_ranges.py (RUN ONCE; does not retrain; adds
  "range_80" to ml/model/ndvi_model_v3.joblib; writes ml/results_ranges.md). 22 fields split BY FIELD,
  seed 2026: 12 calibration (21,123 rows) / 10 test (17,219). Band = 80th pct of |error| of unseen-field
  predictions on calibration fields = 0.0927. TEST: 2025 (model 2019-2023) 82.5% (2,576 rows); unseen
  fields 81.4%; per test field 69.2%-93.3% (4 of 10 below 75%); by days ahead 84.7 / 81.2 / 79.2%.
  NOT tuned on test. predict.py: likely_range + range_info -> check.expected_range,
  risk_next_week.predicted_range, cloudy_estimate.estimated_range, expected_series[].expected_range,
  what_if predicted_range, range_info.sentence (built from the stored coverage). No range_80 in the
  file -> no range. assistant.check_facts returns the ranges + likely_range_meaning; prompt rule 13;
  the number check needed no change (range numbers are in the tool result; tests prove invented ones
  are still blocked). Frontend rangeText.js (likelyText, bandPoints) in AIWeatherCheck (text, shaded
  chart band .ai-chart .band, "How sure is the AI?" note), MyFields, WhatIf. Tests
  backend/test_ranges.py 28/28, frontend/scripts/test_range_text.mjs 10/10. RE-RUN calibrate_ranges.py
  after train_v3.py (training drops range_80).
- 2026-12-06 VERSION 2.0, PART C = SAFETY & PRIVACY (branch `v3`). NEW backend/privacy.py (accounts.py
  unchanged): export_data (own rows only; never password hash/salt/tokens), delete_account (password
  again via accounts.hash_password; one transaction: saved_analyses, sessions, users; then removes the
  user's usage counters in usage_limits.db if that file exists). main.py (appended at the end):
  GET /api/account/export (JSON, Content-Disposition attachment turfsage-si-my-data.json) and
  POST /api/account/delete {password} -> 200 / 403 "Wrong password. Your account was NOT deleted." /
  429 when locked (with limits on, wrong passwords here count toward the login lockout). Frontend
  PrivacyControls.jsx in the account menu (Download My Data; Delete My Account = password + tick box +
  "This can't be undone" + Delete Forever), api.js downloadMyData / deleteAccount, a notice after
  deletion. PhotoCheck: "Your photo is checked and then discarded — it is never saved." About page
  section "Safety & Privacy" (stored / never stored / sent to Gemini / limits / AI checks / controls).
  THE APP STORES A USERNAME, NOT AN EMAIL (the student's brief said "email"; the page says the truth).
  Tests backend/test_privacy.py 33/33 (throwaway DBs; real photo model; write-watcher + file listings
  + database bytes prove a photo writes nothing).
- Still to do: Stage 10 Step 11 (README update, slides, demo video); student approval of
  `version-2`; push of the renamed branch (ask first); real-phone test.
- All tests passed on 2026-11-25 (version-2): test_indices, test_accounts 16, test_predict 58,
  test_assistant 48, test_limits 23, test_ask_focus 15 + test_analyze_save 4 + test_save_field 8 (version-2 only),
  ml get_fields 20,
  ndvi_history 11, weather 6, dataset_and_model 15, dataset_v3 13; frontend builds.

## How to run all tests
```
cd backend
python test_indices.py; python test_accounts.py; python test_predict.py
python test_assistant.py; python test_limits.py
python test_ask_focus.py; python test_analyze_save.py; python test_save_field.py   # version-2 only
python test_ai_login.py; python test_regions.py   # version-2 only
python test_field_list.py; python test_photo_classify.py   # added 2026-11-26
python test_multipart.py   # added 2026-11-27 (run node scripts/test_field_shapes.mjs first if fieldShapes.js changed)
python test_ranges.py; python test_privacy.py   # added 2026-12-06 (Version 2.0, branch v3)
cd ..
python ml/test_get_fields.py; python ml/test_get_ndvi_history.py; python ml/test_get_weather.py
python ml/test_dataset_and_model.py; python ml/test_dataset_v3.py
cd frontend; node scripts/test_field_picker.mjs; node scripts/test_field_shapes.mjs; npm.cmd run build
node scripts/test_range_text.mjs; node scripts/check_contrast.mjs   # Version 2.0 (branch v3)
```
(Git Bash: set PYTHONIOENCODING=utf-8 first, or printing can crash on this PC's GBK encoding.)

## Working rules the student set (still apply)
- ADD-ON ONLY (Stage 10 section below): never rename/rewrite/move/delete existing functions,
  endpoints, components or tests; new code in new files; accounts stay unchanged (read only).
- Commit before and after each step; run all tests; tell the student what changed, the exact
  test command, what success looks like, and what is still unverified.
- Never open, print or commit `backend/.env`. Scratch scripts load it with `load_dotenv('.env')`.
- Ask before pushing to GitHub, merging, deploying, or anything outward-facing.
- Never invent numbers, statistics, testimonials or results; cite sources.

Full original requirements: `docs/PROJECT_SPEC.md` — read it before starting new stages.

## What the app does
User searches a place in Colorado → draws a polygon around sports-field turf → backend
fetches real Sentinel-2 L2A data → computes NDVI and NDMI → shows results, observation
date, data quality, and limitations. It prioritizes areas that "may warrant inspection".
It must NOT claim to diagnose disease, prove drought, prescribe watering, or control irrigation.
PHOTO RULE (approved by the student 2026-11-26, exact wording): the app may show which photo category a picture "looks most like," as long as it says it is not a diagnosis and to confirm with an expert.
PHOTO RULE WORDING CHANGED (2026-11-26, student + mentor): the tab is named "AI Diagnosis"; the photo
disclaimer is now "Preliminary AI result — it can be wrong. Confirm with a turf expert before treating."
(Claude pointed out the name clashes with "not a diagnosis"; the mentor chose to keep the name.)

## Non-negotiable rules
- Never fabricate imagery, dates, index values, or weather. On failure, show an honest
  error or "Insufficient evidence" — never hardcoded/fallback numbers.
- Secrets (CDSE client ID/secret) live only in `backend/.env`; never in frontend, logs, or git.
- NDMI uses 20 m bands (B8A, B11) — never imply 10 m detail. Resampling adds no detail.
- Thresholds (e.g. MIN_VALID_PIXELS = 20) are project choices, not published standards; say so.
- Work in small stages. For each: list files, give complete code, explain simply,
  give exact commands, say what success looks like, and list what is still unverified.

## Environment
- Windows, PowerShell. Project at `D:\Lavi\SpectralTurf`.
- Backend venv: `backend\venv`. Each new terminal needs:
  `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` then `venv\Scripts\activate`
- Run server: `cd backend` → `uvicorn main:app --reload` → http://localhost:8000/docs
- Test area: **Village Greens** sports complex (Greenwood Village, CO area).
- `backend/.env` holds CDSE_CLIENT_ID, CDSE_CLIENT_SECRET, GEMINI_API_KEY (optional GEMINI_MODEL).
  `python check_keys.py` (in backend) checks them without printing them.
- If the backend isn't running, the Vite proxy makes every request show "HTTP 500".
- If the student's own servers are running (8000/5173), test on other ports: backend
  `--port 8001` with FRONTEND_ORIGINS + DATABASE_PATH (throwaway), and
  `VITE_API_URL=http://localhost:8001 npx.cmd vite --port 5175` -> http://[::1]:5175.
- Browser testing (Claude in Chrome): the student's Chrome is logged in to a local account at
  localhost:5173. To test as a visitor without touching their account/history, use
  http://[::1]:5173 (separate browser storage; 127.0.0.1 does not reach the Vite dev server).
  The Chrome window can't be resized; test phone layouts in a 390 px iframe instead.

## Architecture
- `backend/` — Python FastAPI
  - `sentinel.py` — CDSE auth (cached OAuth token), Catalog search, Process API calls.
    Token URL: identity.dataspace.copernicus.eu/.../CDSE/protocol/openid-connect/token
    Process: https://sh.dataspace.copernicus.eu/process/v1
    Catalog: https://sh.dataspace.copernicus.eu/catalog/v1/search
    Output size is computed for 10 m pixels from the bbox (cos(latitude) correction), max 500 px/side.
  - `indices.py` — pure numpy math: NDVI, NDMI, SCL cloud/shadow masking, stats,
    insufficient-evidence rule. No network. Tested by `test_indices.py`.
  - Later files: `render.py` (map pictures), `accounts.py` (Stage 9), `predict.py` (Stage 10 AI
    checks), `assistant.py` (Ask SpectralTurf, Gemini), `limits.py` (public-site limits),
    `check_keys.py`. Full endpoint list: docstring at the top of `main.py`.
  - `main.py` — endpoints (original ones below; see the main.py docstring for all):
    - `GET /api/health`
    - `POST /api/analyze` {geometry (GeoJSON Polygon), start, end, max_cloud} → same JSON stats,
      for the drawn polygon only. Used by the website.
    - `GET /api/test/truecolor?west&south&east&north&start&end&max_cloud` → PNG (2.5x display gain only)
    - `GET /api/test/indices?...` → picks least-cloudy scene via Catalog (real date),
      fetches raw FLOAT32 TIFF of B04,B08,B8A,B11,SCL,dataMask for that day, returns JSON stats
- `frontend/` — Vite + React 18 + Leaflet + leaflet-draw. Run: `cd frontend` → `npm.cmd run dev`
  → http://localhost:5173 (use `npm.cmd`, or set the execution policy, since `npm` is a blocked .ps1).
  Files (main): App.jsx, MapView.jsx, SearchBox.jsx, polygonCheck.js, api.js, Results.jsx,
  leafletSetup.js, AccountPanel.jsx, AIWeatherCheck.jsx, MyFields.jsx, WhatIf.jsx,
  AskSpectralTurf.jsx, ChatExtras.jsx, Panel.jsx, App.css.
  Extra on `ui-redesign`: router.jsx, Site.jsx, HomePage.jsx, AboutPage.jsx, SiteChrome.jsx,
  AppChrome.jsx, Icons.jsx, previewFacts.json, theme.css, site.css, appshell.css, public/logo.svg,
  public/preview/*.png.
- `ml/` — Stage 10 data, training and evaluation (see Stage 10 below).

## Science decisions already made
- NDVI = (B08−B04)/(B08+B04); NDMI = (B8A−B11)/(B8A+B11); |denominator| < 1e-6 → NaN.
- Rejected SCL classes: 0 no data, 1 saturated, 2 dark/shadow, 3 cloud shadow,
  8/9 cloud, 10 cirrus, 11 snow. Kept: 4 veg, 5 non-veg, 6 water, 7 unclassified.
- Upsampling NEAREST (keeps honest pixels; SCL codes must never be blended).
- Catalog eo:cloud_cover is tile-level, so per-pixel SCL masking is still required.
- Brightness gain is display-only; index math always uses raw reflectance.

## Progress (stages from the spec)
- [x] Stage 1 — Diagnosed Request Builder issue; true color at 10 m verified at Village Greens.
- [x] Stage 2 — Backend fetches true color itself. **Verified by student** (image matched Request Builder).
- [x] Stage 3 — Verified against the real API on 2026-10-12 (scene 2026-08-05, 0% tile cloud).
      **Student reproduced the grass and parking numbers.** Unit tests pass (7/7). Results:
      grass_A `-104.8790,39.6337,-104.8784,39.6344` NDVI 0.628 / NDMI 0.134 (40 px);
      grass_B `-104.8790,39.6355,-104.8784,39.6360` NDVI 0.754 / NDMI 0.239 (30 px);
      parking `-104.8848,39.6247,-104.8837,39.6258` NDVI 0.096 / NDMI -0.033 (108 px);
      9-px box → insufficient_evidence. Reflectance 0.06–0.46 (units correct); TIFF parsed fine.
      Village Greens Park confirmed by student: ~39.635, -104.880 is the middle of its west
      (left) side; ball fields with dirt infields extend east. NOTE: the Stage 2 default box (-104.90,39.61,-104.89,39.62) is the I-25
      corridor, NOT the field.
- [x] Stage 4 — Code written 2026-10-12 in `frontend/` (Vite + React 18, plain Leaflet + leaflet-draw,
      no react-leaflet). Files: MapView.jsx (map, draw/edit/delete), SearchBox.jsx (Nominatim, bounded
      to Colorado, submit-only, 1 req/s), polygonCheck.js (2,000 m² min, 5 km max side — mirror backend),
      leafletSetup.js (sets window.L for leaflet-draw). Basemaps: Esri World Imagery (drawing only) + OSM.
      showArea:false avoids leaflet-draw "type is not defined" bug. Node 24.20 installed via winget.
      Vite upgraded 5→7.3 (+ plugin-react 5) to clear npm audit dev-server advisories; audit clean.
      Run: `cd frontend` → `npm install` → `npm run dev` → http://localhost:5173
      Tested by Claude in Chrome: page loads at Colorado; search finds "Village Greens North Park"
      (Nominatim's name for the open space N of the ball fields) and zooms; polygon draw → 40,582 m²
      (cross-checked 40,569 from GeoJSON); tiny shape → "too small"; redraw replaces; Clear works;
      rectangle works. Leaflet.draw ignores clicks <~0.5 s apart (automation only; humans fine).
      Student verified by hand: draw, rectangle, edit, delete, crossing-edges block all work.
      UX change (student request): Leaflet.draw's edit/trash toolbar removed. Sidebar now has
      "Edit shape" → "Save shape" (uses layer.editing.enable/disable) + "Clear area". Starting a new
      drawing ends editing. Corner-crossing during edit isn't blocked live, but checkPolygon flags it
      after Save. Claude tested Edit/Save toggle in Chrome; corner-drag + area update awaits student.
      Unverified: Esri tile terms for public deploy. Student verified all map features by hand.
- [x] Stage 5 — Done 2026-10-12; student verified 2026-10-13 (grass high; a parking lot with
      trees/cars gave mean NDVI ~0.3 — mixed pixels, good limitations example). `POST /api/analyze` {geometry, start, end,
      max_cloud}; `clean_polygon()` validates (400s); `run_analysis()` shared with /api/test/indices
      (box → polygon). fetch_bands uses `input.bounds.geometry`; outside-polygon pixels come back
      dataMask=0 (VERIFIED: triangle half of a 476-px rect → 259 px inside). valid_fraction now
      = valid / inside-area pixels. CORS: FRONTEND_ORIGINS env, default localhost/127.0.0.1:5173
      (other origins rejected). Frontend: api.js (VITE_API_URL, default :8000), Results.jsx (basic;
      hides means when insufficient_evidence), App: date inputs (default 2026-06-01..08-31), Analyze
      with loading; results cleared when polygon changes; stale responses ignored (request counter).
      Tests: 8/8 unit; grass_B via POST = 0.754/0.239 (matches Stage 3); in Chrome: North Park
      meadow NDVI 0.164 (dry open space), reservoir NDVI −0.691; backend-down message works.
- [x] Stage 6 — Done 2026-10-13; student verified (ball fields map, NDMI/true color, 08-13 cloudy case). New `backend/render.py` (Pillow) colors the
      SAME pixel arrays used for stats → PNG data URLs in `images` {ndvi, ndmi, true_color}; outside
      polygon transparent, rejected = gray; fixed display color scales sent as `color_scales` (legend
      uses them). Bands evalscript now 8 bands (B02,B03 added for true color). `quality_warnings()` in
      indices.py (project-choice levels: <80% clear, tile >10% cloud, <20 NDMI 20 m measurements;
      all-rejected → "no usable data"). Frontend: imageOverlay in pane 'analysis' (z 350, under
      outline) with `image-rendering: pixelated`; layer radio NDVI/NDMI/True color/None; Results.jsx
      has legend, stats, meaning, data quality, limitations, raw JSON (images stripped). Decision: backend
      keeps stats when insufficient_evidence; UI hides them. Tests 11/11.
      Verified: picture orientation (diamonds at known coords; NDVI turf green, infields brown);
      overlay aligned with basemap in Chrome (Fiddler's Green lawn arc); real CLOUDY case: 2026-08-13,
      09-07, 08-08 fully clouded field → all rejected, insufficient_evidence, all-gray map;
      08-15 (52% tile) field clear, NDVI 0.454 vs 0.432 on 08-05.
- [~] Stage 7 — Done 2026-10-13, awaiting student run. Within-field rule (no history): in indices.py
      `interior_mask` (skip outer pixel ring), `inspection_masks` (shared by stats + picture),
      `inspection_indicator` → `inspection` {status may_warrant_inspection | no_area_stands_out |
      insufficient_evidence, headline, reason, rule, median, cutoff, low_pixels/fraction/area}.
      Project choices: LOW_NDVI_MARGIN 0.20 below field median (healthy turf std measured 0.05–0.08
      on 2026-08-05 → ~3x), flag if ≥5% AND ≥5 px. NDVI only (10 m). render.py `inspection` image:
      pink low, faint white checked, gray rejected. Frontend: InspectionCard at top of Results
      (preliminary label, "How this rule works", "What to check when you visit" checklist → CSU
      Extension; observations only, no diagnosis/watering advice), Inspection map layer + legend.
      Tests 16/16. Real data: turf-only box → no area stands out (median 0.687); same box reaching
      road edge → flagged bottom rows; ball fields incl. diamonds → pink exactly on 4 infields
      (15%, NDVI 0.26 vs 0.69); dry meadow → no area stands out (whole-field-low limitation).
      Student asked "which stage tells people what to do": answer = none by design (spec forbids);
      app says where to look; checklist suggests what to observe.
- [~] Stage 8 — 2026-10-13. Stage 7 follow-up: student chose ONLY a "Your next step" line on the
      inspection card (NEXT_STEP in Results.jsx); declined the "if you find X → do Y" table.
      Field tests done (all summer 2026, real API): Village Greens turf 0.70; DSG Park Commerce City
      0.84 / 0.75 (2026-08-20); Memorial Park Colorado Springs 0.88 / 0.90; Cherry Creek HS stadium
      0.17 = ARTIFICIAL TURF (green in true color, low NDVI) → added WARN_BELOW_MEDIAN_NDVI = 0.3
      warning. No false inspection flags on real turf (0–2% low). Cloudy case done in Stage 6.
      Tests 17/17. README.md written at root (install, env vars, run, science, project-choice table,
      limitations, test results, code map, data sources). Root .gitignore added (.env safety net).
      Weather skipped (optional). Deploy NOT done: needs student's GitHub + hosting accounts.
      EXCLUDE TOOL (student found infields flagged as false alarm): user draws exclusion shapes
      (sidebar "Exclude a rectangle/polygon" → MapView excludeRequest → L.Draw.Rectangle/Polygon with
      EXCLUDE_STYLE tagged `exclusion: true`). POST /api/analyze `exclude: [Polygon]` (max 30,
      clean_polygon each). Backend: indices.excluded_pixel_mask (pixel-center ray casting on the
      CRS84 output grid) → apply_exclusions sets dataMask=0; response `excluded` {areas, pixels}.
      Edge ring around excluded areas is skipped by the inspection rule automatically. New outline
      clears exclusions. Rejected auto-excluding dirt: dead grass looks the same. Tests 19/19.
      Real: ball fields 16% low → with 4 infields excluded 3.7% → "No area stands out"; browser
      verified (175 px excluded, 4%). Student will do the demo video later; wants GitHub steps.
      Git was NOT installed (2026-10-13).
      FOLLOW-UP: student said exclusions "just remove the first shape" — they used the map's
      outline tools. Added ✂▭/✂⬠ exclude buttons ON THE MAP (custom leaflet-bar control under the
      draw toolbar; works only once an outline exists) + L.drawLocal hover titles "Draw turf
      outline… (replaces the current outline)". Found + fixed real bug: polygon clicks INSIDE an
      existing shape were swallowed (0 vertices) → SHAPE_STYLE/EXCLUDE_STYLE `interactive: false`.
      Verified in Chrome: ✂ polygon + ✂ rectangle inside outline → 2 exclusions kept; new outline
      clears exclusions; Edit/Save still works with exclusions kept.
      HEALTHY-TURF BASELINE (2026-10-14, student request: "it always says 0%... comparing to itself"):
      within-field rule could never flag an evenly dry field, or a mostly-dry field with green spots
      (median is dry). Added absolute check in indices.py: pixel below baseline if NDVI < 0.5 OR
      NDMI < 0.0 (BASELINE_NDVI/NDMI, project choices from real data: healthy turf p5 NDVI 0.57-0.86,
      NDMI 0.10-0.28 at 6 fields; dry meadow 0.18/-0.14). >=50% below (WHOLE_FIELD_FRACTION) →
      scope "whole_field", headline "Most of this field may warrant inspection"; else either check
      >=5% & >=5 px → scope "some_areas". inspection.baseline {...} added. Map: orange = below
      baseline, pink on top. Season warning outside May-Oct (BASELINE_MONTHS; April turf 0.53 →
      33% below). Frontend NEXT_STEP keyed by scope. Tests 25/25. Real API: healthy fields unchanged
      (No area stands out); meadow → whole field; meadow+turf → 77%, turf stays unflagged.
      Awaiting student hand-test.
      GATES NORTH / COLOR CHECK (2026-10-14): student saw obvious yellow spots at Gates North
      (Aurora, turf W of 6743 S Chambers Way, ~-104.8146,39.5913,-104.8121,39.5931) that passed.
      Found: Esri photo dated 2025-06-01 (Esri identify service); Sentinel same day NDVI 0.78-0.82
      (healthy); 39-date averaging found no persistent low spots in turf (first "signal" was a path).
      Sentinel true color DID show the pale east side: NGRDI east 0.14 vs west 0.27. Added check 1
      "color": NGRDI=(B03-B04)/(B03+B04) (Tucker 1979), compute_ngrdi; YELLOW_NGRDI = 0.15 —
      STUDENT CHOSE this strict line ("only deep green is good") after seeing a cutoff table
      (0/0.05/0.10/0.15). Effects: Memorial 1-5% (NW = 5.4% → "Some areas"), DSG south 20%,
      Gates 36% (2025, yellow on east side matching photo) / 52% (2026), DSG east 64%, VG 96%
      → many growing fields now flagged by color; NDVI checks still pass for them. Whole-field =
      ≥50% fail color OR baseline. Map yellow (under orange, under pink). analyze_bands(b03=None)
      optional; response adds `ngrdi` stats and inspection.color {...}. Tests 29/29.
      STUDENT VERIFIED 2026-10-14: at first thought yellow was "on the greener parts" — they were
      comparing the 2026-08-05 analysis with the 2025-06-01 Esri photo (pattern had moved). With
      dates set to 2025-06-01..2025-06-01 it matched: "everything works as normal now".
      Idea offered, not built: show the Esri photo date next to the satellite date.
- [~] Stage 9 — ACCOUNTS + SAVED HISTORY (2026-10-31, student request; after the CAC deadline).
      Optional; visitors can still analyze. `backend/accounts.py`: SQLite (stdlib) file
      `backend/spectralturf.db` (git-ignored, *.db). Username + password only (no email: least
      personal data for minors; no password reset). Passwords: hashlib.scrypt (n=2^14,r=8,p=1) +
      16-byte salt, hmac.compare_digest; same error for unknown user / wrong password. Sessions:
      secrets.token_urlsafe(32), only SHA-256 stored, 30 days, logout deletes. Project choices:
      username 3-30 [A-Za-z0-9_], password 8-200 chars, max 500 saved per user.
      main.py: /api/auth/signup|login|logout (POST), /api/auth/me, /api/history (GET),
      /api/history/{id} (DELETE); Authorization: Bearer; CORS adds DELETE + Authorization.
      /api/analyze saves a SUMMARY server-side when logged in (numbers from the backend's own
      result, never from the browser; images not stored), optional `name`; returns saved_id
      (or save_error, analysis still shown). Frontend: api.js token in localStorage;
      AccountPanel.jsx (login/signup form, history list: Show on map / Delete); App "Your account"
      section + "Field name" input; MapView `loadRequest` redraws saved outline + exclusions.
      Tests: test_accounts.py 16/16; test_indices 29/29. Claude verified via API + Chrome:
      signup, stays logged in after reload, analyze saves (Gates 2025-06-01 NDVI 0.819 / NDMI
      0.332, "Some areas"), Show on map redraws outline, re-analyze adds entry, delete, logout.
      Test DB deleted afterwards. NOT for public deploy as-is: no login rate limit, no HTTPS
      locally, localStorage token. Awaiting student hand-test.

- SHARE LINK (2026-10-31): student wants "a website" for a few people, NOT public/hosted.
      Chose Cloudflare quick tunnel from own PC. api.js API_URL default '' (same origin);
      vite.config.js proxies /api -> localhost:8000 (dev + preview); preview port 4173,
      allowedHosts ['.trycloudflare.com'] (others 403). `npm.cmd run share` = build + preview.
      Verified locally: page 200, /api/health + login 401 through 4173, unknown Host 403.
      cloudflared NOT installed or tested yet (student runs winget). README "Sharing a link".
      PHONE ON WI-FI: `npm.cmd run phone` = `vite --host`. Verified page 200 at the PC's Wi-Fi
      IP (10.0.0.118 on 2026-10-31); backend :8000 not reachable from Wi-Fi (good). Wi-Fi profile
      was Public + no Node firewall rule → student must set Private / allow Node. Phone untested.

## Stage 10 — AI weather-aware turf prediction (plan: `docs/STAGE_10_AI_PREDICTION.md`, WAICY, due Nov 29, 2026)
Work ONE step at a time unless the student says otherwise. Before each step: git commit.
After each step: run existing + new tests, confirm the original app still works, commit, then
tell the student what changed, the exact test command, and what success looks like.
(A photo-AI "Stage 9" was built and then fully removed on 2026-11-01 at the student's request.)

ADD-ON ONLY — do not replace anything:
- Everything SpectralTurf already does must keep working exactly the same: place search,
  drawing, Exclude tool, NDVI/NDMI analysis, the 0.20 / 5% inspection flag, map layers,
  data-quality panel, and all existing tests.
- All new code goes in **new files** (`ml/`, `backend/predict.py`, a new React component).
- Existing files may only be changed to **add** things: register the new endpoint in `main.py`,
  and add the "AI Weather Check" panel **below** the current results. Never rename, rewrite,
  move, or delete an existing function, endpoint, component, or test.
- The existing analysis must still run and show results even if the AI part fails or is
  off-season; the AI panel just shows its own message.
- The optional accounts system (login, sessions, saved history, `spectralturf.db`, and
  `test_accounts.py`) must keep working unchanged. New features may only READ saved fields.
- Tests to run after every step: all of them (see "How to run all tests" at the top).
- If a step seems to require changing existing behavior, stop and ask the student first.

Non-negotiable rules for this stage:
- Every number shown to users or in slides must come from real data and `evaluate.py` output.
  Never invent accuracy or example results.
- Test the model on a **year it never saw** (time split), and separately on **fields it never
  saw** (group split). Report both honestly, even if results are weak.
- The model's output is a **prioritization signal**, not a diagnosis or watering instruction.
- Growing season only (April–October). Outside it, show "Off-season — grass may be dormant."
- Respect API limits: cache all downloaded data to disk, never re-download what's cached,
  and stop and report if the Copernicus processing quota is getting low.
- Weather data credit: "Weather data by Open-Meteo.com". Field outlines: "© OpenStreetMap contributors".

Steps (details in the plan doc):
  1 field outlines (OSM Overpass) · 2 NDVI history per field (CDSE Statistical API, Apr–Oct
  2019–2025, ≥80% clear) · 3 weather history (Open-Meteo, daily rain / max temp / ET0) ·
  4 training dataset (features only from BEFORE each date) · 5 train + evaluate
  (HistGradientBoostingRegressor; time split train 2019–23 / val 2024 / test 2025, plus ~20%
  fields held out; MAE vs "same as last time" and "seasonal average"; results → ml/results.md) ·
  6 POST /api/ai/weather-check (backend/predict.py) · 7 "AI Weather Check" panel below results ·
  8 "My Fields" ranking from the user's saved fields (READ ONLY from accounts; own fields only) ·
  9 "What if?" sliders, POST /api/ai/what-if ("Scenario estimate, not a forecast"; only values
  inside the training range) · 10 "Ask SpectralTurf" assistant, POST /api/ai/ask (LLM key ONLY
  in backend/.env; tools = list_my_fields, get_saved_analysis, weather_check, rank_my_fields,
  what_if; answers only from tool results, mention image date + data quality, never prescribe
  watering or diagnose, own data only, rate limits) · 11 README, slides, demo.
  (Steps 8–10 were later built with the student's go-ahead; only Step 11 remains.)

Progress:
- [x] Step 1 — Field outlines (2026-11-01). STUDENT DECISION: AI must work on ANY grass field,
      incl. parks → mix 10 "sports" / 5 "baseball" / 10 "park" (FIELDS_PER_KIND). ml/get_fields.py:
      2 Overpass queries cached in ml/data/cache/ (git-ignored): pitches (4,494) and landuse=grass
      inside leisure=park (628; map_to_area returns far-away parks → centroid must be in Denver box
      39.55,-105.15,39.95,-104.70). Rules (project choices): closed; drop non-grass surface tags,
      never-grass sports, golf/shooting/model airfield; 8,000–100,000 m²; average width
      (2·area/perimeter) >= 30 m (drops greenway strips); >= 1 km apart (300 m let 3 fields of one
      complex in); seed 2026; VISUAL_REVIEW_EXCLUDE (9 ids with reasons, from Esri photo check).
      Retries with 30/90 s backoff (Overpass returned 502 "at capacity" once).
      Overpass was blocked by Cloudflare WARP on this PC; student turned WARP off for downloads.
      Output ml/data/fields.geojson (25). Visual check: #1–#3 (sports) may be artificial turf —
      left for Step 2's rule. tests ml/test_get_fields.py 20/20.
- [x] Step 2 — ml/get_ndvi_history.py: CDSE Statistical API https://sh.dataspace.copernicus.eu/api/v1/statistics
      (P1D, resx/resy = 10 m in degrees, NDVI NaN for SCL-rejected px, "clear" output = clear
      fraction). VERIFIED: grass_B 2026-08-05 = 0.754 (same as Stage 3). PU from header
      x-processingunits-spent: 12.1 PU per field (7 seasons), 302.5 total; PU_BUDGET_PER_RUN 1000.
      Cache ml/data/cache/stats/. 405–442 usable dates/field (>= 80% clear). All 25 kept by
      p90 >= 0.3 rule. FLAGGED (kept, per rule): sports #1 osm_way_1288554499, #2 osm_way_544154803,
      #3 osm_way_337232615 = flat seasonal NDVI 0.3–0.5, likely artificial turf (edge pixels mix
      in grass so p90 > 0.3); park #19 osm_way_1256470760 jumped 0.10→0.62 in 2024 (renovation?).
      Haze can pass SCL (e.g. a 0.578 day among ~0.8s) — a noise source.
- [x] Step 3 — ml/get_weather.py: Open-Meteo archive, 2,557 days/field, 0 missing, 17 grid points.
- [x] Step 4 — ml/build_dataset.py → ml/data/dataset.csv: 10,443 rows, 25 fields; features only
      from before the image day; MAX_GAP_DAYS 45; field kind NOT a feature.
- [x] Step 5 — ml/train.py + ml/evaluate.py → ml/results.md, feature_importance.png,
      ml/model/ndvi_model.joblib. v1 (results_v1.md) did NOT beat "same as last time" (field size
      was #2 input = field fingerprint). v2 (made AFTER seeing v1 test → slightly optimistic):
      ChangeModel = prev NDVI + HistGBR-predicted change, no area_m2. Settings chosen on 2024
      (lr 0.1, 100 iters, depth 3; val MAE 0.0578). Cutoff 2 x 0.0578 = 0.1156 (6.4% of 2024 dates).
      RESULTS (bootstrap over fields, 1000x): 2025 model 0.0507 vs last 0.0513 → NO CLEAR
      DIFFERENCE; unseen fields 0.0542 vs 0.0542 → NO CLEAR DIFFERENCE; unseen fields with prev
      image 8+ days old (662 rows) → model reliably 13% better (0.0088, 95% +0.0019..+0.0145);
      2025 8+ days (102 rows) +4%, inconclusive. Weather inputs have tiny importance (fields are
      watered). STOPPED after Step 5 to let the student decide how to proceed (2026-11-01).
- [x] Steps 6–7 — built 2026-11-07 (student chose this when asking for the cloudy-day estimate).
      POST /api/ai/weather-check {geometry, exclude, as_of} (no login; same validation as analyze)
      -> predict.weather_check + new keys: cloudy_estimate, recent_images, expected_series,
      risk_next_week.normal_next_7_days (Denver 2019-2024 normal). No "top_factors": weather inputs
      have tiny importance, so naming causes would overclaim. Frontend AIWeatherCheck.jsx BELOW
      <Results> (runs once after each analysis, as of min(end date, today); "Check as of" + "Check
      again"); SVG chart: clear-image dots, dashed AI-expected line, hollow estimate ± error.
      CLOUDY-DAY ESTIMATE: newest clear image >= 7 days (CLOUDY_DAYS) before as_of -> v3 model NDVI
      for as_of, "AI estimate, not a measurement", last clear date, ± typical error (0.06). Also
      added beside the insufficient-evidence result (message text unchanged). >20 days -> no number.
      v3 only. Real check, Village Greens 2026 (3.1 PU): May 1 est 0.398 vs next clear (May 2) 0.456;
      May 29 est 0.605 vs May 30 0.682 (off by 0.077, more than ±0.06 -> UI says ± is an AVERAGE
      error). Tests 46-58 (58/58). Panel NOT yet clicked through in a browser.
- [x] Step 8 — My Fields ranking (2026-11-02, student asked for Steps 8+9). backend/predict.py:
      weather_check(geometry, exclusions, as_of) = Statistical API last 60 days (same evalscript,
      80% clear; exclusions become holes if valid, else not used + note) + Open-Meteo (archive up
      to today-6, forecast service after) → expected vs actual for the latest clear image
      (cutoff 0.1156) + next-week risk (target as_of+7; High drop>=cutoff, Medium>=0.0578, else
      Low; project choices). Any input outside training feature_ranges → no number ("Unknown").
      NOTE training days_since_prev range is only 1–20 days. Cache backend/ai_cache/
      (git-ignored); DAILY_PU_BUDGET 100; ~0.5 PU per field. rank_my_fields: distinct saved
      fields (READ ONLY via accounts.list_analyses), max 10, ranked by not-explained → risk →
      difference. POST /api/ai/my-fields {as_of} (401 if logged out). Frontend MyFields.jsx,
      sidebar section "5. My Fields — AI ranking" ("Check as of" + "Rank my fields", "Show on
      map"). train.py now runs main() as module `train` so the model pickles as train.ChangeModel
      (retrained: identical settings/MAE). Tests backend/test_predict.py. Verified live as of
      2026-08-15 (3 fields, all "Weather explains this", Low) and off-season message in Chrome.
- [x] Step 9 — What-if simulator (2026-11-02). predict.what_if: scenario = the 14 days after the
      latest clear image (WHAT_IF_DAYS; model saw gaps 1–20 only, so 0–14 dry days, not 0–21);
      weather before the image stays real. Sliders: dry_days (last X days no rain), rain_mm
      (spread over the other days), avg_high_c (every day). ET0 = 0.179 x high + 0.55 mm/day,
      fitted to real Apr–Oct 2019–2025 training weather (R² 0.71). Slider limits from training
      ranges (GET /api/ai/what-if/limits: rain 0–145, high 6–35 °C); any feature still outside →
      "outside_training", no number. POST /api/ai/what-if {geometry?, exclude, as_of, dry_days,
      rain_mm, avg_high_c, include_my_fields}. WhatIf.jsx = sidebar "6. What if? — AI weather
      scenario" ("Run scenario", then auto-updates 0.6 s after a slider stops). REAL BEHAVIOR:
      changes are small (14 dry days at 34 °C ≈ −0.02 NDVI); cool scenarios (15–20 °C) show
      ≈ −0.05 because cool = autumn in training (pattern, not cause) → PATTERN_NOTE shown.
      Nothing reached Medium/High on 3 real fields. Test account deleted after E2E check.
- [x] MODEL VERSION 3 (2026-11-07, student asked for improvements 1+2 + drop artificial turf; no new
      fields). NEW files ml/build_dataset_v3.py (pair_features shared with the app), train_v3.py,
      evaluate_v3.py, test_dataset_v3.py (13/13); outputs dataset_v3.csv (38,342 start->target pairs
      7-20 days apart, 22 fields), model/ndvi_model_v3.joblib, results_v3.md, feature_importance_v3.png.
      v2 files untouched (results_v2.md = copy of v2 results). Removed #1-#3 (EXCLUDED_FIELDS): Esri
      photos Sep/Nov 2025 bright green + painted lines among dormant grass; S2 July 2025 NDVI 0.31-0.42
      vs 0.74 real grass; flat Apr-Oct. Chosen on 2024: input set B (recent avg, trend, image quality,
      weather vs Denver 2019-2024 normal), start = start image, lr 0.05/200/depth 3; val MAE 0.0611,
      cutoff 0.1222. Own-usual-NDVI set C lost on 2024 (app needs no earlier-year downloads).
      2025 TEST (run once): model 0.0577 vs last time 0.0686 (16% better, reliable), recent avg 0.0686,
      seasonal 0.0859. Unseen fields: 0.0600 vs last 0.0694 (14%, reliable, 95% +0.0007..+0.0150),
      vs recent average 0.0664 NOT clearly better. Beats v2 design on same question by 6% (reliable).
      Still slightly optimistic (v3 ideas came after seeing v1/v2 tests). predict.py loads v3 if present
      (v2 path kept; tests 33-38 added, 38/38): weather check compares latest image with newest image
      7-20 days earlier. WHAT-IF RE-TEST (Aug 15 2026, 3 real fields): more dry days -> bigger drop
      (Gates 25 °C: 0 dry -0.059, 14 dry -0.080); 26-34 °C nearly flat; scenarios far cooler than
      normal (15-22 °C in Aug) now get NO number (outside training); ~6 °C below normal (23-25 °C) still
      shows a larger drop (learned from 198 rows / ~5 cool spells) -> PATTERN_NOTE updated.
      MONTH LIMIT FIX (2026-11-07, student): What-if temperature only allowed if a real 14-day spell
      ENDING in that month (as_of's month) averaged that high, 2019-2025 (predict.month_high_ranges,
      ml/data/weather). Apr 6-20, May 12-27, Jun 14-33, Jul 25-34, Aug 26-35, Sep 22-33, Oct 6-28 °C
      (also capped by training range). GET /api/ai/what-if/limits?as_of= adds month + month_note +
      heat_note; what_if refuses others (no download). WhatIf.jsx reloads limits when the date
      changes, clamps the slider, shows "allowed X–Y °C in <Month>" + HEAT_NOTE. Tests 39-45 (45/45).
- [x] Step 10 — "Ask SpectralTurf" (2026-11-15, student request; LLM = Google Gemini).
      backend/check_keys.py: checks CDSE login + Gemini "Say hello." (never prints keys).
      gemini-2.5-flash is CLOSED to new users -> default gemini-3.5-flash (GEMINI_MODEL in .env
      overrides; 3.8-flash/flash-latest often HTTP 503 "high demand"). thinkingLevel "low"
      (a default-thinking step took >90 s; low = ~13 s per question).
      backend/assistant.py: REST function calling (key in x-goog-api-key header). Read-only tools:
      get_my_fields, get_latest_analysis, get_expected_vs_observed, get_ranking, get_field_history.
      Fields = "screen" or "field-1.." (distinct saved outlines, from accounts.list_analyses of
      THIS user only); visitors: only "screen". Gemini never gets usernames, field names (legend
      shown in browser only) or coordinates. Code checks every answer: all numbers/dates must be
      in tool results (rounding / % allowed), no watering amounts/schedules, no cause claims ->
      one retry, else "blocked". Limits: 500 chars, 5/min per user (or IP), 300/day server,
      6 tool rounds. Each question answered on its own (no chat memory). POST /api/ai/ask
      (503 friendly message on key/Gemini problems). Frontend AskSpectralTurf.jsx = sidebar
      "7. Ask SpectralTurf — AI assistant". Tests backend/test_assistant.py (fake Gemini; 39 at
      first, 48 after the photo tests).
      CHECK (student request): all tests passed; key loads without being printed (only sent in the
      x-goog-api-key header; .env not in git); ownership audit = 960 tool calls over 8 user/visitor
      situations, no tool ever returned another user's field. No failures.
      Real Gemini check (visitor, Village Greens turf, as of 2026-08-15): presets answered with
      numbers matching the tools; watering/disease question refused. Not yet clicked in a browser.
      2026-11-22 (student request): COLLAPSIBLE SIDEBAR — new Panel.jsx (<details>) wraps every
      sidebar section; header shows a short status; open/closed remembered (localStorage); steps
      1-4 open on first visit, account + 5-7 + Good to know closed; Selected area/Analyze open by
      themselves on a new shape/result. PHOTO + SPEECH for Ask: one JPEG/PNG/WebP per question
      (browser shrinks to 1600 px; server clean_photo re-saves 1024 px JPEG = no EXIF/GPS; max 8 MB;
      never stored); prompt rule 11 + DISEASE_RE (no disease/pest/cause or numbers from photos).
      ChatExtras.jsx: PhotoButton, MicButton (browser SpeechRecognition -> fills the text box;
      Chrome/Edge only, voice processed by the browser maker), ReadAloud (speechSynthesis, local).
      Tests 38-46 (48/48). Verified in Chrome: panels open/close, Ask panel + buttons, a real
      answer with Read aloud. Live photo test (synthetic photo via API): described a brown patch,
      refused to name a disease. Photo picker + microphone NOT clicked in a browser (need a person).
      NOTE: if the backend isn't running, the Vite proxy makes every request show "HTTP 500".
- RENDER DEPLOY PREP (2026-11-22, student request; NOT deployed - student does it via
      docs/DEPLOY_RENDER.md). render.yaml: backend python web service (rootDir backend, paid plan
      for the 1 GB disk at /var/data, PYTHON_VERSION 3.13.14, secrets sync:false) + static site
      (rootDir frontend, dist, rewrite /api/* -> https://spectralturf-backend.onrender.com/api/*,
      /* -> /index.html). Env: DATABASE_PATH (accounts.py), AI_CACHE_DIR (predict.py); unset =
      old local paths. requirements.txt was MISSING joblib + scikit-learn (added; sklearn pinned
      1.9.1 = model pickle). backend/limits.py + middleware at end of main.py: login lockout
      (5 wrong/username or 20/address per 15 min), daily caps user/visitor/total: analyses
      30/10/300, AI checks 200/100/2000, chat 40/15/300, signups -/5/100 (LIMIT_* env); counts
      in usage_limits.db next to the accounts DB. ON only if RENDER set or USAGE_LIMITS=on (local
      unchanged). Tests backend/test_limits.py 23/23. Frontend already used relative /api.
      Unverified on Render: staticPublishPath relative to rootDir, rewrite of POST/large photo
      bodies, Python 3.13.14 availability.
- UI REDESIGN (2026-11-23, branch `ui-redesign`, NOT merged; student approves first). Layout,
      styling, navigation only. router.jsx (pushState, no library) + Site.jsx: / HomePage, /app App,
      /about AboutPage, else 404. main.jsx renders <Site/>. App.jsx: same state/handlers/API calls;
      new JSX = top bar (logo, SearchBox, AccountMenu) + floating tabbed panel (Analyze / My Fields /
      AI Check / Ask AI; tabs stay mounted with `hidden`, so nothing re-runs) -> bottom sheet <=760 px.
      AIWeatherCheck moved to the AI Check tab (same key/condition). Results.jsx: key numbers + cards
      (same text). AccountPanel adds export SavedAnalyses. New CSS theme.css/site.css/appshell.css
      (brand colors, Fraunces + Inter from Google Fonts). Homepage hero = REAL analysis
      (public/preview/*.png + src/previewFacts.json: Village Greens box -104.8805,39.6320,
      -104.8735,39.6375, image 2026-08-05). Stats: CO Water Plan 2023 (up to 740k AF/yr M&I gap
      2050), EPA WaterSense (up to 50%), Axios Aug 14 2026 (~5,500 Denver Water reports). No logo
      existed in the repo -> new SVG (Icons.jsx Logo, public/logo.svg). Checked in Chrome (desktop +
      390 px iframe); window resize not possible there, real phone untested.
- STEP 2 DECISION (student): drop fields whose NDVI never rises above 0.3 during the season
  (use the field's high percentile, e.g. 90th, over all clear dates — NOT a summer median, since
  unwatered park grass can be < 0.3 all August yet greens up in spring) and REPORT them.
  If too few sports fields remain, add replacements.

## Known gaps / TODO
- Overlay drawn as lon/lat-grid image on Web Mercator map: fine for field-sized areas, slight
  stretch possible near the 5 km max.
- GitHub: https://github.com/laviouyang/SpectralTurf. `main` pushed 2026-11-22; `ui-redesign`
  is on GitHub too (see "Current status"). Older handoff summary: `docs/HANDOFF.md` (may be out of
  date; CLAUDE.md is the up-to-date record).
- Render: deployed by the student (2026-11-25). Not checked by Claude there: rewrite of POST /
  large photo bodies. Esri basemap terms for a public site unverified.
- Gemini free tier: Google may use what is sent to improve its products (the chat panel warns).
- Redesign: when searching a place, the map centers on the full screen, so part of the field can
  sit under the floating panel. Polygon drawing, exclusions and logged-in flows were not clicked
  through in the new layout; no real phone test.
- Homepage stats wording is deliberate: 740,000 acre-feet is the UPPER end of a per-year municipal
  & industrial range (2023 Colorado Water Plan); ~5,500 Denver Water reports is as of mid-August
  2026 (Axios, Aug 14 2026), not a full-summer total; EPA WaterSense "up to 50%" not re-opened.
