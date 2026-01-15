import type { Coordinate } from './common.js';

/**
 * The type of geocoding result returned by the Cercalia API.
 * @public
 */
export type GeocodingCandidateType =
  | 'address'
  | 'street'
  | 'poi'
  | 'locality'
  | 'municipality'
  | 'road'
  | 'milestone'
  | 'postal_code';

/**
 * The internal Cercalia level code for a geocoding result.
 * These values correspond to the `@type` attribute in Cercalia responses.
 * @public
 */
export type GeocodingLevel =
  | 'adr'     // Address
  | 'st'      // Street
  | 'ct'      // City/locality
  | 'pcode'   // Postal code
  | 'mun'     // Municipality
  | 'subreg'  // Sub-Region (province)
  | 'reg'     // Region
  | 'ctry'    // Country
  | 'rd'      // Road
  | 'pk'      // Milestone
  | 'poi';    // POI

/**
 * Represents a geocoding result from the Cercalia API.
 *
 * @remarks
 * This interface follows the SDK's Golden Rules:
 * - No administrative fallbacks (fields will be null if API returns null)
 * - All administrative IDs are extracted alongside their names
 * - Coordinates are validated before mapping
 *
 * @public
 */
export interface GeocodingCandidate {
  /** Unique Cercalia identifier for this location. */
  id: string;
  /** Display name of the location. */
  name: string;
  /** Full formatted label for the location. */
  label?: string;
  /** Street name. @see streetCode for the corresponding ID. */
  street?: string;
  /** Cercalia street identifier. */
  streetCode?: string;
  /** City or locality name. @see localityCode for the corresponding ID. */
  locality?: string;
  /** Cercalia locality identifier. */
  localityCode?: string;
  /** Municipality name. @see municipalityCode for the corresponding ID. */
  municipality?: string;
  /** Cercalia municipality identifier. */
  municipalityCode?: string;
  /** District name. @see districtCode for the corresponding ID. */
  district?: string;
  /** Cercalia district identifier. */
  districtCode?: string;
  /** Sub-region (province) name. @see subregionCode for the corresponding ID. */
  subregion?: string;
  /** Cercalia sub-region identifier. */
  subregionCode?: string;
  /** Region name. @see regionCode for the corresponding ID. */
  region?: string;
  /** Cercalia region identifier. */
  regionCode?: string;
  /** Country name. @see countryCode for the corresponding ID. */
  country?: string;
  /** ISO country code or Cercalia country identifier. */
  countryCode?: string;
  /** Postal code. */
  postalCode?: string;
  /** House number for street addresses. */
  houseNumber?: string;
  /** Geographic coordinates. Never null after validation. */
  coord: Coordinate;
  /** The type of candidate (address, street, poi, etc.). */
  type: GeocodingCandidateType;
  /** The Cercalia level code (from @type attribute). */
  level?: GeocodingLevel;
}

/**
 * Options for performing a geocoding search.
 * @public
 */
export interface GeocodingOptions {
  /** Free-text query (optional when using structured search). */
  query?: string;
  /** Country name for filtering. */
  country?: string;
  /** ISO country code for filtering (default: 'ESP'). */
  countryCode?: string;
  /** City or locality to search within. */
  locality?: string;
  /** Municipality to search within. */
  municipality?: string;
  /** Region to search within. */
  region?: string;
  /** Sub-region (province) to search within. */
  subregion?: string;
  /** Street name to search for. */
  street?: string;
  /** Postal code to search for. */
  postalCode?: string;
  /** House number for precise address matching. */
  houseNumber?: string;
  /** Maximum number of results to return (default: 10). */
  limit?: number;
  /** Enable full-text search beyond structured parameters. */
  fullSearch?: boolean;
}

/**
 * Represents a city associated with a postal code.
 * @public
 */
export interface PostalCodeCity {
  /** Cercalia identifier for this city. */
  id: string;
  /** City name. */
  name: string;
  /** Municipality name. @see municipalityCode for the corresponding ID. */
  municipality?: string;
  /** Cercalia municipality identifier. */
  municipalityCode?: string;
  /** Sub-region name. @see subregionCode for the corresponding ID. */
  subregion?: string;
  /** Cercalia sub-region identifier. */
  subregionCode?: string;
  /** Region name. @see regionCode for the corresponding ID. */
  region?: string;
  /** Cercalia region identifier. */
  regionCode?: string;
  /** Country name. @see countryCode for the corresponding ID. */
  country?: string;
  /** Cercalia country identifier. */
  countryCode?: string;
  /** Geographic coordinates of the city. */
  coord: Coordinate;
}
