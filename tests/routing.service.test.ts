import { describe, it, expect } from 'vitest';
import { RoutingService } from '../src/services/routing.service.js';
import { config } from '../src/config/index.js';
import type { Coordinate } from '../src/types/common.js';

describe('RoutingService Integration Tests', () => {
  const routingService = new RoutingService(config.cercalia);
  const barcelona: Coordinate = { lat: 41.3851, lng: 2.1734 };
  const madrid: Coordinate = { lat: 40.4168, lng: -3.7038 };
  const zaragoza: Coordinate = { lat: 41.6488, lng: -0.8891 };

  it('should calculate a car route between Barcelona and Madrid', async () => {
    const result = await routingService.calculateRoute(barcelona, madrid);
    expect(result.wkt).toBeDefined();
    expect(result.distance).toBeGreaterThan(600000);
    expect(result.duration).toBeGreaterThan(18000);
  }, 15000);

  it('should calculate a route with multiple waypoints (mo_1, mo_2)', async () => {
    const valencia: Coordinate = { lat: 39.4699, lng: -0.3763 };
    const result = await routingService.calculateRoute(barcelona, madrid, {
      waypoints: [zaragoza, valencia]
    });

    expect(result).toBeDefined();
    expect(result.waypoints).toHaveLength(2);
    expect(result.distance).toBeGreaterThan(800000); // Route via Zaragoza and Valencia is longer
    expect(result.wkt).toContain('LINESTRING');
  }, 15000);

  it('should handle avoidTolls option correctly', async () => {
    const withTolls = await routingService.calculateRoute(barcelona, madrid, { avoidTolls: false });
    const withoutTolls = await routingService.calculateRoute(barcelona, madrid, { avoidTolls: true });

    expect(withTolls.distance).toBeDefined();
    expect(withoutTolls.distance).toBeDefined();
    console.log(`With tolls: \${withTolls.distance}m, Without tolls: \${withoutTolls.distance}m`);
  }, 15000);

  it('should calculate a car route', async () => {
    const start: Coordinate = { lat: 41.3887, lng: 2.1734 }; // Plaza Cataluña
    const end: Coordinate = { lat: 41.3809, lng: 2.1734 };   // Las Ramblas (approx)
    
    const result = await routingService.calculateRoute(start, end, {
      vehicleType: 'car'
    });

    expect(result.distance).toBeLessThan(5000); 
    expect(result.duration).toBeGreaterThan(0);
  }, 15000);

  it('should throw error for invalid coordinates', async () => {
    const invalid: Coordinate = { lat: 999, lng: 999 };
    await expect(routingService.calculateRoute(barcelona, invalid))
      .rejects.toThrow();
  }, 15000);

  it('should handle truck restrictions (height, weight, etc.)', async () => {
    const result = await routingService.calculateRoute(barcelona, madrid, {
      vehicleType: 'truck',
      truckWeight: 40000,
      truckHeight: 450,
      truckWidth: 250,
      truckLength: 1800
    });

    expect(result.distance).toBeGreaterThan(0);
    expect(result.duration).toBeGreaterThan(0);
  }, 30000);

  describe('Logistics Truck Routing (net=logistics)', () => {
    it('should calculate a route for a heavy truck (40t)', async () => {
      const result = await routingService.calculateRoute(barcelona, madrid, {
        vehicleType: 'truck',
        truckWeight: 40000 // 40 tons
      });
      expect(result.distance).toBeGreaterThan(0);
    }, 15000);

    it('should calculate a route for a high truck (4.5m)', async () => {
      const result = await routingService.calculateRoute(barcelona, madrid, {
        vehicleType: 'truck',
        truckHeight: 450 // 4.5 meters
      });
      expect(result.distance).toBeGreaterThan(0);
    }, 15000);

    it('should potentially return a different route for a very wide truck (3m)', async () => {
      const _normalTruck = await routingService.calculateRoute(barcelona, madrid, {
        vehicleType: 'truck',
        truckWidth: 200 // 2m
      });
      const wideTruck = await routingService.calculateRoute(barcelona, madrid, {
        vehicleType: 'truck',
        truckWidth: 350 // 3.5m
      });
      
      expect(wideTruck.distance).toBeDefined();
      console.log(`Normal truck distance: ${_normalTruck.distance}, Wide truck distance: ${wideTruck.distance}`);
    }, 15000);

    it('should handle all logistics parameters together', async () => {
      const result = await routingService.calculateRoute(barcelona, madrid, {
        vehicleType: 'truck',
        truckWeight: 38000,
        truckHeight: 400,
        truckWidth: 255,
        truckLength: 1650
      });
      expect(result.distance).toBeGreaterThan(0);
    }, 15000);
  });

  describe('Multi-stage Routing (WKT aggregation)', () => {
    it('should combine WKTs from multiple stages when using waypoints', async () => {
      const valencia: Coordinate = { lat: 39.4699, lng: -0.3763 };
      
      const result = await routingService.calculateRoute(
        barcelona,
        valencia,
        { waypoints: [zaragoza] }
      );

      // Verify the route includes waypoints
      expect(result.waypoints).toBeDefined();
      expect(result.waypoints?.length).toBeGreaterThan(0);
      
      // Verify WKT is valid
      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('LINESTRING');
      
      // Distance should be reasonable for Barcelona -> Zaragoza -> Valencia
      expect(result.distance).toBeGreaterThan(0);
      expect(result.duration).toBeGreaterThan(0);
    }, 15000);
  });
});
