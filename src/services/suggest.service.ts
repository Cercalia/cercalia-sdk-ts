import { CercaliaClient } from './cercalia-client.js';
import { logger } from '../utils/logger.js';
import { withRetry } from '../utils/retry.js';
import type {
  CercaliaConfig,
  Coordinate,
  SuggestOptions,
  SuggestResult,
  SuggestGeocodeOptions,
  SuggestGeocodeResult,
} from '../types.js';

/**
 * Base URL for Cercalia Suggest API (different from main services)
 */
const SUGGEST_BASE_URL = 'https://lb.cercalia.com/suggest/SuggestServlet';

/**
 * Solr-style response format from Suggest API
 * Note: Geocode responses don't have docs[] array, just a direct response object
 */
interface SolrResponse {
  responseHeader: {
    status: number;
    QTime: number;
  };
  response: {
    numFound?: number;
    start?: number;
    docs?: SolrDoc[];
    [key: string]: unknown; // For geocode responses with direct fields
  };
}

/**
 * Document from Solr suggest response
 */
interface SolrDoc {
  id: string;
  // Street fields
  calle_id?: string;
  calle_nombre?: string;
  calle_descripcion?: string;
  calle_tipo?: string;
  calle_articulo?: string;
  // City fields
  localidad_id?: string;
  localidad_nombre?: string;
  distrito_nombre?: string;
  // Municipality fields
  municipio_id?: string;
  municipio_nombre?: string;
  // Province fields
  provincia_id?: string;
  provincia_nombre?: string;
  // Region fields
  comunidad_id?: string;
  comunidad_nombre?: string;
  // Country fields
  pais_id?: string;
  pais_nombre?: string;
  // Address fields
  codigo_postal?: string;
  portal_min?: number;
  portal_max?: number;
  portal?: string | number;  // API returns string for user-entered portal
  portal_disponible?: string | number;  // API may return string
  portal_en?: boolean;
  // Metadata
  coord?: string;
  oficial?: string;
  score?: number;
  // POI fields
  poi_id?: string;
  poi_name?: string;
  poi_cat?: string;
  category_id?: string;
  nombre?: string;
}

/**
 * SuggestService - Address and POI autocomplete using Cercalia Suggest API
 * 
 * This service provides real-time autocomplete suggestions for addresses,
 * streets, cities, and POIs. It's designed for typeahead search experiences.
 * 
 * ## Key Features
 * - **Street suggestions**: Autocomplete street names with house number availability
 * - **City suggestions**: Find cities/localities by partial name
 * - **POI suggestions**: Search points of interest with category filtering
 * - **Geocoding**: Convert suggestions to precise coordinates
 * 
 * ## Usage Examples
 * 
 * ```typescript
 * const suggest = new SuggestService(config);
 * 
 * // Basic address autocomplete
 * const results = await suggest.search({ text: 'Provença 5' });
 * 
 * // Filter by country and type
 * const streets = await suggest.search({ 
 *   text: 'Gran Via', 
 *   countryCode: 'ESP',
 *   geoType: 'st' 
 * });
 * 
 * // Geocode a specific result
 * const coords = await suggest.geocode({
 *   streetCode: results[0].street?.code,
 *   streetNumber: '589',
 *   cityCode: results[0].city?.code
 * });
 * ```
 * 
 * @see https://docs.cercalia.com/docs/cercalia-webservices/suggest/
 */
export class SuggestService extends CercaliaClient {
  constructor(config: CercaliaConfig) {
    super(config);
  }

