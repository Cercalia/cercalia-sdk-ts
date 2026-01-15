import { setConfig, config, GeocodingService, RoutingService } from '../../../src/index.js';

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

async function runExample() {
  console.log('--- Cercalia SDK TypeScript Example ---');

  try {
    // Initialize services
    const geocoding = new GeocodingService(config.cercalia);
    const routing = new RoutingService(config.cercalia);

    // 1. Geocode a location
    console.log('\n1. Geocoding "Sants Estació, Barcelona"...');
    const candidates = await geocoding.geocode({ 
      street: 'Sants Estació', 
      locality: 'Barcelona',
      countryCode: 'ESP'
    });
    const location = candidates[0];
    
    if (location) {
      console.log(`Found: ${location.name} at (${location.coord.lng}, ${location.coord.lat})`);

      // 2. Calculate a route from that location to another
      console.log('\n2. Calculating route to "Plaza Cataluña"...');
      const origin = { lat: location.coord.lat, lng: location.coord.lng };
      const destination = { lat: 41.387015, lng: 2.170047 }; // Plaza Cataluña
      
      const routeResult = await routing.calculateRoute(origin, destination);

      console.log(`Route found!`);
      console.log(`Distance: ${(routeResult.distance / 1000).toFixed(2)} km`);
      console.log(`Duration: ${(routeResult.duration / 60).toFixed(0)} minutes`);
      
      if (routeResult.wkt) {
        console.log('\nRoute Geometry (WKT):');
        console.log(`${routeResult.wkt.substring(0, 50)}...`);
      }
    } else {
      console.log('No locations found.');
    }

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runExample();
