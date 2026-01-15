import { CercaliaClient } from './cercalia-client.js';
import { logger } from '../utils/logger.js';
import type {
  CercaliaConfig,
  Coordinate,
  SnapToRoadPoint,
  SnapToRoadOptions,
  SnapToRoadSegment,
  SnapToRoadResult,
} from '../types.js';
import { getCercaliaAttr, getCercaliaValue } from '../types.js';

interface CercaliaSnapToRoadResponse {
  track?: {
    geometry?: unknown | unknown[];
  };
}

/**
 * SnapToRoadService - GPS Track Map Matching using Cercalia Geomtrack API
 * 
 * This service matches raw GPS coordinates to the road network, providing
 * "snapped" geometries that follow actual roads. Essential for fleet management,
 * vehicle tracking, and trip analysis applications.
 * 
 * ## Key Features
 * - **Map Matching**: Snap GPS points to the nearest road network
 * - **Speed Detection**: Identify speed violations based on road limits
 * - **Segment Grouping**: Group results by custom attributes
 * - **Geometry Simplification**: Control output complexity with tolerance
 * 
 * ## Use Cases
 * - Fleet vehicle tracking
 * - Trip reconstruction from GPS logs
 * - Speed violation analysis
 * - Road usage statistics
 * 
 * ## Usage Examples
 * 
 * ```typescript
 * const snapToRoad = new SnapToRoadService(config);
 * 
 * // Basic map matching
 * const track = [
 *   { coord: { lat: 41.3851, lng: 2.1734 } },
 *   { coord: { lat: 41.3870, lng: 2.1700 } },
 *   { coord: { lat: 41.3890, lng: 2.1680 } }
 * ];
 * const result = await snapToRoad.match(track);
 * 
 * // With speed detection
 * const trackWithSpeed = [
 *   { coord: { lat: 41.3851, lng: 2.1734 }, speed: 50 },
 *   { coord: { lat: 41.3870, lng: 2.1700 }, speed: 120 }, // Possible violation
 *   { coord: { lat: 41.3890, lng: 2.1680 }, speed: 60 }
 * ];
 * const result = await snapToRoad.match(trackWithSpeed, { 
 *   speeding: true,
 *   speedTolerance: 10 
 * });
 * ```
 * 
 * @see https://docs.cercalia.com/docs/cercalia-webservices/geomtrack/
 */
export class SnapToRoadService extends CercaliaClient {
  constructor(config: CercaliaConfig) {
    super(config);
  }

  /**
   * Match GPS track points to the road network
   * 
   * Takes an array of GPS points and returns road-matched geometries.
   * Points should be in temporal order for best matching results.
   * 
   * @param points - Array of GPS track points (minimum 2 required)
   * @param options - Map matching options
   * @returns Matched road segments with distances and optional speeding info
   * @throws Error if fewer than 2 points provided or API error
   * 
   * @example
   * ```typescript
   * // Simple track matching
   * const result = await service.match([
   *   { coord: { lat: 41.3851, lng: 2.1734 } },
   *   { coord: { lat: 41.3870, lng: 2.1700 } }
   * ]);
   * 
   * logger.info(result.totalDistance); // 0.25 km
   * logger.info(result.segments[0].wkt); // 'LINESTRING(...)'
   * ```
   * 
   * @example
   * ```typescript
   * // Track with speed and direction data
   * const result = await service.match([
   *   { coord: { lat: 41.3851, lng: 2.1734 }, speed: 50, compass: 45 },
   *   { coord: { lat: 41.3870, lng: 2.1700 }, speed: 60, compass: 50 }
   * ], {
   *   speeding: true,
   *   speedTolerance: 10,
   *   weight: 'time'
   * });
   * ```
   */
  async match(points: SnapToRoadPoint[], options: SnapToRoadOptions = {}): Promise<SnapToRoadResult> {
    if (!points || points.length < 2) {
      throw new Error('SnapToRoad requires at least 2 GPS points');
    }

    const params: Record<string, string> = {
      cmd: 'geomtrack',
      srs: 'EPSG:4326',
    };

    // Build track parameter
    // Format: [lng,lat@compass,angle@@speed@@@attribute]
    const trackStr = this.buildTrackString(points);
    params['track'] = trackStr;

    // Weight type (distance or time)
    if (options.weight) {
      params['weight'] = options.weight;
    }

    // Country net
    if (options.net) {
      params['net'] = options.net;
    }

    // Geometry coordinate system
    if (options.geometrySrs) {
      params['geometrysrs'] = options.geometrySrs;
    }

    // Geometry simplification
    if (options.geometryTolerance !== undefined) {
      params['geometrytolerance'] = String(options.geometryTolerance);
    }

    // Return original GPS points displaced on road
    if (options.points) {
      params['points'] = 'true';
    }

    // Speeding detection
    if (options.speeding) {
      params['speeding'] = 'true';
      if (options.speedTolerance !== undefined) {
        params['speedtolerance'] = String(options.speedTolerance);
      }
    }

    // Low-level control parameters
    if (options.onlyTrack) {
      params['onlytrack'] = 'true';
    }

    if (options.maxDirectionSearchDistance !== undefined) {
      params['maxdirectionsearchdistance'] = String(options.maxDirectionSearchDistance);
    }

    if (options.maxSearchDistance !== undefined) {
      params['maxsearchdistance'] = String(options.maxSearchDistance);
    }

    if (options.factor !== undefined) {
      params['factor'] = String(options.factor);
    }

    try {
      const data = await this.request<CercaliaSnapToRoadResponse>(params, 'SnapToRoadService');
      return this.parseResponse(data);
    } catch (error) {
      logger.error('[SnapToRoadService] Match error:', error);
      throw error;
    }
  }

