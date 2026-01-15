import { CercaliaClient } from './cercalia-client.js';
import { logger } from '../utils/logger.js';
import { getCercaliaAttr, getCercaliaValue, ensureCercaliaArray } from '../types.js';
import type {
  CercaliaConfig,
  Coordinate,
  GeofenceShape,
  GeofencePoint,
  GeofenceMatch,
  GeofenceResult,
  GeofenceOptions,
  CercaliaInsideGeomsResponse,
  CercaliaGeometry,
  CercaliaMo,
} from '../types.js';

/**
 * GeofencingService - Point-in-Polygon Geofencing using Cercalia InsideGeoms API
 * 
 * This service checks whether points are inside defined geographic zones (geofences).
 * Essential for delivery zone validation, fleet monitoring, and location-based alerts.
 * 
 * ## Key Features
 * - **Polygon Geofences**: Define zones using WKT polygon geometries
 * - **Circle Geofences**: Define zones using center point and radius
 * - **Batch Processing**: Check multiple points against multiple zones in one call
 * - **Flexible Coordinates**: Support for different coordinate systems
 * 
 * ## Use Cases
 * - Delivery zone validation
 * - Fleet geofencing alerts
 * - Service area verification
 * - Restricted zone monitoring
 * 
 * ## Usage Examples
 * 
 * ```typescript
 * const geofencing = new GeofencingService(config);
 * 
 * // Define geofence zones
 * const zones: GeofenceShape[] = [
 *   { id: 'zone1', wkt: 'CIRCLE(2.17 41.38, 1000)' }, // 1km radius circle
 *   { id: 'zone2', wkt: 'POLYGON((2.15 41.37, 2.19 41.37, 2.19 41.40, 2.15 41.40, 2.15 41.37))' }
 * ];
 * 
 * // Check points against zones
 * const points: GeofencePoint[] = [
 *   { id: 'vehicle1', coord: { lat: 41.385, lng: 2.170 } },
 *   { id: 'vehicle2', coord: { lat: 41.400, lng: 2.200 } }
 * ];
 * 
 * const result = await geofencing.check(zones, points);
 * // Returns which points are inside which zones
 * ```
 * 
 * @see https://docs.cercalia.com/docs/cercalia-webservices/geofencing/
 */
export class GeofencingService extends CercaliaClient {
  constructor(config: CercaliaConfig) {
    super(config);
  }

  /**
   * Check which points are inside which geofence shapes
   * 
   * Performs point-in-polygon checks for all combinations of shapes and points.
   * Returns only shapes that contain at least one point.
   * 
   * @param shapes - Array of geofence shapes (polygons or circles)
   * @param points - Array of points to check
   * @param options - Optional coordinate system settings
   * @returns Result with matches (shapes containing points)
   * @throws Error if no shapes or points provided, or API error
   * 
   * @example
   * ```typescript
   * const shapes = [
   *   { id: 'warehouse', wkt: 'CIRCLE(2.17 41.38, 500)' }
   * ];
   * const points = [
   *   { id: 'truck1', coord: { lat: 41.38, lng: 2.17 } }
   * ];
   * 
   * const result = await service.check(shapes, points);
   * 
   * if (result.matches.length > 0) {
   *   logger.info('truck1 is inside the warehouse zone');
   * }
   * ```
   */
  async check(
    shapes: GeofenceShape[],
    points: GeofencePoint[],
    options: GeofenceOptions = {}
  ): Promise<GeofenceResult> {
    if (!shapes || shapes.length === 0) {
      throw new Error('Geofencing requires at least one shape');
    }
    if (!points || points.length === 0) {
      throw new Error('Geofencing requires at least one point');
    }

    const params: Record<string, string> = {
      cmd: 'insidegeoms',
    };

    // Build geoms parameter: [WKT|ID],[WKT|ID],...
    const geomsStr = this.buildGeomsString(shapes);
    params['geoms'] = geomsStr;

    // Build molist parameter: [lng,lat|ID],[lng,lat|ID],...
    const molistStr = this.buildMolistString(points);
    params['molist'] = molistStr;

    // Coordinate systems
    const srs = options.shapeSrs || 'EPSG:4326';
    params['srs'] = srs;
    
    if (options.pointSrs) {
      params['mocs'] = options.pointSrs;
    }

    try {
      const data = await this.request<CercaliaInsideGeomsResponse>(params, 'GeofencingService');
      return this.mapResponse(data, shapes.length, points.length);
    } catch (error) {
      logger.error('[GeofencingService] Check error:', error);
      throw error;
    }
  }