  /**
   * Custom request method for Suggest API (uses Solr JSON format, not standard Cercalia XML)
   */
  private async requestSuggest(
    params: Record<string, string>,
    operationName: string = 'SuggestService'
  ): Promise<SolrResponse> {
    const searchParams = new URLSearchParams({
      key: this.config.apiKey,
      ...params
    });

    const url = `${SUGGEST_BASE_URL}?${searchParams.toString()}`;
    logger.debug(`[${operationName}] Request URL: ${url}`);

    return await withRetry(async () => {
      const response = await fetch(url);
      
      if (!response.ok) {
        const errorText = await response.text();
        logger.error(`[${operationName}] HTTP Error ${response.status}: ${errorText}`);
        throw new Error(`Cercalia API error: ${response.status} ${response.statusText}`);
      }

      const rawData = await response.text();
      logger.debug(`[${operationName}] Response: ${rawData.substring(0, 500)}...`);

      let data: SolrResponse;
      try {
        data = JSON.parse(rawData);
      } catch (e) {
        logger.error(`[${operationName}] Invalid JSON response: ${rawData}`);
        if (e instanceof Error) {
          logger.error(`Error details: ${e.message}`);
        }
        throw new Error('Invalid JSON response from Suggest API');
      }

      // Validate Solr response format (response object is required, but docs array is optional)
      if (!data.response) {
        throw new Error('Invalid Solr response format: missing response object');
      }

      return data;
    }, { operationName });
  }

  /**
   * Search for address/POI suggestions based on partial text input
   * 
   * Use this method for autocomplete/typeahead functionality. Returns suggestions
   * ordered by relevance. Minimum 3 characters recommended for best results.
   * 
   * @param options - Search configuration
   * @returns Array of suggestions ordered by relevance
   * 
   * @example
   * ```typescript
   * // Search streets in Barcelona
   * const results = await service.search({
   *   text: 'Diagonal',
   *   countryCode: 'ESP',
   *   geoType: 'st'
   * });
   * 
   * // Search POIs near a location
   * const pois = await service.search({
   *   text: 'Restaurant',
   *   geoType: 'poi',
   *   center: { lat: 41.39, lng: 2.15 },
   *   radius: 5000
   * });
   * ```
   */
  async search(options: SuggestOptions): Promise<SuggestResult[]> {
    if (!options.text || options.text.length < 1) {
      return [];
    }

    const params: Record<string, string> = {
      t: options.text,
    };

    // Geographic type filter
    if (options.geoType) {
      params['getype'] = options.geoType;
    }

    // Geographic filters
    if (options.countryCode) {
      params['ctryc'] = options.countryCode.toUpperCase();
    }
    if (options.regionCode) {
      params['regc'] = options.regionCode;
    }
    if (options.subregionCode) {
      params['subregc'] = options.subregionCode;
    }
    if (options.municipalityCode) {
      params['munc'] = options.municipalityCode;
    }
    if (options.streetCode) {
      params['rsc'] = options.streetCode;
    }
    if (options.postalCodePrefix) {
      params['rscp'] = options.postalCodePrefix;
    }

    // Language
    if (options.language) {
      params['lang'] = options.language;
    }

    // Proximity search
    if (options.center) {
      params['pt'] = `${options.center.lat},${options.center.lng}`;
      if (options.radius) {
        params['d'] = String(options.radius);
      }
    }

    // POI categories
    if (options.poiCategories && options.poiCategories.length > 0) {
      params['poicat'] = options.poiCategories.join(',');
    }

    try {
      const data = await this.requestSuggest(params, 'SuggestService');
      return this.parseSuggestResponse(data);
    } catch (error) {
      logger.error('[SuggestService] Search error:', error);
      throw error;
    }
  }

  /**
   * Search for street suggestions only
   * 
   * Convenience method for street-only autocomplete.
   * 
   * @param text - Search text
   * @param countryCode - Optional country code filter
   * @returns Array of street suggestions
   * 
   * @example
   * ```typescript
   * const streets = await service.searchStreets('Gran Via', 'ESP');
   * ```
   */
  async searchStreets(text: string, countryCode?: string): Promise<SuggestResult[]> {
    return this.search({
      text,
      geoType: 'st',
      countryCode,
    });
  }

