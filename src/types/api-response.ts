/**
 * Base types for Cercalia API JSON responses.
 * 
 * Cercalia API uses a specific JSON format where:
 * - Attributes are prefixed with '@' (e.g., "@id", "@version")
 * - Values can be in different formats: { value: string }, { $valor: string }, or plain string
 * - All responses are wrapped in a `cercalia` root object
 */

/**
 * Cercalia value object - values can be in multiple formats
 */
export interface CercaliaValue {
  "@value"?: string;
  value?: string;
  $valor?: string;
}

/**
 * Cercalia error object
 */
export interface CercaliaError {
  "@id": string;
  value?: string;
  "@value"?: string;
  $valor?: string;
}

/**
 * Cercalia coordinate object
 */
export interface CercaliaCoord {
  "@x": string;
  "@y": string;
}

/**
 * Base Cercalia API response wrapper
 */
export interface CercaliaApiResponse<T = unknown> {
  cercalia: {
    "@cmd"?: string;
    "@version"?: string;
    error?: CercaliaError;
    server?: CercaliaValue;
    instance?: CercaliaValue;
  } & T;
}

/**
 * Geographic element in Cercalia responses
 */
export interface CercaliaGeographicElement {
  "@type"?: string;
  "@id"?: string;
  name?: CercaliaValue;
  housenumber?: CercaliaValue;
  postalcode?: { "@id"?: string; value?: string; $valor?: string };
  city?: { "@id"?: string; value?: string; $valor?: string };
  district?: { "@id"?: string; value?: string; $valor?: string };
  municipality?: { "@id"?: string; value?: string; $valor?: string };
  subregion?: { "@id"?: string; value?: string; $valor?: string };
  region?: { "@id"?: string; value?: string; $valor?: string };
  country?: { "@id"?: string; value?: string; $valor?: string };
  coord?: CercaliaCoord;
}

/**
 * Candidate in geocoding responses
 */
export interface CercaliaCandidate {
  "@desc"?: string;
  "@name"?: string;
  ge?: CercaliaGeographicElement;
}

/**
 * Candidates response section
 */
export interface CercaliaCandidatesResponse {
  candidates?: {
    "@num"?: string;
    "@total"?: string;
    candidate?: CercaliaCandidate | CercaliaCandidate[];
  };
}

/**
 * Route stage in routing responses
 */
export interface CercaliaRouteStage {
  "@dest": string;
  "@dest_stop_id": string;
  "@dist": string;
  "@hasferries": string;
  "@hastolls": string;
  "@icost": string;
  "@iweight": string;
  "@orig": string;
  "@orig_stop_id": string;
  "@realtime": string;
  "@time": string;
  "@totaltime": string;
  "@weight": string;
  wkt?: CercaliaValue & {
    "@cs"?: string;
    "@tolerance"?: string;
  };
}

/**
 * Route stop in routing responses
 */
export interface CercaliaRouteStop {
  "@by": string;
  "@id": string;
  mo: {
    "@id": string;
    coord: CercaliaCoord;
  };
}

/**
 * Route object in routing responses
 */
export interface CercaliaRoute {
  "@breaktime"?: string;
  "@dest"?: string;
  "@dist"?: string;
  "@hasferries"?: string;
  "@hastolls"?: string;
  "@icost"?: string;
  "@id"?: string;
  "@iweight"?: string;
  "@orig"?: string;
  "@realtime"?: string;
  "@time"?: string;
  "@totaltime"?: string;
  "@weight"?: string;
  "@currency"?: string;
  stoplist?: {
    stop: CercaliaRouteStop | CercaliaRouteStop[];
  };
  getpoicats?: unknown;
  stages: {
    stage: CercaliaRouteStage | CercaliaRouteStage[];
  };
}

/**
 * Routing response section
 */
export interface CercaliaRoutingResponse {
  route?: CercaliaRoute;
}

/**
 * Isochrone level in isochrone responses
 */
export interface CercaliaIsochroneLevel {
  "@level": string;
  value?: string;
  $valor?: string;
  "@value"?: string;
}

/**
 * Isochrone response section
 */
export interface CercaliaIsochroneResponse {
  isochrones?: {
    isochrone: CercaliaIsochroneLevel | CercaliaIsochroneLevel[];
  };
}

/**
 * POI in POI search responses
 */
export interface CercaliaPoi {
  "@id": string;
  "@catcode"?: string;
  "@dist"?: string;
  "@time"?: string;
  name?: CercaliaValue;
  address?: CercaliaValue;
  phone?: CercaliaValue;
  email?: CercaliaValue;
  url?: CercaliaValue;
  coord?: CercaliaCoord;
  ge?: CercaliaGeographicElement;
}

/**
 * POI search response section
 */
export interface CercaliaPoiResponse {
  pois?: {
    "@num"?: string;
    "@total"?: string;
    poi?: CercaliaPoi | CercaliaPoi[];
  };
}

/**
 * Suggest item in suggest responses
 */
export interface CercaliaSuggestItem {
  id?: string;
  value?: string;
  label?: string;
  type?: string;
  data?: {
    type?: string;
    ctryc?: string;
    regc?: string;
    subc?: string;
    munc?: string;
    ctc?: string;
    pcode?: string;
    coord?: {
      x?: string;
      y?: string;
    };
  };
}

/**
 * Coordinate system types supported by Cercalia
 */
export type CercaliaCoordinateSystem = 
  | 'EPSG:4326'  // WGS84 (lat/lng)
  | 'EPSG:3857'  // Web Mercator
  | 'gdd'        // Geographic Decimal Degrees
  | '4326'       // Short form of EPSG:4326
  | '3857';      // Short form of EPSG:3857

/**
 * Supported language codes for Cercalia API
 */
export type CercaliaLanguageCode = 
  | 'es' | 'en' | 'fr' | 'de' | 'it' | 'pt' | 'ca' | 'eu' | 'gl'
  | 'nl' | 'pl' | 'ru' | 'ar' | 'zh' | 'ja' | 'ko';

// ============================================================================
// Helper functions for parsing Cercalia responses
// ============================================================================

/**
 * Extract attribute value from Cercalia object (handles @attr and attr formats)
 */
export function getCercaliaAttr<T extends object>(
  obj: T | undefined | null, 
  key: string
): string | undefined {
  if (!obj) return undefined;
  const record = obj as Record<string, unknown>;
  return (record[`@${key}`] ?? record[key]) as string | undefined;
}

/**
 * Extract value from Cercalia value object (handles multiple formats)
 */
export function getCercaliaValue(
  obj: CercaliaValue | string | undefined | null
): string | undefined {
  if (!obj) return undefined;
  if (typeof obj === 'string') return obj;
  return obj.$valor ?? obj["$valor"] ?? obj.value ?? obj["@value"];
}

/**
 * Ensure array from Cercalia response (handles single item or array)
 */
export function ensureCercaliaArray<T>(item: T | T[] | undefined | null): T[] {
  if (!item) return [];
  return Array.isArray(item) ? item : [item];
}
