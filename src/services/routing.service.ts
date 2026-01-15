import type {
  Coordinate,
  RouteResult,
  RoutingOptions,
  VehicleType,
  CercaliaApiResponse,
  CercaliaRoute,
  CercaliaRouteStage,
} from '../types.js';
import { getCercaliaAttr, getCercaliaValue, ensureCercaliaArray } from '../types.js';
import { CercaliaClient } from './cercalia-client.js';

/**
 * Cercalia routing response type.
 * @internal
 */
type CercaliaRoutingApiResponse = CercaliaApiResponse<{
  route?: CercaliaRoute;
}>;

/**
 * Service for calculating routes between coordinates using Cercalia API.
 *
 * @remarks
 * Supports multiple vehicle types, optimization criteria, truck restrictions,
 * and waypoint reordering for logistics applications.
 *
 * @public
 */
export class RoutingService extends CercaliaClient {

  /**
   * Calculates a route between two points.
   *
   * @param origin - Starting coordinate.
   * @param destination - Ending coordinate.
   * @param options - Routing options including vehicle type, weight, and waypoints.
   * @returns Promise resolving to route result with distance, duration, and geometry.
   *
   * @throws Error if no route is found.
   *
   * @example
   * ```typescript
   * const routing = new RoutingService(config);
   * const route = await routing.calculateRoute(
   *   { lat: 41.3851, lng: 2.1734 }, // Barcelona
   *   { lat: 40.4168, lng: -3.7038 }  // Madrid
   * );
   *
   * logger.info(route.distance); // Distance in meters
   * logger.info(route.duration); // Duration in seconds
   * logger.info(route.wkt); // WKT geometry of the route
   * ```
   */
  async calculateRoute(
    origin: Coordinate,
    destination: Coordinate,
    options?: RoutingOptions & { waypoints?: Coordinate[] }
  ): Promise<RouteResult> {
    const params: Record<string, string> = {
      cmd: 'route',
      v: '1',
      srs: 'EPSG:4326',
      mocs: 'gdd',
      mo_o: `${origin.lat},${origin.lng}`,
      mo_d: `${destination.lat},${destination.lng}`,
      weight: options?.avoidTolls ? 'money' : 'time',
      stagegeometry: '1',
      stagegeometrysrs: 'EPSG:4326',
      report: '0',
      lang: 'en',
    };

    if (options?.waypoints?.length) {
      options.waypoints.forEach((wp, i) => {
        params[`mo_${i + 1}`] = `${wp.lat},${wp.lng}`;
      });
    }

    if (options?.vehicleType === 'truck') {
      params.net = 'logistics';

      if (options.truckWeight) params.vweight = String(options.truckWeight / 1000);
      if (options.truckAxleWeight) params.vaxleweight = String(options.truckAxleWeight / 1000);
      if (options.truckHeight) params.vheight = String(options.truckHeight / 100);
      if (options.truckWidth) params.vwidth = String(options.truckWidth / 100);
      if (options.truckLength) params.vlength = String(options.truckLength / 100);
      if (options.truckMaxVelocity) params.vmaxvel = String(options.truckMaxVelocity);

      const addRestriction = (key: 'vweight' | 'vaxleweight' | 'vheight' | 'vwidth' | 'vlength', blockValue?: boolean, avoidValue?: boolean) => {
        if (blockValue) params[`block${key}`] = 'true';
        if (avoidValue || (avoidValue === undefined && !blockValue)) {
          params[`avoid${key}`] = 'true';
        }
      };

      const opts = options as RoutingOptions;
      addRestriction('vweight', opts.blockTruckWeight, opts.avoidTruckWeight);
      addRestriction('vaxleweight', opts.blockTruckAxleWeight, opts.avoidTruckAxleWeight);
      addRestriction('vheight', opts.blockTruckHeight, opts.avoidTruckHeight);
      addRestriction('vwidth', opts.blockTruckWidth, opts.avoidTruckWidth);
      addRestriction('vlength', opts.blockTruckLength, opts.avoidTruckLength);
    }

    const c = await this.request<CercaliaRoutingApiResponse['cercalia']>(params, 'Routing');

    const route = c.route;
    if (!route) throw new Error('No route found');

    const stages = ensureCercaliaArray(route.stages?.stage);

    const lineStrings = stages
      .map((s: CercaliaRouteStage) => getCercaliaValue(s.wkt))
      .filter((wkt): wkt is string => !!wkt)
      .map((wkt: string) => {
        const match = wkt.match(/LINESTRING\s*\((.*)\)/);
        return match ? `(${match[1]})` : null;
      })
      .filter((coords): coords is string => !!coords);

    const wkt = lineStrings.length > 0
      ? `MULTILINESTRING(${lineStrings.join(', ')})`
      : '';

    return {
      wkt,
      distance: parseFloat(getCercaliaAttr(route, 'dist') || '0') * 1000,
      duration: this.parseTime(getCercaliaAttr(route, 'time') || '0'),
      steps: [],
      origin,
      destination,
      waypoints: options?.waypoints,
    };
  }

  /**
   * Gets distance and time between two points without full route geometry.
   *
   * @param origin - Starting coordinate.
   * @param destination - Ending coordinate.
   * @param vehicleType - Optional vehicle type for routing preferences.
   * @returns Promise resolving to distance in meters and duration in seconds.
   *
   * @throws Error if no route is found.
   *
   * @example
   * ```typescript
   * const { distance, duration } = await routing.getDistanceTime(
   *   { lat: 41.3851, lng: 2.1734 },
   *   { lat: 41.3888, lng: 2.1590 }
   * );
   *
   * logger.info(`${distance}m in ${duration}s`); // e.g., "2500m in 450s"
   * ```
   */
  async getDistanceTime(
    origin: Coordinate,
    destination: Coordinate,
    vehicleType?: VehicleType
  ): Promise<{ distance: number; duration: number }> {
    const params: Record<string, string> = {
      cmd: 'route',
      v: '1',
      srs: 'EPSG:4326',
      mocs: 'gdd',
      mo_o: `${origin.lat},${origin.lng}`,
      mo_d: `${destination.lat},${destination.lng}`,
      weight: 'time',
      stagegeometry: '0',
      report: '0',
    };

    if (vehicleType) {
    }

    const c = await this.request<CercaliaRoutingApiResponse['cercalia']>(params, 'Routing DistanceTime');
    const route = c.route;
    if (!route) throw new Error('No route found');

    return {
      distance: parseFloat(getCercaliaAttr(route, 'dist') || '0') * 1000,
      duration: this.parseTime(getCercaliaAttr(route, 'time') || '0'),
    };
  }

  /**
   * Parse time string to seconds (handles HH:MM:SS, MM:SS, or decimal formats).
   * @internal
   */
  private parseTime(timeStr: string): number {
    if (timeStr.includes(':')) {
      const parts = timeStr.split(':').map(Number);
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
    }
    return parseFloat(timeStr) || 0;
  }
}