  /**
   * Search for city/locality suggestions only
   * 
   * Convenience method for city-only autocomplete.
   * 
   * @param text - Search text
   * @param countryCode - Optional country code filter
   * @returns Array of city suggestions
   * 
   * @example
   * ```typescript
   * const cities = await service.searchCities('Barcel', 'ESP');
   * ```
   */
  async searchCities(text: string, countryCode?: string): Promise<SuggestResult[]> {
    return this.search({
      text,
      geoType: 'ct',
      countryCode,
    });
  }

  /**
   * Search for POI suggestions only
   * 
   * Convenience method for POI-only autocomplete.
   * 
   * @param text - Search text
   * @param options - Optional filtering options
   * @returns Array of POI suggestions
   * 
   * @example
   * ```typescript
   * // Search restaurants near Barcelona
   * const pois = await service.searchPois('Restaurant', {
   *   center: { lat: 41.39, lng: 2.15 },
   *   radius: 5000,
   *   poiCategories: ['C014']
   * });
   * ```
   */
  async searchPois(text: string, options?: {
    countryCode?: string;
    center?: Coordinate;
    radius?: number;
    poiCategories?: string[];
  }): Promise<SuggestResult[]> {
    return this.search({
      text,
      geoType: 'poi',
      ...options,
    });
  }

  /**
   * Geocode a suggestion to get precise coordinates
   * 
   * After selecting a suggestion from `search()`, use this method to get
   * the exact coordinates for the address. For streets, you can specify
   * a house number to get the precise location.
   * 
   * @param options - Geocode options with codes from suggestion
   * @returns Geocoded result with coordinates and full address
   * @throws Error if geocoding fails or no results found
   * 
   * @example
   * ```typescript
   * // First search for suggestions
   * const suggestions = await service.search({ text: 'Provença 5' });
   * 
   * // Then geocode the selected suggestion with specific number
   * const location = await service.geocode({
   *   streetCode: suggestions[0].street?.code,
   *   streetNumber: '589',
   *   cityCode: suggestions[0].city?.code,
   *   countryCode: 'ESP'
   * });
   * 
   * logger.info(location.coord); // { lat: 41.41, lng: 2.18 }
   * ```
   */
  async geocode(options: SuggestGeocodeOptions): Promise<SuggestGeocodeResult> {
    const params: Record<string, string> = {};

    if (options.cityCode) {
      params['ctc'] = options.cityCode;
    }
    if (options.postalCode) {
      params['pcode'] = options.postalCode;
    }
    if (options.streetCode) {
      params['stc'] = options.streetCode;
    }
    if (options.streetNumber) {
      params['stnum'] = options.streetNumber;
    }
    if (options.countryCode) {
      params['ctryc'] = options.countryCode.toUpperCase();
    }

    try {
      const data = await this.requestSuggest(params, 'SuggestGeocode');
      return this.parseGeocodeResponse(data);
    } catch (error) {
      logger.error('[SuggestService] Geocode error:', error);
      throw error;
    }
  }

