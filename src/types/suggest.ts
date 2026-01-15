import type { Coordinate } from './common.js';
import type { PoiCategoryCode } from './poi.js';

export type SuggestGeoType = 'st' | 'ct' | 'poi' | 'all';

export interface SuggestOptions {
  text: string;
  geoType?: SuggestGeoType;
  countryCode?: string;
  regionCode?: string;
  subregionCode?: string;
  municipalityCode?: string;
  streetCode?: string;
  postalCodePrefix?: string;
  language?: string;
  center?: Coordinate;
  radius?: number;
  poiCategories?: PoiCategoryCode[];
}

export interface SuggestGeocodeOptions {
  cityCode?: string;
  postalCode?: string;
  streetCode?: string;
  streetNumber?: string;
  countryCode?: string;
}

/**
 * Normalized suggestion result from Cercalia Suggest API
 * 
 * GOLDEN RULES COMPLIANCE:
 * - Uses *Code suffix for all identifiers (not *Id)
 * - Direct 1:1 mapping from API fields
 * - No fallbacks between administrative levels
 */
export interface SuggestResult {
  /** Unique identifier for this suggestion (from API 'id' field) */
  id: string;
  /** Human-readable display text built from address components */
  displayText: string;
  /** Type of suggestion: street, city, poi, or address */
  type: 'street' | 'city' | 'poi' | 'address';
  
  /** Street information (from calle_* fields) */
  street?: {
    code: string | null;       // calle_id
    name: string | null;       // calle_nombre
    description: string | null; // calle_descripcion (includes type like "Paseo de la Castellana")
    type: string | null;       // calle_tipo (e.g., "Paseo", "Calle", "Avenida")
    article: string | null;    // calle_articulo (e.g., "de la")
  };
  
  /** City/Locality information (from localidad_* fields) */
  city?: {
    code: string | null;       // localidad_id
    name: string | null;       // localidad_nombre
    bracketLocality?: string | null; // distrito_nombre
  };
  
  /** Postal code (from codigo_postal field) */
  postalCode?: string | null;
  
  /** Municipality information (from municipio_* fields) */
  municipality?: {
    code: string | null;       // municipio_id
    name: string | null;       // municipio_nombre
  };
  
  /** Subregion/Province information (from provincia_* fields) */
  subregion?: {
    code: string | null;       // provincia_id
    name: string | null;       // provincia_nombre
  };
  
  /** Region/Community information (from comunidad_* fields) */
  region?: {
    code: string | null;       // comunidad_id
    name: string | null;       // comunidad_nombre
  };
  
  /** Country information (from pais_* fields) */
  country?: {
    code: string | null;       // pais_id
    name: string | null;       // pais_nombre
  };
  
  /** Coordinates (from coord field, format: "lat,lng") */
  coord?: Coordinate;
  
  /** House number information for streets */
  houseNumbers?: {
    available: boolean;
    min?: number | null;       // portal_min
    max?: number | null;       // portal_max
    current?: number | null;   // portal (when user entered a number)
    adjusted?: number | null;  // portal_disponible (adjusted to available range)
    isEnglishFormat?: boolean; // portal_en
    hint?: string | null;      // Combined hint string
  };
  
  /** POI specific data */
  poi?: {
    code: string | null;
    name: string | null;
    categoryCode?: string | null;
  };
  
  /** Whether this is an official name (from 'oficial' field) */
  isOfficial?: boolean;
  
  /** Relevance score from search (from 'score' field) */
  score?: number;
}

/**
 * Geocoded result from Cercalia Suggest Geocode API
 * 
 * GOLDEN RULES COMPLIANCE:
 * - Uses *Code suffix for all identifiers (not *Id)
 * - Every administrative name has its corresponding code
 * - Coordinates are required (strict)
 */
export interface SuggestGeocodeResult {
  /** Exact coordinates of the geocoded address */
  coord: Coordinate;
  /** Full formatted address (from 'desc' field) */
  formattedAddress: string;
  /** Short name (from 'name' field) */
  name?: string | null;
  
  /** Street code (from calle_id in full response) */
  streetCode?: string | null;
  /** Street name */
  streetName?: string | null;
  
  /** House number that was geocoded (from 'housenumber' field) */
  houseNumber?: string | null;
  /** Postal code (from 'postalcode' field) */
  postalCode?: string | null;
  
  /** City/Locality code */
  cityCode?: string | null;
  /** City/Locality name */
  cityName?: string | null;
  
  /** Municipality code */
  municipalityCode?: string | null;
  /** Municipality name */
  municipalityName?: string | null;
  
  /** Subregion/Province code */
  subregionCode?: string | null;
  /** Subregion/Province name */
  subregionName?: string | null;
  
  /** Region/Community code */
  regionCode?: string | null;
  /** Region/Community name */
  regionName?: string | null;
  
  /** Country code */
  countryCode?: string | null;
  /** Country name */
  countryName?: string | null;
}
