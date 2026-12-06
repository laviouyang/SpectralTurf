/*
 * HomePage.jsx - The landing page at "/" (added 2026-11-23, UI redesign).
 *
 * Every number on this page is real and has a source:
 *   - the hero picture is a real Sentinel-2 analysis made by this app (see previewFacts.json,
 *     made with backend run_analysis for Village Greens Park, image 2026-08-05);
 *   - the model results come from ml/results_v3.md (evaluate_v3.py, 2026-11-07);
 *   - the photo AI results come from backend/photo_model/photo_classifier_v1.json
 *     (ml_photo/export_onnx.py, 379 test photos, 2026-11-26).
 * 2026-11-26 (student request): photo AI added, and the target audience named instead of "people".
 * 2026-11-27 (student request): app buttons say "Get started"; the water-statistics section removed.
 * 2026-11-27 later (student request): the 4 steps moved to the How it works page and the
 *   "Built on open data" strip to the Sources page; the nav's "Features" link scrolls to #features.
 * No testimonials, user counts, or partner logos, because we don't have any.
 */
import { useEffect, useState } from 'react';
import { Link } from './router.jsx';
import { Icon } from './Icons.jsx';
import { SiteFooter, SiteNav, TAGLINE } from './SiteChrome.jsx';
import facts from './previewFacts.json';
import RegionMap from './RegionMap.jsx';

// A real NDVI picture from the app, with the same color scale the app uses.
function LivePreview() {
  const [view, setView] = useState('ndvi');
  const scale = facts.ndvi_scale;
  const gradient = scale.map(([v, c]) => `${c} ${(v / scale[scale.length - 1][0]) * 100}%`).join(', ');
  return (
    <figure className="preview-card">
      <div className="preview-toolbar">
        <span className="preview-dot" aria-hidden="true" />
        <span className="preview-title">Real Sentinel-2 Analysis</span>
        <div className="segmented" role="group" aria-label="Picture shown">
          <button type="button" aria-pressed={view === 'ndvi'} onClick={() => setView('ndvi')}>NDVI</button>
          <button type="button" aria-pressed={view === 'true_color'} onClick={() => setView('true_color')}>
            True Color
          </button>
        </div>
      </div>
      <div className="preview-image">
        <img
          className="pixel-image"
          src={`/preview/${view}.png`}
          alt={view === 'ndvi'
            ? 'NDVI map: irrigated ball fields in green with round brown dirt infields; dry, tan land to the right'
            : 'Natural-color Sentinel-2 image of the same area'}
          width="60"
          height="61"
        />
      </div>
      {view === 'ndvi' && (
        <div className="preview-legend">
          <div className="legend-bar" style={{ background: `linear-gradient(to right, ${gradient})` }} />
          <div className="legend-ends"><span>bare / not green</span><span>dense green</span></div>
        </div>
      )}
      <figcaption>
        {facts.place} · image {facts.date} · {Math.round(facts.clear_fraction * 100)}% clear pixels · each
        square is one 10 m pixel. The round brown spots on the left are dirt baseball infields.
      </figcaption>
    </figure>
  );
}

// Who SpectralTurf is built for (2026-11-26). "Built for" only: no claim that they use it yet.
const AUDIENCE = [
  { icon: 'target', title: 'Sports-Field Managers', text: 'Schools, recreation centers and sports complexes that keep natural-grass fields playable.' },
  { icon: 'people', title: 'Park and School Grounds Crews', text: 'Teams who look after many acres of grass and need to know which spots to walk to first.' },
  { icon: 'list', title: 'City Parks Departments', text: 'Many fields across a city: the My Fields ranking shows which one to visit first.' },
];

// Every feature in the app, in the order you would use them (2026-11-27, student request).
const FEATURES = [
  { icon: 'search', title: 'Place Search', text: 'Find a park, school or address and zoom the map to it.' },
  { icon: 'draw', title: 'Draw Your Field', text: 'Outline the turf with a polygon or rectangle. A field can be several shapes, for fields with walkways between them.' },
  { icon: 'close', title: 'Exclude Areas', text: 'Cut out dirt infields, tracks and paths so they are not counted as turf.' },
  { icon: 'eye', title: 'Grass Region Detection', text: 'Detects which US grass region the field is in and says whether it is validated there.' },
  { icon: 'satellite', title: 'Satellite Analysis', text: 'Greenness (NDVI), leaf moisture (NDMI) and true-color maps from the least-cloudy Sentinel-2 image, with honest data quality.' },
  { icon: 'target', title: 'Inspection Map', text: 'Highlights the spots that may warrant a closer look, with a checklist of what to check when you visit.' },
  { icon: 'list', title: 'My Fields', text: 'Save a field’s outline under a name and open it again any time, with or without analyzing it.' },
  { icon: 'chart', title: 'AI Weather Check', text: 'Compares the newest clear image with what the Weather AI expected from recent weather, and avoids cloudy days.' },
  { icon: 'shield', title: 'AI Priority Ranking', text: 'Ranks your saved fields so the one that most needs a visit comes first.' },
  { icon: 'sliders', title: 'What-If Simulator', text: 'Set dry days, rain and daily high temperature for the 2 weeks after the latest clear image, and the Weather AI estimates the field’s greenness. A scenario, not a forecast: only weather that has really happened in that month is allowed.' },
  { icon: 'camera', title: 'Photo AI Diagnosis', text: 'Upload or take a photo of a problem patch. It shows which of 6 categories it looks most like, or says “Uncertain”.' },
  { icon: 'chat', title: 'Ask TurfSage SI', text: 'Plain-language answers built only from your field’s real data and Photo AI check, with dates.' },
];