  /**
   * Combined search and geocode - finds and geocodes the best match
   * 
   * This is a convenience method that combines search and geocode in one call.
   * Useful when you need coordinates directly from a text query.
   * 
   * @param text - Address text to search
   * @param options - Optional filtering options
   * @returns Geocoded result of the best match, or null if no results
   * 
   * @example
   * ```typescript
   * const location = await service.findAndGeocode('Provença 589, Barcelona');
   * if (location) {
   *   logger.info(location.coord); // { lat: 41.41, lng: 2.18 }
   * }
   * ```
   */
  async findAndGeocode(text: string, options?: {
    countryCode?: string;
    streetNumber?: string;
  }): Promise<SuggestGeocodeResult | null> {
    const suggestions = await this.search({
      text,
      countryCode: options?.countryCode,
    });

    if (suggestions.length === 0) {
      return null;
    }

    const best = suggestions[0];

    // If suggestion already has coordinates, return them
    if (best.coord) {
      return {
        coord: best.coord,
        formattedAddress: best.displayText,
        name: best.displayText,
        streetCode: best.street?.code ?? null,
        streetName: best.street?.name ?? null,
        cityCode: best.city?.code ?? null,
        cityName: best.city?.name ?? null,
        municipalityCode: best.municipality?.code ?? null,
        municipalityName: best.municipality?.name ?? null,
        subregionCode: best.subregion?.code ?? null,
        subregionName: best.subregion?.name ?? null,
        regionCode: best.region?.code ?? null,
        regionName: best.region?.name ?? null,
        countryCode: best.country?.code ?? null,
        countryName: best.country?.name ?? null,
        postalCode: best.postalCode ?? null,
      };
    }

    // Otherwise geocode the suggestion
    return this.geocode({
      streetCode: best.street?.code ?? undefined,
      cityCode: best.city?.code ?? undefined,
      streetNumber: options?.streetNumber,
      countryCode: best.country?.code ?? options?.countryCode,
    });
  }

  // ============================================
  // PRIVATE HELPERS
  // ============================================

  /**
   * Parse the Suggest API response into normalized SuggestResult array
   * 
   * The Cercalia Suggest API returns data in Solr-like format:
   * {
   *   "responseHeader": { "status": 0, ... },
   *   "response": {
   *     "numFound": 255,
   *     "docs": [ { "id": "...", "calle_nombre": "...", ... } ]
   *   }
   * }
   */
  private parseSuggestResponse(data: SolrResponse): SuggestResult[] {
    // Handle error responses (API error or responseHeader.status != 0)
    if (data.responseHeader.status !== 0) {
      throw new Error(`Cercalia Suggest API error: status ${data.responseHeader.status}`);
    }
    
    const docs = data.response.docs;
    if (!docs || !Array.isArray(docs) || docs.length === 0) {
      return [];
    }
    
    return docs.map((doc: SolrDoc) => this.parseSuggestion(doc));
  }

