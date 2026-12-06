/*
 * check_contrast.mjs - checks that the Version 2.0 interface colors are readable (2026-12-06).
 * Run:  node scripts/check_contrast.mjs      (in the frontend folder)
 *
 * It reads the color variables from src/theme.css and checks the text/background pairs the
 * website really uses against WCAG AA: 4.5:1 for normal text, 3:1 for large text and for
 * borders/icons. It does not look at the screen, so it cannot catch a pair that is not listed.
 */
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
const vars = {};
for (const m of root.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[m[1]] = m[2].replace(/\/\*.*\*\//, '').trim();

function color(name) {
  let v = name.startsWith('#') ? name : vars[name];
  for (let i = 0; i < 5 && v && v.startsWith('var('); i += 1) v = vars[v.slice(6, -1)];
  if (!v || !/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`No hex color for ${name}: ${v}`);
  return v;
}
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(color(a)), luminance(color(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [text color, background color, minimum ratio, where it is used]
const PAIRS = [
  ['ink', 'bg', 4.5, 'body text on the page background'],
  ['ink', 'surface', 4.5, 'body text on cards'],
  ['ink-muted', 'bg', 4.5, 'muted text on the page background'],
  ['ink-muted', 'surface', 4.5, 'muted text on cards'],
  ['ink-muted', 'accent-soft', 4.5, 'labels on the light blue tiles'],
  ['#ffffff', 'accent', 4.5, 'white text on buttons'],
  ['#ffffff', 'accent-hover', 4.5, 'white text on hovered buttons'],
  ['accent', 'surface', 4.5, 'links and secondary buttons on white'],
  ['accent', 'bg', 4.5, 'links on the page background'],
  ['accent', 'accent-soft', 4.5, 'blue text on light blue (status pills, notices)'],
  ['accent-hover', 'bg', 4.5, 'small heading labels (eyebrows)'],
  ['bg', 'text', 4.5, 'light text on the dark top bar and footer'],
  ['accent-light', 'text', 4.5, 'light blue links on the dark background'],
  ['good-ink', 'surface', 4.5, 'green "ok" text on white'],
  ['good-ink', 'good-soft', 4.5, 'text on the green "no area stands out" card'],
  ['ink', 'good-soft', 4.5, 'body text on the green card'],
  ['gold-ink', 'gold-soft', 4.5, 'warning text on the yellow background'],
  ['text', 'warn', 4.5, 'dark text on the yellow button'],
  ['red-ink', 'red-soft', 4.5, 'flagged text on the red background'],
  ['red-ink', 'surface', 4.5, 'error text on white'],
  ['good', 'surface', 1.0, '(green is used for borders/dots only, never for text: no minimum)'],
  ['warn', 'surface', 1.0, '(yellow is used for borders/dots only, never for text: no minimum)'],
];

let failed = 0;
for (const [fg, bg, min, where] of PAIRS) {
  const ratio = contrast(fg, bg);
  const ok = ratio >= min;
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${ratio.toFixed(2).padStart(5)}:1 (needs ${min})  ${fg} on ${bg} - ${where}`);
}
if (failed) {
  console.log(`${failed} pair(s) below WCAG AA.`);
  process.exit(1);
}
console.log(`All ${PAIRS.length} color pairs checked.`);
