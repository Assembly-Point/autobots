// @ts-check
// Applies text size, density and motion before any other module draws, so the first paint (and the splash) already
// follows them. app.js imports this first.
import { applyPrefs, loadPrefs } from './prefs.js';

applyPrefs(loadPrefs());