// "What's New in Version 2.0" (2026-12-06). All three parts are built (docs/STATUS.md). Only list
// what is really built.
const WHATS_NEW = [
  // Numbers from ml/results_ranges.md (docs/STAGE_12_RANGES.md).
  { icon: 'chart', title: 'Prediction Ranges', text: 'Every AI forecast now shows how sure it is: “expected 0.69, likely 0.60–0.78”. In tests on data the AI never saw, the real value landed inside the range 82% of the time on 2025 images and 81% on fields it never saw.' },
  { icon: 'shield', title: 'Safety & Privacy Controls', text: 'Download all your data as one file, or delete your account for good, from the account menu. Photos are checked and then discarded, never saved. The About page lists exactly what is stored.' },
  { icon: 'eye', title: 'New Name and Design', text: 'SpectralTurf AI is now TurfSage SI, with a new logo and a cleaner blue-and-green look. The map and chart colors for the data did not change.' },
];

const PRINCIPLES = [
  { icon: 'ruler', title: 'Shows Its Uncertainty', text: 'Every AI estimate comes with its typical error and the date of the image it is based on.' },
  { icon: 'eye', title: 'Never Guesses', text: 'With too few clear pixels it says “Insufficient evidence” instead of making up a number.' },
  { icon: 'people', title: 'Turf Experts Decide', text: 'It points to where to look. Photo AI results are preliminary, for a turf expert to confirm, and it never tells anyone how much to water.' },
];

