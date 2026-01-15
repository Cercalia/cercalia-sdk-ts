import { logger } from '../utils/logger.js';
import type { GeocodingCandidate, CercaliaConfig, GeocodingOptions, PostalCodeCity, GeocodingLevel } from '../types.js';
import { getCercaliaAttr, getCercaliaValue } from '../types.js';
import { CercaliaClient } from './cercalia-client.js';

/**
 * Internal JSON response structure for geocoding candidates.
 * @internal
 */
interface CercaliaJSONResponse {
  candidates?: {
    "@num"?: string;
    "@total"?: string;
    candidate?: Array<{
      "@desc"?: string;
      "@name"?: string;
      ge?: {
        "@type"?: string;
        "@id"?: string;
        name?: { value: string };
        housenumber?: { value: string };
        postalcode?: { "@id": string; value?: string };
        city?: { "@id"?: string; value: string };
        district?: { "@id"?: string; value: string };
        municipality?: { "@id"?: string; value: string };
        subregion?: { "@id"?: string; value: string };
        region?: { "@id"?: string; value: string };
        country?: { "@id": string; value: string };
        coord?: {
          "@x": string;
          "@y": string;
        };
        km?: { value: string };
        direction?: { value: string };
      };
    }>;
  };
}

/**
 * Internal JSON response structure for proximity searches.
 * @internal
 */
interface CercaliaProximityResponse {
  proximity?: {
    "@center"?: string;
    "@num"?: string;
    "@type"?: string;
    gelist?: {
      "@num"?: string;
      "@type"?: string;
      ge?: Array<{
        "@id"?: string;
        "@name"?: string;
        municipality?: { "@id"?: string; value: string };
        subregion?: { "@id"?: string; value: string };
        region?: { "@id"?: string; value: string };
        country?: { "@id"?: string; value: string };
        coord?: {
          "@x": string;
          "@y": string;
        };
      }>;
    };
  };
}

/**
 * Service for geocoding operations using the Cercalia API.
 *
 * @remarks
 * This service implements direct mapping from Cercalia XML/JSON responses
 * following the SDK's Golden Rules:
 * - No administrative fallbacks (city will be null if API returns null)
 * - All IDs are extracted alongside their names
 * - Coordinates use non-null assertions after validation
 *
 * @public
 */
export class GeocodingService extends CercaliaClient {

  /**
   * Creates a new GeocodingService instance.
   * @param config - The Cercalia API configuration.
   */
  constructor(config: CercaliaConfig) {
    super(config);
  }

