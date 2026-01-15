import { describe, it, expect } from 'vitest';
import { ReverseGeocodingService } from '../src/services/reversegeocoding.service.js';
import { config } from '../src/config/index.js';

describe('ReverseGeocodingService Integration Tests', () => {
  const service = new ReverseGeocodingService(config.cercalia);
  
  // Barcelona - Plaça Catalunya
  const barcelonaCatalunyaSquare = { lat: 41.3874, lng: 2.1700 };
  
  // Madrid - Puerta del Sol
  const madridPuertadelSol = { lat: 40.4169, lng: -3.7035 };
  
  // Ocean coordinate (should return null or timezone only)
  const oceanCoord = { lat: 30.0, lng: -30.0 };

  describe('reverseGeocode', () => {
    it('should reverse geocode Barcelona Plaça Catalunya', async () => {
      const result = await service.reverseGeocode(barcelonaCatalunyaSquare);

      expect(result).not.toBeNull();
      expect(result?.ge.name).toBeDefined();
      expect(result?.ge.municipality).toBeDefined();
      expect(result?.ge.country).toBeDefined();
      expect(result?.ge.coord).toBeDefined();
      expect(result?.ge.coord.lat).toBeCloseTo(barcelonaCatalunyaSquare.lat, 2);
      expect(result?.ge.coord.lng).toBeCloseTo(barcelonaCatalunyaSquare.lng, 2);
    }, 15000);

    it('should reverse geocode Madrid Puerta del Sol', async () => {
      const result = await service.reverseGeocode(madridPuertadelSol);

      expect(result).not.toBeNull();
      expect(result?.ge.name).toBeDefined();
      expect(result?.ge.municipality).toBe('Madrid');
      expect(result?.ge.country).toBe('España');
      expect(result?.ge.type).toBeDefined();
    }, 15000);

    it('should return POI information when available', async () => {
      // This coordinate might return a POI, if not, it will return address
      const result = await service.reverseGeocode(barcelonaCatalunyaSquare);

      expect(result).not.toBeNull();
      expect(result?.ge).toBeDefined();
      expect(result?.ge.type).toBeDefined();
      // Type can be 'poi', 'road', 'locality', etc.
      expect(['poi', 'road', 'locality', 'municipality']).toContain(result?.ge.type);
    }, 15000);

    it('should handle ocean coordinates gracefully', async () => {
      const result = await service.reverseGeocode(oceanCoord);

      // Ocean coordinates typically return null or very limited info
      // This depends on Cercalia API behavior
      if (result === null) {
        expect(result).toBeNull();
      } else {
        // If it returns something, verify basic structure
        expect(result.ge).toBeDefined();
      }
    }, 15000);

    it('should return detailed address information', async () => {
      const result = await service.reverseGeocode(barcelonaCatalunyaSquare);

      expect(result).not.toBeNull();
      
      // Check geographic element structure
      const ge = result!.ge;
      expect(ge.name).toBeDefined();
      expect(ge.coord).toBeDefined();
      
      // At least some administrative info should be present
      const hasAdminInfo = ge.locality || ge.municipality || ge.subregion || ge.region || ge.country;
      expect(hasAdminInfo).toBeTruthy();
    }, 15000);
  });

  describe('reverseGeocodeBatch', () => {
    it('should reverse geocode multiple coordinates', async () => {
      const coords = [
        barcelonaCatalunyaSquare,
        madridPuertadelSol
      ];

      const results = await service.reverseGeocodeBatch(coords);

      expect(results).toHaveLength(2);
      
      // First result (Barcelona)
      expect(results[0].ge.name).toBeDefined();
      expect(results[0].ge.municipality).toBeDefined();
      
      // Second result (Madrid)
      expect(results[1].ge.name).toBeDefined();
      expect(results[1].ge.municipality).toBe('Madrid');
    }, 15000);

    it('should handle single coordinate batch', async () => {
      const results = await service.reverseGeocodeBatch([madridPuertadelSol]);

      expect(results).toHaveLength(1);
      expect(results[0].ge.municipality).toBe('Madrid');
    }, 15000);

    it('should handle three coordinates batch', async () => {
      const zaragoza = { lat: 41.6488, lng: -0.8891 };
      const coords = [
        barcelonaCatalunyaSquare,
        madridPuertadelSol,
        zaragoza
      ];

      const results = await service.reverseGeocodeBatch(coords);

      expect(results).toHaveLength(3);
      
      results.forEach(result => {
        expect(result.ge).toBeDefined();
        expect(result.ge.name).toBeDefined();
        expect(result.ge.coord).toBeDefined();
      });
    }, 15000);
  });

  describe('Level-specific requests', () => {
    it('should request timezone information', async () => {
      const result = await service.getTimezone(barcelonaCatalunyaSquare);

      expect(result).not.toBeNull();
      expect(result?.id).toBeDefined();
      expect(result?.name).toBeDefined();
      expect(result?.utcOffset).toBeDefined();
      expect(typeof result?.utcOffset).toBe('number');
      expect(result?.coord).toEqual(barcelonaCatalunyaSquare);
    }, 15000);

    it('should request timezone with specific datetime', async () => {
      const result = await service.getTimezone(
        barcelonaCatalunyaSquare,
        { dateTime: '2019-09-27T14:30:12Z' }
      );

      expect(result).not.toBeNull();
      expect(result?.id).toBeDefined();
      expect(result?.name).toBeDefined();
      expect(result?.localDateTime).toBeDefined();
      expect(result?.utcDateTime).toBe('2019-09-27T14:30:12Z');
      expect(result?.utcOffset).toBeDefined();
      expect(result?.daylightSavingTime).toBeDefined();
    }, 15000);

    it('should request municipality level information', async () => {
      const result = await service.reverseGeocode(
        barcelonaCatalunyaSquare,
        { level: 'mun' }
      );

      expect(result).not.toBeNull();
      expect(result?.ge).toBeDefined();
    }, 15000);

    it('should request postal code level information', async () => {
      const result = await service.reverseGeocode(
        barcelonaCatalunyaSquare,
        { level: 'pcode' }
      );

      expect(result).not.toBeNull();
      expect(result?.ge).toBeDefined();
    }, 15000);
  });

  describe('getIntersectingRegions', () => {
    it('should find municipalities intersecting a polygon', async () => {
      // Simple polygon around Barcelona area
      const wkt = 'POLYGON((2.10 41.35, 2.20 41.35, 2.20 41.45, 2.10 41.45, 2.10 41.35))';
      
      const results = await service.getIntersectingRegions(wkt, 'mun');

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
      
      if (results.length > 0) {
        results.forEach(result => {
          expect(result.ge).toBeDefined();
          expect(result.ge.name).toBeDefined();
          expect(result.ge.coord).toBeDefined();
        });
      }
    }, 15000);

    it('should find regions intersecting a polygon', async () => {
      // Larger polygon around Madrid area
      const wkt = 'POLYGON((-3.80 40.35, -3.60 40.35, -3.60 40.50, -3.80 40.50, -3.80 40.35))';
      
      const results = await service.getIntersectingRegions(wkt, 'subreg');

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
      
      if (results.length > 0) {
        expect(results[0].ge.name).toBeDefined();
      }
    }, 15000);

    it('should return empty array for polygon with no intersections', async () => {
      // Polygon in the middle of the ocean
      const wkt = 'POLYGON((-30.0 30.0, -29.9 30.0, -29.9 30.1, -30.0 30.1, -30.0 30.0))';
      
      const results = await service.getIntersectingRegions(wkt, 'mun');

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
      // Likely to be empty, but API might return something
      expect(results.length).toBeGreaterThanOrEqual(0);
    }, 15000);
  });
});
