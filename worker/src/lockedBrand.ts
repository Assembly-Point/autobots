/**
 * Look of the signed-out sign-in page (handler.ts, renderLockedPage) for autobots.
 *
 * LOCKED_BACKDROP is docs/images/agents.png shrunk to 128 px wide as a WebP data URI. At that size no text can be
 * read, so it is safe to show before sign-in: the page blurs it into a soft picture of the dashboard.
 * Regenerate it from a new screenshot with: python3 /home/user/gate-kit/mk.py <screenshot.png> 128
 * (Pillow: resize to 128 px wide, save WebP quality 70, base64-encode) and paste the printed URI here.
 */

/** The app mark: the same drawing as ui/icon.svg, inlined so the Worker needs no extra fetch before sign-in. */
export const LOCKED_LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 24 24" aria-hidden="true"><rect x="-4" y="-4" width="24" height="24" fill="#0d1117"/><g fill="none" stroke="#e6edf3" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="10" height="8" rx="2"/><path d="M8 2v3"/></g><circle cx="6" cy="9" r="1" fill="#e6edf3"/><circle cx="10" cy="9" r="1" fill="#e6edf3"/></svg>`;

export const LOCKED_BACKDROP = 'data:image/webp;base64,UklGRiIDAABXRUJQVlA4IBYDAABQFQCdASqAAFoAPp1Gnkulo6KhphOa4LATiWcA1QNQjd7BB/L24/4B0f6VNbWg8u6hTSlcc8t4Iv5MLWzI+dfsFHP44ehWj/t6XcwtLU1F4bETX5FIZyc2+kyeyoqVrThx0632QgB4nYLCLpgUVu5TtS5WriLfywU1gfrD/ey+ztmW4HsNq0TaR9b5DGPdKQILC3CLqlsZt9hJ2WrakrUd4qF1qg+RRwZ3xTg59BpHm5ddwAD++cVIrBGTmSgaBQdoCY5nXgK8LIBl91IY3BXOvHltz97vBN8BqoeDrerxOYEiR9jqSfUnN/5bp1FEmXFK+g7HY3+JshS6k7tgwIgwhAI/0fsTsaS7huN6wLPdct5bMbmvGD7FrfREfSod22knPxKiBRD0VVXmsWROFSa8pE7c0dnJ9AN2jVc4dbk7kADzsInmF7OwiMmmUY+g//bhAAtyd+5Jv3zNuQgi/OAmbhFXkmAOq3GA8Q9crobn/EOH33S3tcpmWGImyqMLJrc2amOrDhZxwjLcAxF5tyip9pkcDEL3e/AHtNeYk9PSyyVfwKl5r9xfCg+JPe75AHCf0soy6I7u6idboQ/K80Uc5wqNlpbNuENCpcuLl3u33xzmrgmxh9ZUfc1v5QTxL3Kt2SBXraa0vCGzieDBK9hRkPa02Mg7TTphiPy4CjGmLRdmAUm2F7EhCcdRS5hniXVyZ2dcPD2Y8vhgh3jGKIuSbthotL/tzv04Odt6Pjp0KSfAyexEBBw7GCRKQmq4VR3o4nlMZPhmwo2k9riJNYwOBkr5kZqqx5oojZvBpRLUSrChZ9JTJGAAcCx4i5HB1ICAxpY4OHIo3KNXa+lhIBZX0KPKLwvTQOHgVcOBakcbceUTuXDTBU3nf+ZWeLot8rFS73kEMfAOBCPA1gRUQ1g0Sxg/NI3A3tqnSByDx/0kSDpsoahwzJ1+jcKANl0BpV/sy6ZtHtKfUAp+WSrA7MjeffJnnF/nxi8oEq5INCSKlAYK7VgAaQOa3c5gDtmHAukjJ/6y7z4u8Q2mDQosmhXsCnZwAAAA';

/** Glow under the logo tile, in the dashboard's accent blue (#58a6ff, the colour of its links and focus rings). */
export const LOCKED_ACCENT_SHADOW = 'rgba(88, 166, 255, 0.45)';
