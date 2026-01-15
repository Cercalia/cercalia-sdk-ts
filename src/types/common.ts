/**
 * Represents a geographic coordinate with latitude and longitude.
 * @public
 */
export interface Coordinate {
  /** Latitude in decimal degrees (WGS84). */
  lat: number;
  /** Longitude in decimal degrees (WGS84). */
  lng: number;
}

/**
 * Represents a rectangular geographic area defined by minimum and maximum coordinates.
 * @public
 */
export interface BoundingBox {
  /** Minimum latitude of the bounding box. */
  minLat: number;
  /** Minimum longitude of the bounding box. */
  minLng: number;
  /** Maximum latitude of the bounding box. */
  maxLat: number;
  /** Maximum longitude of the bounding box. */
  maxLng: number;
}

/**
 * Configuration options for connecting to the Cercalia API.
 * @public
 */
export interface CercaliaConfig {
  /** API key for authenticating with Cercalia services. */
  apiKey: string;
  /** Base URL of the Cercalia API endpoint. */
  baseUrl: string;
}

/**
 * Configuration options for OpenAI API integration.
 * @public
 */
export interface OpenAIConfig {
  /** API key for authenticating with OpenAI services. */
  apiKey: string;
  /** The model identifier to use (e.g., 'gpt-4'). */
  model: string;
}

/**
 * Complete server configuration combining Cercalia and OpenAI settings.
 * @public
 */
export interface ServerConfig {
  /** Port number for the server to listen on. */
  port: number;
  /** Cercalia API configuration. */
  cercalia: CercaliaConfig;
  /** OpenAI API configuration. */
  openai: OpenAIConfig;
}
