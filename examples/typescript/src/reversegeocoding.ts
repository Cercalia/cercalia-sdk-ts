import { setConfig, config, ReverseGeocodingService } from '../../../src/index.js';

/**
 * Cercalia SDK - Reverse Geocoding Examples
 * 
 * Examples based on the official API documentation:
 * - Basic reverse geocoding (address)
 * - Batch reverse geocoding
 * - Get timezone information
 * - Get intersecting regions (WKT polygon)
 * - Get census section (Spain only)
 * - Get SIGPAC parcel (Spain only)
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

async function runReverseGeocodingExamples() {
  console.log('--- Cercalia SDK - Reverse Geocoding Service Examples ---\n');

  try {
    // Initialize service
    const reverse = new ReverseGeocodingService(config.cercalia);

    // Example 1: Basic Reverse Geocoding (Address)
    console.log('=== Example 1: Reverse Geocoding - Address ===');
    console.log('Reverse geocoding coordinates to get address information...\n');
    
    const jaenCoord = { lat: 37.777041, lng: -3.785477 };
    const addressResult = await reverse.reverseGeocode(jaenCoord, { level: 'adr' });

    if (addressResult) {
      console.log(`Found address:`);
      console.log(`  Name: ${addressResult.ge.name}`);
      console.log(`  ID: ${addressResult.ge.id}`);
      
      if (addressResult.ge.street) {
        console.log(`  Street: ${addressResult.ge.street} (${addressResult.ge.streetCode})`);
      }
      if (addressResult.ge.houseNumber) {
        console.log(`  House Number: ${addressResult.ge.houseNumber}`);
      }
      if (addressResult.ge.locality) {
        console.log(`  Locality: ${addressResult.ge.locality} (${addressResult.ge.localityCode})`);
      }
      if (addressResult.ge.municipality) {
        console.log(`  Municipality: ${addressResult.ge.municipality} (${addressResult.ge.municipalityCode})`);
      }
      if (addressResult.ge.subregion) {
        console.log(`  Subregion: ${addressResult.ge.subregion} (${addressResult.ge.subregionCode})`);
      }
      if (addressResult.ge.region) {
        console.log(`  Region: ${addressResult.ge.region} (${addressResult.ge.regionCode})`);
      }
      if (addressResult.ge.country) {
        console.log(`  Country: ${addressResult.ge.country} (${addressResult.ge.countryCode})`);
      }
      if (addressResult.ge.postalCode) {
        console.log(`  Postal Code: ${addressResult.ge.postalCode}`);
      }
      console.log(`  Distance from input: ${addressResult.distance}m`);
      if (addressResult.maxSpeed) {
        console.log(`  Max Speed: ${addressResult.maxSpeed} km/h`);
      }
      console.log(`  Type: ${addressResult.ge.type}`);
      console.log(`  Level: ${addressResult.ge.level}`);
      console.log(`  Coordinates: (${addressResult.ge.coord.lat}, ${addressResult.ge.coord.lng})`);
    }

    // Example 2: Batch Reverse Geocoding
    console.log('\n\n=== Example 2: Batch Reverse Geocoding ===');
    console.log('Reverse geocoding multiple coordinates in one request...\n');
    
    const coords = [
      { lat: 37.777041, lng: -3.785477 },
      { lat: 37.877041, lng: -3.785770 }
    ];
    
    const batchResults = await reverse.reverseGeocodeBatch(coords, { level: 'adr' });

    console.log(`Found ${batchResults.length} results:`);
    batchResults.forEach((result, index) => {
      console.log(`\n${index + 1}. ${result.ge.name}`);
      console.log(`   Locality: ${result.ge.locality || 'N/A'}`);
      console.log(`   Municipality: ${result.ge.municipality || 'N/A'} (${result.ge.municipalityCode || 'N/A'})`);
      console.log(`   Distance: ${result.distance}m`);
    });

    // Example 3: Get Timezone Information
    console.log('\n\n=== Example 3: Get Timezone Information ===');
    console.log('Getting timezone info for coordinates in Poland...\n');
    
    const warsawCoord = { lat: 52.252025, lng: 20.995254 };
    const timezoneResult = await reverse.reverseGeocode(warsawCoord, { 
      level: 'timezone',
      dateTime: '2019-09-27T14:30:12Z'
    });

    if (timezoneResult && timezoneResult.timezone) {
      console.log('Timezone Information:');
      console.log(`  ID: ${timezoneResult.timezone.id}`);
      console.log(`  Name: ${timezoneResult.timezone.name}`);
      console.log(`  Local DateTime: ${timezoneResult.timezone.localDateTime}`);
      console.log(`  UTC DateTime: ${timezoneResult.timezone.utcDateTime}`);
      console.log(`  UTC Offset: ${timezoneResult.timezone.utcOffset / 1000}s`);
      console.log(`  Daylight Saving: ${timezoneResult.timezone.daylightSavingTime / 1000}s`);
    }

    // Example 4: Get Intersecting Regions (WKT Polygon)
    console.log('\n\n=== Example 4: Get Intersecting Regions ===');
    console.log('Finding municipalities that intersect a polygon...\n');
    
    const wkt = 'POLYGON((2.1 41.3,2.2 41.3,2.2 41.4,2.1 41.4,2.1 41.3))';
    const regionResults = await reverse.getIntersectingRegions(wkt, 'mun');

    console.log(`Found ${regionResults.length} municipalities:`);
    regionResults.forEach((result, index) => {
      console.log(`${index + 1}. ${result.ge.name} (${result.ge.id})`);
      if (result.ge.subregion) {
        console.log(`   Subregion: ${result.ge.subregion} (${result.ge.subregionCode})`);
      }
      if (result.ge.region) {
        console.log(`   Region: ${result.ge.region} (${result.ge.regionCode})`);
      }
    });

    // Example 5: Get Census Section (Spain Only)
    console.log('\n\n=== Example 5: Get Census Section (Spain Only) ===');
    console.log('Getting census section for a coordinate in Madrid...\n');
    
    const madridCoord = { lat: 40.344689, lng: -3.653152 };
    const censusResult = await reverse.reverseGeocode(madridCoord, { 
      category: 'd00seccen'
    });

    if (censusResult) {
      console.log('Census Section Information:');
      console.log(`  Census ID: ${censusResult.censusId}`);
      console.log(`  POI ID: ${censusResult.ge.id}`);
      console.log(`  Name: ${censusResult.ge.name}`);
      if (censusResult.ge.locality) {
        console.log(`  Locality: ${censusResult.ge.locality} (${censusResult.ge.localityCode})`);
      }
      if (censusResult.ge.municipality) {
        console.log(`  Municipality: ${censusResult.ge.municipality} (${censusResult.ge.municipalityCode})`);
      }
    }

    // Example 6: Get SIGPAC Parcel (Spain Only)
    console.log('\n\n=== Example 6: Get SIGPAC Agricultural Parcel (Spain Only) ===');
    console.log('Getting SIGPAC parcel info for agricultural land...\n');
    
    const sigpacCoord = { lat: 41.426362, lng: 2.038241 };
    const sigpacResult = await reverse.reverseGeocode(sigpacCoord, { 
      category: 'd00sigpac'
    });

    if (sigpacResult && sigpacResult.sigpac) {
      console.log('SIGPAC Parcel Information:');
      console.log(`  Parcel ID: ${sigpacResult.sigpac.id}`);
      console.log(`  Municipality Code: ${sigpacResult.sigpac.municipalityCode}`);
      console.log(`  Land Usage: ${sigpacResult.sigpac.usage}`);
      console.log(`  Extension: ${sigpacResult.sigpac.extensionHa} Ha`);
      if (sigpacResult.sigpac.vulnerableType) {
        console.log(`  Vulnerable Type: ${sigpacResult.sigpac.vulnerableType}`);
      }
      if (sigpacResult.sigpac.vulnerableCode) {
        console.log(`  Vulnerable Code: ${sigpacResult.sigpac.vulnerableCode}`);
      }
      
      console.log('\nGeographic Information:');
      if (sigpacResult.ge.locality) {
        console.log(`  Locality: ${sigpacResult.ge.locality} (${sigpacResult.ge.localityCode})`);
      }
      if (sigpacResult.ge.municipality) {
        console.log(`  Municipality: ${sigpacResult.ge.municipality} (${sigpacResult.ge.municipalityCode})`);
      }
      if (sigpacResult.ge.region) {
        console.log(`  Region: ${sigpacResult.ge.region} (${sigpacResult.ge.regionCode})`);
      }
    }

    console.log('\n--- All examples completed successfully ---');

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runReverseGeocodingExamples();
