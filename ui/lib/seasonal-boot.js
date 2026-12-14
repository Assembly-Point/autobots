// @ts-check
// Starts the seasonal tab and home-screen icons (PNGs in ui/seasonal/, made by scripts/make-seasonal-icons.mjs).
// Imported first by the dashboard and by its small pages, so the swap happens before anything else loads.
import { startSeasonalIcons } from './seasonal-icons.js';

// Built from this module's own URL: right at / on the local server, under /autobots/ on the hosted Worker, and after pushState.
startSeasonalIcons({ dir: new URL('../seasonal/', import.meta.url).href });
