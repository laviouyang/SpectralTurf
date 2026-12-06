/*
 * rangeText.js - Stage 12 (Version 2.0, 2026-12-06): showing the AI's "likely range".
 *
 * The backend sends a range as [low, high] next to every forecast number (prediction ± the
 * measured band, see docs/STAGE_12_RANGES.md). These small helpers turn it into text and into
 * the shaded band of the chart. No numbers are made here: no range from the server = no text.
 * Tested by frontend/scripts/test_range_text.mjs.
 */

// [0.6312, 0.7488] -> "0.63–0.75"; anything that is not a real range -> ''.
export function rangeNumbers(range) {
  if (!Array.isArray(range) || range.length !== 2 || !range.every(Number.isFinite)) return '';
  return `${range[0].toFixed(2)}–${range[1].toFixed(2)}`;
}

// -> "likely 0.63–0.75" (or '' when the server sent no range).
export function likelyText(range) {
  const numbers = rangeNumbers(range);
  return numbers ? `likely ${numbers}` : '';
}

// Chart band: the points of a closed shape that follows the top of the ranges left to right and
// the bottom back again. `series` = [{date, expected_range: [low, high]}], x and y = the chart's
// own scale functions. Fewer than 2 points with a range -> '' (nothing to shade).
export function bandPoints(series, x, y) {
  const withRange = (series || []).filter((p) => rangeNumbers(p.expected_range));
  if (withRange.length < 2) return '';
  const top = withRange.map((p) => `${x(p.date)},${y(p.expected_range[1])}`);
  const bottom = withRange.map((p) => `${x(p.date)},${y(p.expected_range[0])}`).reverse();
  return [...top, ...bottom].join(' ');
}
