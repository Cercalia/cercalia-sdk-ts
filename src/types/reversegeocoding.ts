import type { Coordinate } from './common.js';
import type { GeocodingCandidate } from './geocoding.js';
import type { CercaliaValue } from './api-response.js';

/**
 * Internal Cercalia API Response structures for Reverse Geocoding
 */
export interface CercaliaGe {
  '@id'?: string;
  '@name'?: string;
  '@dist'?: string;
  '@kmh'?: string;
  '@type'?: string;
  '@frc'?: string;
  '@localdatetime'?: string;
  '@utcdatetime'?: string;
  '@utctimeoffset'?: string;
  '@daylightsavingtime'?: string;
  name?: CercaliaValue;
  municipality?: CercaliaValue;
  district?: CercaliaValue;
  subregion?: CercaliaValue;
  region?: CercaliaValue;
  country?: CercaliaValue;
  housenumber?: CercaliaValue;
  postalcode?: CercaliaValue | { '@id'?: string };
  coord?: { '@x': string; '@y': string };
  km?: CercaliaValue;
  direction?: CercaliaValue;
}

export interface CercaliaPoi {
  '@id': string;
  '@category_id': string;
  name: CercaliaValue;
  info?: CercaliaValue;
  coord: { '@x': string; '@y': string };
  ge?: CercaliaGe;
}

export interface CercaliaMo {
  '@id'?: string;
  ge?: CercaliaGe;
}

export interface CercaliaProximityResponse {
  proximity?: {
    '@type'?: string;
    poilist?: { poi: CercaliaPoi | CercaliaPoi[] };
    gelist?: { ge: CercaliaGe | CercaliaGe[] };
    molist?: { mo: CercaliaMo | CercaliaMo[] };
  };
}

/**
 * Level of detail for reverse geocoding requests.
 * Determines what geographic level to snap the coordinate to.
 */
export type ReverseGeocodeLevel = 
  | 'cadr'    // Address (streets/roads with name, no road number)
  | 'adr'     // Address/road (including road number) and milestone
  | 'st'      // Street (no house number)/road (no milestone)
  | 'ct'      // City/locality
  | 'pcode'   // Postal code
  | 'mun'     // Municipality
  | 'subreg'  // Sub-Region (province)
  | 'reg'     // Region
  | 'ctry'    // Country
  | 'timezone'; // Time zone info

/**
 * Basic reverse geocoding options (for simple use cases)
 */
export interface ReverseGeocodingOptions {
  coord: Coordinate;
  radius?: number;
  language?: string;
}

/**
 * Extended reverse geocoding options with all API parameters
 */
export interface ReverseGeocodeOptions {
  /** Level of detail for the result */
  level?: ReverseGeocodeLevel;
  /** DateTime for timezone lookup (ISO 8601 format) */
  dateTime?: string;
  /** Special categories (censal section, sigpac - Spain only) */
  category?: 'd00seccen' | 'd00sigpac';
}

/**
 * Timezone information returned when level='timezone'
 */
export interface TimezoneInfo {
  /** Timezone ID (e.g., 'Europe/Madrid') */
  id: string;
  /** Human-readable timezone name */
  name: string;
  /** Local date/time at the coordinate */
  localDateTime: string;
  /** UTC date/time */
  utcDateTime: string;
  /** UTC offset in seconds */
  utcOffset: number;
  /** Daylight saving time offset in seconds */
  daylightSavingTime: number;
}

/**
 * SIGPAC (Agricultural parcel info - Spain only)
 */
export interface SigpacInfo {
  /** Parcel ID */
  id: string;
  /** Municipality ID */
  municipalityCode: string;
  /** Land usage code */
  usage: string;
  /** Extension in hectares */
  extensionHa: number;
  /** Vulnerable zone type */
  vulnerableType?: string;
  /** Vulnerable zone code */
  vulnerableCode?: string;
}

/**
 * Simple reverse geocoding result (for basic use cases)
 */
export interface ReverseGeocodingResult {
  coord: Coordinate;
  formattedAddress: string;
  streetName?: string;
  streetCode?: string;
  houseNumber?: string;
  postalCode?: string;
  locality?: string;
  localityCode?: string;
  municipality?: string;
  municipalityCode?: string;
  subregion?: string;
  subregionCode?: string;
  region?: string;
  regionCode?: string;
  country?: string;
  countryCode?: string;
  distance?: number;
}

/**
 * Extended reverse geocoding result with all possible data
 */
export interface ReverseGeocodeResult {
  /** The geographic information as a GeocodingCandidate */
  ge: GeocodingCandidate;
  /** Distance from input coordinate to the feature in meters */
  distance?: number;
  /** Milestone (KM) if available (for roads) */
  km?: string;
  /** Road direction (A=ascending/D=descending) */
  direction?: string;
  /** Maximum speed limit on the road in km/h */
  maxSpeed?: number;
  /** Timezone information (when level='timezone') */
  timezone?: TimezoneInfo;
  /** Census section ID (Spain only, when category='d00seccen') */
  censusId?: string;
  /** SIGPAC agricultural parcel info (Spain only, when category='d00sigpac') */
  sigpac?: SigpacInfo;
}

/**
 * Options for timezone requests
 */
export interface TimezoneOptions {
  /** DateTime to check (ISO 8601 format, optional). If provided, returns local time at that moment */
  dateTime?: string;
}

/**
 * Timezone-specific result (no geographic element, only timezone data)
 */
export interface TimezoneResult extends TimezoneInfo {
  /** Input coordinate used for the query */
  coord: Coordinate;
}
