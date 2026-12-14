// Holiday overlays for a square app icon, drawn in a 100 x 100 box. Each season puts a hat (or a heart, or bunny ears) on the icon's upper corner, plus a few small accents near the other edges.
// The decoration never moves the logo; it only adds to it. Mirror with corner "tl" if the logo has content in its top-right.
const INK = "#1a1a1a";
const ink = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
const n = (v) => +v.toFixed(2);
const dot = (x, y, r, fill, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${o}"/>`;
const sparkle = (x, y, r, fill, o = 1) => {
  const t = r * 0.28;
  return `<path d="M${x} ${n(y - r)}L${n(x + t)} ${n(y - t)}L${n(x + r)} ${y}L${n(x + t)} ${n(y + t)}L${x} ${n(y + r)}L${n(x - t)} ${n(y + t)}L${n(x - r)} ${y}L${n(x - t)} ${n(y - t)}z" fill="${fill}" opacity="${o}"/>`;
};
const heart = (x, y, s, fill, rot = 0, o = 1) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 5C-9-1-4-8 0-3.5 4-8 9-1 0 5z" fill="${fill}" opacity="${o}"/>`;
const shamrock = (x, y, s, fill, rot = 0, o = 1) => {
  const leaf = (a) => `<path transform="rotate(${a})" d="M0 0C-3-2.5-3.4-6.2-1.6-6.8-.6-7.1 0-6.3 0-5.4 0-6.3.6-7.1 1.6-6.8 3.4-6.2 3-2.5 0 0z"/>`;
  return `<g opacity="${o}" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 0Q.8 4 3 6.5" fill="none" stroke="${fill}" stroke-width="1.1" stroke-linecap="round"/><g fill="${fill}">${leaf(0)}${leaf(120)}${leaf(240)}</g></g>`;
};
const bat = (x, y, s, fill, o = 1) => `<path opacity="${o}" transform="translate(${x} ${y}) scale(${s})" d="M0-1.6C-1.4-3.2-5-3.4-8-1.2-6.2-1.2-5.2.2-4.8 1.8-3.6.6-2.2.6-1 1.8L0 .4 1 1.8C2.2.6 3.6.6 4.8 1.8 5.2.2 6.2-1.2 8-1.2 5-3.4 1.4-3.2 0-1.6z" fill="${fill}"/>`;
const egg = (x, y, s, fill, band, o = 1) => `<g opacity="${o}" transform="translate(${x} ${y}) scale(${s})"><path d="M0-6C3.6-6 5.2-1.2 5.2 1.6 5.2 4.6 2.8 6.4 0 6.4-2.8 6.4-5.2 4.6-5.2 1.6-5.2-1.2-3.6-6 0-6z" fill="${fill}"/><path d="M-5 1l2.5-1.8L0 1l2.5-1.8L5 1" fill="none" stroke="${band}" stroke-width="1.2" stroke-linejoin="round"/></g>`;

// Hats are drawn around their own centre (0,0), about 44 wide, and placed by `place`.
const HATS = {
  christmas: `<path d="M17 6C16 -6 9 -13 -2 -13 -11 -13 -19 -9 -24 -1c-2 2-3 4-3 6 3-2 7-3 11-2v3z" fill="#d62839" ${ink}/><circle cx="-26" cy="4" r="5" fill="#fff" ${ink}/><rect x="-18" y="1" width="42" height="11" rx="5.5" fill="#fff" ${ink}/>`,
  newyear: `<path d="M-16 11L-1 -17 15 11z" fill="#f0c24a" ${ink}/><path d="M-9 1L9 1.4M-4.5 -6.4L4 -6" stroke="#e0457b" stroke-width="3.2" stroke-linecap="round" fill="none"/><circle cx="-1" cy="-17" r="4.2" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
  halloween: `<path d="M-12 9C-10 -3 -5 -13 1 -20c4-3 8-1 7 3-1 2-1 4 1 6 3 3 5 9 5 15z" fill="#27123f" ${ink}/><path d="M-11 5L12 5 11 -1-9 -1z" fill="#ff8a1f"/><path d="M-23 8C-12 14 12 14 24 8c1 3-1 6-4 7-11 4-30 3-38-1-2-1-3-4-1-6z" fill="#27123f" ${ink}/>`,
  stpatrick: `<rect x="-11" y="-17" width="22" height="22" rx="2.5" fill="#0f6a2f" ${ink}/><rect x="-11" y="-5" width="22" height="7" fill="#111" ${ink}/><rect x="-4" y="-5.5" width="8" height="8" rx="1" fill="#f2c94c" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><rect x="-21" y="4" width="42" height="9" rx="4.5" fill="#0f6a2f" ${ink}/>`,
  valentine: `<path d="M0 17C-27 -2 -13 -27 0 -11 13 -27 27 -2 0 17z" fill="#ff4d7e" ${ink}/><path d="M-12 -9C-9 -15 -4 -15 -2 -11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`,
  easter: `<ellipse cx="-9" cy="-4" rx="6.5" ry="17" transform="rotate(-12 -9 -4)" fill="#fff2d4" ${ink}/><ellipse cx="-9" cy="-3" rx="2.8" ry="11" transform="rotate(-12 -9 -3)" fill="#f29cc3"/><ellipse cx="9" cy="-5" rx="6.5" ry="17" transform="rotate(10 9 -5)" fill="#fff2d4" ${ink}/><ellipse cx="9" cy="-4" rx="2.8" ry="11" transform="rotate(10 9 -4)" fill="#f29cc3"/><path d="M-17 14Q0 6 17 14" fill="none" stroke="#9b86d9" stroke-width="5.5" stroke-linecap="round"/>`,
};
// Where each hat sits: centre x, centre y, rotation in degrees, scale.
const PLACE = {
  christmas: [72, 21, 18, 1.05],
  newyear: [74, 22, 12, 1.1],
  halloween: [72, 21, 16, 1.05],
  stpatrick: [74, 21, 14, 1.05],
  valentine: [76, 21, 14, 0.95],
  easter: [74, 24, 10, 1.05],
};
const ACCENTS = {
  christmas: [sparkle(10, 12, 6.5, "#fff", 0.95), sparkle(91, 60, 4.5, "#fff", 0.9), dot(8, 80, 2.2, "#fff", 0.9), dot(24, 91, 1.8, "#fff", 0.85), dot(54, 7, 2, "#fff", 0.85)],
  valentine: [heart(11, 13, 0.9, "#ff9ec0", -14, 0.95), heart(90, 62, 0.62, "#ffc2d6", 12, 0.95), heart(9, 84, 0.5, "#ffc2d6", -10, 0.9)],
  newyear: [sparkle(10, 12, 7, "#f0c24a", 0.95), sparkle(91, 62, 5, "#ff7ab6", 0.95), sparkle(9, 84, 4, "#6fe0ff", 0.95), dot(50, 6, 2, "#ff7ab6", 0.9), dot(92, 86, 2, "#f0c24a", 0.9)],
  halloween: [bat(12, 13, 1.1, "#7a45b8", 0.9), bat(90, 64, 0.95, "#7a45b8", 0.85), dot(10, 85, 2, "#ffe9a8", 0.9), dot(52, 7, 1.8, "#ffe9a8", 0.85)],
  stpatrick: [shamrock(12, 13, 1.25, "#7be08e", -10, 0.95), shamrock(90, 64, 0.9, "#bdf0b9", 14, 0.95), dot(9, 85, 2, "#f2c94c", 0.95), dot(52, 7, 1.8, "#f2c94c", 0.9)],
  easter: [egg(11, 14, 1.35, "#ffd166", "#ef6f9d", 0.95), egg(90, 64, 1.05, "#9ae0c4", "#fff", 0.95), dot(10, 86, 2, "#fff", 0.9), dot(52, 7, 1.8, "#fff", 0.9)],
};

export const SEASON_IDS = Object.keys(HATS);

/** A 100 x 100 SVG of one holiday's decoration, ready to composite over an icon. `corner` is the hat's corner: tr (default), tl. */
export function overlaySvg(id, corner = "tr") {
  const [x, y, rot, s] = PLACE[id];
  const mirror = corner === "tl" ? ' transform="translate(100 0) scale(-1 1)"' : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><g${mirror}>${ACCENTS[id].join("")}<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${HATS[id]}</g></g></svg>`;
}
