import { CercaliaClient } from './cercalia-client.js';
import type {
  CercaliaConfig,
  Coordinate,
  ProximityOptions,
  ProximityItem,
  ProximityResult,
  PoiGeographicElement,
} from '../types.js';
import { getCercaliaAttr, getCercaliaValue } from '../types.js';

/**
 * Service for proximity search operations using Cercalia API.
 *
 * @remarks
 * Finds points of interest near a given coordinate. Supports filtering by
 * POI categories and can include routing information to each result.
 *
 * @public
 */
export class ProximityService extends CercaliaClient {
  /**
   * Creates a new ProximityService instance.
   * @param config - The Cercalia API configuration.
   */
  constructor(config: CercaliaConfig) {
    super(config);
  }

  /**
   * Finds the nearest POIs to a center coordinate.
   *
   * @param options - Search options including center, categories, and limits.
   * @returns Promise resolving to proximity search results.
   *
   * @example
   * ```typescript
   * const service = new ProximityService(config);
   * const results = await service.findNearest({
   *   center: { lat: 41.3851, lng: 2.1734 },
   *   categories: ['C001'], // Gas stations
   *   count: 5,
   *   maxRadius: 5000
   * });
   * ```
   */
  async findNearest(options: ProximityOptions): Promise<ProximityResult> {
    const params: Record<string, string> = {
      cmd: 'prox',
      mocs: 'gdd',
      mo: `${options.center.lat},${options.center.lng}`,
    };

    if (options.count) {
      params['num'] = String(options.count);
    }

    if (options.maxRadius) {
      params['rad'] = String(options.maxRadius);
    }

    if (options.categories && options.categories.length > 0) {
      params['rqpoicats'] = options.categories.join(',');
    }

    if (options.includeRouting && options.routeWeight) {
      params['weight'] = options.routeWeight;
    }

    const data = await this.request<{ proximity: unknown }>(params, 'Proximity');
    return this.parseResponse(data, options.center);
  }

  /**
   * Finds the nearest POIs by a specific category code.
   *
   * @param center - Search center coordinate.
   * @param categoryCode - POI category code to search for.
   * @param count - Maximum number of results (default: 5).
   * @returns Promise resolving to proximity search results.
   *
   * @example
   * ```typescript
   * const results = await service.findNearestByCategory(
   *   { lat: 41.3851, lng: 2.1734 },
   *   'C014' // Restaurants
   * );
   * ```
   */
  async findNearestByCategory(
    center: Coordinate,
    categoryCode: string,
    count: number = 5
  ): Promise<ProximityResult> {
    return this.findNearest({
      center,
      categories: [categoryCode],
      count,
    });
  }

  /**
   * Finds the nearest POIs with routing distance/time information.
   *
   * @param center - Search center coordinate.
   * @param categoryCode - POI category code to search for.
   * @param weight - Routing weight ('time' or 'distance').
   * @param count - Maximum number of results (default: 5).
   * @returns Promise resolving to proximity search results with routing info.
   *
   * @example
   * ```typescript
   * const results = await service.findNearestWithRouting(
   *   { lat: 41.3851, lng: 2.1734 },
   *   'C001', // Gas stations
   *   'time' // Sort by driving time
   * );
   * ```
   */
  async findNearestWithRouting(
    center: Coordinate,
    categoryCode: string,
    weight: 'time' | 'distance' = 'time',
    count: number = 5
  ): Promise<ProximityResult> {
    return this.findNearest({
      center,
      categories: [categoryCode],
      count,
      includeRouting: true,
      routeWeight: weight,
    });
  }

  /**
   * Parse the API response into ProximityResult.
   * @internal
   */
  private parseResponse(data: { proximity: unknown }, center: Coordinate): ProximityResult {
    const proximity = data.proximity as Record<string, unknown>;
    if (!proximity || !proximity.poilist) {
      return { items: [], center, totalFound: 0 };
    }

    const poiList = proximity.poilist as Record<string, unknown>;
    const pois = (getCercaliaAttr(poiList, 'poi') || poiList.poi) as unknown;

    if (!pois) {
      return { items: [], center, totalFound: 0 };
    }

    const poiArray = Array.isArray(pois) ? pois : [pois];
    const items = poiArray.map((poi: unknown) => this.parseItem(poi));

    return {
      items,
      center,
      totalFound: items.length,
    };
  }

