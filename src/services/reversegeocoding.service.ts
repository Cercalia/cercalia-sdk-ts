import type {
  Coordinate,
  GeocodingCandidate,
  ReverseGeocodeOptions,
  ReverseGeocodeResult,
  TimezoneOptions,
  TimezoneResult,
  CercaliaConfig,
} from '../types.js';
import { getCercaliaAttr, getCercaliaValue } from '../types.js';
import { CercaliaClient } from './cercalia-client.js';

/**
 * Service for reverse geocoding operations using Cercalia API.
 *
 * @remarks
 * Converts geographic coordinates into address information and administrative
 * hierarchy. Also supports timezone lookup and special category queries.
 *
 * @public
 */
export class ReverseGeocodingService extends CercaliaClient {

  /**
   * Creates a new ReverseGeocodingService instance.
   * @param config - The Cercalia API configuration.
   */
  constructor(config: CercaliaConfig) {
    super(config);
  }

  /**
   * Reverse geocodes a single coordinate to get address information.
   *
   * @param coord - The coordinate to reverse geocode.
   * @param options - Optional reverse geocoding parameters.
   * @returns Promise resolving to reverse geocoding result or null if no match.
   *
   * @example
   * ```typescript
   * const service = new ReverseGeocodingService(config);
   * const result = await service.reverseGeocode(
   *   { lat: 41.3851, lng: 2.1734 }
   * );
   *
   * if (result) {
   *   logger.info(result.ge.street); // e.g., "Carrer de Provença"
   *   logger.info(result.ge.municipality); // e.g., "Barcelona"
   * }
   * ```
   */
  async reverseGeocode(coord: Coordinate, options: ReverseGeocodeOptions = {}): Promise<ReverseGeocodeResult | null> {
    const results = await this.reverseGeocodeBatch([coord], options);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Reverse geocodes multiple coordinates in a single request.
   *
   * @param coords - Array of coordinates to reverse geocode (max 100).
   * @param options - Optional reverse geocoding parameters.
   * @returns Promise resolving to array of reverse geocoding results.
   *
   * @throws Error if more than 100 coordinates are provided.
   *
   * @example
   * ```typescript
   * const results = await service.reverseGeocodeBatch([
   *   { lat: 41.3851, lng: 2.1734 },
   *   { lat: 40.4168, lng: -3.7038 }
   * ]);
   * ```
   */
  async reverseGeocodeBatch(coords: Coordinate[], options: ReverseGeocodeOptions = {}): Promise<ReverseGeocodeResult[]> {
    if (coords.length === 0) return [];
    if (coords.length > 100) throw new Error('Maximum 100 coordinates allowed per request');

    const params: Record<string, string> = {
      cmd: 'prox',
      mocs: 'gdd',
    };

    if (coords.length === 1) {
      params.mo = `${coords[0].lat},${coords[0].lng}`;
    } else {
      params.molist = coords.map(c => `[${c.lat},${c.lng}]`).join(',');
    }

    if (options.level) {
      params.rqge = options.level;
    } else if (!options.category) {
      params.rqge = 'adr';
    }

    if (options.category) {
      params.rqpoicats = options.category;
    }

    if (options.dateTime) {
      params.datetime = options.dateTime;
    }

    try {
      const c = await this.request<{ proximity?: Record<string, unknown> }>(params, 'ReverseGeocoding');

      const proximity = c.proximity;
      if (!proximity) return [];

      const type = getCercaliaAttr(proximity, 'type');

      if (type === 'poi') {
        const poisRaw = (proximity.poilist as Record<string, unknown> | undefined)?.poi;
        if (!poisRaw) return [];
        const pois = Array.isArray(poisRaw) ? poisRaw : [poisRaw];
        return pois.map((p: unknown) => this.mapPoiToResult(p));
      }

      if (type === 'timezone' || type === 'mun' || type === 'ct' || type === 'subreg' || type === 'reg' || type === 'ctry') {
         const gelist = (proximity.gelist as Record<string, unknown> | undefined)?.ge;
         if (!gelist) return [];
         const ges = Array.isArray(gelist) ? gelist : [gelist];
         return ges.map((g: unknown) => this.mapGeToResult(g, type));
      }

      const molist = (proximity.molist as Record<string, unknown> | undefined)?.mo;
      if (molist) {
        const mos = Array.isArray(molist) ? molist : [molist];
        return mos.map((mo: unknown) => {
          const moObj = mo as Record<string, unknown>;
          const geObj = getCercaliaAttr(moObj, 'ge') || moObj.ge;
          return this.mapGeToResult(geObj, type || 'adr');
        });
      }

      const gelist = (proximity.gelist as Record<string, unknown> | undefined)?.ge;
      if (gelist) {
        const ges = Array.isArray(gelist) ? gelist : [gelist];
        return ges.map((g: unknown) => this.mapGeToResult(g, type || 'adr'));
      }

      return [];
    } catch (error: unknown) {
      const e = error as { code?: string };
      if (e.code === '30006') return [];
      throw error;
    }
  }

  /**
   * Gets regions/municipalities that intersect a polygon.
   *
   * @param wkt - Polygon geometry in WKT format.
   * @param level - Administrative level to return ('ct', 'mun', 'subreg', 'reg').
   * @returns Promise resolving to array of administrative regions in the polygon.
   *
   * @example
   * ```typescript
   * const polygon = 'POLYGON((2.0 41.0, 2.5 41.0, 2.5 41.5, 2.0 41.5, 2.0 41.0))';
   * const municipalities = await service.getIntersectingRegions(polygon, 'mun');
   * ```
   */
  async getIntersectingRegions(wkt: string, level: 'ct' | 'mun' | 'subreg' | 'reg' = 'mun'): Promise<ReverseGeocodeResult[]> {
    const params = {
      cmd: 'prox',
      cs: '4326',
      wkt: wkt,
      rqge: level,
    };

    try {
      const c = await this.request<{ proximity?: Record<string, unknown> }>(params, 'IntersectingRegions');

      const gelist = (c.proximity?.gelist as Record<string, unknown> | undefined)?.ge;
      if (!gelist) return [];
      const ges = Array.isArray(gelist) ? gelist : [gelist];
      return ges.map((g: unknown) => this.mapGeToResult(g, level));
    } catch (error: unknown) {
      const e = error as { code?: string };
      if (e.code === '30006') return [];
      throw error;
    }
  }

  /**
   * Gets timezone information for a coordinate.
   *
   * @param coord - The coordinate to get timezone for.
   * @param options - Optional datetime in ISO 8601 format.
   * @returns Promise resolving to timezone information or null if not found.
   *
   * @example
   * ```typescript
   * const tz = await service.getTimezone(
   *   { lat: 41.3851, lng: 2.1734 },
   *   { dateTime: '2024-01-15T14:30:00Z' }
   * );
   *
   * if (tz) {
   *   logger.info(tz.id); // e.g., "Europe/Madrid"
   *   logger.info(tz.utcOffset); // e.g., 3600
   * }
   * ```
   */
  async getTimezone(coord: Coordinate, options: TimezoneOptions = {}): Promise<TimezoneResult | null> {
    const params: Record<string, string> = {
      cmd: 'prox',
      mocs: 'gdd',
      mo: `${coord.lat},${coord.lng}`,
      rqge: 'timezone',
    };

    if (options.dateTime) {
      params.datetime = options.dateTime;
    }

    try {
      const c = await this.request<{ proximity?: Record<string, unknown> }>(params, 'Timezone');

      const proximity = c.proximity;
      if (!proximity) return null;

      const gelist = (proximity.gelist as Record<string, unknown> | undefined)?.ge;
      if (!gelist) return null;

      const ges = Array.isArray(gelist) ? gelist : [gelist];
      if (ges.length === 0) return null;

      const geObj = ges[0] as Record<string, unknown>;

      const result: TimezoneResult = {
        coord,
        id: getCercaliaAttr(geObj, 'id') || '',
        name: getCercaliaAttr(geObj, 'name') || '',
        localDateTime: getCercaliaAttr(geObj, 'localdatetime') || '',
        utcDateTime: getCercaliaAttr(geObj, 'utcdatetime') || '',
        utcOffset: parseInt(getCercaliaAttr(geObj, 'utctimeoffset') || '0'),
        daylightSavingTime: parseInt(getCercaliaAttr(geObj, 'daylightsavingtime') || '0'),
      };

      return result;
    } catch (error: unknown) {
      const e = error as { code?: string };
      if (e.code === '30006') return null;
      throw error;
    }
  }

  /**
   * Maps a geographic element from API response to ReverseGeocodeResult.
   * @internal
   */
  private mapGeToResult(ge: unknown, type: string): ReverseGeocodeResult {
    const geObj = ge as Record<string, unknown>;

    const coordObj = geObj.coord as Record<string, unknown> | undefined;
    const coordY = coordObj ? getCercaliaAttr(coordObj, 'y') : undefined;
    const coordX = coordObj ? getCercaliaAttr(coordObj, 'x') : undefined;

    if (!coordY || !coordX) {
      throw new Error('Invalid geographic element: missing coordinates');
    }

    const candidate: GeocodingCandidate = {
      id: getCercaliaAttr(geObj, 'id') || 'unknown',
      name: getCercaliaAttr(geObj, 'name') || getCercaliaValue(geObj.name as Record<string, unknown> | string | undefined) || 'Unknown',
      municipality: getCercaliaValue(geObj.municipality as Record<string, unknown> | string | undefined),
      district: getCercaliaValue(geObj.district as Record<string, unknown> | string | undefined),
      subregion: getCercaliaValue(geObj.subregion as Record<string, unknown> | string | undefined),
      region: getCercaliaValue(geObj.region as Record<string, unknown> | string | undefined),
      country: getCercaliaValue(geObj.country as Record<string, unknown> | string | undefined),
      houseNumber: getCercaliaValue(geObj.housenumber as Record<string, unknown> | string | undefined),
      coord: {
        lat: parseFloat(coordY),
        lng: parseFloat(coordX),
      },
      type: this.mapCandidateType(getCercaliaAttr(geObj, 'frc') || type),
      level: this.mapLevel(getCercaliaAttr(geObj, 'type') || type),
    };

    if (geObj.city) {
      const cityObj = geObj.city as Record<string, unknown>;
      candidate.locality = getCercaliaValue(cityObj);
      candidate.localityCode = getCercaliaAttr(cityObj, 'id');
    }

    if (geObj.municipality) {
      const munObj = geObj.municipality as Record<string, unknown>;
      candidate.municipalityCode = getCercaliaAttr(munObj, 'id');
    }

    if (geObj.street) {
      const streetObj = geObj.street as Record<string, unknown>;
      candidate.street = getCercaliaValue(streetObj) || getCercaliaAttr(streetObj, 'name');
      candidate.streetCode = getCercaliaAttr(streetObj, 'id');
    }

    if (geObj.subregion) {
      const subregionObj = geObj.subregion as Record<string, unknown>;
      candidate.subregionCode = getCercaliaAttr(subregionObj, 'id');
    }

    if (geObj.region) {
      const regionObj = geObj.region as Record<string, unknown>;
      candidate.regionCode = getCercaliaAttr(regionObj, 'id');
    }

    if (geObj.country) {
      const countryObj = geObj.country as Record<string, unknown>;
      candidate.countryCode = getCercaliaAttr(countryObj, 'id');
    }

    let pc = getCercaliaValue(geObj.postalcode as Record<string, unknown> | string | undefined);
    if (typeof pc === 'object' && pc !== null) {
      const pcObj = pc as Record<string, unknown>;
      pc = getCercaliaValue(pcObj) || getCercaliaAttr(pcObj, 'id');
    } else if (!pc) {
      pc = getCercaliaAttr(geObj.postalcode as Record<string, unknown>, 'id');
    }
    candidate.postalCode = pc;

    const result: ReverseGeocodeResult = { ge: candidate };

    const dist = getCercaliaAttr(geObj, 'dist');
    if (dist) result.distance = parseFloat(dist);

    const kmh = getCercaliaAttr(geObj, 'kmh');
    if (kmh) result.maxSpeed = parseFloat(kmh);

    const km = getCercaliaValue(geObj.km as Record<string, unknown> | string | undefined);
    if (km) result.km = km;

    const direction = getCercaliaValue(geObj.direction as Record<string, unknown> | string | undefined);
    if (direction) result.direction = direction;

    if (type === 'timezone') {
      result.timezone = {
        id: getCercaliaAttr(geObj, 'id') || '',
        name: getCercaliaAttr(geObj, 'name') || '',
        localDateTime: getCercaliaAttr(geObj, 'localdatetime') || '',
        utcDateTime: getCercaliaAttr(geObj, 'utcdatetime') || '',
        utcOffset: parseInt(getCercaliaAttr(geObj, 'utctimeoffset') || '0'),
        daylightSavingTime: parseInt(getCercaliaAttr(geObj, 'daylightsavingtime') || '0'),
      };
    }

    return result;
  }

  /**
   * Maps a POI from API response to ReverseGeocodeResult.
   * @internal
   */
  private mapPoiToResult(poi: unknown): ReverseGeocodeResult {
    const poiObj = poi as Record<string, unknown>;

    const coordObj = poiObj.coord as Record<string, unknown> | undefined;
    const coordY = coordObj ? getCercaliaAttr(coordObj, 'y') : undefined;
    const coordX = coordObj ? getCercaliaAttr(coordObj, 'x') : undefined;

    if (!coordY || !coordX) {
      throw new Error('Invalid POI: missing coordinates');
    }

    const category = getCercaliaAttr(poiObj, 'category_id');
    const ge = (poiObj.ge as Record<string, unknown>) || {};

    const candidate: GeocodingCandidate = {
      id: getCercaliaAttr(poiObj, 'id') || '',
      name: getCercaliaValue(poiObj.name as Record<string, unknown> | string | undefined) || '',
      municipality: getCercaliaValue(ge.municipality as Record<string, unknown> | string | undefined),
      subregion: getCercaliaValue(ge.subregion as Record<string, unknown> | string | undefined),
      region: getCercaliaValue(ge.region as Record<string, unknown> | string | undefined),
      country: getCercaliaValue(ge.country as Record<string, unknown> | string | undefined),
      coord: {
        lat: parseFloat(coordY),
        lng: parseFloat(coordX),
      },
      type: 'poi',
    };

    if (ge.city) {
      const cityObj = ge.city as Record<string, unknown>;
      candidate.locality = getCercaliaValue(cityObj);
      candidate.localityCode = getCercaliaAttr(cityObj, 'id');
    }

    if (ge.municipality) {
      const munObj = ge.municipality as Record<string, unknown>;
      candidate.municipalityCode = getCercaliaAttr(munObj, 'id');
    }

    if (ge.subregion) {
      const subregionObj = ge.subregion as Record<string, unknown>;
      candidate.subregionCode = getCercaliaAttr(subregionObj, 'id');
    }

    if (ge.region) {
      const regionObj = ge.region as Record<string, unknown>;
      candidate.regionCode = getCercaliaAttr(regionObj, 'id');
    }

    if (ge.country) {
      const countryObj = ge.country as Record<string, unknown>;
      candidate.countryCode = getCercaliaAttr(countryObj, 'id');
    }

    const result: ReverseGeocodeResult = { ge: candidate };

    if (category === 'D00SECCEN') {
      result.censusId = getCercaliaValue(poiObj.info as Record<string, unknown> | string | undefined) ||
                        getCercaliaValue(poiObj.name as Record<string, unknown> | string | undefined);
    } else if (category === 'D00SIGPAC') {
      const info = getCercaliaValue(poiObj.info as Record<string, unknown> | string | undefined) || '';
      const parts = info.split('|');
      result.sigpac = {
        id: getCercaliaValue(poiObj.name as Record<string, unknown> | string | undefined) || '',
        municipalityCode: parts[0] || '',
        usage: parts[1] || '',
        extensionHa: parseFloat(parts[2] || '0'),
        vulnerableType: parts[3],
        vulnerableCode: parts[4],
      };
    }

    return result;
  }

  /**
   * Maps Cercalia type code to GeocodingCandidate type.
   * @internal
   */
  private mapCandidateType(type?: string): GeocodingCandidate['type'] {
    if (!type) return 'address';
    const t = type.toLowerCase();
    if (['ap', 'av', 'na1', 'a2', 'pl', 'ep', 'cl', 'pt'].includes(t)) return 'road';
    if (t === 'poi' || t === 'timezone') return 'poi';
    if (t === 'ct' || t === 'municipality' || t === 'mun') return 'municipality';
    return 'address';
  }

  /**
   * Maps Cercalia type code to GeocodingCandidate level.
   * @internal
   */
  private mapLevel(type?: string): GeocodingCandidate['level'] {
    if (!type) return undefined;
    const t = type.toLowerCase();
    if (t === 'adr' || t === 'cadr') return 'adr';
    if (t === 'st') return 'st';
    if (t === 'ct') return 'ct';
    if (t === 'pcode') return 'pcode';
    if (t === 'mun') return 'mun';
    if (t === 'subreg') return 'subreg';
    if (t === 'reg') return 'reg';
    if (t === 'ctry') return 'ctry';
    if (t === 'rd') return 'rd';
    if (t === 'pk') return 'pk';
    if (t === 'poi' || t === 'timezone') return 'poi';
    return undefined;
  }
}