  /**
   * Geocodes an address using Cercalia's structured search mode.
   *
   * @param options - Search parameters including locality, municipality, street, etc.
   * @returns Promise resolving to an array of geocoding candidates.
   *
   * @throws {Error} When API returns a non-recoverable error (not 30006).
   *
   * @remarks
   * - Uses `cmd=cand` with `mode=0` for structured search.
   * - Error code 30006 ("No candidates found") returns an empty array.
   * - Default country code is 'ESP' if not specified.
   *
   * @example
   * ```typescript
   * const service = new GeocodingService({ apiKey: '...' });
   * const results = await service.geocode({
   *   locality: 'Madrid',
   *   street: 'Gran Via',
   *   houseNumber: '1'
   * });
   * ```
   */
  async geocode(options: GeocodingOptions): Promise<GeocodingCandidate[]> {
    const params: Record<string, string> = {
      cmd: 'cand',
      detcand: '1',
      priorityfilter: '1',
      mode: '0',
      cleanadr: '1',
      ctryc: options.countryCode?.toUpperCase() || 'ESP',
    };

    if (options.locality) {
      params['ctn'] = options.locality;
    }

    if (options.municipality) {
      params['munn'] = options.municipality;
    }

    if (options.street) {
      params['adr'] = options.street;
    }

    if (options.postalCode) {
      params['pcode'] = options.postalCode;
    }

    if (options.region) {
      params['regn'] = options.region;
    }

    if (options.subregion) {
      params['subregn'] = options.subregion;
    }

    if (options.country) {
      params['ctryn'] = options.country;
    }

    if (options.limit) {
      params['num'] = String(options.limit);
    }

    if (options.fullSearch) {
      params['fullsearch'] = '3';
    }

    try {
      const c = await this.request<CercaliaJSONResponse>(params, 'Cercalia Geocoding');

      const candidatesObj = c.candidates;
      const candidates = candidatesObj?.candidate || [];

      const validCandidates = (Array.isArray(candidates) ? candidates : [candidates]).filter(cand => {
        const ge = cand.ge;
        if (!ge || !ge.coord) return false;

        const type = getCercaliaAttr(ge, 'type');
        const id = getCercaliaAttr(ge, 'id');
        const name = getCercaliaValue(ge.name);

        const isCountry = type === 'ctry' || type === 'country' || id?.length === 3 || name?.toLowerCase() === 'españa' || name?.toLowerCase() === 'spain';
        if (isCountry && (options.locality || options.street || options.postalCode)) {
          if (options.locality && name && (options.locality.toLowerCase() === name.toLowerCase() || options.locality.length <= 3)) return true;
          return false;
        }

        return true;
      });

      return validCandidates.map((cand): GeocodingCandidate => {
        const ge = cand.ge!;
        const type = getCercaliaAttr(ge, 'type');
        const id = getCercaliaAttr(ge, 'id');
        const coord = ge.coord;

        let pc: string | undefined = getCercaliaValue(ge.postalcode);
        if (!pc && ge.postalcode) {
          pc = getCercaliaAttr(ge.postalcode, 'id');
        }
        const desc = getCercaliaAttr(cand, 'desc');
        if (!pc && desc && /^\d{5}$/.test(desc)) {
          pc = desc;
        }

        return {
          id: id || getCercaliaAttr(ge.country, 'id') || 'unknown',
          name: getCercaliaValue(ge.name) || getCercaliaAttr(cand, 'name') || desc || 'Unknown',
          label: desc,
          locality: getCercaliaValue(ge.city),
          localityCode: getCercaliaAttr(ge.city, 'id'),
          municipality: getCercaliaValue(ge.municipality),
          municipalityCode: getCercaliaAttr(ge.municipality, 'id'),
          district: getCercaliaValue(ge.district),
          districtCode: getCercaliaAttr(ge.district, 'id'),
          subregion: getCercaliaValue(ge.subregion),
          subregionCode: getCercaliaAttr(ge.subregion, 'id'),
          region: getCercaliaValue(ge.region),
          regionCode: getCercaliaAttr(ge.region, 'id'),
          country: getCercaliaValue(ge.country),
          countryCode: getCercaliaAttr(ge.country, 'id'),
          postalCode: pc,
          houseNumber: getCercaliaValue(ge.housenumber),
          coord: {
            lat: parseFloat(getCercaliaAttr(coord, 'y')!),
            lng: parseFloat(getCercaliaAttr(coord, 'x')!),
          },
          type: this.mapCandidateType(type),
          level: type as GeocodingLevel,
        };
      });
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'code' in error && error.code === '30006') {
          return [];
      }
      logger.error('[Cercalia Geocoding] Error:', error);
      throw error;
    }
  }

  /**
   * Geocodes a road milestone (PK) using Cercalia's road search.
   *
   * @param rdn - Road designation (e.g., 'A-1', 'N-II').
   * @param km - Kilometer point on the road.
   * @param options - Optional search parameters (countryCode, municipality, etc.).
   * @returns Promise resolving to an array of geocoding candidates.
   *
   * @throws {Error} When API returns a non-recoverable error.
   *
   * @example
   * ```typescript
   * const results = await service.geocodeRoad('A-1', 50, {
   *   countryCode: 'ESP'
   * });
   * ```
   */
  async geocodeRoad(rdn: string, km: number, options?: GeocodingOptions): Promise<GeocodingCandidate[]> {
    const params: Record<string, string> = {
      cmd: 'cand',
      detcand: '1',
      rdn: rdn,
      km: String(km),
      ctryc: options?.countryCode?.toUpperCase() || 'ESP',
    };

    if (options?.subregion) params['subregn'] = options.subregion;
    if (options?.municipality) params['munn'] = options.municipality;
    if (options?.postalCode) params['pcode'] = options.postalCode;

    try {
      const c = await this.request<CercaliaJSONResponse>(params, 'GeocodingRoad');

      const candidates = c.candidates?.candidate || [];
      return candidates
        .filter(cand => cand.ge && cand.ge.coord)
        .map(cand => {
          const ge = cand.ge!;
          const type = getCercaliaAttr(ge, 'type');
          const desc = getCercaliaAttr(cand, 'desc');

          return {
            id: getCercaliaAttr(ge, 'id') || rdn,
            name: getCercaliaValue(ge.name) || `${rdn} KM ${km}`,
            label: desc,
            locality: getCercaliaValue(ge.city),
            localityCode: getCercaliaAttr(ge.city, 'id'),
            houseNumber: getCercaliaValue(ge.housenumber),
            municipality: getCercaliaValue(ge.municipality),
            municipalityCode: getCercaliaAttr(ge.municipality, 'id'),
            district: getCercaliaValue(ge.district),
            districtCode: getCercaliaAttr(ge.district, 'id'),
            subregion: getCercaliaValue(ge.subregion),
            subregionCode: getCercaliaAttr(ge.subregion, 'id'),
            region: getCercaliaValue(ge.region),
            regionCode: getCercaliaAttr(ge.region, 'id'),
            country: getCercaliaValue(ge.country),
            countryCode: getCercaliaAttr(ge.country, 'id'),
            postalCode: getCercaliaAttr(ge.postalcode, 'id') || getCercaliaValue(ge.postalcode),
            coord: {
              lat: parseFloat(getCercaliaAttr(ge.coord, 'y')!),
              lng: parseFloat(getCercaliaAttr(ge.coord, 'x')!),
            },
            type: 'milestone' as const,
            level: type as GeocodingLevel,
          };
        });
    } catch (error) {
      logger.error('[GeocodingRoad] Error:', error);
      throw error;
    }
  }

  /**
   * Retrieves cities associated with a postal code.
   *
   * @param postalCode - The postal code to search for.
   * @param countryCode - ISO country code (default: 'ESP').
   * @returns Promise resolving to an array of cities matching the postal code.
   *
   * @throws {Error} When API returns an error.
   *
   * @example
   * ```typescript
   * const cities = await service.geocodeCitiesByPostalCode('28013', 'ESP');
   * ```
   */
  async geocodeCitiesByPostalCode(postalCode: string, countryCode: string = 'ESP'): Promise<PostalCodeCity[]> {
    const params: Record<string, string> = {
      cmd: 'prox',
      rqge: 'ctpcode',
      ctryc: countryCode.toUpperCase(),
      pcode: postalCode,
    };

    try {
      const response = await this.request<CercaliaProximityResponse>(params, 'GeocodeCitiesByPostalCode');

      const geList = response.proximity?.gelist?.ge || [];
      const cities = Array.isArray(geList) ? geList : [geList];

      return cities
        .filter(ge => ge && ge.coord)
        .map((ge): PostalCodeCity => {
          return {
            id: getCercaliaAttr(ge, 'id') || 'unknown',
            name: getCercaliaAttr(ge, 'name') || 'Unknown',
            municipality: getCercaliaValue(ge.municipality),
            municipalityCode: getCercaliaAttr(ge.municipality, 'id'),
            subregion: getCercaliaValue(ge.subregion),
            subregionCode: getCercaliaAttr(ge.subregion, 'id'),
            region: getCercaliaValue(ge.region),
            regionCode: getCercaliaAttr(ge.region, 'id'),
            country: getCercaliaValue(ge.country),
            countryCode: getCercaliaAttr(ge.country, 'id'),
            coord: {
              lat: parseFloat(getCercaliaAttr(ge.coord, 'y')!),
              lng: parseFloat(getCercaliaAttr(ge.coord, 'x')!),
            },
          };
        });
    } catch (error) {
      logger.error('[GeocodeCitiesByPostalCode] Error:', error);
      throw error;
    }
  }

  /**
   * Maps Cercalia's internal type code to the SDK's candidate type.
   * @param type - The Cercalia type code.
   * @returns The mapped GeocodingCandidateType.
   * @internal
   */
  private mapCandidateType(type?: string): GeocodingCandidate['type'] {
    switch (type?.toLowerCase()) {
      case 'poi': return 'poi';
      case 'ct': return 'locality';
      case 'municipality': return 'municipality';
      case 'pcode':
      case 'postal_code': return 'postal_code';
      case 'rd':
      case 'road': return 'road';
      case 'st': return 'street';
      case 'pk':
      case 'milestone': return 'milestone';
      case 'adr':
      default: return 'address';
    }
  }
}
