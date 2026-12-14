import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
const { SEASONS, easterSunday, seasonOn, seasonOverride, currentSeason, msUntilTomorrow } = await import('../ui/lib/' + 'seasons.js');

// Local-time dates: the calendar works on the viewer's own day.
const on = (y: number, m: number, d: number): string | null => seasonOn(new Date(y, m - 1, d, 12))?.id ?? null;

describe('holiday calendar', () => {
  it('knows Easter Sunday', () => {
    const iso = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    assert.equal(iso(easterSunday(2026)), '2026-4-5');
    assert.equal(iso(easterSunday(2027)), '2027-3-28');
  });
  it('picks the holiday for a date, and nothing in between', () => {
    assert.equal(on(2026, 12, 1), 'christmas');
    assert.equal(on(2026, 12, 26), 'christmas');
    assert.equal(on(2026, 12, 27), 'newyear');
    assert.equal(on(2027, 1, 2), 'newyear');
    assert.equal(on(2027, 1, 3), null);
    assert.equal(on(2027, 2, 14), 'valentine');
    assert.equal(on(2027, 3, 17), 'stpatrick');
    assert.equal(on(2026, 10, 14), null);
    assert.equal(on(2026, 10, 31), 'halloween');
    assert.equal(on(2026, 11, 2), null);
    assert.equal(on(2026, 7, 4), null);
  });
  it('wears the Easter icon the week before Easter Sunday and on Easter Monday', () => {
    assert.equal(on(2027, 3, 21), 'easter');
    assert.equal(on(2027, 3, 29), 'easter');
    assert.equal(on(2027, 3, 30), null);
    assert.equal(on(2027, 3, 20), null);
  });
  it('lets ?season= preview a holiday or force the plain icon, and ignores anything else', () => {
    assert.equal(seasonOverride('?season=halloween')?.id, 'halloween');
    assert.equal(seasonOverride('?season=none'), null);
    assert.equal(seasonOverride('?season=bogus'), undefined);
    assert.equal(seasonOverride(''), undefined);
    const july = new Date(2026, 6, 4, 12);
    assert.equal(currentSeason(july, '?season=christmas')?.id, 'christmas');
    assert.equal(currentSeason(new Date(2026, 11, 25, 12), '?season=none'), null);
    assert.equal(currentSeason(july, ''), null);
  });
  it('re-checks just after the next local midnight', () => {
    const ms = msUntilTomorrow(new Date(2026, 11, 25, 23, 0, 0));
    assert.equal(ms, 3_600_000 + 1000);
  });
});

describe('the shipped seasonal PNGs', () => {
  // One 180px (home screen) and one 32px (tab) per holiday, real PNGs of the right size.
  for (const { id } of SEASONS as { id: string }[]) {
    for (const size of [180, 32]) {
      it(`${id}-${size}.png is a ${size}x${size} PNG`, () => {
        const b = readFileSync(new URL(`../ui/seasonal/${id}-${size}.png`, import.meta.url));
        assert.equal(b.subarray(1, 4).toString('latin1'), 'PNG');
        assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [size, size]);
      });
    }
  }
});
