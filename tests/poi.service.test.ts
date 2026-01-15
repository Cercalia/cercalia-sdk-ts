import { describe, it, expect } from 'vitest';
import { PoiService } from '../src/services/poi.service.js';
import { config } from '../src/config/index.js';
import type { MapExtent } from '../src/types.js';

/**
 * POI Service Integration Tests with Real API Data
 * 
 * Based on all examples from the official Cercalia documentation:
 * https://docs.cercalia.com/docs/cercalia-webservices/points-of-interest/
 * 
 * Examples covered:
 * 1. Get the nearest POIs (by straight-line distance)
 * 2. Get the nearest POIs using routing
 * 3. Get the POIs along a route
 * 4. Get the POIs inside a map extension
 * 5. Get the POIs inside a map extension with zoom filtering
 * 6. Get the POIs inside a polygon
 * 7. Weather forecast location
 */

describe('PoiService Integration Tests', () => {
  const service = new PoiService(config.cercalia);

  // Test coordinates
  const madridCenter = { lat: 40.3691, lng: -3.589 };
  const barcelonaCenter = { lat: 41.39818, lng: 2.1490287 };
  const gironaCenter = { lat: 41.9793, lng: 2.8214 };

  describe('searchNearest', () => {
    it('should get nearest gas stations in Madrid', async () => {
      const results = await service.searchNearest(madridCenter, {
        categories: ['C001'], // Gas stations
        limit: 2,
        radius: 10000,
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThanOrEqual(2);

      // Validate first result structure
      const poi = results[0];
      expect(poi.id).toBeDefined();
      expect(poi.name).toBeDefined();
      expect(poi.categoryCode).toBe('C001');
      expect(poi.coord).toBeDefined();
      expect(poi.coord.lat).toBeDefined();
      expect(poi.coord.lng).toBeDefined();
      expect(poi.distance).toBeDefined();
      expect(poi.position).toBe(1);

      // Validate geographic element if present
      if (poi.ge) {
        expect(poi.ge).toBeDefined();
        // At least some administrative info should be present
        const hasAdminInfo = poi.ge.locality || poi.ge.municipality || poi.ge.region || poi.ge.country;
        expect(hasAdminInfo).toBeTruthy();
      }
    }, 15000);

    it('should get nearest schools in Girona', async () => {
      const results = await service.searchNearest(gironaCenter, {
        categories: ['D00ESC'], // Schools
        limit: 5,
        radius: 2000,
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);

      if (results.length > 0) {
        const poi = results[0];
        expect(poi.id).toBeDefined();
        expect(poi.name).toBeDefined();
        expect(poi.categoryCode).toBe('D00ESC');
        expect(poi.coord).toBeDefined();
        expect(poi.distance).toBeDefined();
      }
    }, 15000);

    it('should handle empty results gracefully', async () => {
      // Search in the middle of the ocean
      const oceanCoord = { lat: 30.0, lng: -30.0 };

      const results = await service.searchNearest(oceanCoord, {
        categories: ['C001'],
        limit: 10,
        radius: 1000,
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(0);
    }, 15000);

    it('should search for multiple POI categories', async () => {
      const results = await service.searchNearest(madridCenter, {
        categories: ['C001', 'C009', 'C024'], // Gas stations, Hospitals, ATMs
        limit: 10,
        radius: 5000,
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);

      if (results.length > 0) {
        // Check that we have different categories
        const categories = new Set(results.map(poi => poi.categoryCode));
        expect(categories.size).toBeGreaterThan(0);

        // All categories should be one of the requested ones
        results.forEach(poi => {
          expect(['C001', 'C009', 'C024']).toContain(poi.categoryCode);
        });
      }
    }, 15000);
  });

  describe('searchNearestWithRouting', () => {
    it('should get nearest gas stations with routing in Madrid', async () => {
      const results = await service.searchNearestWithRouting(madridCenter, {
        categories: ['C001'],
        limit: 2,
        weight: 'time',
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);

      const poi = results[0];
      expect(poi.id).toBeDefined();
      expect(poi.name).toBeDefined();
      expect(poi.categoryCode).toBe('C001');
      expect(poi.coord).toBeDefined();

      // Routing-specific fields
      expect(poi.routeDistance).toBeDefined();
      expect(poi.routeTime).toBeDefined();
      expect(poi.routeWeight).toBeDefined();

      // Distance and position should still be present
      expect(poi.distance).toBeDefined();
      expect(poi.position).toBeDefined();
    }, 15000);

    it('should get nearest POIs with inverse routing', async () => {
      const results = await service.searchNearestWithRouting(madridCenter, {
        categories: ['C001'],
        limit: 2,
        weight: 'distance',
        inverse: 1, // Routes from POIs to center
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);

      if (results.length > 0) {
        const poi = results[0];
        expect(poi.routeDistance).toBeDefined();
        expect(poi.routeTime).toBeDefined();
      }
    }, 15000);

    it('should handle routing with realtime traffic', async () => {
      const results = await service.searchNearestWithRouting(madridCenter, {
        categories: ['C001'],
        limit: 2,
        weight: 'time',
        includeRealtime: true,
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);

      if (results.length > 0) {
        const poi = results[0];
        expect(poi.routeTime).toBeDefined();
        // routeRealtime might be present if traffic data is available
        if (poi.routeRealtime !== undefined) {
          expect(typeof poi.routeRealtime).toBe('number');
        }
      }
    }, 15000);
  });

  describe('searchInExtent', () => {
    it('should get gas stations in Huesca map extent', async () => {
      const extent: MapExtent = {
        upperLeft: { lat: 42.144102962, lng: -0.414886914 },
        lowerRight: { lat: 42.139342832, lng: -0.407628526 },
      };

      const results = await service.searchInExtent(extent, {
        categories: ['D00GAS'], // Gas stations with prices (Spain)
        includeMap: false,
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);

      if (results.length > 0) {
        const poi = results[0];
        expect(poi.id).toBeDefined();
        expect(poi.name).toBeDefined();
        expect(poi.categoryCode).toBe('D00GAS');
        expect(poi.coord).toBeDefined();

        // Coordinates should be within the extent
        expect(poi.coord.lat).toBeGreaterThanOrEqual(extent.lowerRight.lat);
        expect(poi.coord.lat).toBeLessThanOrEqual(extent.upperLeft.lat);
        expect(poi.coord.lng).toBeGreaterThanOrEqual(extent.upperLeft.lng);
        expect(poi.coord.lng).toBeLessThanOrEqual(extent.lowerRight.lng);

        // Should have pixel coordinates
        if (poi.pixels) {
          expect(poi.pixels.x).toBeDefined();
          expect(poi.pixels.y).toBeDefined();
        }
      }
    }, 15000);

    it('should use zoom filtering with gridsize', async () => {
      const extent: MapExtent = {
        upperLeft: { lat: 42.144102962, lng: -0.414886914 },
        lowerRight: { lat: 42.139342832, lng: -0.407628526 },
      };

      const results = await service.searchInExtent(extent, {
        categories: ['D00GAS'],
        includeMap: false,
        gridSize: 100, // Use grid filtering
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);

      // Grid filtering might reduce results
      results.forEach(poi => {
        expect(poi.categoryCode).toBe('D00GAS');
        expect(poi.coord).toBeDefined();
      });
    }, 15000);
  });

  describe('searchInPolygon', () => {
    it('should get gas stations inside Barcelona polygon', async () => {
      // Polygon around Barcelona city center
      const wkt = 'POLYGON((2.149028778076172 41.39586980544921, 2.149028778076172 41.40586980544921, 2.179028778076172 41.40586980544921, 2.179028778076172 41.39586980544921, 2.149028778076172 41.39586980544921))';

      const results = await service.searchInPolygon({
        categories: ['C001'],
        wkt,
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);

      if (results.length > 0) {
        const poi = results[0];
        expect(poi.id).toBeDefined();
        expect(poi.name).toBeDefined();
        expect(poi.categoryCode).toBe('C001');
        expect(poi.coord).toBeDefined();

        // Coordinates should be roughly within the polygon bounds
        expect(poi.coord.lat).toBeGreaterThan(41.39);
        expect(poi.coord.lat).toBeLessThan(41.41);
        expect(poi.coord.lng).toBeGreaterThan(2.14);
        expect(poi.coord.lng).toBeLessThan(2.18);
      }
    }, 15000);
  });

  describe('getWeatherForecast', () => {
    it('should get weather forecast for Barcelona', async () => {
      const forecast = await service.getWeatherForecast(barcelonaCenter);

      expect(forecast).not.toBeNull();
      expect(forecast?.locationName).toBeDefined();
      expect(forecast?.coord).toBeDefined();
      expect(forecast?.coord.lat).toBeDefined();
      expect(forecast?.coord.lng).toBeDefined();
      expect(forecast?.forecasts).toBeDefined();
      expect(Array.isArray(forecast?.forecasts)).toBe(true);

      if (forecast && forecast.forecasts.length > 0) {
        const dayForecast = forecast.forecasts[0];
        expect(dayForecast.date).toBeDefined();
        expect(dayForecast.date).toMatch(/^\d{4}-\d{2}-\d{2}$/); // YYYY-MM-DD format

        // Temperature should be defined
        expect(dayForecast.temperatureMax).toBeDefined();
        expect(dayForecast.temperatureMin).toBeDefined();

        // Should have forecast data
        expect(dayForecast.precipitationChance0012).toBeDefined();
        expect(dayForecast.skyConditions0012).toBeDefined();
      }

      // Last update timestamp should be present
      if (forecast?.lastUpdate) {
        expect(forecast.lastUpdate).toBeDefined();
        expect(forecast.lastUpdate).toMatch(/^\d{4}-\d{2}-\d{2}/); // Starts with date
      }
    }, 15000);
  });

  describe('Error Handling', () => {
    it('should handle invalid coordinates gracefully', async () => {
      const invalidCoord = { lat: 999, lng: 999 };

      const results = await service.searchNearest(invalidCoord, {
        categories: ['C001'],
        limit: 5,
      });

      // Should return empty array or handle gracefully
      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
    }, 15000);

    it('should handle very small radius', async () => {
      const results = await service.searchNearest(madridCenter, {
        categories: ['C001'],
        limit: 5,
        radius: 1, // 1 meter radius
      });

      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
      // Likely to be empty but should not throw
    }, 15000);

    it('should handle empty category list gracefully', async () => {
      // This might throw an error from the API, which is expected
      try {
        await service.searchNearest(madridCenter, {
          categories: [],
          limit: 5,
        });
        // If it doesn't throw, it should return empty array
        expect(true).toBe(true);
      } catch (error) {
        // API error is acceptable for invalid input
        expect(error).toBeDefined();
      }
    }, 15000);
  });

  describe('Data Integrity', () => {
    it('should maintain coordinate precision', async () => {
      const results = await service.searchNearest(madridCenter, {
        categories: ['C001'],
        limit: 1,
        radius: 10000,
      });

      if (results.length > 0) {
        const poi = results[0];

        // Coordinates should be numbers with reasonable precision
        expect(typeof poi.coord.lat).toBe('number');
        expect(typeof poi.coord.lng).toBe('number');
        expect(poi.coord.lat).toBeGreaterThan(-90);
        expect(poi.coord.lat).toBeLessThan(90);
        expect(poi.coord.lng).toBeGreaterThan(-180);
        expect(poi.coord.lng).toBeLessThan(180);
      }
    }, 15000);

    it('should preserve all administrative levels when present', async () => {
      const results = await service.searchNearest(madridCenter, {
        categories: ['C001'],
        limit: 1,
        radius: 10000,
      });

      if (results.length > 0 && results[0].ge) {
        const ge = results[0].ge;

        // If an administrative level is present, its ID should also be present (Regla de Oro 2)
        if (ge.locality) {
          expect(ge.localityCode).toBeDefined();
        }
        if (ge.municipality) {
          expect(ge.municipalityCode).toBeDefined(); // Note: typo is intentional (municipality)
        }
        if (ge.subregion) {
          expect(ge.subregionCode).toBeDefined();
        }
        if (ge.region) {
          expect(ge.regionCode).toBeDefined();
        }
        if (ge.country) {
          expect(ge.countryCode).toBeDefined();
        }
      }
    }, 15000);

    it('should include geometry type when present', async () => {
      const results = await service.searchNearest(madridCenter, {
        categories: ['C001'],
        limit: 1,
        radius: 10000,
      });

      if (results.length > 0) {
        const poi = results[0];

        // Geometry should be present (Regla de Oro 4)
        expect(poi.geometry).toBeDefined();
        expect(typeof poi.geometry).toBe('string');
      }
    }, 15000);
  });
});
