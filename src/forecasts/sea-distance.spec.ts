import { distanceKm } from './sea-distance.js';

describe('distanceKm', () => {
  it('measures the distance from Barcelona to the sea cell of its marine forecast', () => {
    // Coordinates from the Geocoding API and from the Marine API response.
    const barcelona = { latitude: 41.38879, longitude: 2.15899 };
    const seaCell = { latitude: 41.291664, longitude: 2.2083435 };
    expect(distanceKm(barcelona, seaCell)).toBeCloseTo(11.56, 2);
  });

  it('is 0 for the same point', () => {
    const point = { latitude: -33.86, longitude: 151.21 };
    expect(distanceKm(point, point)).toBe(0);
  });
});
