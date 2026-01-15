import type { Coordinate } from './common.js';
import type { PoiCategoryCode, PoiGeographicElement } from './poi.js';

/**
 * Options for proximity search.
 * @public
 */
export interface ProximityOptions {
  /** Center coordinate for the search. */
  center: Coordinate;
  /** Maximum number of results to return. */
  count?: number;
  /** POI category codes to filter by. */
  categories?: PoiCategoryCode[];
  /** Maximum search radius in meters. */
  maxRadius?: number;
  /** Include routing distance/time to each result. */
  includeRouting?: boolean;
  /** Weight for routing calculation ('time' or 'distance'). */
  routeWeight?: 'time' | 'distance';
}

/**
 * A single item from proximity search results.
 * @public
 */
export interface ProximityItem {
  /** Unique identifier for the POI. */
  id: string;
  /** Display name of the POI. */
  name: string;
  /** Coordinates of the POI. */
  coord: Coordinate;
  /** Straight-line distance from search center in meters. */
  distance: number;
  /** Position in the result list. */
  position?: number;
  /** POI category code. */
  categoryCode?: string;
  /** POI subcategory code. */
  subcategoryCode?: string;
  /** Geometry type from Cercalia API (for transparency). */
  geometry?: string;
  /** Additional information about the POI. */
  info?: string;
  /** Geographic element details (address components). */
  ge?: PoiGeographicElement;
  /** Routing distance in meters (if includeRouting is true). */
  routeDistance?: number;
  /** Routing time in seconds (if includeRouting is true). */
  routeTime?: number;
  /** Real-time routing time in seconds (if includeRouting is true). */
  routeRealtime?: number;
  /** Routing weight value. */
  routeWeight?: number;
}

/**
 * Result of a proximity search operation.
 * @public
 */
export interface ProximityResult {
  /** Array of POI items found. */
  items: ProximityItem[];
  /** The search center coordinate. */
  center: Coordinate;
  /** Total number of items found. */
  totalFound: number;
}
