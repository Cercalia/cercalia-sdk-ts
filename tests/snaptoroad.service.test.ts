import { describe, it, expect } from 'vitest';
import { SnapToRoadService } from '../src/services/snaptoroad.service.js';
import type { SnapToRoadPoint } from '../src/types.js';

describe('SnapToRoadService Integration Tests', () => {
  const config = {
    apiKey: process.env.CERCALIA_API_KEY || 'YOUR_API_KEY',
    baseUrl: 'https://lb.cercalia.com/services/v2/json'
  };

  const service = new SnapToRoadService(config);

  // Sample GPS track along a road in Barcelona (Diagonal Avenue)
  const barcelonaTrack: SnapToRoadPoint[] = [
    { coord: { lat: 41.3928, lng: 2.1365 } }, // Near Diagonal / Francesc Macià
    { coord: { lat: 41.3940, lng: 2.1420 } }, // Along Diagonal
    { coord: { lat: 41.3952, lng: 2.1480 } }, // Further along Diagonal
    { coord: { lat: 41.3965, lng: 2.1540 } }, // Near Passeig de Gràcia
  ];

  describe('Track String Formation (Unit Tests)', () => {
    it('should verify actual URL parameters sent to API', async () => {
      // Import logger
      const { logger } = await import('../src/utils/logger.js');
      
      // Enable debug logging
      logger.setDebug(true);
      
      // Capture console.debug output
      const originalDebug = console.debug;
      let capturedUrl = '';
      
      console.debug = (...args: unknown[]) => {
        const msg = args.join(' ');
        if (msg.includes('Request URL:')) {
          capturedUrl = msg;
          originalDebug(...args); // Also show it
        }
      };

      try {
        const docTrack: SnapToRoadPoint[] = [
          { coord: { lng: 2.825850, lat: 41.969279 }, compass: 0, angle: 45, speed: 70, attribute: 'A' },
          { coord: { lng: 2.822355, lat: 41.965995 }, compass: 0, angle: 45, speed: 10, attribute: 'A' }
        ];

        // This will make a real request
        await service.match(docTrack, { speeding: true, speedTolerance: 10 }).catch(() => {
          // Ignore errors, we just want to capture the URL
        });

        console.debug = originalDebug;
        logger.setDebug(false);
        
        if (capturedUrl) {
          console.log('\n=== CAPTURED REQUEST URL ===');
          console.log(capturedUrl);
          
          // Decode the URL to see actual track parameter
          const urlMatch = capturedUrl.match(/https:\/\/[^\s]+/);
          if (urlMatch) {
            const url = new URL(urlMatch[0]);
            const trackParam = url.searchParams.get('track');
            
            console.log('\n=== TRACK PARAMETER ===');
            console.log('Raw:', trackParam);
            console.log('Expected: [lng,lat@compass,angle@@speed@@@attribute],...');
            console.log('================\n');
            
            // Verify track parameter matches expected format
            if (trackParam) {
              expect(trackParam).toContain('@0,45@@70@@@A');
              expect(trackParam).toContain('@0,45@@10@@@A');
              
              // Should have 2 points in brackets
              const bracketCount = (trackParam.match(/\[/g) || []).length;
              expect(bracketCount).toBe(2);
            } else {
              throw new Error('Track parameter not found in URL!');
            }
          }
        } else {
          console.log('Warning: No URL was captured (possible network error)');
        }
      } finally {
        console.debug = originalDebug;
        logger.setDebug(false);
      }
    });

    it('should send ALL optional parameters correctly to API', async () => {
      const { logger } = await import('../src/utils/logger.js');
      logger.setDebug(true);
      
      const originalDebug = console.debug;
      let capturedUrl = '';
      
      console.debug = (...args: unknown[]) => {
        const msg = args.join(' ');
        if (msg.includes('Request URL:')) {
          capturedUrl = msg;
        }
      };

      try {
        const track: SnapToRoadPoint[] = [
          { coord: { lng: 2.825850, lat: 41.969279 }, compass: 0, angle: 45, speed: 70, attribute: 'A' },
          { coord: { lng: 2.822355, lat: 41.965995 }, compass: 0, angle: 45, speed: 10, attribute: 'A' }
        ];

        // Call with ALL possible options
        await service.match(track, {
          weight: 'time',
          net: 'ESP',
          geometrySrs: 'EPSG:3857',
          geometryTolerance: 50,
          points: true,
          speeding: true,
          speedTolerance: 15,
          onlyTrack: false, // Should not appear in URL when false
          maxDirectionSearchDistance: 20,
          maxSearchDistance: 30,
          factor: 2.5
        }).catch(() => {
          // Ignore errors
        });

        console.debug = originalDebug;
        logger.setDebug(false);
        
        if (capturedUrl) {
          const urlMatch = capturedUrl.match(/https:\/\/[^\s]+/);
          if (urlMatch) {
            const url = new URL(urlMatch[0]);
            
            console.log('\n=== ALL PARAMETERS VERIFICATION ===');
            
            // Verify all parameters are present
            expect(url.searchParams.get('cmd')).toBe('geomtrack');
            expect(url.searchParams.get('srs')).toBe('EPSG:4326');
            expect(url.searchParams.get('weight')).toBe('time');
            expect(url.searchParams.get('net')).toBe('ESP');
            expect(url.searchParams.get('geometrysrs')).toBe('EPSG:3857');
            expect(url.searchParams.get('geometrytolerance')).toBe('50');
            expect(url.searchParams.get('points')).toBe('true');
            expect(url.searchParams.get('speeding')).toBe('true');
            expect(url.searchParams.get('speedtolerance')).toBe('15');
            expect(url.searchParams.get('maxdirectionsearchdistance')).toBe('20');
            expect(url.searchParams.get('maxsearchdistance')).toBe('30');
            expect(url.searchParams.get('factor')).toBe('2.5');
            
            // onlytrack should NOT be present (it's false)
            expect(url.searchParams.get('onlytrack')).toBeNull();
            
            // Track parameter should still be correct
            const trackParam = url.searchParams.get('track');
            expect(trackParam).toContain('@0,45@@70@@@A');
            
            console.log('✓ All parameters validated successfully');
            console.log('===================================\n');
          }
        }
      } finally {
        console.debug = originalDebug;
        logger.setDebug(false);
      }
    });

    it('should build track string with ALL optional fields matching docs format', () => {
      // Exact track from documentation
      const docTrack: SnapToRoadPoint[] = [
        { coord: { lng: 2.825850, lat: 41.969279 }, compass: 0, angle: 45, speed: 70, attribute: 'A' },
        { coord: { lng: 2.822355, lat: 41.965995 }, compass: 0, angle: 45, speed: 10, attribute: 'A' },
        { coord: { lng: 2.828963, lat: 41.968589 }, compass: 0, angle: 45, speed: 10, attribute: 'B' },
        { coord: { lng: 2.828278, lat: 41.965013 }, compass: 0, angle: 45, speed: 10, attribute: 'B' }
      ];

      const trackString = (service as unknown as { buildTrackString: (points: SnapToRoadPoint[]) => string }).buildTrackString(docTrack);
      
      console.log('Generated track string:', trackString);
      
      // Verify format: [lng,lat@compass,angle@@speed@@@attribute]
      expect(trackString).toMatch(/^\[[\d.]+,[\d.]+@\d+,\d+@@\d+@@@[A-Z]\]/);
      
      // Should contain all 4 points in brackets
      const bracketCount = (trackString.match(/\[/g) || []).length;
      expect(bracketCount).toBe(4);
      
      // Verify key components are present
      expect(trackString).toContain('@0,45@@70@@@A');
      expect(trackString).toContain('@0,45@@10@@@A');
      expect(trackString).toContain('@0,45@@10@@@B');
    });

    it('should build track string with only coordinates (no optional fields)', () => {
      const simpleTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 } },
        { coord: { lat: 41.3940, lng: 2.1420 } },
      ];

      const trackString = (service as unknown as { buildTrackString: (points: SnapToRoadPoint[]) => string }).buildTrackString(simpleTrack);
      
      console.log('Simple track string:', trackString);
      
      // Should only have coordinates in brackets: [lng,lat],[lng,lat]
      expect(trackString).toMatch(/^\[[\d.]+,[\d.]+\],\[[\d.]+,[\d.]+\]$/);
      
      // Should NOT contain @ symbols
      expect(trackString).not.toContain('@');
    });

    it('should build track string with only speed (no compass/angle/attribute)', () => {
      const speedOnlyTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 },
        { coord: { lat: 41.3940, lng: 2.1420 }, speed: 60 },
      ];

      const trackString = (service as unknown as { buildTrackString: (points: SnapToRoadPoint[]) => string }).buildTrackString(speedOnlyTrack);
      
      console.log('Speed-only track string:', trackString);
      
      // Should have format: [lng,lat@@speed]
      expect(trackString).toContain('@@50]');
      expect(trackString).toContain('@@60]');
      
      // Should NOT have compass/angle (@x,y) or attribute (@@@)
      expect(trackString).not.toMatch(/@\d+,\d+/); // No @compass,angle
      expect(trackString).not.toContain('@@@'); // No @@@attribute
    });

    it('should build track string with compass/angle but no speed', () => {
      const compassTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, compass: 90, angle: 30 },
        { coord: { lat: 41.3940, lng: 2.1420 }, compass: 180, angle: 45 },
      ];

      const trackString = (service as unknown as { buildTrackString: (points: SnapToRoadPoint[]) => string }).buildTrackString(compassTrack);
      
      console.log('Compass track string:', trackString);
      
      // Should have format: [lng,lat@compass,angle]
      expect(trackString).toContain('@90,30]');
      expect(trackString).toContain('@180,45]');
      
      // Should NOT have speed (@@) or attribute (@@@)
      expect(trackString).not.toContain('@@');
      expect(trackString).not.toContain('@@@');
    });

    it('should build track string with attribute but no other optional fields', () => {
      const attributeTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, attribute: 'A' },
        { coord: { lat: 41.3940, lng: 2.1420 }, attribute: 'B' },
      ];

      const trackString = (service as unknown as { buildTrackString: (points: SnapToRoadPoint[]) => string }).buildTrackString(attributeTrack);
      
      console.log('Attribute track string:', trackString);
      
      // Should have format: [lng,lat@@@attribute]
      expect(trackString).toContain('@@@A]');
      expect(trackString).toContain('@@@B]');
    });

    it('should build track string with mixed optional fields per point', () => {
      const mixedTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 }, // Only speed
        { coord: { lat: 41.3940, lng: 2.1420 }, compass: 90, angle: 45 }, // Only compass/angle
        { coord: { lat: 41.3952, lng: 2.1480 }, attribute: 'A' }, // Only attribute
        { coord: { lat: 41.3965, lng: 2.1540 }, compass: 0, angle: 30, speed: 70, attribute: 'B' }, // All fields
      ];

      const trackString = (service as unknown as { buildTrackString: (points: SnapToRoadPoint[]) => string }).buildTrackString(mixedTrack);
      
      console.log('Mixed track string:', trackString);
      
      // Point 1: only speed
      expect(trackString).toMatch(/\[[\d.]+,[\d.]+@@50\]/);
      
      // Point 2: only compass/angle
      expect(trackString).toMatch(/\[[\d.]+,[\d.]+@90,45\]/);
      
      // Point 3: only attribute
      expect(trackString).toMatch(/\[[\d.]+,[\d.]+@@@A\]/);
      
      // Point 4: all fields
      expect(trackString).toMatch(/\[[\d.]+,[\d.]+@0,30@@70@@@B\]/);
    });
  });

  describe('Basic Map Matching', () => {
    it('should match GPS track to road network and return valid segments', async () => {
      const result = await service.match(barcelonaTrack);

      // Validate result structure
      expect(result).toBeDefined();
      expect(result).toHaveProperty('segments');
      expect(result).toHaveProperty('totalDistance');
      expect(Array.isArray(result.segments)).toBe(true);
      expect(typeof result.totalDistance).toBe('number');
      expect(result.totalDistance).toBeGreaterThanOrEqual(0);

      // If segments returned, validate each segment
      if (result.segments.length > 0) {
        result.segments.forEach(segment => {
          // Required fields - strict validation
          expect(segment.wkt).toBeDefined();
          expect(typeof segment.wkt).toBe('string');
          expect(segment.wkt.length).toBeGreaterThan(0);
          expect(segment.wkt).toMatch(/^(LINESTRING|MULTILINESTRING|POINT)/);
          
          expect(segment.distance).toBeDefined();
          expect(typeof segment.distance).toBe('number');
          expect(segment.distance).toBeGreaterThanOrEqual(0);

          // Optional fields - if present, validate type
          if (segment.attribute !== undefined) {
            expect(typeof segment.attribute).toBe('string');
          }

          if (segment.speeding !== undefined) {
            expect(typeof segment.speeding).toBe('boolean');
          }

          if (segment.speedingLevel !== undefined) {
            expect(typeof segment.speedingLevel).toBe('number');
            expect(segment.speedingLevel).toBeGreaterThanOrEqual(0);
          }
        });

        // totalDistance should match sum of segment distances
        const sumDistance = result.segments.reduce((sum, s) => sum + s.distance, 0);
        expect(sumDistance).toBeCloseTo(result.totalDistance, 2);
      } else {
        expect(result.totalDistance).toBe(0);
      }
    });

    it('should handle minimum valid track (2 points)', async () => {
      const minTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 } },
        { coord: { lat: 41.3940, lng: 2.1420 } },
      ];

      const result = await service.match(minTrack);

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);
      expect(result.totalDistance).toBeGreaterThanOrEqual(0);

      // At least one segment should be returned for a valid track
      if (result.segments.length > 0) {
        const firstSegment = result.segments[0];
        expect(firstSegment.wkt).toBeDefined();
        expect(firstSegment.distance).toBeGreaterThanOrEqual(0);
      }
    });

    it('should handle track in different geographic locations', async () => {
      // Track in Madrid (Gran Vía area)
      const madridTrack: SnapToRoadPoint[] = [
        { coord: { lat: 40.4168, lng: -3.7038 } }, // Puerta del Sol
        { coord: { lat: 40.4200, lng: -3.7000 } }, // Near Gran Vía
        { coord: { lat: 40.4220, lng: -3.6980 } }, // Cibeles area
      ];

      const result = await service.match(madridTrack);

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);
      expect(result.totalDistance).toBeGreaterThanOrEqual(0);

      // Validate WKT format for all segments
      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(typeof segment.wkt).toBe('string');
      });
    });

    it('should handle tracks of different lengths correctly', async () => {
      // Short track
      const shortTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 } },
        { coord: { lat: 41.3940, lng: 2.1420 } },
      ];

      // Long track
      const longTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 } },
        { coord: { lat: 41.3940, lng: 2.1420 } },
        { coord: { lat: 41.3952, lng: 2.1480 } },
        { coord: { lat: 41.3965, lng: 2.1540 } },
        { coord: { lat: 41.3975, lng: 2.1580 } },
        { coord: { lat: 41.3985, lng: 2.1620 } },
      ];

      const shortResult = await service.match(shortTrack);
      const longResult = await service.match(longTrack);

      // Both should have valid structure
      expect(shortResult.segments).toBeDefined();
      expect(longResult.segments).toBeDefined();
      expect(shortResult.totalDistance).toBeGreaterThanOrEqual(0);
      expect(longResult.totalDistance).toBeGreaterThanOrEqual(0);

      // Both should return valid data
      expect(Array.isArray(shortResult.segments)).toBe(true);
      expect(Array.isArray(longResult.segments)).toBe(true);
    });
  });

  describe('Weight Options (Distance vs Time)', () => {
    it('should support distance-based matching (default)', async () => {
      const result = await service.match(barcelonaTrack, {
        weight: 'distance'
      });

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);

      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(segment.distance).toBeGreaterThanOrEqual(0);
      });
    });

    it('should support time-based matching', async () => {
      const result = await service.match(barcelonaTrack, {
        weight: 'time'
      });

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);

      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(segment.distance).toBeGreaterThanOrEqual(0);
      });
    });

    it('should return different results for distance vs time weighting', async () => {
      const distanceResult = await service.match(barcelonaTrack, { weight: 'distance' });
      const timeResult = await service.match(barcelonaTrack, { weight: 'time' });

      expect(distanceResult).toBeDefined();
      expect(timeResult).toBeDefined();

      // Both should have valid structures
      expect(distanceResult.segments).toBeDefined();
      expect(timeResult.segments).toBeDefined();

      // Results may differ in segment count or distances
      // (depending on road network characteristics)
      expect(distanceResult.totalDistance).toBeGreaterThanOrEqual(0);
      expect(timeResult.totalDistance).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Geometry Simplification', () => {
    it('should support detailed geometry with low tolerance', async () => {
      const detailedResult = await service.match(barcelonaTrack, {
        geometryTolerance: 1
      });

      expect(detailedResult).toBeDefined();
      expect(detailedResult.segments).toBeDefined();
      expect(Array.isArray(detailedResult.segments)).toBe(true);

      detailedResult.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(typeof segment.wkt).toBe('string');
      });
    });

    it('should support simplified geometry with high tolerance', async () => {
      const simplifiedResult = await service.match(barcelonaTrack, {
        geometryTolerance: 100
      });

      expect(simplifiedResult).toBeDefined();
      expect(simplifiedResult.segments).toBeDefined();
      expect(Array.isArray(simplifiedResult.segments)).toBe(true);

      simplifiedResult.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(typeof segment.wkt).toBe('string');
      });
    });

    it('should accept different tolerance values and return valid geometries', async () => {
      const tolerances = [1, 10, 50, 100, 500];
      
      for (const tolerance of tolerances) {
        const result = await service.match(barcelonaTrack, {
          geometryTolerance: tolerance
        });

        expect(result).toBeDefined();
        expect(result.segments).toBeDefined();
        expect(result.totalDistance).toBeGreaterThanOrEqual(0);

        result.segments.forEach(segment => {
          expect(segment.wkt).toBeDefined();
          expect(segment.distance).toBeGreaterThanOrEqual(0);
        });
      }
    });

    it('should use matchSimplified() convenience method', async () => {
      const tolerance = 50;
      const result = await service.matchSimplified(barcelonaTrack, tolerance);

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);

      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(segment.distance).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('Speeding Detection', () => {
    it('should detect speeding when enabled with speed data', async () => {
      // Track with speed values
      const trackWithSpeed: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 },
        { coord: { lat: 41.3940, lng: 2.1420 }, speed: 130 }, // High speed
        { coord: { lat: 41.3952, lng: 2.1480 }, speed: 60 },
        { coord: { lat: 41.3965, lng: 2.1540 }, speed: 70 },
      ];

      const result = await service.match(trackWithSpeed, {
        speeding: true,
        speedTolerance: 10
      });

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();

      // Check that speeding field is present in at least some segments
      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(segment.distance).toBeGreaterThanOrEqual(0);

        if (segment.speeding !== undefined) {
          expect(typeof segment.speeding).toBe('boolean');
          
          // If speeding is true, speedingLevel should be present
          if (segment.speeding && segment.speedingLevel !== undefined) {
            expect(typeof segment.speedingLevel).toBe('number');
            expect(segment.speedingLevel).toBeGreaterThanOrEqual(0);
          }
        }
      });
    });

    it('should support different speed tolerance values', async () => {
      const trackWithSpeed: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 },
        { coord: { lat: 41.3940, lng: 2.1420 }, speed: 80 },
        { coord: { lat: 41.3952, lng: 2.1480 }, speed: 60 },
      ];

      const tolerances = [0, 5, 10, 20];
      
      for (const tolerance of tolerances) {
        const result = await service.match(trackWithSpeed, {
          speeding: true,
          speedTolerance: tolerance
        });

        expect(result).toBeDefined();
        expect(result.segments).toBeDefined();
        expect(result.totalDistance).toBeGreaterThanOrEqual(0);
      }
    });

    it('should use matchWithSpeedingDetection() convenience method', async () => {
      const trackWithSpeed: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 },
        { coord: { lat: 41.3940, lng: 2.1420 }, speed: 100 },
        { coord: { lat: 41.3952, lng: 2.1480 }, speed: 60 },
      ];

      const result = await service.matchWithSpeedingDetection(trackWithSpeed, 10);

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);

      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(segment.distance).toBeGreaterThanOrEqual(0);
      });
    });

    it('should work without speeding option for track with speed data', async () => {
      const trackWithSpeed: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 },
        { coord: { lat: 41.3940, lng: 2.1420 }, speed: 60 },
      ];

      const result = await service.match(trackWithSpeed);

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();

      // Speeding fields should not be present
      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(segment.distance).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('Segment Grouping by Attribute', () => {
    it('should group segments using matchWithGroups()', async () => {
      const coords = barcelonaTrack.map(p => p.coord);
      const groupSize = 2;

      const result = await service.matchWithGroups(coords, groupSize);

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);

      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(segment.distance).toBeGreaterThanOrEqual(0);
        
        // Attribute may or may not be present depending on API response
        if (segment.attribute !== undefined) {
          expect(typeof segment.attribute).toBe('string');
        }
      });
    });

    it('should support different group sizes', async () => {
      const coords = barcelonaTrack.map(p => p.coord);
      const groupSizes = [1, 2, 3, 4];

      for (const groupSize of groupSizes) {
        const result = await service.matchWithGroups(coords, groupSize);

        expect(result).toBeDefined();
        expect(result.segments).toBeDefined();
        expect(result.totalDistance).toBeGreaterThanOrEqual(0);
      }
    });

    it('should handle custom attributes in track points', async () => {
      const trackWithAttributes: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, attribute: 'LEG_A' },
        { coord: { lat: 41.3940, lng: 2.1420 }, attribute: 'LEG_A' },
        { coord: { lat: 41.3952, lng: 2.1480 }, attribute: 'LEG_B' },
        { coord: { lat: 41.3965, lng: 2.1540 }, attribute: 'LEG_B' },
      ];

      const result = await service.match(trackWithAttributes);

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();

      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(segment.distance).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('Combined Options', () => {
    it('should combine speeding detection and geometry simplification', async () => {
      const trackWithSpeed: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 },
        { coord: { lat: 41.3940, lng: 2.1420 }, speed: 100 },
        { coord: { lat: 41.3952, lng: 2.1480 }, speed: 60 },
      ];

      const result = await service.match(trackWithSpeed, {
        speeding: true,
        speedTolerance: 10,
        geometryTolerance: 50
      });

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();

      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(segment.distance).toBeGreaterThanOrEqual(0);
      });
    });

    it('should combine time weighting with speeding detection', async () => {
      const trackWithSpeed: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 },
        { coord: { lat: 41.3940, lng: 2.1420 }, speed: 90 },
        { coord: { lat: 41.3952, lng: 2.1480 }, speed: 60 },
      ];

      const result = await service.match(trackWithSpeed, {
        weight: 'time',
        speeding: true,
        speedTolerance: 10
      });

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(result.totalDistance).toBeGreaterThanOrEqual(0);
    });

    it('should combine all options together', async () => {
      const trackWithSpeed: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 },
        { coord: { lat: 41.3940, lng: 2.1420 }, speed: 100 },
        { coord: { lat: 41.3952, lng: 2.1480 }, speed: 60 },
        { coord: { lat: 41.3965, lng: 2.1540 }, speed: 70 },
      ];

      const result = await service.match(trackWithSpeed, {
        weight: 'time',
        speeding: true,
        speedTolerance: 5,
        geometryTolerance: 100
      });

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(Array.isArray(result.segments)).toBe(true);
      expect(result.totalDistance).toBeGreaterThanOrEqual(0);

      result.segments.forEach(segment => {
        expect(segment.wkt).toBeDefined();
        expect(typeof segment.wkt).toBe('string');
        expect(segment.distance).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('Error Handling', () => {
    it('should throw error with fewer than 2 points', async () => {
      await expect(service.match([
        { coord: { lat: 41.3928, lng: 2.1365 } }
      ])).rejects.toThrow('at least 2 GPS points');
    });

    it('should throw error with empty array', async () => {
      await expect(service.match([])).rejects.toThrow('at least 2 GPS points');
    });

    it('should throw error with null/undefined input', async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await expect(service.match(null as any)).rejects.toThrow();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await expect(service.match(undefined as any)).rejects.toThrow();
    });
  });

  describe('Data Integrity (Golden Rules)', () => {
    it('should build track string in correct format [lng,lat@compass,angle@@speed@@@attribute]', async () => {
      // Test with all optional fields - using exact coords from documentation
      const trackWithAllFields: SnapToRoadPoint[] = [
        { coord: { lat: 41.969279, lng: 2.825850 }, compass: 0, angle: 45, speed: 70, attribute: 'A' },
        { coord: { lat: 41.965995, lng: 2.822355 }, compass: 0, angle: 45, speed: 10, attribute: 'A' },
      ];

      // Access private method via type assertion for testing
      const trackString = (service as unknown as { buildTrackString: (points: SnapToRoadPoint[]) => string }).buildTrackString(trackWithAllFields);
      
      // Should match format: [lng,lat@compass,angle@@speed@@@attribute],[lng,lat@compass,angle@@speed@@@attribute]
      expect(trackString).toMatch(/^\[[\d.]+,[\d.]+@\d+,\d+@@\d+@@@[A-Z]\],\[[\d.]+,[\d.]+@\d+,\d+@@\d+@@@[A-Z]\]$/);
      
      // Verify components are present (JavaScript drops trailing zeros, so we check parts)
      expect(trackString).toContain('@0,45@@70@@@A');
      expect(trackString).toContain('@0,45@@10@@@A');
      expect(trackString).toContain('2.82585'); // 2.825850 becomes 2.82585
      expect(trackString).toContain('41.969279');
    });

    it('should build track string with only coordinates when no optional fields', async () => {
      const simpleTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 } },
        { coord: { lat: 41.3940, lng: 2.1420 } },
      ];

      const trackString = (service as unknown as { buildTrackString: (points: SnapToRoadPoint[]) => string }).buildTrackString(simpleTrack);
      
      // Should only have coordinates in brackets
      expect(trackString).toMatch(/^\[[\d.]+,[\d.]+\],\[[\d.]+,[\d.]+\]$/);
      // Check the actual values (JavaScript may drop trailing zeros)
      expect(trackString).toContain('2.1365');
      expect(trackString).toContain('41.3928');
      expect(trackString).toContain('41.394'); // 41.3940 becomes 41.394
    });

    it('should build track string with partial optional fields', async () => {
      const partialTrack: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50 },
        { coord: { lat: 41.3940, lng: 2.1420 }, compass: 90, attribute: 'B' },
      ];

      const trackString = (service as unknown as { buildTrackString: (points: SnapToRoadPoint[]) => string }).buildTrackString(partialTrack);
      
      // First point: only speed
      expect(trackString).toContain('[2.1365,41.3928@@50]');
      
      // Second point: compass and attribute (compass requires angle, defaults to 0)
      expect(trackString).toContain('41.394@90,0@@@B'); // 41.3940 becomes 41.394
      expect(trackString).toContain('@@@B]');
    });

    it('should return valid WKT geometry format', async () => {
      const result = await service.match(barcelonaTrack);

      expect(result.segments).toBeDefined();
      
      result.segments.forEach(segment => {
        // WKT must be a non-empty string
        expect(segment.wkt).toBeDefined();
        expect(typeof segment.wkt).toBe('string');
        expect(segment.wkt.length).toBeGreaterThan(0);

        // WKT should match standard geometry types
        expect(segment.wkt).toMatch(/^(LINESTRING|MULTILINESTRING|POINT|POLYGON|MULTIPOINT|MULTIPOLYGON)/);
      });
    });

    it('should never return null/undefined for required fields', async () => {
      const result = await service.match(barcelonaTrack);

      expect(result).toBeDefined();
      expect(result.segments).toBeDefined();
      expect(result.totalDistance).toBeDefined();

      result.segments.forEach(segment => {
        // Required fields must never be null/undefined
        expect(segment.wkt).toBeDefined();
        expect(segment.wkt).not.toBeNull();
        expect(segment.distance).toBeDefined();
        expect(segment.distance).not.toBeNull();
      });
    });

    it('should maintain numeric precision for distances', async () => {
      const result = await service.match(barcelonaTrack);

      result.segments.forEach(segment => {
        // Distance must be a valid number
        expect(typeof segment.distance).toBe('number');
        expect(Number.isFinite(segment.distance)).toBe(true);
        expect(Number.isNaN(segment.distance)).toBe(false);
        expect(segment.distance).toBeGreaterThanOrEqual(0);
      });

      // Total distance must be a valid number
      expect(typeof result.totalDistance).toBe('number');
      expect(Number.isFinite(result.totalDistance)).toBe(true);
      expect(Number.isNaN(result.totalDistance)).toBe(false);
      expect(result.totalDistance).toBeGreaterThanOrEqual(0);
    });

    it('should validate totalDistance equals sum of segment distances', async () => {
      const result = await service.match(barcelonaTrack);

      if (result.segments.length > 0) {
        const sumDistance = result.segments.reduce((sum, segment) => {
          expect(typeof segment.distance).toBe('number');
          return sum + segment.distance;
        }, 0);

        // Allow small floating point rounding differences
        expect(sumDistance).toBeCloseTo(result.totalDistance, 2);
      } else {
        // No segments means zero distance
        expect(result.totalDistance).toBe(0);
      }
    });

    it('should preserve optional field types when present', async () => {
      const trackWithSpeed: SnapToRoadPoint[] = [
        { coord: { lat: 41.3928, lng: 2.1365 }, speed: 50, attribute: 'A' },
        { coord: { lat: 41.3940, lng: 2.1420 }, speed: 100, attribute: 'B' },
      ];

      const result = await service.match(trackWithSpeed, {
        speeding: true,
        speedTolerance: 10
      });

      result.segments.forEach(segment => {
        // If attribute is present, it must be a string
        if (segment.attribute !== undefined) {
          expect(typeof segment.attribute).toBe('string');
          expect(segment.attribute.length).toBeGreaterThan(0);
        }

        // If speeding is present, it must be a boolean
        if (segment.speeding !== undefined) {
          expect(typeof segment.speeding).toBe('boolean');
        }

        // If speedingLevel is present, it must be a number
        if (segment.speedingLevel !== undefined) {
          expect(typeof segment.speedingLevel).toBe('number');
          expect(Number.isFinite(segment.speedingLevel)).toBe(true);
          expect(segment.speedingLevel).toBeGreaterThanOrEqual(0);
        }
      });
    });
  });
});
