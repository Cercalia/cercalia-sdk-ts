import { setConfig, config, StaticMapsService } from '../../../src/index.js';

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

async function runStaticMapsExamples() {
  console.log('=== Cercalia SDK - Static Maps Examples ===\n');

  const staticMaps = new StaticMapsService(config.cercalia);

  try {
    // Example 1: City Map
    console.log('1. CITY MAP');
    console.log('   Generate a static map centered on a city\n');
    const cityMap = await staticMaps.generateCityMap(
      'Girona',
      'ESP',
      { width: 350, height: 250 }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(cityMap, null, 2));
    console.log(`\n   Image URL: ${cityMap.imageUrl}`);
    console.log(`   Dimensions: ${cityMap.width}x${cityMap.height}\n`);

    // Example 2: Map with Markers
    console.log('2. MAP WITH MARKERS');
    console.log('   Place multiple markers on the map\n');
    const markersMap = await staticMaps.generateMapWithMarkers(
      [
        { coord: { lat: 41.3851, lng: 2.1734 }, icon: 1 },
        { coord: { lat: 41.4034, lng: 2.1741 }, icon: 2 }
      ],
      { width: 400, height: 300 }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(markersMap, null, 2));
    console.log(`\n   Image URL: ${markersMap.imageUrl}`);
    console.log(`   Number of markers: 2\n`);

    // Example 3: Circle Shape
    console.log('3. CIRCLE SHAPE');
    console.log('   Draw a circle with custom colors\n');
    const circleMap = await staticMaps.generateMapWithCircle(
      { lat: 41.439132726, lng: 2.003108336 },
      2000,
      {
        outlineColor: { r: 255, g: 0, b: 0, a: 128 },
        outlineSize: 2,
        fillColor: { r: 0, g: 255, b: 0, a: 128 }
      },
      { width: 400, height: 300 }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(circleMap, null, 2));
    console.log(`\n   Image URL: ${circleMap.imageUrl}`);
    console.log(`   Circle radius: 2000 meters\n`);

    // Example 4: Rectangle Shape
    console.log('4. RECTANGLE SHAPE');
    console.log('   Draw a rectangle defined by two corners\n');
    const rectangleMap = await staticMaps.generateMapWithRectangle(
      { lat: 41.98, lng: 2.82 },
      { lat: 41.96, lng: 2.84 },
      {
        outlineColor: { r: 255, g: 0, b: 0 },
        outlineSize: 3,
        fillColor: { r: 0, g: 255, b: 0, a: 128 }
      },
      { width: 400, height: 300, cityName: 'Girona' }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(rectangleMap, null, 2));
    console.log(`\n   Image URL: ${rectangleMap.imageUrl}`);
    console.log(`   Rectangle corners: (41.98, 2.82) to (41.96, 2.84)\n`);

    // Example 5: Polyline
    console.log('5. POLYLINE');
    console.log('   Draw a multi-segment line connecting points\n');
    const polylineMap = await staticMaps.generateMapWithPolyline(
      [
        { lat: 41.401902461, lng: 2.142455003 },
        { lat: 41.404628181, lng: 2.155965665 },
        { lat: 41.433339308, lng: 2.179860852 }
      ],
      {
        outlineColor: { r: 255, g: 0, b: 0 },
        outlineSize: 2
      },
      { width: 400, height: 300 }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(polylineMap, null, 2));
    console.log(`\n   Image URL: ${polylineMap.imageUrl}`);
    console.log(`   Number of line segments: 3\n`);

    // Example 6: Map with Label
    console.log('6. MAP WITH LABEL');
    console.log('   Add a text label to the map\n');
    const labelMap = await staticMaps.generateMapWithLabel(
      { lat: 41.3851, lng: 2.1734 },
      'Barcelona',
      {
        outlineColor: { r: 0, g: 0, b: 0 },
        outlineSize: 1,
        fillColor: { r: 255, g: 255, b: 255 }
      },
      { width: 400, height: 300 }
    );
    console.log('Raw SDK Response:');
    console.log(JSON.stringify(labelMap, null, 2));
    console.log(`\n   Image URL: ${labelMap.imageUrl}`);
    console.log(`   Label text: "Barcelona"\n`);

    console.log('=== All examples completed successfully ===');

  } catch (error) {
    console.error('Example failed:', error);
  }
}

runStaticMapsExamples();