  /**
   * Parse a single POI item from the API response.
   * @internal
   */
  private parseItem(poi: unknown): ProximityItem {
    const p = poi as Record<string, unknown>;

    const coordObj = p.coord as Record<string, unknown> | undefined;
    const coordY = coordObj ? getCercaliaAttr(coordObj, 'y') : undefined;
    const coordX = coordObj ? getCercaliaAttr(coordObj, 'x') : undefined;

    if (!coordY || !coordX) {
      throw new Error('Invalid POI: missing coordinates');
    }

    const coord: Coordinate = {
      lat: parseFloat(coordY),
      lng: parseFloat(coordX),
    };

    const item: ProximityItem = {
      id: getCercaliaAttr(p, 'id') || '',
      name: getCercaliaValue(p.name as Record<string, unknown> | string | undefined) || '',
      coord,
      distance: parseInt(getCercaliaAttr(p, 'dist') || '0', 10),
    };

    const position = getCercaliaAttr(p, 'pos');
    if (position) {
      item.position = parseInt(position, 10);
    }

    const categoryCode = getCercaliaAttr(p, 'category_id');
    if (categoryCode) {
      item.categoryCode = categoryCode;
    }

    const subcategoryCode = getCercaliaAttr(p, 'subcategory_id');
    if (subcategoryCode && subcategoryCode !== '-1') {
      item.subcategoryCode = subcategoryCode;
    }

    const geometry = getCercaliaAttr(p, 'geometry');
    if (geometry) {
      item.geometry = geometry;
    }

    const info = getCercaliaValue(p.info as Record<string, unknown> | string | undefined);
    if (info) {
      item.info = info;
    }

    if (p.ge) {
      item.ge = this.parseGeographicElement(p.ge);
    }

    const routedist = getCercaliaAttr(p, 'routedist');
    if (routedist) {
      item.routeDistance = parseInt(routedist, 10);
    }

    const routetime = getCercaliaAttr(p, 'routetime');
    if (routetime) {
      item.routeTime = parseInt(routetime, 10);
    }

    const routerealtime = getCercaliaAttr(p, 'routerealtime');
    if (routerealtime) {
      item.routeRealtime = parseInt(routerealtime, 10);
    }

    const routeweight = getCercaliaAttr(p, 'routeweight');
    if (routeweight) {
      item.routeWeight = parseInt(routeweight, 10);
    }

    return item;
  }

  /**
   * Parse geographic element from POI response.
   * @internal
   */
  private parseGeographicElement(ge: unknown): PoiGeographicElement {
    const result: PoiGeographicElement = {};
    const g = ge as Record<string, unknown>;

    if (g.housenumber) {
      result.houseNumber = getCercaliaValue(g.housenumber as Record<string, unknown> | string | undefined);
    }
    if (g.street) {
      const streetObj = g.street as Record<string, unknown>;
      result.street = getCercaliaValue(streetObj) || getCercaliaAttr(streetObj, 'name');
      result.streetCode = getCercaliaAttr(streetObj, 'id');
    }
    if (g.city) {
      const cityObj = g.city as Record<string, unknown>;
      result.locality = getCercaliaValue(cityObj);
      result.localityCode = getCercaliaAttr(cityObj, 'id');
    }
    if (g.municipality) {
      const municipalityObj = g.municipality as Record<string, unknown>;
      result.municipality = getCercaliaValue(municipalityObj);
      result.municipalityCode = getCercaliaAttr(municipalityObj, 'id');
    }
    if (g.subregion) {
      const subregionObj = g.subregion as Record<string, unknown>;
      result.subregion = getCercaliaValue(subregionObj);
      result.subregionCode = getCercaliaAttr(subregionObj, 'id');
    }
    if (g.region) {
      const regionObj = g.region as Record<string, unknown>;
      result.region = getCercaliaValue(regionObj);
      result.regionCode = getCercaliaAttr(regionObj, 'id');
    }
    if (g.country) {
      const countryObj = g.country as Record<string, unknown>;
      result.country = getCercaliaValue(countryObj);
      result.countryCode = getCercaliaAttr(countryObj, 'id');
    }

    return result;
  }
}
