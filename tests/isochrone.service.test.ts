import { describe, it, expect } from 'vitest';
import { IsochroneService } from '../src/services/isochrone.service.js';
import { config } from '../src/config/index.js';

describe('IsochroneService Integration Tests', () => {
  const service = new IsochroneService(config.cercalia);
  const barcelona = { lat: 41.3851, lng: 2.1734 };
  const madrid = { lat: 40.4168, lng: -3.7038 };

  describe('calculate', () => {
    it('should calculate time-based isochrone correctly (10 minutes)', async () => {
      const result = await service.calculate(barcelona, {
        value: 10, // 10 minutes
        weight: 'time'
      });

      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('POLYGON');
      expect(result.center).toEqual(barcelona);
      expect(result.value).toBe(10);
      expect(result.weight).toBe('time');
      expect(result.level).toBe('600000'); // 10 * 60 * 1000 ms
    }, 15000);

    it('should calculate time-based isochrone for different duration (5 minutes)', async () => {
      const result = await service.calculate(madrid, {
        value: 5, // 5 minutes
        weight: 'time'
      });

      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('POLYGON');
      expect(result.center).toEqual(madrid);
      expect(result.value).toBe(5);
      expect(result.weight).toBe('time');
      expect(result.level).toBe('300000'); // 5 * 60 * 1000 ms
    }, 15000);

    it('should calculate distance-based isochrone correctly (1000 meters)', async () => {
      const result = await service.calculate(barcelona, {
        value: 1000, // 1000 meters
        weight: 'distance'
      });

      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('POLYGON');
      expect(result.level).toBe('1000');
      expect(result.weight).toBe('distance');
      expect(result.value).toBe(1000);
    }, 15000);

    it('should calculate distance-based isochrone for 2000 meters', async () => {
      const result = await service.calculate(madrid, {
        value: 2000, // 2000 meters
        weight: 'distance'
      });

      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('POLYGON');
      expect(result.level).toBe('2000');
      expect(result.weight).toBe('distance');
      expect(result.value).toBe(2000);
    }, 15000);

    it('should use default weight (time) when not specified', async () => {
      const result = await service.calculate(barcelona, {
        value: 15 // 15 minutes (default weight is time)
      });

      expect(result.wkt).toBeDefined();
      expect(result.weight).toBe('time');
      expect(result.value).toBe(15);
      expect(result.level).toBe('900000'); // 15 * 60 * 1000 ms
    }, 30000);
  });

  describe('calculateMultiple', () => {
    it('should calculate multiple time-based isochrones', async () => {
      const values = [5, 10];
      const result = await service.calculateMultiple(barcelona, values, { weight: 'time' });

      expect(result).toHaveLength(2);
      
      // First isochrone (5 minutes)
      expect(result[0].value).toBe(5);
      expect(result[0].level).toBe('300000'); // 5 * 60 * 1000
      expect(result[0].wkt).toBeDefined();
      expect(result[0].wkt).toContain('POLYGON');
      
      // Second isochrone (10 minutes)
      expect(result[1].value).toBe(10);
      expect(result[1].level).toBe('600000'); // 10 * 60 * 1000
      expect(result[1].wkt).toBeDefined();
      expect(result[1].wkt).toContain('POLYGON');
    }, 15000);

    it('should calculate multiple distance-based isochrones', async () => {
      const values = [500, 1000, 1500];
      const result = await service.calculateMultiple(madrid, values, { weight: 'distance' });

      expect(result).toHaveLength(3);
      
      expect(result[0].value).toBe(500);
      expect(result[0].level).toBe('500');
      expect(result[0].weight).toBe('distance');
      
      expect(result[1].value).toBe(1000);
      expect(result[1].level).toBe('1000');
      expect(result[1].weight).toBe('distance');
      
      expect(result[2].value).toBe(1500);
      expect(result[2].level).toBe('1500');
      expect(result[2].weight).toBe('distance');
    }, 15000);

    it('should calculate single isochrone with multiple values array', async () => {
      const values = [10];
      const result = await service.calculateMultiple(barcelona, values);

      expect(result).toHaveLength(1);
      expect(result[0].wkt).toBeDefined();
      expect(result[0].level).toBe('600000'); // 10 * 60 * 1000
    }, 15000);
  });

  describe('Method options', () => {
    it('should respect method option (concavehull vs convexhull)', async () => {
      const resultConcave = await service.calculate(barcelona, {
        value: 10,
        weight: 'time',
        method: 'concavehull'
      });

      const resultConvex = await service.calculate(barcelona, {
        value: 10,
        weight: 'time',
        method: 'convexhull'
      });

      expect(resultConcave.wkt).toBeDefined();
      expect(resultConvex.wkt).toBeDefined();
      // Both should return valid polygons, but shapes may differ
    }, 20000);
  });

  describe('Error handling', () => {
    it('should handle invalid coordinates gracefully', async () => {
      const invalidCoord = { lat: 999, lng: 999 };
      
      await expect(service.calculate(invalidCoord, { value: 10 }))
        .rejects.toThrow();
    }, 15000);

    it('should handle zero value gracefully', async () => {
      await expect(service.calculate(barcelona, { value: 0 }))
        .rejects.toThrow();
    }, 15000);
  });
});
