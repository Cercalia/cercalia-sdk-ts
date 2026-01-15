import { setConfig, config, SnapToRoadService } from '../../../src/index.js';
import type { SnapToRoadPoint } from '../../../src/types.js';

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

async function runSnapToRoadExamples() {
  console.log('=== Cercalia SDK - Snap to Road Example ===\n');
  console.log('Based on official documentation example:');
  console.log('https://docs.cercalia.com/docs/cercalia-webservices/snap-to-road/\n');

  const snapToRoad = new SnapToRoadService(config.cercalia);

  try {
    // OFFICIAL DOCUMENTATION EXAMPLE
    // Request URL from docs:
    // https://lb.cercalia.com/services/v2/json?cmd=geomtrack&mode=regular&
    // TRACK=[2.825850,41.969279@0,45@@70@@@A],[2.822355,41.965995@0,45@@10@@@A],[2.828963,41.968589@0,45@@10@@@B],[2.828278,41.965013@0,45@@10@@@B]&
    // SPEEDING=true&SPEEDTOLERANCE=10&SRS=EPSG:4326&key=YOUR_API_KEY
    
    console.log('Track Format: [lng,lat@compass,angle@@speed@@@attribute]');
    console.log('Example: [2.825850,41.969279@0,45@@70@@@A]\n');
    
    // Exact GPS track from documentation
    const track: SnapToRoadPoint[] = [
      { coord: { lng: 2.825850, lat: 41.969279 }, compass: 0, angle: 45, speed: 70, attribute: 'A' },
      { coord: { lng: 2.822355, lat: 41.965995 }, compass: 0, angle: 45, speed: 10, attribute: 'A' },
      { coord: { lng: 2.828963, lat: 41.968589 }, compass: 0, angle: 45, speed: 10, attribute: 'B' },
      { coord: { lng: 2.828278, lat: 41.965013 }, compass: 0, angle: 45, speed: 10, attribute: 'B' }
    ];

    // Options from documentation
    const options = {
      speeding: true,
      speedTolerance: 10
    };

    console.log('Parameters:');
    console.log('  - 4 GPS points with speed and direction data');
    console.log('  - speeding: true (detect speed violations)');
    console.log('  - speedTolerance: 10 km/h');
    console.log('  - Segments grouped by attribute (A, B)\n');

    console.log('Making request to Cercalia API...\n');
    const result = await snapToRoad.match(track, options);

    console.log('Result Summary:');
    console.log(`  Total Distance: ${result.totalDistance.toFixed(2)} km`);
    console.log(`  Total Segments: ${result.segments.length}\n`);
    
    console.log('Segments Detail:');
    result.segments.forEach((seg, idx) => {
      console.log(`  Segment ${idx + 1}:`);
      console.log(`    Attribute: ${seg.attribute || 'N/A'}`);
      console.log(`    Distance: ${seg.distance.toFixed(2)} km`);
      console.log(`    Speeding: ${seg.speeding}`);
      if (seg.speedingLevel !== undefined) {
        console.log(`    Speeding Level: ${seg.speedingLevel}`);
      }
      console.log(`    WKT (first 80 chars): ${seg.wkt.substring(0, 80)}...`);
      console.log('');
    });

    console.log('\n=== Example completed successfully ===');

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runSnapToRoadExamples();
