import type { Coordinate } from './common.js';

// ============================================
// USER-FACING TYPES (SDK INPUT/OUTPUT)
// ============================================

/**
 * Geofence shape definition (polygon or circle in WKT format)
 */
export interface GeofenceShape {
  /** Unique identifier for the shape */
  id: string;
  /** Shape geometry in WKT format (e.g., "CIRCLE(2.17 41.38, 1000)" or "POLYGON(...)") */
  wkt: string;
}

/**
 * Point to check against geofences
 */
export interface GeofencePoint {
  /** Unique identifier for the point */
  id: string;
  /** Point coordinates */
  coord: Coordinate;
}

/**
 * Match result for a geofence shape that contains points
 */
export interface GeofenceMatch {
  /** Unique identifier of the shape (from GeofenceShape.id) */
  shapeId: string;
  /** WKT representation of the shape */
  shapeWkt: string;
  /** Points that are inside this shape */
  pointsInside: Array<{
    /** Point identifier */
    id: string;
    /** Point coordinates (as returned by API, may differ slightly due to projection) */
    coord: Coordinate;
  }>;
}

/**
 * Result of a geofencing check operation
 */
export interface GeofenceResult {
  /** Shapes that contain at least one point */
  matches: GeofenceMatch[];
  /** Total number of points checked */
  totalPointsChecked?: number;
  /** Total number of shapes checked */
  totalShapesChecked?: number;
}

/**
 * Options for geofencing operations
 */
export interface GeofenceOptions {
  /** Coordinate system for shape geometries (default: EPSG:4326) */
  shapeSrs?: string;
  /** Coordinate system for point coordinates (default: EPSG:4326) */
  pointSrs?: string;
}

// ============================================
// CERCALIA API RESPONSE TYPES (INTERNAL)
// ============================================

/**
 * Raw Cercalia insidegeoms API response structure
 */
export interface CercaliaInsideGeomsResponse {
  insidegeoms?: {
    geometry?: CercaliaGeometry | CercaliaGeometry[];
  };
}

/**
 * Single geometry in the Cercalia response
 */
export interface CercaliaGeometry {
  '@id'?: string;
  wkt?: {
    value?: string;
  } | string;
  molist?: {
    '@num'?: string;
    mo?: CercaliaMo | CercaliaMo[];
  };
}

/**
 * Matched object (point) inside a geometry
 */
export interface CercaliaMo {
  '@id'?: string;
  coord?: {
    '@x'?: string;
    '@y'?: string;
  };
}
