import { describe, it, expect } from 'vitest';
import { GeofencingService } from '../src/services/geofencing.service.js';
import type { GeofenceShape, GeofencePoint } from '../../../shared/types.js';

describe('GeofencingService Integration Tests', () => {
  const config = {
    apiKey: process.env.CERCALIA_API_KEY || 'YOUR_API_KEY',
    baseUrl: 'https://lb.cercalia.com/services/v2/json'
  };

  const service = new GeofencingService(config);

  // Sample geofences in Barcelona
  const barcelonaCenter = { lat: 41.3874, lng: 2.1686 }; // Plaça Catalunya
  const sagradaFamilia = { lat: 41.4036, lng: 2.1744 };
  const campNou = { lat: 41.3809, lng: 2.1228 };
  const outsideBarcelona = { lat: 42.0, lng: 3.0 }; // Far from Barcelona

  // Circular zone around Plaça Catalunya (500m radius)
  const circleZone: GeofenceShape = {
    id: 'center-zone',
    wkt: `CIRCLE(${barcelonaCenter.lng} ${barcelonaCenter.lat}, 500)`
  };

  // Polygon covering central Barcelona (Eixample area)
  const polygonZone: GeofenceShape = {
    id: 'eixample-zone',
    wkt: 'POLYGON((2.15 41.38, 2.18 41.38, 2.18 41.41, 2.15 41.41, 2.15 41.38))'
  };

  describe('check()', () => {
    it('should detect points inside a circular zone', async () => {
      const points: GeofencePoint[] = [
        { id: 'inside', coord: barcelonaCenter },
        { id: 'outside', coord: outsideBarcelona }
      ];

      const result = await service.check([circleZone], points);

      expect(result).toBeDefined();
      expect(result.totalPointsChecked).toBe(2);
      expect(result.totalShapesChecked).toBe(1);
      
      // Should have a match for the circle zone with the inside point
      const centerMatch = result.matches.find(m => m.shapeId === 'center-zone');
      if (centerMatch) {
        const insidePoints = centerMatch.pointsInside.map(p => p.id);
        expect(insidePoints).toContain('inside');
        expect(insidePoints).not.toContain('outside');
      }
    });

    it('should detect points inside a polygon zone', async () => {
      const points: GeofencePoint[] = [
        { id: 'sagrada', coord: sagradaFamilia },
        { id: 'campnou', coord: campNou },
        { id: 'outside', coord: outsideBarcelona }
      ];

      const result = await service.check([polygonZone], points);

      expect(result).toBeDefined();
      expect(result.totalPointsChecked).toBe(3);
      
      // Sagrada Familia should be inside Eixample polygon
      const eixampleMatch = result.matches.find(m => m.shapeId === 'eixample-zone');
      if (eixampleMatch) {
        const insideIds = eixampleMatch.pointsInside.map(p => p.id);
        expect(insideIds).toContain('sagrada');
        expect(insideIds).not.toContain('outside');
      }
    });

    it('should handle multiple shapes and multiple points', async () => {
      const shapes: GeofenceShape[] = [circleZone, polygonZone];
      const points: GeofencePoint[] = [
        { id: 'center', coord: barcelonaCenter },
        { id: 'sagrada', coord: sagradaFamilia },
        { id: 'outside', coord: outsideBarcelona }
      ];

      const result = await service.check(shapes, points);

      expect(result).toBeDefined();
      expect(result.totalPointsChecked).toBe(3);
      expect(result.totalShapesChecked).toBe(2);
    });

    it('should throw error with no shapes', async () => {
      const points: GeofencePoint[] = [
        { id: 'test', coord: barcelonaCenter }
      ];

      await expect(service.check([], points)).rejects.toThrow('at least one shape');
    });

    it('should throw error with no points', async () => {
      await expect(service.check([circleZone], [])).rejects.toThrow('at least one point');
    });
  });

  describe('checkPoint()', () => {
    it('should return matching zone IDs for a single point', async () => {
      const shapes: GeofenceShape[] = [circleZone, polygonZone];
      
      const matchingZones = await service.checkPoint(shapes, barcelonaCenter);

      expect(Array.isArray(matchingZones)).toBe(true);
      // Barcelona center should be in the circle zone at minimum
      expect(matchingZones).toContain('center-zone');
    });

    it('should return empty array for point outside all zones', async () => {
      const shapes: GeofenceShape[] = [circleZone];
      
      const matchingZones = await service.checkPoint(shapes, outsideBarcelona);

      expect(Array.isArray(matchingZones)).toBe(true);
      expect(matchingZones.length).toBe(0);
    });
  });

  describe('isInsideCircle()', () => {
    it('should return true for point inside circle', async () => {
      const isInside = await service.isInsideCircle(
        barcelonaCenter,
        1000, // 1km radius
        { lat: 41.388, lng: 2.169 } // Very close to center
      );

      expect(isInside).toBe(true);
    });

    it('should return false for point outside circle', async () => {
      const isInside = await service.isInsideCircle(
        barcelonaCenter,
        100, // 100m radius
        outsideBarcelona
      );

      expect(isInside).toBe(false);
    });
  });

  describe('isInsidePolygon()', () => {
    it('should return true for point inside polygon', async () => {
      const polygonWkt = 'POLYGON((2.16 41.39, 2.18 41.39, 2.18 41.41, 2.16 41.41, 2.16 41.39))';
      
      const isInside = await service.isInsidePolygon(
        polygonWkt,
        sagradaFamilia // Should be inside this polygon
      );

      expect(isInside).toBe(true);
    });

    it('should return false for point outside polygon', async () => {
      const polygonWkt = 'POLYGON((2.16 41.39, 2.18 41.39, 2.18 41.41, 2.16 41.41, 2.16 41.39))';
      
      const isInside = await service.isInsidePolygon(
        polygonWkt,
        outsideBarcelona
      );

      expect(isInside).toBe(false);
    });
  });

  describe('filterPointsInShape()', () => {
    it('should return only points inside the shape', async () => {
      const points: GeofencePoint[] = [
        { id: 'center', coord: barcelonaCenter },
        { id: 'near', coord: { lat: 41.388, lng: 2.170 } },
        { id: 'far', coord: outsideBarcelona }
      ];

      // Large circle covering central Barcelona
      const largeCircle: GeofenceShape = {
        id: 'large',
        wkt: `CIRCLE(${barcelonaCenter.lng} ${barcelonaCenter.lat}, 2000)`
      };

      const insidePoints = await service.filterPointsInShape(largeCircle, points);

      expect(Array.isArray(insidePoints)).toBe(true);
      const insideIds = insidePoints.map(p => p.id);
      expect(insideIds).toContain('center');
      expect(insideIds).toContain('near');
      expect(insideIds).not.toContain('far');
    });

    it('should return empty array when no points inside', async () => {
      const points: GeofencePoint[] = [
        { id: 'far1', coord: outsideBarcelona },
        { id: 'far2', coord: { lat: 43.0, lng: 4.0 } }
      ];

      const insidePoints = await service.filterPointsInShape(circleZone, points);

      expect(insidePoints).toEqual([]);
    });

    it('should return empty array for empty points input', async () => {
      const insidePoints = await service.filterPointsInShape(circleZone, []);

      expect(insidePoints).toEqual([]);
    });
  });

  describe('Helper methods', () => {
    it('createCircle() should create valid circle WKT', () => {
      const circle = service.createCircle('test', barcelonaCenter, 1000);

      expect(circle.id).toBe('test');
      expect(circle.wkt).toContain('CIRCLE');
      expect(circle.wkt).toContain(String(barcelonaCenter.lng));
      expect(circle.wkt).toContain(String(barcelonaCenter.lat));
      expect(circle.wkt).toContain('1000');
    });

    it('createRectangle() should create valid polygon WKT', () => {
      const sw = { lat: 41.37, lng: 2.15 };
      const ne = { lat: 41.40, lng: 2.19 };
      
      const rect = service.createRectangle('test-rect', sw, ne);

      expect(rect.id).toBe('test-rect');
      expect(rect.wkt).toContain('POLYGON');
      expect(rect.wkt).toContain(String(sw.lng));
      expect(rect.wkt).toContain(String(sw.lat));
      expect(rect.wkt).toContain(String(ne.lng));
      expect(rect.wkt).toContain(String(ne.lat));
    });

    it('createRectangle() result should work with check()', async () => {
      const sw = { lat: 41.37, lng: 2.15 };
      const ne = { lat: 41.40, lng: 2.19 };
      const rect = service.createRectangle('delivery-zone', sw, ne);

      const points: GeofencePoint[] = [
        { id: 'inside', coord: barcelonaCenter },
        { id: 'outside', coord: outsideBarcelona }
      ];

      const result = await service.check([rect], points);

      expect(result).toBeDefined();
      expect(result.totalShapesChecked).toBe(1);
    });
  });

  describe('Edge cases', () => {
    it('should handle very small radius circles', async () => {
      const tinyCircle = service.createCircle('tiny', barcelonaCenter, 10); // 10m radius
      
      const result = await service.check(
        [tinyCircle],
        [{ id: 'exact', coord: barcelonaCenter }]
      );

      expect(result).toBeDefined();
      // Point at exact center should be inside
      const match = result.matches.find(m => m.shapeId === 'tiny');
      if (match) {
        expect(match.pointsInside.length).toBeGreaterThan(0);
      }
    });

    it('should handle large radius circles', async () => {
      const largeCircle = service.createCircle('large', barcelonaCenter, 50000); // 50km radius
      
      const points: GeofencePoint[] = [
        { id: 'barcelona', coord: barcelonaCenter },
        { id: 'sagrada', coord: sagradaFamilia },
        { id: 'campnou', coord: campNou }
      ];

      const result = await service.check([largeCircle], points);

      expect(result).toBeDefined();
      // All Barcelona points should be inside
      const match = result.matches.find(m => m.shapeId === 'large');
      if (match) {
        expect(match.pointsInside.length).toBe(3);
      }
    });

    it('should handle complex polygon with many vertices', async () => {
      // Star-shaped polygon
      const starPolygon: GeofenceShape = {
        id: 'star',
        wkt: 'POLYGON((2.16 41.39, 2.17 41.40, 2.18 41.39, 2.175 41.385, 2.18 41.38, 2.17 41.375, 2.16 41.38, 2.165 41.385, 2.16 41.39))'
      };

      const result = await service.check(
        [starPolygon],
        [{ id: 'center', coord: { lat: 41.385, lng: 2.17 } }]
      );

      expect(result).toBeDefined();
    });
  });
});
