import { setConfig, config, PoiService } from '../../../src/index.js';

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

async function runPoiExamples() {
  console.log('=== Cercalia SDK - POI Examples ===\n');

  const poi = new PoiService(config.cercalia);

  try {
    // Example 1: Get nearest POIs (straight-line distance)
    console.log('1. NEAREST POIs - STRAIGHT-LINE DISTANCE');
    console.log('   Example from docs: Gas stations (C001) near Madrid (40.3691,-3.589)\n');
    const nearestPois = await poi.searchNearest(
      { lat: 40.3691, lng: -3.589 },
      {
        categories: ['C001'],
        limit: 2,
        radius: 10000
      }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(nearestPois, null, 2));
    console.log(`\n   Found ${nearestPois.length} POIs`);
    if (nearestPois[0]) {
      const p = nearestPois[0];
      console.log(`   Closest: ${p.name}`);
      console.log(`   Category: ${p.categoryCode}, Subcategory: ${p.subcategoryCode}`);
      console.log(`   Locality: ${p.ge?.locality} (Code: ${p.ge?.localityCode})`);
      console.log(`   Municipality: ${p.ge?.municipality} (Code: ${p.ge?.municipalityCode})`);
      console.log(`   Distance: ${p.distance}m`);
      console.log(`   Coordinates: ${p.coord.lat}, ${p.coord.lng}\n`);
    }

    // Example 2: Get nearest POIs with routing
    console.log('2. NEAREST POIs - USING ROUTING');
    console.log('   Example from docs: Gas stations (C001) near Madrid, ordered by route time\n');
    const routedPois = await poi.searchNearestWithRouting(
      { lat: 40.3691, lng: -3.589 },
      {
        categories: ['C001'],
        limit: 2,
        weight: 'time',
        inverse: 0
      }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(routedPois, null, 2));
    console.log(`\n   Found ${routedPois.length} POIs`);
    if (routedPois[0]) {
      const p = routedPois[0];
      console.log(`   Closest by route: ${p.name}`);
      console.log(`   Straight distance: ${p.distance}m`);
      console.log(`   Route distance: ${p.routeDistance}m`);
      console.log(`   Route time: ${p.routeTime}ms (${Math.round((p.routeTime || 0) / 1000)}s)`);
      console.log(`   Route weight: ${p.routeWeight}\n`);
    }

    // Example 3: Get POIs along a route
    console.log('3. POIs ALONG A ROUTE');
    console.log('   Example from docs: POIs along a specific route (requires route ID)\n');
    console.log('   Note: This example uses a sample route ID - replace with actual route ID from routing service');
    try {
      const alongRoute = await poi.searchAlongRoute({
        routeId: '2767920,2778988|0.6167333,0.6414299',
        routeWeight: 'time',
        categories: ['C001'],
        buffer: 50,
        tolerance: 5
      });
      console.log('Raw SDK Response:');
      console.log(JSON.stringify(alongRoute, null, 2));
      console.log(`\n   Found ${alongRoute.length} POIs along route`);
      if (alongRoute[0]) {
        console.log(`   First POI: ${alongRoute[0].name}`);
        console.log(`   Municipality: ${alongRoute[0].ge?.municipality}\n`);
      }
    } catch (error) {
      console.log(`   Expected error (route ID may be expired): ${error instanceof Error ? error.message : String(error)}\n`);
    }

    // Example 4: Get POIs inside map extent
    console.log('4. POIs INSIDE MAP EXTENT');
    console.log('   Example from docs: Gas stations in Huesca map extent\n');
    const inExtent = await poi.searchInExtent(
      {
        upperLeft: { lat: 42.144102962, lng: -0.414886914 },
        lowerRight: { lat: 42.139342832, lng: -0.407628526 }
      },
      {
        categories: ['D00GAS']
      }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(inExtent, null, 2));
    console.log(`\n   Found ${inExtent.length} POIs in extent`);
    if (inExtent[0]) {
      const p = inExtent[0];
      console.log(`   First POI: ${p.name}`);
      console.log(`   Category: ${p.categoryCode}, Subcategory: ${p.subcategoryCode}`);
      console.log(`   Info: ${p.info}`);
      console.log(`   Subregion: ${p.ge?.subregion} (Code: ${p.ge?.subregionCode})\n`);
    }

    // Example 5: Get POIs with zoom filtering (gridsize)
    console.log('5. POIs WITH ZOOM FILTERING (GRIDSIZE)');
    console.log('   Example from docs: Gas stations in Huesca, filtered by grid\n');
    const gridFiltered = await poi.searchInExtent(
      {
        upperLeft: { lat: 42.144102962, lng: -0.414886914 },
        lowerRight: { lat: 42.139342832, lng: -0.407628526 }
      },
      {
        categories: ['D00GAS'],
        gridSize: 100
      }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(gridFiltered, null, 2));
    console.log(`\n   Found ${gridFiltered.length} POIs (filtered by grid)`);
    console.log('   Grid filtering reduces POI density for better map visualization\n');

    // Example 6: Get POIs inside a polygon
    console.log('6. POIs INSIDE POLYGON (WKT)');
    console.log('   Example from docs: Gas stations inside Barcelona polygon\n');
    // Simplified polygon around Barcelona center
    const wkt = 'POLYGON((2.16 41.42, 2.18 41.42, 2.18 41.39, 2.16 41.39, 2.16 41.42))';
    const inPolygon = await poi.searchInPolygon({
      wkt,
      categories: ['C001']
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(inPolygon, null, 2));
    console.log(`\n   Found ${inPolygon.length} POIs inside polygon`);
    if (inPolygon[0]) {
      const p = inPolygon[0];
      console.log(`   First POI: ${p.name}`);
      console.log(`   Street: ${p.ge?.street} ${p.ge?.houseNumber || ''}`);
      console.log(`   Locality: ${p.ge?.locality}`);
      console.log(`   Coordinates: ${p.coord.lat}, ${p.coord.lng}\n`);
    }

    // Example 7: Weather forecast
    console.log('7. WEATHER FORECAST');
    console.log('   Example from docs: Weather for Barcelona (41.39818,2.1490287)\n');
    const weather = await poi.getWeatherForecast({
      lat: 41.39818,
      lng: 2.1490287
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(weather, null, 2));
    if (weather && weather.forecasts.length > 0) {
      console.log(`\n   Weather station: ${weather.locationName}`);
      console.log(`   Coordinates: ${weather.coord.lat}, ${weather.coord.lng}`);
      console.log(`   Last update: ${weather.lastUpdate}`);
      console.log(`   Forecast days available: ${weather.forecasts.length}`);
      console.log(`\n   First day forecast:`);
      const day1 = weather.forecasts[0];
      console.log(`     Date: ${day1.date}`);
      console.log(`     Temperature: ${day1.temperatureMin}°C - ${day1.temperatureMax}°C`);
      console.log(`     Sky conditions (00-12): ${day1.skyConditions0012}`);
      console.log(`     Sky conditions (12-24): ${day1.skyConditions1224}`);
      console.log(`\n   Note: The forecast contains ${weather.forecasts.length} days of weather data\n`);
    }

    console.log('=== All examples completed successfully ===');

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runPoiExamples();
