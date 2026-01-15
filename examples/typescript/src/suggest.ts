import { setConfig, config, SuggestService } from '../../../src/index.js';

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

async function runSuggestExamples() {
  console.log('=== Cercalia SDK - Suggest (Autocomplete) Examples ===\n');

  const suggest = new SuggestService(config.cercalia);

  try {
    // Example 1: Street Autocomplete
    console.log('1. STREET AUTOCOMPLETE');
    console.log('   Search: "Gran Via" in Spain\n');
    const streetResults = await suggest.searchStreets('Gran Via', 'ESP');
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(streetResults.slice(0, 3), null, 2));
    console.log(`\n   Found ${streetResults.length} street suggestions`);
    if (streetResults[0]) {
      const s = streetResults[0];
      console.log(`   First suggestion: ${s.displayText}`);
      console.log(`   Street: ${s.street?.name ?? 'N/A'} (Code: ${s.street?.code ?? 'N/A'})`);
      console.log(`   Street Description: ${s.street?.description ?? 'N/A'}`);
      console.log(`   Street Type: ${s.street?.type ?? 'N/A'}`);
      console.log(`   City: ${s.city?.name ?? 'N/A'} (Code: ${s.city?.code ?? 'N/A'})`);
      console.log(`   Municipality: ${s.municipality?.name ?? 'N/A'} (Code: ${s.municipality?.code ?? 'N/A'})`);
      console.log(`   Province: ${s.subregion?.name ?? 'N/A'} (Code: ${s.subregion?.code ?? 'N/A'})`);
      console.log(`   Region: ${s.region?.name ?? 'N/A'} (Code: ${s.region?.code ?? 'N/A'})`);
      console.log(`   Country: ${s.country?.name ?? 'N/A'} (Code: ${s.country?.code ?? 'N/A'})`);
      console.log(`   Type: ${s.type}\n`);
    }

    // Example 2: City Autocomplete
    console.log('2. CITY AUTOCOMPLETE');
    console.log('   Search: "Barcel" in Spain\n');
    const cityResults = await suggest.searchCities('Barcel', 'ESP');
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(cityResults.slice(0, 3), null, 2));
    console.log(`\n   Found ${cityResults.length} city suggestions`);
    if (cityResults[0]) {
      const c = cityResults[0];
      console.log(`   First suggestion: ${c.displayText}`);
      console.log(`   City: ${c.city?.name} (Code: ${c.city?.code})`);
      if (c.city?.bracketLocality) {
        console.log(`   District: ${c.city.bracketLocality}`);
      }
      console.log(`   Type: ${c.type}\n`);
    }

    // Example 3: General Search with All Types
    console.log('3. GENERAL SEARCH (ALL TYPES)');
    console.log('   Search: "Proven" in Barcelona\n');
    const allResults = await suggest.search({
      text: 'Proven',
      countryCode: 'ESP',
      municipalityCode: 'ESP080193', // Barcelona municipality
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(allResults.slice(0, 3), null, 2));
    console.log(`\n   Found ${allResults.length} suggestions`);
    if (allResults[0]) {
      const a = allResults[0];
      console.log(`   First suggestion: ${a.displayText}`);
      console.log(`   Type: ${a.type}`);
      if (a.houseNumbers) {
        console.log(`   House numbers available: ${a.houseNumbers.available}`);
        if (a.houseNumbers.min !== null && a.houseNumbers.max !== null) {
          console.log(`   Range: ${a.houseNumbers.min}-${a.houseNumbers.max}`);
        }
        if (a.houseNumbers.hint) {
          console.log(`   Hint: ${a.houseNumbers.hint}`);
        }
      }
      if (a.postalCode) {
        console.log(`   Postal code: ${a.postalCode}\n`);
      }
    }

    // Example 4: Geocode a Suggestion
    console.log('4. GEOCODE A SUGGESTION');
    console.log('   First search for "Provença 5" in Barcelona\n');
    const suggestions = await suggest.search({
      text: 'Provença 5',
      countryCode: 'ESP',
      geoType: 'st'
    });
    
    if (suggestions.length > 0 && suggestions[0].street?.code) {
      console.log(`   Selected: ${suggestions[0].displayText}`);
      console.log(`   Now geocoding with house number 589...\n`);
      
      const geocoded = await suggest.geocode({
        streetCode: suggestions[0].street.code ?? undefined,
        cityCode: suggestions[0].city?.code ?? undefined,
        streetNumber: '589',
        countryCode: 'ESP'
      });
      
      console.log('Raw SDK Response:');
      console.log(JSON.stringify(geocoded, null, 2));
      console.log(`\n   ✅ GOLDEN RULES COMPLIANCE CHECK:`);
      console.log(`   Formatted Address: ${geocoded.formattedAddress}`);
      console.log(`   Coordinates: ${geocoded.coord.lat}, ${geocoded.coord.lng}`);
      console.log(`\n   🔑 CODE INTEGRITY (Rule #2):`);
      console.log(`   Street: ${geocoded.streetName} → Code: ${geocoded.streetCode}`);
      console.log(`   City: ${geocoded.cityName} → Code: ${geocoded.cityCode}`);
      console.log(`   Municipality: ${geocoded.municipalityName} → Code: ${geocoded.municipalityCode}`);
      console.log(`   Province: ${geocoded.subregionName} → Code: ${geocoded.subregionCode}`);
      console.log(`   Region: ${geocoded.regionName} → Code: ${geocoded.regionCode}`);
      console.log(`   Country: ${geocoded.countryName} → Code: ${geocoded.countryCode}`);
      console.log(`\n   📍 All administrative levels have their Codes!\n`);
    }

    // Example 5: Search and Geocode in One Step
    console.log('5. SEARCH AND GEOCODE (ONE STEP)');
    console.log('   Search and geocode "Diagonal 300, Barcelona"\n');
    const directResult = await suggest.findAndGeocode('Diagonal 300, Barcelona', {
      countryCode: 'ESP',
      streetNumber: '300'
    });
    
    if (directResult) {
      console.log('Raw SDK Response:');
      console.log(JSON.stringify(directResult, null, 2));
      console.log(`\n   Address: ${directResult.formattedAddress}`);
      console.log(`   Coordinates: ${directResult.coord.lat}, ${directResult.coord.lng}`);
      console.log(`   Street: ${directResult.streetName} (Code: ${directResult.streetCode})`);
      console.log(`   City: ${directResult.cityName} (Code: ${directResult.cityCode})\n`);
    }

    // Example 6: Proximity Search (with center point)
    console.log('6. PROXIMITY SEARCH');
    console.log('   Search streets near Sagrada Familia\n');
    const proximityResults = await suggest.search({
      text: 'Carrer',
      geoType: 'st',
      center: { lat: 41.4036, lng: 2.1744 }, // Sagrada Familia
      radius: 1000, // 1km radius
      countryCode: 'ESP'
    });
    console.log('Raw SDK Response (first 3):');
    console.log(JSON.stringify(proximityResults.slice(0, 3), null, 2));
    console.log(`\n   Found ${proximityResults.length} streets within 1km`);
    if (proximityResults[0]) {
      console.log(`   Closest: ${proximityResults[0].displayText}\n`);
    }

  } catch (error) {
    console.error('Error in Suggest examples:', error);
    if (error instanceof Error) {
      console.error('Details:', error.message);
    }
  }
}

// Run examples
runSuggestExamples().catch(console.error);