  /**
   * Check if a single point is inside any of the given shapes
   * 
   * Convenience method for single-point geofence checks.
   * 
   * @param shapes - Array of geofence shapes
   * @param point - Single point to check
   * @returns Array of shape IDs that contain the point
   * 
   * @example
   * ```typescript
   * const deliveryZones = [
   *   { id: 'zone-north', wkt: 'POLYGON(...)' },
   *   { id: 'zone-south', wkt: 'POLYGON(...)' }
   * ];
   * 
   * const matchingZones = await service.checkPoint(deliveryZones, {
   *   lat: 41.38,
   *   lng: 2.17
   * });
   * 
   * logger.info(`Point is in zones: ${matchingZones.join(', ')}`);
   * ```
   */
  async checkPoint(shapes: GeofenceShape[], point: Coordinate): Promise<string[]> {
    const result = await this.check(
      shapes,
      [{ id: 'point', coord: point }]
    );

    return result.matches
      .filter(m => m.pointsInside.some(p => p.id === 'point'))
      .map(m => m.shapeId);
  }

  /**
   * Check if a point is inside a circular zone
   * 
   * Convenience method for circular geofence checks.
   * 
   * @param center - Center of the circular zone
   * @param radiusMeters - Radius of the zone in meters
   * @param point - Point to check
   * @returns True if point is inside the circle
   * 
   * @example
   * ```typescript
   * const warehouseLocation = { lat: 41.38, lng: 2.17 };
   * const deliveryPoint = { lat: 41.385, lng: 2.172 };
   * 
   * const isNearWarehouse = await service.isInsideCircle(
   *   warehouseLocation,
   *   500, // 500m radius
   *   deliveryPoint
   * );
   * 
   * if (isNearWarehouse) {
   *   logger.info('Delivery is within warehouse zone');
   * }
   * ```
   */
  async isInsideCircle(
    center: Coordinate,
    radiusMeters: number,
    point: Coordinate
  ): Promise<boolean> {
    const circleWkt = `CIRCLE(${center.lng} ${center.lat}, ${radiusMeters})`;
    const zones = await this.checkPoint(
      [{ id: 'circle', wkt: circleWkt }],
      point
    );
    return zones.includes('circle');
  }

  /**
   * Check if a point is inside a polygon zone
   * 
   * Convenience method for polygon geofence checks.
   * 
   * @param polygonWkt - Polygon in WKT format
   * @param point - Point to check
   * @returns True if point is inside the polygon
   * 
   * @example
   * ```typescript
   * const zoneWkt = 'POLYGON((2.15 41.37, 2.19 41.37, 2.19 41.40, 2.15 41.40, 2.15 41.37))';
   * const vehicleLocation = { lat: 41.38, lng: 2.17 };
   * 
   * const isInZone = await service.isInsidePolygon(zoneWkt, vehicleLocation);
   * 
   * if (!isInZone) {
   *   logger.info('Vehicle has left the designated zone!');
   * }
   * ```
   */
  async isInsidePolygon(polygonWkt: string, point: Coordinate): Promise<boolean> {
    const zones = await this.checkPoint(
      [{ id: 'polygon', wkt: polygonWkt }],
      point
    );
    return zones.includes('polygon');
  }

