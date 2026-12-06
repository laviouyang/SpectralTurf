/*
 * test_range_text.mjs - checks for src/rangeText.js and that the screens really use it
 * (Stage 12, 2026-12-06).   Run:  node scripts/test_range_text.mjs   (in the frontend folder)
 */
import { readFileSync } from 'node:fs';
import { bandPoints, likelyText, rangeNumbers } from '../src/rangeText.js';

let passed = 0;
function check(name, ok) {
  if (!ok) throw new Error(`FAILED: ${name}`);
  passed += 1;
  console.log('PASS', name);
}
const src = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');

check('1. a range is shown with 2 decimals', rangeNumbers([0.6312, 0.7488]) === '0.63–0.75');
check('2. "likely 0.63–0.75"', likelyText([0.63, 0.75]) === 'likely 0.63–0.75');
check('3. no range from the server -> no text (nothing is made up)',
  likelyText(null) === '' && likelyText(undefined) === '' && likelyText([0.5]) === '' && likelyText([0.5, NaN]) === '');
const x = (d) => Number(d.slice(8));
const y = (v) => 100 - v * 100;
const series = [{ date: '2025-07-01', expected_range: [0.6, 0.8] }, { date: '2025-07-09', expected_range: [0.5, 0.7] }];
check('4. chart band: along the tops left to right, then the bottoms back',
  bandPoints(series, x, y) === '1,20 9,30 9,50 1,40');
check('5. chart band needs at least 2 points with a range',
  bandPoints([series[0]], x, y) === '' && bandPoints([{ date: '2025-07-01' }, { date: '2025-07-09' }], x, y) === ''
  && bandPoints(undefined, x, y) === '');

const weather = src('AIWeatherCheck.jsx');
check('6. AI Weather Check shows the range for the expected value, the next-week forecast and the cloudy-day estimate',
  weather.includes('likelyText(check.expected_range)') && weather.includes('likelyText(risk.predicted_range)')
  && weather.includes('likelyText(estimate.estimated_range)'));
check('7. the chart draws the shaded band', weather.includes('bandPoints(expected, x, y)') && weather.includes('className="band"'));
check('8. the measured-coverage sentence from the server is shown', weather.includes('answer.range_info.sentence'));
const whatIf = src('WhatIf.jsx');
check('9. the What-If Simulator shows the range and the coverage sentence',
  whatIf.includes('likelyText(result.predicted_range)') && whatIf.includes('range_info'));
check('10. My Fields shows the range', src('MyFields.jsx').includes('likelyText(check.expected_range)'));

console.log(`All ${passed} checks passed.`);
