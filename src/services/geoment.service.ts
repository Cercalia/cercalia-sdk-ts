import { CercaliaClient } from './cercalia-client.js';
import { logger } from '../utils/logger.js';
import type {
  CercaliaConfig,
  GeomentMunicipalityOptions,
  GeomentPostalCodeOptions,
  GeomentPoiOptions,
  GeographicElementResult,
  CercaliaGeomentResponse,
} from '../types.js';
import { getCercaliaAttr, getCercaliaValue } from '../types.js';

/**
 * GeomentService - Downloads polygon geometries of administrative/geographic elements
 * 
 * Supported elements:
 * - Municipalities (munc)
 * - Regions/Subregions (subregc)
 * - Postal Codes (pcode)
 * - Points of Interest (poic)
 * 
 * Following Golden Rules:
 * - Direct mapping from API response (no fallbacks)
 * - Code suffix for identifiers (@id -> code)
 * - Transparency of geometry type via level field
 * - Strict coordinate handling (no defaults)
 */
export class GeomentService extends CercaliaClient {
  constructor(config: CercaliaConfig) {
    super(config);
  }

  /**
   * Get geometry for a municipality or region
   * @param options - Municipality/Region options (munc OR subregc, tolerance)
   * @returns GeographicElementResult with WKT polygon
   * @example
   * // Madrid municipality
   * const result = await service.getMunicipalityGeometry({ 
   *   munc: 'ESP280796',
   *   tolerance: 0 
   * });
   * 
   * // Madrid region
   * const region = await service.getMunicipalityGeometry({ 
   *   subregc: 'ESP28',
   *   tolerance: 0 
   * });
   */
  async getMunicipalityGeometry(options: GeomentMunicipalityOptions): Promise<GeographicElementResult> {
    const params: Record<string, string> = {};

    if (options.munc) params['munc'] = options.munc;
    if (options.subregc) params['subregc'] = options.subregc;
    if (options.tolerance !== undefined) params['tolerance'] = options.tolerance.toString();

    const type = options.subregc ? 'region' : 'municipality';
    return this.fetchGeometry(params, type);
  }

  /**
   * Get geometry for a postal code
   * @param options - Postal code options (pcode, ctryc, tolerance)
   * @returns GeographicElementResult with WKT polygon
   * @example
   * // US postal code
   * const result = await service.getPostalCodeGeometry({ 
   *   pcode: '06405',
   *   ctryc: 'USA',
   *   tolerance: 0 
   * });
   */
  async getPostalCodeGeometry(options: GeomentPostalCodeOptions): Promise<GeographicElementResult> {
    const params: Record<string, string> = {};

    params['pcode'] = options.pcode;
    if (options.ctryc) params['ctryc'] = options.ctryc;
    if (options.tolerance !== undefined) params['tolerance'] = options.tolerance.toString();

    return this.fetchGeometry(params, 'postal_code');
  }

  /**
   * Get geometry for a Point of Interest
   * @param options - POI options (poic, tolerance)
   * @returns GeographicElementResult with WKT polygon/point
   * @example
   * // POI geometry
   * const result = await service.getPoiGeometry({ 
   *   poic: 'POI123456',
   *   tolerance: 0 
   * });
   */
  async getPoiGeometry(options: GeomentPoiOptions): Promise<GeographicElementResult> {
    const params: Record<string, string> = {};

    params['poic'] = options.poic;
    if (options.tolerance !== undefined) params['tolerance'] = options.tolerance.toString();

    return this.fetchGeometry(params, 'poi');
  }

  /**
   * Private method to fetch geometry from Cercalia API
   * Handles multiple response formats and extracts WKT
   */
  private async fetchGeometry(
    params: Record<string, string>,
    type: GeographicElementResult['type']
  ): Promise<GeographicElementResult> {
    const requestParams = {
      ...params,
      cmd: 'geoment',
      cs: '4326', // Always use Lat/Lng WGS84
    };

    try {
      const data = await this.request<CercaliaGeomentResponse>(requestParams, 'GeomentService');

      // Response can be in two formats:
      // 1. { geographic_elements: { geographic_element: [...] } }
      // 2. { ge: { ... } }
      const elementsContainer = data?.geographic_elements?.geographic_element ?? data?.ge;

      if (!elementsContainer) {
        throw new Error('No geographic elements found in response');
      }

      // Handle array vs single object (Cercalia inconsistency)
      const element = Array.isArray(elementsContainer) ? elementsContainer[0] : elementsContainer;

      if (!element) {
        throw new Error('Empty geographic element in response');
      }

      // Extract fields following Golden Rules
      const code = getCercaliaAttr(element, 'id');
      const name = getCercaliaAttr(element, 'name');
      const level = getCercaliaAttr(element, 'type'); // Transparency of geometry type

      // Try multiple possible paths for WKT (Cercalia API inconsistency)
      let wkt: string | undefined;

      // Try geometry.wkt path
      if (element.geometry?.wkt) {
        wkt = getCercaliaValue(element.geometry.wkt);
      }

      // Try geom path (multiple formats)
      if (!wkt && element.geom) {
        const geom = element.geom;
        if (typeof geom === 'string') {
          wkt = geom;
        } else if (typeof geom === 'object' && geom !== null) {
          const geomObj = geom as Record<string, unknown>;
          if ('wkt' in geomObj) {
            const wktValue = geomObj.wkt;
            wkt = getCercaliaValue(wktValue as string | { value?: string });
          } else if ('value' in geomObj) {
            wkt = getCercaliaValue(geom as { value?: string });
          }
        }
      }

      // Try direct wkt path
      if (!wkt && element.wkt) {
        wkt = getCercaliaValue(element.wkt);
      }

      if (!wkt) {
        logger.error('[GeomentService] Missing WKT in element:', JSON.stringify(element));
        throw new Error('Geometry WKT missing in response');
      }

      // Direct mapping - no fallbacks (Golden Rule #1)
      return {
        code: code || '', // Use 'code' suffix instead of 'id' (Golden Rule #2)
        name: name, // Can be undefined - no fallback (Golden Rule #1)
        wkt,
        type,
        level, // Transparency of geometry type (Golden Rule #6)
      };

    } catch (error) {
      logger.error('[GeomentService] Error:', error);
      throw error;
    }
  }
}
