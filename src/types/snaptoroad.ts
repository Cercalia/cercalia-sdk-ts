import type { Coordinate } from './common.js';

export interface SnapToRoadPoint {
  coord: Coordinate;
  compass?: number;
  angle?: number;
  speed?: number;
  attribute?: string;
}

export interface SnapToRoadOptions {
  /** Route type (default: 'distance') */
  weight?: 'distance' | 'time';
  /** Optional: Specifies the country net used */
  net?: string;
  /** Coordinate system of the resulting polyline (default: same as srs) */
  geometrySrs?: string;
  /** Geometry tolerance (simplification) in meters */
  geometryTolerance?: number;
  /** If true, returns the original GPS track points displaced on the road route */
  points?: boolean;
  /** If true, returns separate route sections based on speed compliance */
  speeding?: boolean;
  /** Speed tolerance in km/h (default: 0) */
  speedTolerance?: number;
  /** If true, returns a multipoint geometry with the route points (default: false) */
  onlyTrack?: boolean;
  /** Maximum allowable deviation (meters) between GPS and road point, considering direction (default: 10) */
  maxDirectionSearchDistance?: number;
  /** Maximum allowable deviation (meters) between GPS and road point, ignoring direction (default: 20) */
  maxSearchDistance?: number;
  /** Factor between route distance and straight-line distance (default: 2) */
  factor?: number;
}

export interface SnapToRoadSegment {
  wkt: string;
  distance: number;
  attribute?: string;
  speeding?: boolean;
  speedingLevel?: number;
}

export interface SnapToRoadResult {
  segments: SnapToRoadSegment[];
  totalDistance: number;
}
