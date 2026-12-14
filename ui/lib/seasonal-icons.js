// Swaps the tab icon and the iOS home-screen icon for the current holiday's version (PNGs made by scripts/make-seasonal-icons.mjs).
// Outside a holiday the page's own icon links are left exactly as written. Preview with ?season=halloween, or ?season=none for the plain icon.
import { currentSeason, msUntilTomorrow } from "./seasons.js";

const ICON = 'link[rel~="icon"]';
const TOUCH = 'link[rel="apple-touch-icon"], link[rel="apple-touch-icon-precomposed"]';

/** Largest edge a link says it is for ("192x192"), or 0 when it gives no size. */
const declaredSize = (/** @type {Element} */ link) => Math.max(0, ...(link.getAttribute("sizes") ?? "").split(/\s+/).map((s) => parseInt(s, 10) || 0));

/**
 * Point the page's icon links at a season's PNGs, or put them back when `season` is null.
 * @param {import("./seasons.js").Season | null} season
 * @param {string} dir URL of the folder holding the PNGs, with a trailing slash (include the app's base path, e.g. "/weather/seasonal/").
 */
export function applySeasonalIcons(season, dir) {
  const head = document.head;
  const remember = (/** @type {HTMLElement} */ link) => {
    if (!("spHref" in link.dataset)) { link.dataset.spHref = link.getAttribute("href") ?? ""; link.dataset.spType = link.getAttribute("type") ?? ""; }
  };
  const restore = (/** @type {HTMLElement} */ link) => {
    if (!("spHref" in link.dataset)) return;
    link.setAttribute("href", link.dataset.spHref ?? "");
    if (link.dataset.spType) link.setAttribute("type", link.dataset.spType); else link.removeAttribute("type");
  };

  for (const link of head.querySelectorAll(ICON)) {
    if (!(link instanceof HTMLElement)) continue;
    remember(link);
    if (!season) { restore(link); continue; }
    link.setAttribute("href", `${dir}${season.id}-${declaredSize(link) >= 128 ? 180 : 32}.png`);
    link.setAttribute("type", "image/png");
  }

  const touch = head.querySelector(TOUCH);
  if (season) {
    const link = touch instanceof HTMLElement ? touch : head.appendChild(Object.assign(document.createElement("link"), { rel: "apple-touch-icon" }));
    if (!touch) link.dataset.spCreated = "";
    remember(link);
    link.setAttribute("href", `${dir}${season.id}-180.png`);
  } else if (touch instanceof HTMLElement) {
    if ("spCreated" in touch.dataset) touch.remove(); else restore(touch);
  }
}

let timer;
/**
 * Apply today's icons now and again just after each local midnight, so a page left open overnight still changes.
 * @param {{ dir: string }} options see applySeasonalIcons
 */
export function startSeasonalIcons({ dir }) {
  if (typeof document === "undefined") return;
  const apply = () => {
    clearTimeout(timer);
    applySeasonalIcons(currentSeason(), dir);
    timer = setTimeout(apply, msUntilTomorrow(new Date()));
  };
  apply();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) apply(); });
}