  /**
   * Match GPS track with automatic segment grouping by attribute
   * 
   * Convenience method that automatically assigns attributes to points
   * for segment grouping. Useful for identifying distinct trip legs.
   * 
   * @param points - Array of GPS coordinates
   * @param groupSize - Number of points per group (default: 10)
   * @param options - Map matching options
   * @returns Matched segments grouped by attribute
   * 
   * @example
   * ```typescript
   * // Group every 5 points into a segment
   * const result = await service.matchWithGroups(trackPoints, 5, {
   *   speeding: true
   * });
   * 
   * // Each segment will have a unique attribute (A, B, C, ...)
   * result.segments.forEach(seg => {
   *   logger.info(`Segment ${seg.attribute}: ${seg.distance} km`);
   * });
   * ```
   */
  async matchWithGroups(
    points: Coordinate[],
    groupSize: number = 10,
    options: SnapToRoadOptions = {}
  ): Promise<SnapToRoadResult> {
    const groupedPoints: SnapToRoadPoint[] = points.map((coord, index) => ({
      coord,
      attribute: String.fromCharCode(65 + Math.floor(index / groupSize)), // A, B, C, ...
    }));

    return this.match(groupedPoints, options);
  }

  /**
   * Match GPS track with speed data for violation detection
   * 
   * Convenience method that enables speeding detection with sensible defaults.
   * 
   * @param points - Array of GPS points with speed data
   * @param toleranceKmh - Speed tolerance in km/h (default: 10)
   * @returns Matched segments with speeding flags
   * 
   * @example
   * ```typescript
   * const trackWithSpeed = [
   *   { coord: { lat: 41.38, lng: 2.17 }, speed: 50 },
   *   { coord: { lat: 41.39, lng: 2.16 }, speed: 130 } // Possible violation
   * ];
   * 
   * const result = await service.matchWithSpeedingDetection(trackWithSpeed, 10);
   * 
   * const violations = result.segments.filter(s => s.speeding);
   * logger.info(`Found ${violations.length} speeding segments`);
   * ```
   */
  async matchWithSpeedingDetection(
    points: SnapToRoadPoint[],
    toleranceKmh: number = 10
  ): Promise<SnapToRoadResult> {
    return this.match(points, {
      speeding: true,
      speedTolerance: toleranceKmh,
    });
  }

  /**
   * Get a simplified/generalized track matching
   * 
   * Convenience method for getting a simplified geometry suitable for display.
   * Higher tolerance values produce simpler geometries with fewer points.
   * 
   * @param points - Array of GPS points
   * @param tolerance - Simplification tolerance in meters (default: 50)
   * @returns Matched segments with simplified geometries
   * 
   * @example
   * ```typescript
   * // Get simplified track for map display
   * const result = await service.matchSimplified(rawGpsPoints, 100);
   * // Result will have fewer points, suitable for web display
   * ```
   */
  async matchSimplified(
    points: SnapToRoadPoint[],
    tolerance: number = 50
  ): Promise<SnapToRoadResult> {
    return this.match(points, {
      geometryTolerance: tolerance,
    });
  }

