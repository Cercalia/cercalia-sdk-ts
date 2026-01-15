import { setConfig, config, GeomentService } from '../../../src/index.js';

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

async function runGeomentExamples() {
  console.log('=== Cercalia SDK - Geoment (Geographic Element Geometry) Examples ===\n');

  const geoment = new GeomentService(config.cercalia);

  try {
    // Example 1: Municipality Geometry (Madrid)
    console.log('1. MUNICIPALITY GEOMETRY DOWNLOAD');
    console.log('   Example from docs: Madrid municipality (ESP280796)\n');
    const madridGeom = await geoment.getMunicipalityGeometry({
      munc: 'ESP280796',
      tolerance: 0
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(madridGeom, null, 2));
    console.log(`\n   Code: ${madridGeom.code}`);
    console.log(`   Name: ${madridGeom.name}`);
    console.log(`   Type: ${madridGeom.type}`);
    console.log(`   Geometry Level: ${madridGeom.level}`);
    console.log(`   WKT length: ${madridGeom.wkt.length} characters\n`);

    // Example 2: Foreign Municipality (London Westminster)
    console.log('2. FOREIGN MUNICIPALITY GEOMETRY');
    console.log('   Example from docs: London Westminster (GBRE02AP)\n');
    const londonGeom = await geoment.getMunicipalityGeometry({
      munc: 'GBRE02AP',
      tolerance: 0
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(londonGeom, null, 2));
    console.log(`\n   Code: ${londonGeom.code}`);
    console.log(`   Name: ${londonGeom.name}`);
    console.log(`   WKT preview: ${londonGeom.wkt.substring(0, 100)}...\n`);

    // Example 3: Region Geometry (Madrid Region)
    console.log('3. REGION GEOMETRY DOWNLOAD');
    console.log('   Example from docs: Madrid region (ESP28)\n');
    const regionGeom = await geoment.getMunicipalityGeometry({
      subregc: 'ESP28',
      tolerance: 0
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(regionGeom, null, 2));
    console.log(`\n   Code: ${regionGeom.code}`);
    console.log(`   Name: ${regionGeom.name}`);
    console.log(`   Type: ${regionGeom.type}`);
    console.log(`   WKT length: ${regionGeom.wkt.length} characters\n`);

    // Example 4: Postal Code Geometry (USA)
    console.log('4. POSTAL CODE GEOMETRY DOWNLOAD');
    console.log('   Example from docs: Postal code 06405 (USA)\n');
    const postalCodeGeom = await geoment.getPostalCodeGeometry({
      pcode: '06405',
      ctryc: 'USA',
      tolerance: 0
    });
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(postalCodeGeom, null, 2));
    console.log(`\n   Code: ${postalCodeGeom.code}`);
    console.log(`   Name: ${postalCodeGeom.name}`);
    console.log(`   Type: ${postalCodeGeom.type}`);
    console.log(`   Geometry Level: ${postalCodeGeom.level}`);
    console.log(`   WKT preview: ${postalCodeGeom.wkt.substring(0, 100)}...\n`);

    // Example 5: Simplified Geometry (higher tolerance)
    console.log('5. SIMPLIFIED GEOMETRY (with tolerance)');
    console.log('   Comparing original vs. simplified municipality geometry\n');
    
    const zaragozaOriginal = await geoment.getMunicipalityGeometry({
      munc: 'ESP502973',
      tolerance: 0
    });
    
    const zaragozaSimplified = await geoment.getMunicipalityGeometry({
      munc: 'ESP502973',
      tolerance: 100 // 100 meters simplification
    });
    
    console.log('   Original geometry:');
    console.log(`     WKT length: ${zaragozaOriginal.wkt.length} characters`);
    console.log('   Simplified geometry (100m tolerance):');
    console.log(`     WKT length: ${zaragozaSimplified.wkt.length} characters`);
    console.log(`     Reduction: ${((1 - zaragozaSimplified.wkt.length / zaragozaOriginal.wkt.length) * 100).toFixed(1)}%\n`);

    console.log('=== All examples completed successfully ===');
    console.log('\nNote: WKT (Well-Known Text) geometries can be used with spatial libraries');
    console.log('like Turf.js, GEOS, PostGIS, or displayed on maps with Leaflet/Mapbox.');
    console.log('\nSupported geographic elements:');
    console.log('  - Municipalities (munc parameter)');
    console.log('  - Regions/Subregions (subregc parameter)');
    console.log('  - Postal Codes (pcode + ctryc parameters)');
    console.log('  - POIs (poic parameter - if available)');

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runGeomentExamples();