  /**
   * Parse a single suggestion document from Solr response
   * 
   * Field mapping from API response (following GOLDEN RULES - direct 1:1 mapping):
   * - calle_id -> street.code
   * - calle_nombre -> street.name
   * - calle_descripcion -> street.description
   * - calle_tipo -> street.type
   * - calle_articulo -> street.article
   * - localidad_id -> city.code
   * - localidad_nombre -> city.name
   * - distrito_nombre -> city.bracketLocality
   * - municipio_id -> municipality.code
   * - municipio_nombre -> municipality.name
   * - provincia_id -> subregion.code
   * - provincia_nombre -> subregion.name
   * - comunidad_id -> region.code
   * - comunidad_nombre -> region.name
   * - pais_id -> country.code
   * - pais_nombre -> country.name
   * - codigo_postal -> postalCode
   * - coord -> coordinates (format: "lat,lng")
   * - portal_min, portal_max, portal, portal_disponible, portal_en -> houseNumbers
   * - oficial -> isOfficial
   * - score -> score
   */
  private parseSuggestion(s: SolrDoc): SuggestResult {
    const id = s.id || '';
    
    // Build display text from available fields
    const displayText = this.buildDisplayText(s);
    
    // Determine type based on available fields
    const type = this.determineType(s);

    const result: SuggestResult = {
      id,
      displayText,
      type,
    };

    // Street information - DIRECT MAPPING from API fields
    if (s.calle_id || s.calle_nombre || s.calle_descripcion) {
      result.street = {
        code: s.calle_id ?? null,
        name: s.calle_nombre ?? null,
        description: s.calle_descripcion ?? null,
        type: s.calle_tipo ?? null,
        article: s.calle_articulo ?? null,
      };
    }

    // City/locality information - DIRECT MAPPING
    if (s.localidad_id || s.localidad_nombre) {
      result.city = {
        code: s.localidad_id ?? null,
        name: s.localidad_nombre ?? null,
      };
      
      // District as bracket locality
      if (s.distrito_nombre) {
        result.city.bracketLocality = s.distrito_nombre;
      }
    }

    // Postal code - DIRECT MAPPING
    if (s.codigo_postal) {
      result.postalCode = s.codigo_postal;
    }

    // Municipality - DIRECT MAPPING
    if (s.municipio_id || s.municipio_nombre) {
      result.municipality = {
        code: s.municipio_id ?? null,
        name: s.municipio_nombre ?? null,
      };
    }

    // Subregion/Province - DIRECT MAPPING
    if (s.provincia_id || s.provincia_nombre) {
      result.subregion = {
        code: s.provincia_id ?? null,
        name: s.provincia_nombre ?? null,
      };
    }

    // Region (comunidad autónoma in Spain) - DIRECT MAPPING
    if (s.comunidad_id || s.comunidad_nombre) {
      result.region = {
        code: s.comunidad_id ?? null,
        name: s.comunidad_nombre ?? null,
      };
    }

    // Country - DIRECT MAPPING
    if (s.pais_id || s.pais_nombre) {
      result.country = {
        code: s.pais_id ?? null,
        name: s.pais_nombre ?? null,
      };
    }

    // Coordinates (format: "lat,lng" as string)
    if (s.coord && typeof s.coord === 'string' && s.coord.includes(',')) {
      const [lat, lng] = s.coord.split(',').map(Number);
      if (!isNaN(lat) && !isNaN(lng)) {
        result.coord = { lat, lng };
      }
    }

    // House numbers availability - DIRECT MAPPING of all portal fields
    if (s.portal_min !== undefined || s.portal_max !== undefined || 
        s.portal !== undefined || s.portal_disponible !== undefined) {
      // Parse portal values (API may return string or number)
      const parsePortal = (val: string | number | undefined): number | null => {
        if (val === undefined) return null;
        const num = typeof val === 'string' ? parseInt(val, 10) : val;
        return isNaN(num) ? null : num;
      };

      result.houseNumbers = {
        available: s.portal_min !== undefined || s.portal_max !== undefined,
        min: s.portal_min ?? null,
        max: s.portal_max ?? null,
        current: parsePortal(s.portal),
        adjusted: parsePortal(s.portal_disponible),
        isEnglishFormat: s.portal_en ?? undefined,
      };
      
      // Build hint from portal range
      if (s.portal_min !== undefined && s.portal_max !== undefined) {
        result.houseNumbers.hint = `${s.portal_min}-${s.portal_max}`;
      }
    }

    // Official name flag
    if (s.oficial === 'Y') {
      result.isOfficial = true;
    }

    // Relevance score
    if (s.score !== undefined) {
      result.score = s.score;
    }

    // POI specific data
    if (type === 'poi' && (s.poi_id || s.poi_name || s.poi_cat || s.category_id)) {
      result.poi = {
        code: s.poi_id ?? id,
        name: s.poi_name ?? s.nombre ?? displayText,
        categoryCode: s.poi_cat ?? s.category_id ?? null,
      };
    }

    return result;
  }

  /**
   * Build a human-readable display text from suggestion fields
   * 
   * Uses Cercalia Suggest API field names:
   * - calle_descripcion / calle_nombre for street
   * - localidad_nombre for city
   * - distrito_nombre for district
   * - municipio_nombre for municipality
   * - provincia_nombre for province
   * - pais_nombre for country
   */
  private buildDisplayText(s: SolrDoc): string {
    const parts: string[] = [];

    // Street (use descripcion which includes type like "Carrer de Provença")
    const street = s.calle_descripcion || s.calle_nombre;
    if (street) {
      const number = s.portal;
      parts.push(number ? `${street}, ${number}` : street);
    }

    // City/locality (with optional district)
    const city = s.localidad_nombre;
    if (city) {
      const district = s.distrito_nombre;
      parts.push(district ? `${city} (${district})` : city);
    }

    // Municipality (if different from city)
    const mun = s.municipio_nombre;
    if (mun && mun !== city) {
      parts.push(mun);
    }

    // Province
    const prov = s.provincia_nombre;
    if (prov) {
      parts.push(prov);
    }

    // Country
    const country = s.pais_nombre;
    if (country) {
      parts.push(country);
    }

    // Fallback to name field or id
    if (parts.length === 0) {
      return s.nombre || s.id || '';
    }

    return parts.join(', ');
  }