  // ============================================
  // PRIVATE HELPERS
  // ============================================

  /**
   * Build the track parameter string from GPS points
   * 
   * Cercalia format: [lng,lat@compass,angle@@speed@@@attribute]
   * 
   * Each point is enclosed in brackets and contains:
   * - lng,lat (required)
   * - @compass,angle (optional - heading direction)
   * - @@speed (optional - speed in km/h)
   * - @@@attribute (optional - grouping identifier)
   * 
   * Example: [2.825850,41.969279@0,45@@70@@@A]
   */
  private buildTrackString(points: SnapToRoadPoint[]): string {
    return points.map((p) => {
      // Start with coordinates
      let pointStr = `${p.coord.lng},${p.coord.lat}`;
      
      // Add compass and angle if provided
      if (p.compass !== undefined && p.angle !== undefined) {
        pointStr += `@${p.compass},${p.angle}`;
      } else if (p.compass !== undefined) {
        // If only compass is provided, use 0 for angle
        pointStr += `@${p.compass},0`;
      }
      
      // Add speed if provided
      if (p.speed !== undefined) {
        pointStr += `@@${p.speed}`;
      }
      
      // Add attribute if provided
      if (p.attribute !== undefined) {
        pointStr += `@@@${p.attribute}`;
      }
      
      // Each point must be in brackets
      return `[${pointStr}]`;
    }).join(',');
  }

  /**
   * Parse the Cercalia geomtrack API response
   * 
   * Response structure:
   * {
   *   "cercalia": {
   *     "track": {
   *       "geometry": [{
   *         "@attribute": "A",
   *         "@distance": "0.97",
   *         "@speeding": "true",
   *         "@speedinglevel": "2",
   *         "wkt": { "value": "LINESTRING(...)" }
   *       }]
   *     }
   *   }
   * }
   */
  private parseResponse(data: CercaliaSnapToRoadResponse): SnapToRoadResult {
    // Note: error checking is handled by this.request

    const track = data.track;
    if (!track) {
      throw new Error('Cercalia SnapToRoad: No track data in response');
    }

    // Handle geometry array or single geometry
    let geometries = track.geometry;
    if (!geometries) {
      return { segments: [], totalDistance: 0 };
    }

    // Normalize to array
    if (!Array.isArray(geometries)) {
      geometries = [geometries];
    }

    const segments: SnapToRoadSegment[] = (geometries as unknown[]).map((g: unknown) => this.parseSegment(g));
    const totalDistance = segments.reduce((sum, seg) => sum + seg.distance, 0);

    return {
      segments,
      totalDistance,
    };
  }

  /**
   * Parse a single geometry segment from the response
   */
  private parseSegment(g: unknown): SnapToRoadSegment {
    const obj = g as Record<string, unknown>;
    
    // Extract WKT - handle different response formats
    const wktValue = getCercaliaValue(obj.wkt as Record<string, unknown> | string | undefined);
    const wktFallback = typeof obj.wkt === 'object' && obj.wkt !== null 
      ? (obj.wkt as Record<string, unknown>).value 
      : obj.wkt;
    
    const segment: SnapToRoadSegment = {
      wkt: wktValue || String(wktFallback || ''),
      distance: parseFloat(getCercaliaAttr(obj, 'distance') || '0'),
    };

    // Attribute
    const attr = getCercaliaAttr(obj, 'attribute');
    if (attr) {
      segment.attribute = attr;
    }

    // Speeding flags
    const speeding = getCercaliaAttr(obj, 'speeding');
    if (speeding === 'true' || speeding === '1') {
      segment.speeding = true;
      
      const level = getCercaliaAttr(obj, 'speedinglevel');
      if (level !== undefined) {
        segment.speedingLevel = parseInt(level, 10);
      }
    } else if (speeding !== undefined) {
      segment.speeding = false;
    }

    return segment;
  }
}
