/**
 * Which page numbers to show: the first, the last, the one you're on and its neighbours, with a
 * gap (null) where some are left out. Always the same count, so what you press doesn't move away
 * from under the pointer; and never a gap that hides only one page.
 *
 *   pageWindow(6, 20)      → [1, null, 5, 6, 7, null, 20]
 *   pageWindow(2, 20)      → [1, 2, 3, 4, 5, null, 20]
 *   pageWindow(2, 5)       → [1, 2, 3, 4, 5]
 */
const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

export function pageWindow(page, pages, siblings = 1) {
  const n = Math.max(0, Math.floor(pages) || 0), each = Math.max(0, Math.floor(siblings) || 0), slots = 2 * each + 5;
  if (n <= slots) return range(1, n);
  const at = Math.min(n, Math.max(1, Math.floor(page) || 1)), edge = slots - 2;
  if (at <= edge - each) return [...range(1, edge), null, n];
  if (at > n - edge + each) return [1, null, ...range(n - edge + 1, n)];
  return [1, null, ...range(at - each, at + each), null, n];
}
