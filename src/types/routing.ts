import type { Coordinate } from './common.js';

export type VehicleType = 'car' | 'truck' | 'walking';

/**
 * Network type for routing.
 * - 'car': Standard car network (default)
 * - 'logistics': Truck/logistics network with weight/height restrictions
 * - 'espw': Spanish walking network
 * - 'usaw': USA walking network
 */
export type RouteNetwork = 'car' | 'logistics' | 'espw' | 'usaw';

/**
 * Weight/optimization criteria for route calculation.
 * - 'time': Optimize for shortest time
 * - 'distance': Optimize for shortest distance
 * - 'money': Optimize for lowest toll cost
 * - 'realtime': Use real-time traffic data
 * - 'fast': Fast route (may be longer in distance)
 * - 'short': Short route (may be longer in time)
 * - 'sptime': Scheduled/predictive time (requires departureTime)
 * - 'spmoney': Scheduled/predictive toll cost (requires departureTime)
 * - 'timerimp': Time with traffic impedance
 */
export type RouteWeight = 
  | 'time' 
  | 'distance' 
  | 'money' 
  | 'realtime' 
  | 'fast' 
  | 'short'
  | 'sptime'
  | 'spmoney'
  | 'timerimp';

export interface RouteStep {
  instruction: string;
  distance: number;
  duration: number;
  coord: Coordinate;
}

export interface RouteResult {
  wkt: string;
  distance: number;
  duration: number;
  steps?: RouteStep[];
  origin: Coordinate;
  destination: Coordinate;
  waypoints?: Coordinate[];
  tollCost?: number;
  currency?: string;
}

export interface RoutingWaypoint {
  coord: Coordinate;
  timeWindowStart?: string;
  timeWindowEnd?: string;
}

/**
 * Options for route calculation
 */
export interface RoutingOptions {
  vehicleType?: VehicleType;
  weight?: RouteWeight;
  avoidTolls?: boolean;
  report?: boolean;
  
  /**
   * Network type for routing.
   * - 'car': Standard car network (default for car/truck)
   * - 'logistics': Truck network with restrictions (for truck)
   * - 'espw': Spanish walking network
   * - 'usaw': USA walking network
   */
  net?: RouteNetwork;
  
  // Time-based options
  /** Departure time in ISO 8601 format (required for sptime/spmoney weights) */
  departureTime?: string;
  
  // Alternative routes
  /** Number of alternative routes to calculate (1-3) */
  alternatives?: number;
  
  // Route direction
  /** Calculate route forward or backward from origin */
  direction?: 'forward' | 'backward';
  
  // Waypoint reordering (TSP optimization)
  /** Enable waypoint reordering for optimal route (TSP) */
  reorder?: boolean;
  
  // Time windows for waypoint optimization
  /** Start of time window for optimization (HH:MM format) */
  startWindow?: string;
  /** End of time window for optimization (HH:MM format) */
  endWindow?: string;
  
  // Real-time traffic
  blockRealtime?: boolean;
  avoidRealtime?: boolean;
  
  // Ferries
  blockFerries?: boolean;
  avoidFerries?: boolean;
  
  // Truck specific options
  /** Truck total weight in kg */
  truckWeight?: number;
  /** Truck axle weight in kg */
  truckAxleWeight?: number;
  /** Truck height in cm */
  truckHeight?: number;
  /** Truck width in cm */
  truckWidth?: number;
  /** Truck length in cm */
  truckLength?: number;
  /** Truck max velocity in km/h */
  truckMaxVelocity?: number;
  
  // Truck restriction handling
  blockTruckWeight?: boolean;
  avoidTruckWeight?: boolean;
  blockTruckAxleWeight?: boolean;
  avoidTruckAxleWeight?: boolean;
  blockTruckHeight?: boolean;
  avoidTruckHeight?: boolean;
  blockTruckLength?: boolean;
  avoidTruckLength?: boolean;
  blockTruckWidth?: boolean;
  avoidTruckWidth?: boolean;
}
