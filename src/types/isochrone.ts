import type { Coordinate } from './common.js';

export type IsochroneWeight = 'time' | 'distance';

/**
 * Method used to calculate the isochrone polygon boundary.
 * - 'convexhull': Faster, creates a convex polygon (no concave edges)
 * - 'concavehull': More accurate, creates a polygon that follows the actual reachable area
 * - 'net': Logistics network (only for truck routing)
 */
export type IsochroneMethod = 'convexhull' | 'concavehull' | 'net';

/**
 * Options for isochrone calculation
 */
export interface IsochroneOptions {
  /** Value in minutes (for time) or meters (for distance) */
  value: number;
  /** Weight type: 'time' or 'distance'. Default: 'time' */
  weight?: IsochroneWeight;
  /** 
   * Method for polygon calculation.
   * - 'convexhull': Faster, less accurate
   * - 'concavehull': Slower, more accurate (default)
   * - 'net': Logistics network (only for truck routing)
   */
  method?: IsochroneMethod;
}

/**
 * Raw API response structure from Cercalia isochrone endpoint
 */
export interface CercaliaIsochroneResponse {
  isochrones: {
    '@center': string;
    '@inverse': string;
    '@method': string;
    '@net': string;
    '@ocs': string;
    '@weight': string;
    isochrone: CercaliaIsochroneLevel | CercaliaIsochroneLevel[];
  };
}

/**
 * Individual isochrone level from API response
 */
export interface CercaliaIsochroneLevel {
  '@level': string;
  value: string;
}

/**
 * Result of an isochrone calculation
 */
export interface IsochroneResult {
  /** WKT geometry of the isochrone polygon */
  wkt: string;
  /** Center coordinate of the isochrone */
  center: Coordinate;
  /** Value used for calculation (minutes for time, meters for distance) */
  value: number;
  /** Weight type: 'time' (minutes) or 'distance' (meters) */
  weight: IsochroneWeight;
  /** Level value returned by Cercalia API (raw value in ms for time, m for distance) */
  level: string;
}
