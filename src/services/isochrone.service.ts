import type { 
  Coordinate, 
  IsochroneOptions, 
  IsochroneResult,
  CercaliaIsochroneResponse,
  CercaliaIsochroneLevel,
} from '../types.js';
import { getCercaliaAttr, getCercaliaValue } from '../types.js';
import { CercaliaClient } from './cercalia-client.js';

/**
 * IsochroneService - Calculates service areas (isochrones) using Cercalia API
 * 
 * An isochrone is a polygon representing the area reachable from a center point
 * within a given time or distance constraint.
 * 
 * Cercalia API documentation: cmd=isochrone
 * 
 * @see https://www.cercalia.com/docs/webservices/
 */
export class IsochroneService extends CercaliaClient {
  
  /**
   * Calculate a single isochrone (service area) from a center point
   * 
   * @param center - Center coordinate for the isochrone (WGS84)
   * @param options - Isochrone calculation options (value, weight, method)
   * @returns IsochroneResult with WKT polygon geometry
   * 
   * @example
   * ```ts
   * const service = new IsochroneService(config);
   * 
   * // 10-minute driving time isochrone
   * const result = await service.calculate(
   *   { lat: 41.9723144, lng: 2.8260807 },
   *   { value: 10, weight: 'time' }
   * );
   * 
   * // 1000-meter distance isochrone
   * const result2 = await service.calculate(
   *   { lat: 41.9723144, lng: 2.8260807 },
   *   { value: 1000, weight: 'distance' }
   * );
   * ```
   */
  async calculate(center: Coordinate, options: IsochroneOptions): Promise<IsochroneResult> {
    if (options.value <= 0) {
      throw new Error('Isochrone value must be greater than zero');
    }
    const weight = options.weight ?? 'time';
    
    // Convert value to API format:
    // - time: minutes -> milliseconds
    // - distance: meters (no conversion)
    const apiValue = weight === 'time' ? options.value * 60 * 1000 : options.value;

    const params: Record<string, string> = {
      cmd: 'isochrone',
      mo: `${center.lng},${center.lat}`,
      isolevels: String(apiValue),
      weight,
      method: options.method ?? 'concavehull',
      mocs: '4326',
      ocs: '4326',
    };

    const response = await this.request<CercaliaIsochroneResponse>(params, 'Isochrone');

    const isochrones = response.isochrones;
    if (!isochrones?.isochrone) {
      throw new Error('No isochrone data found in response');
    }

    // Handle both single and array responses
    const isochroneList = Array.isArray(isochrones.isochrone) 
      ? isochrones.isochrone 
      : [isochrones.isochrone];
    
    const firstIsochrone = isochroneList[0];
    return this.mapIsochroneLevel(firstIsochrone, center, options.value, weight);
  }

  /**
   * Calculate multiple isochrones (concentric service areas)
   * 
   * This method allows you to calculate multiple isochrone levels in a single API request.
   * For example, 5, 10, and 15-minute travel time isochrones.
   * 
   * @param center - Center coordinate (WGS84)
   * @param values - Array of values (e.g., [5, 10, 15] for 5, 10, 15 minutes)
   * @param options - Base options (weight, method) - value is taken from the values array
   * @returns Array of IsochroneResult, one for each value
   * 
   * @example
   * ```ts
   * const service = new IsochroneService(config);
   * 
   * // Multiple time-based isochrones
   * const results = await service.calculateMultiple(
   *   { lat: 41.9723144, lng: 2.8260807 },
   *   [5, 10, 15],
   *   { weight: 'time' }
   * );
   * 
   * // Multiple distance-based isochrones
   * const results2 = await service.calculateMultiple(
   *   { lat: 41.9723144, lng: 2.8260807 },
   *   [500, 1000, 2000],
   *   { weight: 'distance', method: 'convexhull' }
   * );
   * ```
   */
  async calculateMultiple(
    center: Coordinate,
    values: number[],
    options?: Omit<IsochroneOptions, 'value'>
  ): Promise<IsochroneResult[]> {
    const weight = options?.weight ?? 'time';
    
    // Convert values to API format
    const apiValues = weight === 'time' 
      ? values.map(v => v * 60 * 1000) 
      : values;

    const params: Record<string, string> = {
      cmd: 'isochrone',
      mo: `${center.lng},${center.lat}`,
      isolevels: apiValues.join(','),
      weight,
      method: options?.method ?? 'concavehull',
      mocs: '4326',
      ocs: '4326',
    };

    const response = await this.request<CercaliaIsochroneResponse>(params, 'Multi-Isochrone');

    const isochrones = response.isochrones;
    if (!isochrones?.isochrone) {
      throw new Error('No isochrone data found in response');
    }

    // Handle both single and array responses
    const isochroneList = Array.isArray(isochrones.isochrone) 
      ? isochrones.isochrone 
      : [isochrones.isochrone];
    
    return isochroneList.map((level, index) => 
      this.mapIsochroneLevel(level, center, values[index], weight)
    );
  }

  /**
   * Maps a Cercalia isochrone level to the SDK IsochroneResult format
   * 
   * Following Golden Rules:
   * 1. Direct Mapping: No fallbacks, if API returns null we return null
   * 2. Transparency: Include raw level value from API
   * 
   * @param level - Raw isochrone level from Cercalia API
   * @param center - Center coordinate
   * @param value - Original value in user units (minutes or meters)
   * @param weight - Weight type
   * @returns Mapped IsochroneResult
   */
  private mapIsochroneLevel(
    level: CercaliaIsochroneLevel,
    center: Coordinate,
    value: number,
    weight: 'time' | 'distance'
  ): IsochroneResult {
    // Extract WKT polygon using helper (direct mapping)
    const wkt = getCercaliaValue(level);
    if (!wkt) {
      throw new Error('No WKT polygon found in isochrone response');
    }

    // Extract level attribute (transparency of geometry type)
    // Using non-null assertion after existence check (per Golden Rules)
    const levelValue = getCercaliaAttr(level, 'level');
    if (!levelValue) {
      throw new Error('No level attribute found in isochrone response');
    }

    return {
      wkt,
      center,
      value,
      weight,
      level: levelValue,
    };
  }
}
