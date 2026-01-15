import { setConfig, config, IsochroneService } from '../../../src/index.js';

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

async function runIsochroneExamples() {
  console.log('=== Cercalia SDK - Isochrone Examples ===\n');

  const isochrone = new IsochroneService(config.cercalia);

  try {
    // Example 1: Time-based Isochrone
    console.log('1. TIME-BASED ISOCHRONE');
    console.log('   Example from docs: 2 minutes from Barcelona center\n');
    const timeResult = await isochrone.calculate(
      { lat: 41.9723144, lng: 2.8260807 },
      { value: 2, weight: 'time', method: 'concavehull' }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(timeResult, null, 2));
    console.log(`\n   WKT polygon length: ${timeResult.wkt.length} characters`);
    console.log(`   Center: ${timeResult.center.lat}, ${timeResult.center.lng}`);
    console.log(`   Value: ${timeResult.value} minutes`);
    console.log(`   Weight: ${timeResult.weight}`);
    console.log(`   Level (API raw value): ${timeResult.level} ms\n`);

    // Example 2: Distance-based Isochrone
    console.log('2. DISTANCE-BASED ISOCHRONE');
    console.log('   1000 meters radius from center point\n');
    const distResult = await isochrone.calculate(
      { lat: 41.9723144, lng: 2.8260807 },
      { value: 1000, weight: 'distance', method: 'concavehull' }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(distResult, null, 2));
    console.log(`\n   WKT polygon length: ${distResult.wkt.length} characters`);
    console.log(`   Value: ${distResult.value} meters`);
    console.log(`   Weight: ${distResult.weight}`);
    console.log(`   Level (API raw value): ${distResult.level} m\n`);

    // Example 3: Multiple Isochrones (concentric)
    console.log('3. MULTIPLE ISOCHRONES (CONCENTRIC)');
    console.log('   Example from docs: 2, 5, and 10 minute isochrones\n');
    const multiResults = await isochrone.calculateMultiple(
      { lat: 41.9723144, lng: 2.8260807 },
      [2, 5, 10],
      { weight: 'time', method: 'concavehull' }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(multiResults, null, 2));
    console.log(`\n   Calculated ${multiResults.length} isochrone levels:\n`);
    multiResults.forEach((result, i) => {
      console.log(`   Level ${i + 1}:`);
      console.log(`     Value: ${result.value} minutes`);
      console.log(`     API Level: ${result.level} ms`);
      console.log(`     WKT length: ${result.wkt.length} characters\n`);
    });

    // Example 4: Simplified Isochrone (convexhull)
    console.log('4. SIMPLIFIED ISOCHRONE (CONVEXHULL METHOD)');
    console.log('   Faster calculation with simpler polygon shape\n');
    const convexResult = await isochrone.calculate(
      { lat: 41.9723144, lng: 2.8260807 },
      { value: 10, weight: 'time', method: 'convexhull' }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(convexResult, null, 2));
    console.log(`\n   Method: convexhull (simplified shape)`);
    console.log(`   WKT polygon length: ${convexResult.wkt.length} characters`);
    console.log(`   Compare with concavehull for accuracy vs performance trade-off\n`);

    console.log('=== All examples completed successfully ===');

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runIsochroneExamples();