  /**
   * Filter points to only those inside a shape
   * 
   * Useful for filtering a list of locations to only those within a service area.
   * 
   * @param shape - Single geofence shape
   * @param points - Array of points to filter
   * @returns Only points that are inside the shape
   * 
   * @example
   * ```typescript
   * const serviceArea = { 
   *   id: 'delivery-zone', 
   *   wkt: 'POLYGON(...)' 
   * };
   * 
   * const allCustomers = [
   *   { id: 'c1', coord: { lat: 41.38, lng: 2.17 } },
   *   { id: 'c2', coord: { lat: 41.50, lng: 2.30 } },
   *   { id: 'c3', coord: { lat: 41.39, lng: 2.16 } }
   * ];
   * 
   * const eligibleCustomers = await service.filterPointsInShape(
   *   serviceArea,
   *   allCustomers
   * );
   * // Returns only customers within the delivery zone
   * ```
   */
  async filterPointsInShape(
    shape: GeofenceShape,
    points: GeofencePoint[]
  ): Promise<GeofencePoint[]> {
    if (points.length === 0) return [];

    const result = await this.check([shape], points);
    
    const match = result.matches.find(m => m.shapeId === shape.id);
    if (!match) return [];

    // Map back to original points
    const insideIds = new Set(match.pointsInside.map(p => p.id));
    return points.filter(p => insideIds.has(p.id));
  }

  /**
   * Create a circular geofence shape helper
   * 
   * @param id - Unique identifier for the geofence
   * @param center - Center coordinate
   * @param radiusMeters - Radius in meters
   * @returns GeofenceShape object
   * 
   * @example
   * ```typescript
   * const zone = service.createCircle('warehouse', { lat: 41.38, lng: 2.17 }, 1000);
   * // { id: 'warehouse', wkt: 'CIRCLE(2.17 41.38, 1000)' }
   * ```
   */
  createCircle(id: string, center: Coordinate, radiusMeters: number): GeofenceShape {
    return {
      id,
      wkt: `CIRCLE(${center.lng} ${center.lat}, ${radiusMeters})`,
    };
  }

  /**
   * Create a rectangular geofence shape helper
   * 
   * @param id - Unique identifier for the geofence
   * @param southwest - Southwest corner coordinate
   * @param northeast - Northeast corner coordinate
   * @returns GeofenceShape object with polygon WKT
   * 
   * @example
   * ```typescript
   * const zone = service.createRectangle(
   *   'area1',
   *   { lat: 41.37, lng: 2.15 }, // SW corner
   *   { lat: 41.40, lng: 2.19 }  // NE corner
   * );
   * ```
   */
  createRectangle(
    id: string,
    southwest: Coordinate,
    northeast: Coordinate
  ): GeofenceShape {
    const sw = southwest;
    const ne = northeast;
    const nw = { lat: ne.lat, lng: sw.lng };
    const se = { lat: sw.lat, lng: ne.lng };

    const wkt = `POLYGON((${sw.lng} ${sw.lat}, ${se.lng} ${se.lat}, ${ne.lng} ${ne.lat}, ${nw.lng} ${nw.lat}, ${sw.lng} ${sw.lat}))`;
    
    return { id, wkt };
  }

  // ============================================
  // PRIVATE HELPERS
  // ============================================

  /**
   * Build the geoms parameter string from shapes
   * Format: [WKT|ID],[WKT|ID],...
   */
  private buildGeomsString(shapes: GeofenceShape[]): string {
    return shapes.map(s => `[${s.wkt}|${s.id}]`).join(',');
  }

  /**
   * Build the molist parameter string from points
   * Format: [lng,lat|ID],[lng,lat|ID],...
   */
  private buildMolistString(points: GeofencePoint[]): string {
    return points.map(p => `[${p.coord.lng},${p.coord.lat}|${p.id}]`).join(',');
  }

