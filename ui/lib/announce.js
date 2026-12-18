// @ts-check
// Say something to screen readers without showing it: a page that updates live (a task finishes, the runner stalls)
// is otherwise silent for someone who cannot see it change. One polite region, kept in index.html so it is
// already in the page when the first message comes (a region created with its text is often not read). The page's
// translator turns the text into French or Spanish like any other.

let timer = 0;
/** @param {string} text */
export function announce(text) {
  const el = document.getElementById('sr-say');
  if (!el || !text) return;
  // Clear first, so the same sentence twice in a row is read twice.
  el.textContent = '';
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = text), 100);
}
