import { setConfig, config, RoutingService } from '../../../src/index.js';
import type { Coordinate } from '../../../src/types.js';

/**
 * Setup configuration
 */
setConfig({
  cercalia: {
    apiKey: process.env.CERCALIA_API_KEY || 'YOUR_API_KEY',
    baseUrl: 'https://lb.cercalia.com/services/v2/json'
  },
  debug: true
});

async function runRoutingExamples() {
  console.log('=== Cercalia SDK - Routing Examples ===\n');

  const routing = new RoutingService(config.cercalia);

  // Define coordinates
  const barcelona: Coordinate = { lat: 41.3851, lng: 2.1734 };
  const madrid: Coordinate = { lat: 40.4168, lng: -3.7038 };
  const zaragoza: Coordinate = { lat: 41.6488, lng: -0.8891 };
  const valencia: Coordinate = { lat: 39.4699, lng: -0.3763 };

  try {
    // Example 1: Simple car route
    console.log('1. SIMPLE CAR ROUTE (Barcelona → Madrid)');
    console.log('   Example from docs: Basic route with time optimization\n');
    const simpleRoute = await routing.calculateRoute(barcelona, madrid);
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(simpleRoute, null, 2));
    console.log(`\n   Distance: ${(simpleRoute.distance / 1000).toFixed(2)} km`);
    console.log(`   Duration: ${Math.round(simpleRoute.duration / 60)} minutes`);
    console.log(`   WKT preview: ${simpleRoute.wkt.substring(0, 100)}...\n`);

    // Example 2: Route with waypoints
    console.log('2. ROUTE WITH WAYPOINTS (Barcelona → Zaragoza → Valencia → Madrid)');
    console.log('   Example from docs: Using mo_1, mo_2 parameters for intermediate stops\n');
    const waypointRoute = await routing.calculateRoute(barcelona, madrid, {
      waypoints: [zaragoza, valencia]
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(waypointRoute, null, 2));
    console.log(`\n   Route: Barcelona → Zaragoza → Valencia → Madrid`);
    console.log(`   Waypoints: ${waypointRoute.waypoints?.length || 0}`);
    console.log(`   Total distance: ${(waypointRoute.distance / 1000).toFixed(2)} km`);
    console.log(`   Total duration: ${Math.round(waypointRoute.duration / 60)} minutes\n`);

    // Example 3: Route avoiding tolls
    console.log('3. ROUTE AVOIDING TOLLS (Barcelona → Madrid)');
    console.log('   Example from docs: Comparing weight=time vs weight=money\n');
    const withTolls = await routing.calculateRoute(barcelona, madrid, { 
      avoidTolls: false 
    });
    const withoutTolls = await routing.calculateRoute(barcelona, madrid, { 
      avoidTolls: true 
    });
    console.log('Raw SDK Response (with tolls):');
    console.log(JSON.stringify(withTolls, null, 2));
    console.log('\nRaw SDK Response (without tolls):');
    console.log(JSON.stringify(withoutTolls, null, 2));
    
    const diffKm = (withoutTolls.distance - withTolls.distance) / 1000;
    const diffMin = (withoutTolls.duration - withTolls.duration) / 60;
    console.log(`\n   With tolls (weight=time):`);
    console.log(`     Distance: ${(withTolls.distance / 1000).toFixed(2)} km`);
    console.log(`     Duration: ${Math.round(withTolls.duration / 60)} minutes`);
    console.log(`   Without tolls (weight=money):`);
    console.log(`     Distance: ${(withoutTolls.distance / 1000).toFixed(2)} km`);
    console.log(`     Duration: ${Math.round(withoutTolls.duration / 60)} minutes`);
    console.log(`   Difference: +${diffKm.toFixed(2)} km, +${Math.round(diffMin)} minutes\n`);

    // Example 4: Real-time traffic route
    console.log('4. ROUTE WITH REAL-TIME TRAFFIC');
    console.log('   Example from docs: Using weight=realtime and iweight=realtime\n');
    const realtimeRoute = await routing.calculateRoute(barcelona, madrid, {
      weight: 'realtime'
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(realtimeRoute, null, 2));
    console.log(`\n   Distance: ${(realtimeRoute.distance / 1000).toFixed(2)} km`);
    console.log(`   Duration (with traffic): ${Math.round(realtimeRoute.duration / 60)} minutes`);
    console.log(`   Note: This route considers current traffic conditions\n`);

    // Example 5: Truck routing with restrictions
    console.log('5. TRUCK ROUTING WITH PHYSICAL RESTRICTIONS');
    console.log('   Example from docs: Logistics network with truck parameters\n');
    const truckRoute = await routing.calculateRoute(barcelona, madrid, {
      vehicleType: 'truck',
      truckWeight: 40000,      // 40 tons (in kg)
      truckHeight: 450,        // 4.5 meters (in cm)
      truckWidth: 255,         // 2.55 meters (in cm)
      truckLength: 1800        // 18 meters (in cm)
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(truckRoute, null, 2));
    console.log(`\n   Vehicle: 40t truck (H:4.5m, W:2.55m, L:18m)`);
    console.log(`   Network: logistics (net=logistics)`);
    console.log(`   Distance: ${(truckRoute.distance / 1000).toFixed(2)} km`);
    console.log(`   Duration: ${Math.round(truckRoute.duration / 60)} minutes`);
    console.log(`   Note: Route considers truck restrictions (bridges, tunnels, weight limits)\n`);

    // Example 6: Distance and time only (no geometry)
    console.log('6. GET DISTANCE AND TIME ONLY (No Geometry)');
    console.log('   Example from docs: Fast query with stagegeometry=0\n');
    const distanceTime = await routing.getDistanceTime(barcelona, madrid);
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(distanceTime, null, 2));
    console.log(`\n   Distance: ${(distanceTime.distance / 1000).toFixed(2)} km`);
    console.log(`   Duration: ${Math.round(distanceTime.duration / 60)} minutes`);
    console.log(`   Note: No WKT geometry returned (faster response)\n`);

    // Example 7: Shortest distance route
    console.log('7. SHORTEST DISTANCE ROUTE (weight=distance)');
    console.log('   Example from docs: Optimize for shortest distance instead of time\n');
    const shortestRoute = await routing.calculateRoute(barcelona, madrid, {
      weight: 'distance'
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(shortestRoute, null, 2));
    console.log(`\n   Distance: ${(shortestRoute.distance / 1000).toFixed(2)} km`);
    console.log(`   Duration: ${Math.round(shortestRoute.duration / 60)} minutes`);
    console.log(`   Note: Optimized for minimum distance (may take longer)\n`);

    // Example 8: Truck with avoid restrictions
    console.log('8. TRUCK WITH AVOID RESTRICTIONS (not block)');
    console.log('   Example from docs: Avoid height/weight restrictions if alternatives exist\n');
    const avoidRoute = await routing.calculateRoute(barcelona, madrid, {
      vehicleType: 'truck',
      truckWeight: 38000,
      truckHeight: 400,
      avoidTruckWeight: true,     // Try to avoid, but allow if no alternatives
      avoidTruckHeight: true,
      blockTruckWeight: false      // Don't force block
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(avoidRoute, null, 2));
    console.log(`\n   Vehicle: 38t truck (H:4m)`);
    console.log(`   Restriction handling: AVOID (not BLOCK)`);
    console.log(`   Distance: ${(avoidRoute.distance / 1000).toFixed(2)} km`);
    console.log(`   Note: Prefers routes without restrictions, but accepts them if necessary\n`);

    console.log('=== All examples completed successfully ===');

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runRoutingExamples();
