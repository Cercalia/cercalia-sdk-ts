export interface GeomentMunicipalityOptions {
  munc?: string;
  subregc?: string;
  tolerance?: number;
}

export interface GeomentPostalCodeOptions {
  pcode: string;
  ctryc?: string;
  tolerance?: number;
}

export interface GeomentPoiOptions {
  poic: string;
  tolerance?: number;
}

export type GeographicElementType = 'municipality' | 'postal_code' | 'poi' | 'region';

/**
 * Raw response from Cercalia Geoment API
 */
export interface CercaliaGeomentElement {
  '@id'?: string;
  '@name'?: string;
  '@type'?: string;
  geometry?: {
    wkt?: { value?: string } | string;
  };
  geom?: {
    wkt?: { value?: string } | string;
  } | { value?: string } | string;
  wkt?: { value?: string } | string;
}

export interface CercaliaGeomentResponse {
  geographic_elements?: {
    geographic_element?: CercaliaGeomentElement | CercaliaGeomentElement[];
  };
  ge?: CercaliaGeomentElement | CercaliaGeomentElement[];
}

/**
 * Result from Geoment service
 * Following Golden Rules:
 * - Direct mapping from API (no fallbacks)
 * - Code suffix for identifiers
 * - level field for geometry type transparency
 */
export interface GeographicElementResult {
  /** WKT representation of the geometry */
  wkt: string;
  /** Geographic element code (from @id) */
  code: string;
  /** Geographic element name (from @name) */
  name?: string;
  /** SDK type classification */
  type: GeographicElementType;
  /** Original geometry type from API (@type) - for transparency */
  level?: string;
}
