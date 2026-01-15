import { setConfig, config, ProximityService } from '../../../src/index.js';

/**
 * Cercalia SDK - Proximity Examples
 * 
 * Examples based on the official API documentation:
 * - Get the nearest POIs
 * - Get the nearest POIs with routing
 * - Find by category
 * - Multiple categories search
 */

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

async function runProximityExamples() {
  console.log('--- Cercalia SDK - Proximity Service Examples ---\n');

  try {
    // Initialize service
    const proximity = new ProximityService(config.cercalia);

    // Example 1: Get the N nearest POIs
    console.log('=== Example 1: Get the Nearest POIs ===');
    console.log('Finding nearest gas stations (C001) near Madrid center...\n');
    
    const madridCenter = { lat: 40.3691, lng: -3.589 };
    const nearestResult = await proximity.findNearest({
      center: madridCenter,
      categories: ['C001'], // Gas stations
      count: 2,
      maxRadius: 10000 // 10km radius
    });

    console.log(`Found ${nearestResult.totalFound} gas stations:`);
    nearestResult.items.forEach((item, index) => {
      console.log(`\n${index + 1}. ${item.name}`);
      console.log(`   ID: ${item.id}`);
      console.log(`   Category: ${item.categoryCode}`);
      console.log(`   Distance: ${item.distance}m`);
      console.log(`   Position: ${item.position}`);
      console.log(`   Coordinates: (${item.coord.lat}, ${item.coord.lng})`);
      console.log(`   Geometry Type: ${item.geometry}`);
      
      if (item.ge) {
        console.log(`   Address:`);
        if (item.ge.street) console.log(`     Street: ${item.ge.street}`);
        if (item.ge.locality) console.log(`     Locality: ${item.ge.locality} (${item.ge.localityCode})`);
        if (item.ge.municipality) console.log(`     Municipality: ${item.ge.municipality} (${item.ge.municipalityCode})`);
        if (item.ge.region) console.log(`     Region: ${item.ge.region} (${item.ge.regionCode})`);
        if (item.ge.country) console.log(`     Country: ${item.ge.country} (${item.ge.countryCode})`);
      }
      
      if (item.info) {
        console.log(`   Info: ${item.info.substring(0, 100)}...`);
      }
    });

    // Example 2: Get the N nearest POIs with routing
    console.log('\n\n=== Example 2: Get the Nearest POIs with Routing ===');
    console.log('Finding nearest gas stations with routing information (by time)...\n');
    
    const routingResult = await proximity.findNearestWithRouting(
      madridCenter,
      'C001', // Gas station
      'time',
      2
    );

    console.log(`Found ${routingResult.totalFound} gas stations with routing:`);
    routingResult.items.forEach((item, index) => {
      console.log(`\n${index + 1}. ${item.name}`);
      console.log(`   Straight-line distance: ${item.distance}m`);
      if (item.routeDistance) {
        console.log(`   Route distance: ${item.routeDistance}m`);
      }
      if (item.routeTime) {
        console.log(`   Route time: ${(item.routeTime / 1000).toFixed(0)}s`);
      }
      if (item.routeRealtime) {
        console.log(`   Route time (realtime): ${(item.routeRealtime / 1000).toFixed(0)}s`);
      }
      if (item.routeWeight) {
        console.log(`   Route weight: ${item.routeWeight}`);
      }
    });

    // Example 3: Find nearest by category (simplified)
    console.log('\n\n=== Example 3: Find Nearest by Category (Simplified) ===');
    console.log('Finding nearest restaurants (C014) in Barcelona...\n');
    
    const barcelonaCenter = { lat: 41.3851, lng: 2.1734 };
    const restaurantsResult = await proximity.findNearestByCategory(
      barcelonaCenter,
      'C014', // Restaurants
      5
    );

    console.log(`Found ${restaurantsResult.totalFound} restaurants:`);
    restaurantsResult.items.forEach((item, index) => {
      console.log(`${index + 1}. ${item.name} - ${item.distance}m away`);
    });

    // Example 4: Multiple categories search
    console.log('\n\n=== Example 4: Multiple Categories Search ===');
    console.log('Finding gas stations (C001) and pharmacies (C026) in Barcelona...\n');
    
    const multiCategoryResult = await proximity.findNearest({
      center: barcelonaCenter,
      categories: ['C001', 'C026'],
      count: 10
    });

    console.log(`Found ${multiCategoryResult.totalFound} POIs:`);
    const categoryCounts = multiCategoryResult.items.reduce((acc, item) => {
      const cat = item.categoryCode || 'unknown';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    console.log('Category breakdown:');
    Object.entries(categoryCounts).forEach(([cat, count]) => {
      const name = cat === 'C001' ? 'Gas Stations' : cat === 'C026' ? 'Pharmacies' : cat;
      console.log(`  ${name}: ${count}`);
    });

    console.log('\nFirst 3 results:');
    multiCategoryResult.items.slice(0, 3).forEach((item, index) => {
      const catName = item.categoryCode === 'C001' ? 'Gas Station' : 
                      item.categoryCode === 'C026' ? 'Pharmacy' : 
                      item.categoryCode || 'Unknown';
      console.log(`${index + 1}. [${catName}] ${item.name} - ${item.distance}m`);
    });

    console.log('\n--- All examples completed successfully ---');

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runProximityExamples();
