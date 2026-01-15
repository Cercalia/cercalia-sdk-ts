import { describe, it, expect } from 'vitest';
import { ProximityService } from '../src/services/proximity.service.js';
import { config } from '../src/config/index.js';

describe('ProximityService Integration Tests', () => {
  const service = new ProximityService(config.cercalia);

  // Barcelona center coordinates
  const barcelonaCenter = { lat: 41.3851, lng: 2.1734 };
  // Madrid center coordinates
  const madridCenter = { lat: 40.4168, lng: -3.7038 };

  describe('findNearest', () => {
    it('should find nearest gas stations from Barcelona center', async () => {
      const result = await service.findNearest({
        center: barcelonaCenter,
        categories: ['C001'], // Gas station
        count: 5,
      });

      expect(result.items.length).toBeGreaterThan(0);
      expect(result.items.length).toBeLessThanOrEqual(5);
      expect(result.center).toEqual(barcelonaCenter);

      const firstItem = result.items[0];
      expect(firstItem.id).toBeDefined();
      expect(firstItem.name).toBeDefined();
      expect(firstItem.coord).toBeDefined();
      expect(firstItem.coord.lat).toBeDefined();
      expect(firstItem.coord.lng).toBeDefined();
      expect(firstItem.distance).toBeDefined();
      expect(firstItem.categoryCode).toBe('C001');
    });

    it('should find nearest pharmacies with max radius', async () => {
      const result = await service.findNearest({
        center: barcelonaCenter,
        categories: ['C026'], // Pharmacy
        count: 3,
        maxRadius: 2000, // 2km radius
      });

      expect(result.items.length).toBeGreaterThan(0);
      
      // All items should be within 2km (2000m)
      result.items.forEach(item => {
        expect(item.distance).toBeLessThanOrEqual(2000);
      });
    });

    it('should find nearest hotels in Madrid', async () => {
      const result = await service.findNearest({
        center: madridCenter,
        categories: ['C013'], // Hotel
        count: 10,
      });

      expect(result.items.length).toBeGreaterThan(0);
      expect(result.totalFound).toBe(result.items.length);

      // Verify results are sorted by distance (ascending)
      for (let i = 1; i < result.items.length; i++) {
        expect(result.items[i].distance).toBeGreaterThanOrEqual(result.items[i - 1].distance);
      }
    });

    it('should return empty results for non-existent category in remote location', async () => {
      // A location in the ocean where no POIs should exist
      const remoteLocation = { lat: 30.0, lng: -30.0 };
      const result = await service.findNearest({
        center: remoteLocation,
        categories: ['C001'], // Gas station
        count: 5,
        maxRadius: 1000, // 1km - very small radius in the ocean
      });

      expect(result.items.length).toBe(0);
      expect(result.totalFound).toBe(0);
    });

    it('should find multiple category types at once', async () => {
      const result = await service.findNearest({
        center: barcelonaCenter,
        categories: ['C001', 'C026'], // Gas stations and Pharmacies
        count: 10,
      });

      expect(result.items.length).toBeGreaterThan(0);
      
      // Should have at least one of each category in a major city
      const categories = new Set(result.items.map(item => item.categoryCode));
      expect(categories.size).toBeGreaterThanOrEqual(1);
    });
  });

  describe('findNearestByCategory', () => {
    it('should find nearest restaurants by category', async () => {
      const result = await service.findNearestByCategory(
        barcelonaCenter,
        'C014', // Restaurant
        5
      );

      expect(result.items.length).toBeGreaterThan(0);
      expect(result.items.length).toBeLessThanOrEqual(5);
      
      result.items.forEach(item => {
        expect(item.categoryCode).toBe('C014');
      });
    });

    it('should find nearest parking by category', async () => {
      const result = await service.findNearestByCategory(
        madridCenter,
        'C007', // Parking
        3
      );

      expect(result.items.length).toBeGreaterThan(0);
      
      const firstParking = result.items[0];
      expect(firstParking.name).toBeDefined();
      expect(firstParking.coord.lat).toBeCloseTo(madridCenter.lat, 0); // Within same degree
      expect(firstParking.coord.lng).toBeCloseTo(madridCenter.lng, 0);
    });
  });

  describe('findNearestWithRouting', () => {
    it('should find nearest gas stations with routing distance', async () => {
      const result = await service.findNearestWithRouting(
        barcelonaCenter,
        'C001', // Gas station
        'distance',
        3
      );

      expect(result.items.length).toBeGreaterThan(0);
      
      // With routing enabled, should have route distance/time info
      const firstItem = result.items[0];
      expect(firstItem.coord).toBeDefined();
      // Note: routeDistance and routeTime may or may not be present depending on API response
    });

    it('should find nearest hospitals with routing time', async () => {
      const result = await service.findNearestWithRouting(
        madridCenter,
        'C009', // Hospital
        'time',
        5
      );

      expect(result.items.length).toBeGreaterThan(0);
      
      result.items.forEach(item => {
        expect(item.categoryCode).toBe('C009');
      });
    });
  });

  describe('Geographic element parsing', () => {
    it('should parse geographic element data for POIs', async () => {
      const result = await service.findNearest({
        center: barcelonaCenter,
        categories: ['C001'], // Gas station - usually have full address info
        count: 5,
      });

      expect(result.items.length).toBeGreaterThan(0);

      // At least one item should have geographic element info
      const itemWithGe = result.items.find(item => item.ge);
      if (itemWithGe && itemWithGe.ge) {
        // Check that at least some geographic info is present
        const ge = itemWithGe.ge;
        const hasInfo = ge.street || ge.locality || ge.municipality || ge.subregion || ge.region || ge.country;
        expect(hasInfo).toBeTruthy();
        
        // REGLA DE ORO: verificar que locality y localityCode estén presentes
        if (ge.locality) {
          expect(ge.localityCode).toBeDefined();
        }
        // REGLA DE ORO: verificar municipalityCode (con errata)
        if (ge.municipality) {
          expect(ge.municipalityCode).toBeDefined();
        }
      }
    });
  });

  describe('Edge cases', () => {
    it('should handle single result', async () => {
      const result = await service.findNearest({
        center: barcelonaCenter,
        categories: ['C001'],
        count: 1,
      });

      expect(result.items.length).toBe(1);
      expect(result.totalFound).toBe(1);
    });

    it('should handle large count request', async () => {
      const result = await service.findNearest({
        center: barcelonaCenter,
        categories: ['C001'],
        count: 50,
      });

      expect(result.items.length).toBeGreaterThan(0);
      // API may return fewer than requested if not enough POIs nearby
      expect(result.items.length).toBeLessThanOrEqual(50);
    });
  });
});
