import { describe, it, expect } from 'vitest';
import { StaticMapsService } from '../src/services/staticmaps.service.js';
import { config } from '../src/config/index.js';
import type { 
  StaticMapCircle, 
  StaticMapRectangle,
  StaticMapPolyline,
  StaticMapExtent,
} from '../src/types/index.js';

/**
 * Static Maps Service Integration Tests
 * 
 * Based on all examples from the official Cercalia documentation:
 * https://docs.cercalia.com/docs/cercalia-webservices/static-maps/
 * 
 * Examples covered:
 * 1. Paint markers in the map (city with label)
 * 2. Paint polylines, areas and labels (shapes: circle, polyline)
 * 3. Rectangle and circle combination
 * 4. Various shape types: CIRCLE, RECTANGLE, SECTOR, LINE, POLYLINE, LABEL
 */
describe('StaticMapsService Integration Tests', () => {
  const service = new StaticMapsService(config.cercalia);

  describe('Basic map generation', () => {
    /**
     * Example 1: Paint markers in the map
     * URL: https://lb.cercalia.com/services/v2/json?cmd=map&ctn=girona&ctryc=ESP&key=YOUR_API_KEY
     */
    it('should generate static map for Girona city', async () => {
      const result = await service.generateCityMap('girona', 'ESP', {
        width: 350,
        height: 250,
      });

      expect(result.imageUrl).toBeDefined();
      expect(result.imageUrl).toContain('lb.cercalia.com');
      expect(result.imageUrl).toContain('/MapesNG/Cercalia/map/');
      expect(result.width).toBe(350);
      expect(result.height).toBe(250);
      expect(result.format).toBeDefined();
      expect(result.center).toBeDefined();
      expect(result.label).toBeDefined();
    }, 15000);

    it('should generate map for Barcelona', async () => {
      const result = await service.generateCityMap('Barcelona', 'ESP', {
        width: 500,
        height: 400,
      });

      expect(result.imageUrl).toBeDefined();
      expect(result.center).toBeDefined();
      expect(result.center?.lat).toBeGreaterThan(41);
      expect(result.center?.lng).toBeGreaterThan(2);
    }, 15000);

    it('should generate map for Madrid', async () => {
      const result = await service.generateCityMap('Madrid', 'ESP', {
        width: 500,
        height: 400,
      });

      expect(result.imageUrl).toBeDefined();
      expect(result.center).toBeDefined();
      expect(result.center?.lat).toBeCloseTo(37.46, 0);
      expect(result.center?.lng).toBeCloseTo(-2.2850, 0);
    }, 15000);
  });

  describe('Shape rendering', () => {
    /**
     * Example 2: Paint polylines, areas and labels
     * URL: https://lb.cercalia.com/services/v2/json?cmd=map&width=400&height=300&labelop=0&mocs=gdd&cs=gdd&extent=...&shape=...&key=YOUR_API_KEY
     */
    it('should generate map with circle and polyline shapes', async () => {
      const extent: StaticMapExtent = {
        upperLeft: { lat: 41.439132726, lng: 2.003108336 },
        lowerRight: { lat: 41.390497829, lng: 2.197135455 },
      };

      const circle: StaticMapCircle = {
        type: 'CIRCLE',
        outlineColor: { r: 255, g: 0, b: 0, a: 128 },
        outlineSize: 2,
        fillColor: { r: 0, g: 255, b: 0, a: 128 },
        center: { lat: 41.439132726, lng: 2.003108336 },
        radius: 2000,
      };

      const polyline: StaticMapPolyline = {
        type: 'POLYLINE',
        outlineColor: { r: 255, g: 0, b: 0 },
        outlineSize: 2,
        fillColor: { r: 255, g: 0, b: 0 },
        coordinates: [
          { lat: 41.401902461, lng: 2.142455003 },
          { lat: 41.404628181, lng: 2.155965665 },
          { lat: 41.433339308, lng: 2.179860852 },
        ],
      };

      const result = await service.generateMap({
        width: 400,
        height: 300,
        labelOp: 0,
        coordinateSystem: 'gdd',
        extent,
        shapes: [circle, polyline],
      });

      expect(result.imageUrl).toBeDefined();
      expect(result.imageUrl).toContain('lb.cercalia.com');
      expect(result.width).toBe(400);
      expect(result.height).toBe(300);
    }, 15000);

    /**
     * Example 3: Rectangle and circle on Girona
     * URL: https://lb.cercalia.com/services/v2/json?cmd=map&ctn=Girona&shape=[255,0,0|3|0,255,0,128|RECTANGLE|...]&key=YOUR_API_KEY
     */
    it('should generate map with rectangle and circle shapes', async () => {
      const rectangle: StaticMapRectangle = {
        type: 'RECTANGLE',
        outlineColor: { r: 255, g: 0, b: 0 },
        outlineSize: 3,
        fillColor: { r: 0, g: 255, b: 0, a: 128 },
        upperLeft: { lat: 41.98, lng: 2.82 },
        lowerRight: { lat: 41.96, lng: 2.84 },
      };

      const circle: StaticMapCircle = {
        type: 'CIRCLE',
        outlineColor: { r: 255, g: 0, b: 0, a: 128 },
        outlineSize: 10,
        fillColor: { r: 0, g: 255, b: 0, a: 128 },
        center: { lat: 41.96, lng: 2.84 },
        radius: 1000,
      };

      const result = await service.generateMap({
        cityName: 'Girona',
        shapes: [rectangle, circle],
      });

      expect(result.imageUrl).toBeDefined();
      expect(result.imageUrl).toContain('lb.cercalia.com');
    }, 15000);

    it('should generate map with circle shape', async () => {
      const result = await service.generateMapWithCircle(
        { lat: 41.3851, lng: 2.1734 },
        2000,
        {
          outlineColor: { r: 0, g: 0, b: 255, a: 200 },
          outlineSize: 3,
          fillColor: { r: 0, g: 100, b: 255, a: 100 },
        },
        { width: 400, height: 300 }
      );

      expect(result.imageUrl).toBeDefined();
    }, 15000);

    it('should generate map with polyline', async () => {
      const result = await service.generateMapWithPolyline(
        [
          { lat: 41.3851, lng: 2.1734 },
          { lat: 41.4034, lng: 2.1741 },
          { lat: 41.4100, lng: 2.1900 },
        ],
        { outlineColor: { r: 255, g: 100, b: 0 }, outlineSize: 3 },
        { width: 400, height: 300 }
      );

      expect(result.imageUrl).toBeDefined();
    }, 15000);

    it('should generate map with line between two points', async () => {
      const result = await service.generateMapWithLine(
        { lat: 41.3851, lng: 2.1734 },
        { lat: 41.4034, lng: 2.1741 },
        { outlineColor: { r: 0, g: 255, b: 0 }, outlineSize: 5 },
        { width: 400, height: 300 }
      );

      expect(result.imageUrl).toBeDefined();
    }, 15000);
  });

  describe('Markers', () => {
    it('should generate map with markers', async () => {
      const result = await service.generateMapWithMarkers(
        [
          { coord: { lat: 41.3851, lng: 2.1734 }, icon: 1 },
          { coord: { lat: 41.4034, lng: 2.1741 }, icon: 2 },
        ],
        { width: 400, height: 300 }
      );

      expect(result.imageUrl).toBeDefined();
    }, 15000);

    it('should generate map with single marker', async () => {
      const result = await service.generateMapWithMarkers(
        [
          { coord: { lat: 40.4168, lng: -3.7038 }, icon: 1 },
        ],
        { width: 400, height: 300 }
      );

      expect(result.imageUrl).toBeDefined();
    }, 15000);
  });

  describe('Image download', () => {
    it('should download map image', async () => {
      const result = await service.generateCityMap('Madrid', 'ESP', {
        width: 200,
        height: 150,
      });

      expect(result.imageUrl).toBeDefined();

      const imageBuffer = await service.downloadImage(result.imageUrl!);

      expect(imageBuffer).toBeDefined();
      expect(imageBuffer.byteLength).toBeGreaterThan(0);
    }, 15000);

    it('should generate map and return image data directly', async () => {
      const result = await service.generateMapAsImage({
        cityName: 'Valencia',
        countryCode: 'ESP',
        width: 200,
        height: 150,
      });

      expect(result.imageData).toBeDefined();
      expect(result.imageData!.byteLength).toBeGreaterThan(0);
    }, 15000);
  });

  describe('Multiple cities', () => {
    it('should generate maps for different Spanish cities', async () => {
      const cities = ['Sevilla', 'Bilbao', 'Zaragoza'];

      for (const city of cities) {
        const result = await service.generateCityMap(city, 'ESP');
        expect(result.imageUrl).toBeDefined();
        expect(result.label).toBeDefined();
      }
    }, 30000);
  });

  describe('Different dimensions', () => {
    it('should respect custom dimensions', async () => {
      const result = await service.generateCityMap('Barcelona', 'ESP', {
        width: 800,
        height: 600,
      });

      expect(result.width).toBe(800);
      expect(result.height).toBe(600);
    }, 15000);

    it('should handle small dimensions', async () => {
      const result = await service.generateCityMap('Madrid', 'ESP', {
        width: 200,
        height: 150,
      });

      expect(result.width).toBe(200);
      expect(result.height).toBe(150);
    }, 15000);
  });

  describe('Rectangle helper method', () => {
    it('should generate map with rectangle using helper method', async () => {
      const result = await service.generateMapWithRectangle(
        { lat: 41.98, lng: 2.82 },
        { lat: 41.96, lng: 2.84 },
        {
          outlineColor: { r: 255, g: 0, b: 0 },
          outlineSize: 3,
          fillColor: { r: 0, g: 255, b: 0, a: 128 },
        },
        { cityName: 'Girona' }
      );

      expect(result.imageUrl).toBeDefined();
    }, 15000);
  });

  describe('Label helper method', () => {
    it('should generate map with label using helper method', async () => {
      const result = await service.generateMapWithLabel(
        { lat: 41.3851, lng: 2.1734 },
        'Barcelona'
      );

      expect(result.imageUrl).toBeDefined();
    }, 15000);
  });

  describe('Sector helper method', () => {
    it('should generate map with sector using helper method', async () => {
      const result = await service.generateMapWithSector(
        { lat: 41.3851, lng: 2.1734 },
        500,
        1000,
        0,
        90
      );

      expect(result.imageUrl).toBeDefined();
    }, 15000);
  });
});