  /**
   * Determine the type of suggestion based on available fields
   */
  private determineType(s: SolrDoc): SuggestResult['type'] {
    // POI type
    if (s.poi_id || s.poi_cat || s.category_id) {
      return 'poi';
    }

    // Has street ID = street suggestion (main use case from Suggest API)
    if (s.calle_id) {
      // If has portal number, it's an address
      if (s.portal !== undefined) {
        return 'address';
      }
      return 'street';
    }

    // Has city/locality but no street = city suggestion
    if (s.localidad_id && !s.calle_id && !s.calle_nombre) {
      return 'city';
    }

    // Default to street for results from Suggest API (most common case)
    if (s.calle_nombre || s.calle_descripcion) {
      return 'street';
    }

    // Default fallback
    return 'address';
  }

  /**
   * Parse geocode response into normalized result
   * 
   * GOLDEN RULES COMPLIANCE:
   * 1. Direct Mapping (No Administrative Fallbacks) - Maps fields 1:1 from API
   * 2. Code Integrity - Every administrative name field has its corresponding code
   * 3. Strict Coordinates - Coordinates are required for geocode results
   * 
   * Geocode response format from Cercalia Suggest API:
   * {
   *   "response": {
   *     "coord": { "x": 2.182466, "y": 41.410423 },
   *     "desc": "Carrer de Provença, 589 (Barcelona)",
   *     "housenumber": "589",
   *     "name": "Carrer de Provença, 589",
   *     "postalcode": "08026"
   *   },
   *   "responseHeader": { "status": 0, ... }
   * }
   */
  private parseGeocodeResponse(data: SolrResponse): SuggestGeocodeResult {
    // Check for API error status
    if (data.responseHeader.status !== 0) {
      throw new Error(`Cercalia Suggest Geocode API error: status ${data.responseHeader.status}`);
    }

    const resp = data.response;

    // REGLA DE ORO #3: Extract coordinate (required - throw if missing)
    let coord: Coordinate | undefined;
    
    const c = resp.coord as { x?: number | string; y?: number | string } | string | undefined;
    if (c) {
      if (typeof c === 'string' && c.includes(',')) {
        const [lat, lng] = c.split(',').map(Number);
        coord = { lat, lng };
      } else if (typeof c === 'object' && c.x !== undefined && c.y !== undefined) {
        coord = {
          lat: parseFloat(String(c.y)),
          lng: parseFloat(String(c.x)),
        };
      }
    }

    if (!coord) {
      throw new Error('Cercalia Suggest Geocode: No coordinates in response');
    }

    // Extract all fields from response - DIRECT MAPPING
    const desc = resp.desc as string | undefined;
    const name = resp.name as string | undefined;
    const housenumber = resp.housenumber as string | undefined;
    const postalcode = resp.postalcode as string | undefined;

    return {
      coord,
      formattedAddress: desc || name || 'Unknown address',
      name: name ?? null,
      houseNumber: housenumber ?? null,
      postalCode: postalcode ?? null,
      // Note: The basic geocode response doesn't include administrative codes
      // These would come from the suggestion that was geocoded
      streetCode: null,
      streetName: null,
      cityCode: null,
      cityName: null,
      municipalityCode: null,
      municipalityName: null,
      subregionCode: null,
      subregionName: null,
      regionCode: null,
      regionName: null,
      countryCode: null,
      countryName: null,
    };
  }
}