export default function HomePage() {
  // Opening "/#features" from another page or a typed address: scroll to that section once drawn.
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <div className="site">
      <a href="#main" className="skip-link">Skip to content</a>
      <SiteNav />
      <main id="main">
        {/* ---- Hero ---- */}
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">For Turf Teams · Satellite + AI Analysis</p>
              <h1>Find Turf Damage Early, Learn Its Likely Cause and Fix It Sooner</h1>
              <p className="hero-tagline">{TAGLINE}</p>
              <p className="lead">
                TurfSage SI reads free Sentinel-2 satellite images and recent weather, with an AI
                tested on local Denver-area fields, to show which parts of a park or sports field may
                warrant a closer look. Turf teams walk to the right spots first, then use the Photo AI
                on a problem patch to see what is most likely causing the bad grass. The AI agent lets
                you explore even more: ask which field needs a visit first, how a field has changed, or
                what a dry or hot spell might do.
              </p>
              <div className="hero-actions">
                <Link to="/login" className="btn btn-primary btn-lg">
                  Get Started <Icon name="arrowRight" size={18} />
                </Link>
                <Link to="/how-it-works" className="btn btn-secondary btn-lg">See How It Works</Link>
              </div>
              <p className="hero-note">Free to Try · Validated in the Denver Area · No Account Needed to Analyze</p>
            </div>
            <LivePreview />
          </div>
        </section>

        {/* ---- What's new in Version 2.0 (added 2026-12-06) ---- */}
        <section id="whats-new" className="section section-new" aria-labelledby="new-title">
          <div className="container">
            <p className="eyebrow">Version 2.0 · December 2026</p>
            <h2 id="new-title" className="section-title">What&apos;s New in Version 2.0</h2>
            <div className="feature-grid">
              {WHATS_NEW.map((n) => (
                <div className="feature-card" key={n.title}>
                  <span className="feature-icon"><Icon name={n.icon} size={24} /></span>
                  <h3>{n.title}</h3>
                  <p>{n.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---- Who it's for (added 2026-11-26) ---- */}
        <section id="audience" className="section section-tint" aria-labelledby="audience-title">
          <div className="container">
            <p className="eyebrow">Who It&apos;s For</p>
            <h2 id="audience-title" className="section-title">Built for Teams Who Look After Large, Continuous Turf (2+ Acres)</h2>
            <div className="feature-grid">
              {AUDIENCE.map((a) => (
                <div className="feature-card" key={a.title}>
                  <span className="feature-icon"><Icon name={a.icon} size={24} /></span>
                  <h3>{a.title}</h3>
                  <p>{a.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---- US grass regions (added 2026-11-25; replaces the state picker) ---- */}
        <section id="regions" className="section" aria-labelledby="regions-title">
          <div className="container">
            <p className="eyebrow">Where It Works</p>
            <h2 id="regions-title" className="section-title">US Grass Regions</h2>
            <p className="lead-sm">
              Different parts of the country grow different grasses and have different climates and
              environments. Click a region to see its
              common grasses and whether TurfSage SI is validated there yet.
            </p>
            <RegionMap />
          </div>
        </section>

        {/* ---- Features ---- */}
        <section id="features" className="section section-tint" aria-labelledby="features-title">
          <div className="container">
            <p className="eyebrow">Features</p>
            <h2 id="features-title" className="section-title">Everything From Drawing Your Field to Checking a Photo on Site</h2>
            <div className="feature-grid">
              {FEATURES.map((f) => (
                <div className="feature-card" key={f.title}>
                  <span className="feature-icon"><Icon name={f.icon} size={24} /></span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---- Trust: real test results from ml/results_v3.md ---- */}
        <section id="trust" className="section" aria-labelledby="trust-title">
          <div className="container trust-grid">
            <div>
              <p className="eyebrow">Built to Be Trustworthy</p>
              <h2 id="trust-title" className="section-title">Tested on a Year and on Fields It Never Saw</h2>
              <p className="lead-sm">
                The Weather AI predicts a field&apos;s greenness (NDVI) 7–20 days ahead. We compared its average
                error with a simple rule any grounds crew could use: &ldquo;it will look the same as last time.&rdquo;
                Lower is better.
              </p>
              <div className="result-cards">
                <div className="result-card">
                  <p className="result-label">Unseen Year (2025)</p>
                  <p className="result-big">16% <span>Lower Error</span></p>
                  <dl className="result-rows">
                    <div><dt>AI Model</dt><dd>0.058 NDVI</dd></div>
                    <div><dt>“Same as Last Time”</dt><dd>0.069</dd></div>
                    <div><dt>Seasonal Average</dt><dd>0.086</dd></div>
                  </dl>
                </div>
                <div className="result-card">
                  <p className="result-label">Unseen Fields</p>
                  <p className="result-big">14% <span>Lower Error</span></p>
                  <dl className="result-rows">
                    <div><dt>AI Model</dt><dd>0.060 NDVI</dd></div>
                    <div><dt>“Same as Last Time”</dt><dd>0.069</dd></div>
                    <div><dt>Seasonal Average</dt><dd>0.076</dd></div>
                  </dl>
                </div>
              </div>
              <p className="fine-print">
                Mean absolute error, 22 Denver-area fields, 2019–2025 (ml/results_v3.md). Both
                improvements are reliable: across 1,000 re-draws of the fields, the middle 95% of the
                differences stayed above zero. Honest limits: on unseen
                fields the Weather AI was <strong>not</strong> clearly better than averaging the last few
                images, and the results are slightly optimistic because version 3 was designed after
                earlier tests.
              </p>
              {/* Photo AI test results (added 2026-11-26): photo_classifier_v1.json, website (int8) model */}
              <h3 className="trust-subtitle">Photo AI: Tested on 379 Photos It Never Saw</h3>
              <div className="result-cards">
                <div className="result-card">
                  <p className="result-label">Unseen Photos</p>
                  <p className="result-big">90.0% <span>Right Category</span></p>
                  <dl className="result-rows">
                    <div><dt>Averaged Over the 6 Categories</dt><dd>69.3%</dd></div>
                    <div><dt>Said &ldquo;Uncertain&rdquo;</dt><dd>27.4%</dd></div>
                    <div><dt>Right When It Answered</dt><dd>96.7%</dd></div>
                  </dl>
                </div>
              </div>
              <p className="fine-print">
                Test photos were kept apart from training by site or source. Honest limits: most photos
                came from public datasets and published articles, not real sports fields, and each
                category came mostly from one source, so real-world accuracy may be lower. Wear and
                dormant grass had only 2 test photos each. Results are preliminary: a turf expert
                should confirm before anything is treated.
              </p>
            </div>
            <ul className="principles">
              {PRINCIPLES.map((p) => (
                <li key={p.title}>
                  <span className="feature-icon"><Icon name={p.icon} size={24} /></span>
                  <div>
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---- Call to action ---- */}
        <section className="section">
          <div className="container">
            <div className="cta-banner">
              <div>
                <h2>Try TurfSage SI on Your Field</h2>
                <p>Outline a park or sports field and get a real satellite check, usually within a minute. Then check a photo of any problem spot.</p>
              </div>
              <Link to="/login" className="btn btn-gold btn-lg">
                Get Started <Icon name="arrowRight" size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
