/*
 * AboutPage.jsx - "/about": how SpectralTurf works and what it can't do (added 2026-11-23).
 *
 * 2026-11-27 later (student request): the methodology (satellite data, inspection flag, AI) moved
 * to HowItWorksPage.jsx and the sources to SourcesPage.jsx; this page is about the project itself.
 * 2026-11-27 (student request): made SHORT. Things already on the homepage (who it's for, the
 * steps, the feature list, the test results, the grass lists per region) and in the footer (data
 * credits) are not repeated here. Thresholds are labeled as this project's choices.
 */
import { Link } from './router.jsx';
import { GITHUB_URL, SiteFooter, SiteNav } from './SiteChrome.jsx';

const SECTIONS = [
  ['project', 'The Project'],
  ['regions', 'Grass Regions'],
  ['limits', 'Limitations'],
  ['privacy', 'Safety & Privacy'],
];

export default function AboutPage() {
  return (
    <div className="site">
      <a href="#main" className="skip-link">Skip to content</a>
      <SiteNav />
      <main id="main" className="about">
        <header className="about-hero">
          <div className="container">
            <p className="eyebrow">About</p>
            <h1>About TurfSage SI, and What It Can&apos;t Do</h1>
          </div>
        </header>

        <div className="container about-grid">
          <nav className="about-toc" aria-label="On this page">
            <p className="toc-title">On This Page</p>
            <ol>
              {SECTIONS.map(([id, label]) => (
                <li key={id}><a href={`#${id}`}>{label}</a></li>
              ))}
            </ol>
          </nav>

          <article className="prose">
            <section id="project">
              <h2>The Project</h2>
              <p>
                TurfSage SI (called SpectralTurf AI before Version 2.0) is a high-school project by Yuanzhi (Lavi) Ouyang. It started from one
                question: can free satellite images tell a grounds crew which part of a big grass field
                to walk to first?
              </p>
              <p>
                It is <strong>decision support</strong>. It points to where to look and says how sure it
                is. It does not control irrigation, tell anyone how much to water, or replace a turf
                expert: Photo AI results are preliminary, and a person always checks the field before
                acting.
              </p>
              <p>
                How each part works is on the <Link to="/how-it-works">How It Works</Link> page; every
                data source and reference is on the <Link to="/sources">Sources</Link> page.
              </p>
            </section>

            <section id="regions">
              <h2>Grass Regions</h2>
              <p>
                The region is only a label; the satellite math is the same everywhere. Only Region 3
                (Northern &amp; Central Plains) is validated, because the baseline, color cutoff and AI
                were made from Denver-area fields. The region map is my own approximation, not an official
                USDA map (sources on the <Link to="/sources#regions">Sources</Link> page).
              </p>
            </section>

            <section id="limits">
              <h2>Limitations</h2>
              <ul>
                <li>Patches smaller than a 10 m (or 20 m) pixel can be missed, and edge pixels mix in dirt or pavement.</li>
                <li>One image is one day; thin haze can slip past cloud masking.</li>
                <li>Dormant grass, other grass types and artificial turf can look low without a problem.</li>
                <li>Low values say <em>where</em> to look, never <em>why</em>.</li>
                <li>The Photo AI learned mostly from public datasets and articles, not real sports fields, so real-world accuracy may be lower.</li>
              </ul>
            </section>

            <section id="privacy">
              <h2>Safety &amp; Privacy</h2>
              <p>In plain English, here is what TurfSage SI keeps, what it never keeps, and what you control.</p>

              <h3>What Is Stored</h3>
              <ul>
                <li><strong>A username.</strong> No email address, real name or phone number is asked for or stored.</li>
                <li><strong>Your password, only as a scrypt hash.</strong> The password itself is never stored, so nobody (including us) can read it. Because there is no email, a forgotten password can&apos;t be reset.</li>
                <li><strong>Your saved fields and analyses:</strong> the outline you drew, the areas you cut out, the name you typed, the dates and the result numbers. Only you can see them.</li>
                <li><strong>Login sessions:</strong> only a SHA-256 hash of each session token, for up to 30 days.</li>
                <li><strong>Usage counts</strong> on the public site (how many analyses, AI checks and questions per day), to enforce the limits below.</li>
                <li>Satellite and weather downloads are cached without any link to an account.</li>
              </ul>

              <h3>What Is Never Stored</h3>
              <ul>
                <li><strong>Photos.</strong> A photo is checked on our server and then discarded. No file is written and nothing goes into the database (an automated test checks this). Its hidden GPS data is removed before it is checked.</li>
                <li>Your questions to the AI agent and its answers are not saved by TurfSage SI.</li>
                <li>Results of an analysis you did not save.</li>
              </ul>

              <h3>What Is Sent to Gemini</h3>
              <p>
                The AI agent&apos;s answers are written by Google Gemini. It receives <strong>your
                question</strong> and <strong>field data</strong>: the numbers, dates and data-quality
                notes for the field you picked. It never receives usernames, passwords, field names,
                map coordinates or photos. Fields are called &ldquo;screen&rdquo; or
                &ldquo;field-1&rdquo;. On Gemini&apos;s free tier, Google may use what is sent to
                improve its products, so don&apos;t type personal details into a question.
              </p>

              <h3>Limits That Protect the Site</h3>
              <ul>
                <li>5 wrong passwords for one username within 15 minutes locks that username for 15 minutes.</li>
                <li>Per day for each logged-in user: 30 new satellite analyses, 200 AI checks, 40 questions to the AI agent and 50 photo checks. Visitors and the whole site have their own daily limits.</li>
                <li>At most 5 questions per minute, each at most 500 characters.</li>
              </ul>
              <p className="muted">These numbers are project choices. The daily limits apply on the public website, not when the app runs on your own computer.</p>

              <h3>Checks on the AI</h3>
              <ul>
                <li><strong>Every AI answer is checked</strong> before you see it: each number and date must come from your field&apos;s real data. An answer with an unsupported number is not shown.</li>
                <li><strong>No watering orders.</strong> Answers with watering amounts or schedules are blocked, and so are claims about the cause of a problem and specific disease or pest names.</li>
                <li><strong>A flag is a reason to inspect, not a diagnosis.</strong> &ldquo;May warrant inspection&rdquo; means &ldquo;go and look&rdquo;. Photo AI results are preliminary and should be confirmed by a turf expert.</li>
                <li>Forecasts come with a likely range and its measured accuracy, so you can see how sure the AI is.</li>
              </ul>

              <h3>Your Controls</h3>
              <ul>
                <li><strong>Download My Data:</strong> in the app, open the account menu (top right) and click Download My Data. You get one JSON file with your username, the date the account was made, and every saved field and analysis.</li>
                <li><strong>Delete My Account:</strong> in the same menu, click Delete My Account, type your password and confirm. Your account, saved fields, saved analyses and login sessions are permanently deleted. This can&apos;t be undone.</li>
                <li>You can also delete one saved field at a time in My Fields.</li>
              </ul>
              <p>
                The source code is on <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a>.
              </p>
              <p><Link to="/login" className="btn btn-primary">Get Started</Link></p>
            </section>
          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