  /**
   * Map the Cercalia insidegeoms API response to GeofenceResult
   * 
   * Response structure:
   * {
   *   "insidegeoms": {
   *     "geometry": [{
   *       "@id": "zone1",
   *       "wkt": { "value": "CIRCLE(...)" },
   *       "molist": {
   *         "mo": [{ "@id": "P1", "coord": { "@x": "2.17", "@y": "41.38" } }]
   *       }
   *     }]
   *   }
   * }
   * 
   * Following the "Reglas de Oro":
   * 1. Mapeo Directo: No fallbacks, mapear 1:1 desde la respuesta
   * 2. Coordenadas Estrictas: No usar valores por defecto (0,0)
   * 3. Usar helpers getCercaliaValue/getCercaliaAttr para parsing consistente
   */
  private mapResponse(
    data: CercaliaInsideGeomsResponse,
    totalShapes: number,
    totalPoints: number
  ): GeofenceResult {
    const insidegeoms = data.insidegeoms;
    if (!insidegeoms) {
      // No matches - no shapes contain any points
      return {
        matches: [],
        totalPointsChecked: totalPoints,
        totalShapesChecked: totalShapes,
      };
    }

    // Handle geometry array or single geometry
    let geometries = insidegeoms.geometry;
    if (!geometries) {
      return {
        matches: [],
        totalPointsChecked: totalPoints,
        totalShapesChecked: totalShapes,
      };
    }

    // Normalize to array using the SDK helper
    const geometryArray = ensureCercaliaArray<CercaliaGeometry>(geometries);

    const matches: GeofenceMatch[] = geometryArray
      .map((g) => this.mapGeometry(g))
      .filter((m) => m.pointsInside.length > 0);

    return {
      matches,
      totalPointsChecked: totalPoints,
      totalShapesChecked: totalShapes,
    };
  }

  /**
   * Map a single geometry from the Cercalia response to a GeofenceMatch
   * 
   * Following "Reglas de Oro":
   * - Use getCercaliaAttr for @id attributes
   * - Use getCercaliaValue for value objects
   * - No default values for coordinates (strict validation)
   */
  private mapGeometry(g: CercaliaGeometry): GeofenceMatch {
    // Extract shape ID using standard helper
    const shapeId = getCercaliaAttr(g, 'id') as string || '';
    
    // Extract WKT - can be {value: "..."} or direct string
    const shapeWkt = getCercaliaValue(g.wkt) || '';

    const match: GeofenceMatch = {
      shapeId,
      shapeWkt,
      pointsInside: [],
    };

    // Parse molist (matched objects/points inside this geometry)
    const molist = g.molist;
    if (!molist || !molist.mo) {
      return match;
    }

    // Normalize mo to array
    const moArray = ensureCercaliaArray<CercaliaMo>(molist.mo);

    match.pointsInside = moArray.map((mo) => this.mapPoint(mo));

    return match;
  }

  /**
   * Map a single point (mo) from the Cercalia response
   * 
   * Following "Reglas de Oro":
   * - Strict coordinates: validate existence before parsing
   * - Use assertion (!) after validation rather than default values
   */
  private mapPoint(mo: CercaliaMo): { id: string; coord: Coordinate } {
    const pointId = getCercaliaAttr(mo, 'id') as string || '';
    const coordObj = mo.coord;

    // Strict coordinate extraction - no default values
    if (!coordObj) {
      throw new Error(`Missing coordinate for point ${pointId}`);
    }

    const x = getCercaliaAttr(coordObj, 'x');
    const y = getCercaliaAttr(coordObj, 'y');

    if (!x || !y) {
      throw new Error(`Invalid coordinates for point ${pointId}: x=${x}, y=${y}`);
    }

    // After validation, we can safely parse
    const lat = parseFloat(String(y));
    const lng = parseFloat(String(x));

    if (isNaN(lat) || isNaN(lng)) {
      throw new Error(`Cannot parse coordinates for point ${pointId}: x=${x}, y=${y}`);
    }

    return {
      id: pointId,
      coord: { lat, lng },
    };
  }
}
