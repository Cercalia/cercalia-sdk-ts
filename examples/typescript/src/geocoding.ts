import { setConfig, config, GeocodingService } from '../../../src/index.js';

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

async function runGeocodingExamples() {
  console.log('=== Cercalia SDK - Geocoding Examples ===\n');

  const geocoding = new GeocodingService(config.cercalia);

  try {
    // Example 1: Structured Search (separate parameters)
    console.log('1. STRUCTURED ADDRESS SEARCH');
    console.log('   Example from docs: "diagonal 22, barcelona"\n');
    const structuredResults = await geocoding.geocode({
      street: 'diagonal 22',
      locality: 'barcelona',
      countryCode: 'ESP'
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(structuredResults, null, 2));
    console.log(`\n   Found ${structuredResults.length} results`);
    if (structuredResults[0]) {
      const r = structuredResults[0];
      console.log(`   Best match: ${r.name}`);
      console.log(`   Locality: ${r.locality} (ID: ${r.localityCode})`);
      console.log(`   Municipality: ${r.municipality} (ID: ${r.municipalityCode})`);
      console.log(`   Coordinates: ${r.coord.lat}, ${r.coord.lng}`);
      console.log(`   Type: ${r.type}, Level: ${r.level}\n`);
    }

    // Example 2: Single Parameter Search
    console.log('2. SINGLE PARAMETER SEARCH');
    console.log('   Example from docs: "provença 589, 08026 barcelona"\n');
    const singleResults = await geocoding.geocode({
      street: 'provença 589, 08026 barcelona',
      countryCode: 'ESP'
    });
    console.log('   Raw SDK Response:');
    console.log(JSON.stringify(singleResults, null, 2));
    console.log(`\n   Found ${singleResults.length} results`);
    if (singleResults[0]) {
      const r = singleResults[0];
      console.log(`   Address: ${r.name}`);
      console.log(`   Postal Code: ${r.postalCode}`);
      console.log(`   District: ${r.district} (ID: ${r.districtCode})`);
      console.log(`   Subregion: ${r.subregion} (ID: ${r.subregionCode})`);
      console.log(`   Region: ${r.region} (ID: ${r.regionCode})\n`);
    }

    // Example 3: Locality Only Search
    console.log('3. LOCALITY SEARCH');
    console.log('   Searching for: Madrid\n');
    const localityResults = await geocoding.geocode({
      locality: 'Madrid',
      countryCode: 'ESP'
    });
    console.log('   Raw SDK Response:');
    console.log(JSON.stringify(localityResults, null, 2));
    console.log(`\n   Found ${localityResults.length} results`);
    const madridCity = localityResults.find(r => r.region === 'Comunidad de Madrid');
    if (madridCity) {
      console.log(`   Madrid center: ${madridCity.coord.lat}, ${madridCity.coord.lng}`);
      console.log(`   Municipality ID: ${madridCity.municipalityCode}`);
      console.log(`   Region ID: ${madridCity.regionCode}\n`);
    }

    // Example 4: Postal Code Search
    console.log('4. POSTAL CODE SEARCH');
    console.log('   Searching for: 08025\n');
    const postalResults = await geocoding.geocode({
      postalCode: '08025',
      countryCode: 'ESP'
    });
    console.log('   Raw SDK Response:');
    console.log(JSON.stringify(postalResults, null, 2));
    console.log(`\n   Found ${postalResults.length} results`);
    if (postalResults[0]) {
      console.log(`   Postal code center: ${postalResults[0].coord.lat}, ${postalResults[0].coord.lng}\n`);
    }

    // Example 5: Road Milestone (Single Result)
    console.log('5. ROAD MILESTONE GEOCODING - SINGLE RESULT');
    console.log('   Example from docs: M-45, KM 12 (Madrid)\n');
    const roadResults = await geocoding.geocodeRoad('M-45', 12, {
      subregion: 'Madrid',
      countryCode: 'ESP'
    });
    console.log('   Raw SDK Response:');
    console.log(JSON.stringify(roadResults, null, 2));
    console.log(`\n   Found ${roadResults.length} results`);
    if (roadResults[0]) {
      const r = roadResults[0];
      console.log(`   Location: ${r.name}`);
      console.log(`   Type: ${r.type}`);
      console.log(`   Geometry level: ${r.level}`);
      console.log(`   Municipality: ${r.municipality} (ID: ${r.municipalityCode})`);
      console.log(`   Coordinates: ${r.coord.lat}, ${r.coord.lng}\n`);
    }

    // Example 6: Ambiguous Road Milestone (Multiple Candidates)
    console.log('6. ROAD MILESTONE - AMBIGUOUS (MULTIPLE CANDIDATES)');
    console.log('   Example from docs: A-231, KM 13\n');
    const ambigResults = await geocoding.geocodeRoad('A-231', 13, {
      countryCode: 'ESP'
    });
    console.log('   Raw SDK Response:');
    console.log(JSON.stringify(ambigResults, null, 2));
    console.log(`\n   Found ${ambigResults.length} candidates:\n`);
    ambigResults.forEach((r, i) => {
      console.log(`   Candidate ${i + 1}:`);
      console.log(`     Municipality: ${r.municipality} (${r.municipalityCode})`);
      console.log(`     Subregion: ${r.subregion} (${r.subregionCode})`);
      console.log(`     Region: ${r.region}`);
      console.log(`     Coordinates: ${r.coord.lat}, ${r.coord.lng}\n`);
    });

    // Example 7: Cities by Postal Code
    console.log('7. LIST CITIES BY POSTAL CODE');
    console.log('   Example from docs: Postal code 40160\n');
    const cities = await geocoding.geocodeCitiesByPostalCode('40160', 'ESP');
    console.log('   Raw SDK Response:');
    console.log(JSON.stringify(cities, null, 2));
    console.log(`\n   Found ${cities.length} cities:\n`);
    cities.forEach((city) => {
      console.log(`   - ${city.name}`);
      console.log(`     Municipality: ${city.municipality} (${city.municipalityCode})`);
      console.log(`     Subregion: ${city.subregion} (${city.subregionCode})`);
      console.log(`     Region: ${city.region} (${city.regionCode})`);
      console.log(`     Coordinates: ${city.coord.lat}, ${city.coord.lng}\n`);
    });

    // Example 8: Advanced Search with Region/Subregion
    console.log('8. ADVANCED SEARCH WITH ADMINISTRATIVE LEVELS');
    console.log('   Searching: Sabadell, Cataluña, Barcelona\n');
    const advResults = await geocoding.geocode({
      locality: 'Sabadell',
      region: 'Cataluña',
      subregion: 'Barcelona',
      countryCode: 'ESP'
    });
    console.log('   Raw SDK Response:');
    console.log(JSON.stringify(advResults, null, 2));
    console.log(`\n   Found ${advResults.length} results`);
    if (advResults[0]) {
      const r = advResults[0];
      console.log(`   Location: ${r.name}`);
      console.log(`   Municipality: ${r.municipality} (${r.municipalityCode})`);
      console.log(`   Subregion: ${r.subregion} (${r.subregionCode})`);
      console.log(`   Region: ${r.region} (${r.regionCode})`);
      console.log(`   Country: ${r.country} (ID: ${r.countryCode})\n`);
    }

    console.log('=== All examples completed successfully ===');

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runGeocodingExamples();
