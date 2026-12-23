import { localDateTimeToDb } from '../core/local-time.js';
import { forecastWindow, needsRefresh, type StoredRange } from './freshness.js';

describe('forecastWindow', () => {
  it("is today and the next 6 days in the location's time zone", () => {
    // 23:30 UTC on 23 December is already 24 December in Madrid, but not in Honolulu.
    const now = new Date('2026-12-23T23:30:00Z');
    expect(forecastWindow('Europe/Madrid', now)).toEqual({
      firstDay: '2026-12-24',
      lastDay: '2026-12-30',
    });
    expect(forecastWindow('Pacific/Honolulu', now)).toEqual({
      firstDay: '2026-12-23',
      lastDay: '2026-12-29',
    });
  });

  it('crosses month and year ends', () => {
    expect(
      forecastWindow('Asia/Tokyo', new Date('2026-12-28T12:00:00Z')),
    ).toEqual({ firstDay: '2026-12-28', lastDay: '2027-01-03' });
  });
});

describe('needsRefresh', () => {
  const window = { firstDay: '2026-12-23', lastDay: '2026-12-29' };
  const fetchedAt = new Date('2026-12-23T10:00:00Z');
  const covering: StoredRange = {
    firstHour: localDateTimeToDb('2026-12-23T00:00'),
    lastHour: localDateTimeToDb('2026-12-29T23:00'),
    updatedAt: fetchedAt,
  };
  const hoursLater = (hours: number) =>
    new Date(fetchedAt.getTime() + hours * 3_600_000);

  it('is needed when nothing is stored', () => {
    expect(
      needsRefresh(
        { firstHour: null, lastHour: null, updatedAt: null },
        window,
        fetchedAt,
        6,
      ),
    ).toBe(true);
  });

  it('is not needed while the data is recent enough and covers the window', () => {
    expect(needsRefresh(covering, window, hoursLater(6), 6)).toBe(false);
  });

  it('is needed once the data is older than its limit', () => {
    expect(needsRefresh(covering, window, hoursLater(6.01), 6)).toBe(true);
    expect(needsRefresh(covering, window, hoursLater(11), 12)).toBe(false);
  });

  it('is needed when the stored hours do not cover every day of the window', () => {
    const nextWindow = { firstDay: '2026-12-24', lastDay: '2026-12-30' };
    expect(needsRefresh(covering, nextWindow, hoursLater(1), 6)).toBe(true);
    expect(
      needsRefresh(
        { ...covering, firstHour: localDateTimeToDb('2026-12-23T01:00') },
        window,
        hoursLater(1),
        6,
      ),
    ).toBe(true);
  });
});
