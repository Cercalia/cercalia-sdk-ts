import { setConfig, config, GeofencingService } from '../../../src/index.js';

/**
 * Geofencing Service Examples
 * 
 * Demonstrates point-in-polygon geofencing using the Cercalia InsideGeoms API.
 * Use cases: delivery zone validation, fleet monitoring, service area verification.
 */

// Setup configuration
setConfig({
  cercalia: {
    apiKey: process.env.CERCALIA_API_KEY || 'YOUR_API_KEY',
    baseUrl: 'https://lb.cercalia.com/services/v2/json'
  },
  debug: true
});

async function runExamples() {
  console.log('=== Cercalia SDK - Geofencing Examples ===\n');

  const service = new GeofencingService(config.cercalia);

  try {
    // Example 1: Check points inside a circular zone
    console.log('--- Example 1: Check Points Inside Circular Zone ---');
    console.log('Use Case: Delivery zone validation\n');
    
    const warehouseLocation = { lat: 41.3874, lng: 2.1686 }; // Plaça Catalunya
    const zone = service.createCircle('warehouse-zone', warehouseLocation, 1000); // 1km radius
    
    const deliveryPoints = [
      { id: 'delivery-1', coord: { lat: 41.3850, lng: 2.1700 } }, // Inside
      { id: 'delivery-2', coord: { lat: 41.3900, lng: 2.1650 } }, // Inside
      { id: 'delivery-3', coord: { lat: 41.4036, lng: 2.1744 } }, // Outside (Sagrada Família)
    ];
    
    const result1 = await service.check([zone], deliveryPoints);
    console.log(JSON.stringify(result1, null, 2));

    // Example 2: Check points inside a polygon zone
    console.log('\n--- Example 2: Check Points Inside Polygon Zone ---');
    console.log('Use Case: Service area verification\n');
    
    const serviceArea = {
      id: 'eixample-zone',
      wkt: 'POLYGON((2.15 41.38, 2.18 41.38, 2.18 41.41, 2.15 41.41, 2.15 41.38))'
    };
    
    const customers = [
      { id: 'customer-1', coord: { lat: 41.4036, lng: 2.1744 } }, // Sagrada Família - Inside
      { id: 'customer-2', coord: { lat: 41.3809, lng: 2.1228 } }, // Camp Nou - Outside
      { id: 'customer-3', coord: { lat: 41.3900, lng: 2.1650 } }, // Inside
    ];
    
    const result2 = await service.check([serviceArea], customers);
    console.log(JSON.stringify(result2, null, 2));

    // Example 3: Multiple zones and points
    console.log('\n--- Example 3: Multiple Zones and Points ---');
    console.log('Use Case: Fleet monitoring - which vehicles are in which zones\n');
    
    const zones = [
      service.createCircle('zone-center', { lat: 41.3874, lng: 2.1686 }, 500), // Downtown
      service.createCircle('zone-north', { lat: 41.4036, lng: 2.1744 }, 300),  // Sagrada Família
      {
        id: 'zone-polygon',
        wkt: 'POLYGON((2.15 41.38, 2.18 41.38, 2.18 41.41, 2.15 41.41, 2.15 41.38))'
      }
    ];
    
    const vehicles = [
      { id: 'vehicle-1', coord: { lat: 41.3874, lng: 2.1686 } }, // Center
      { id: 'vehicle-2', coord: { lat: 41.4036, lng: 2.1744 } }, // Sagrada Família
      { id: 'vehicle-3', coord: { lat: 41.3809, lng: 2.1228 } }, // Camp Nou (outside all)
      { id: 'vehicle-4', coord: { lat: 41.3900, lng: 2.1650 } }, // Inside polygon
    ];
    
    const result3 = await service.check(zones, vehicles);
    console.log(JSON.stringify(result3, null, 2));

    // Example 4: Check single point
    console.log('\n--- Example 4: Check if Single Point is Inside Any Zone ---');
    console.log('Use Case: Quick zone lookup\n');
    
    const checkPoint = { lat: 41.3874, lng: 2.1686 }; // Plaça Catalunya
    const allZones = [
      service.createCircle('downtown', { lat: 41.3874, lng: 2.1686 }, 1000),
      service.createCircle('sagrada-familia', { lat: 41.4036, lng: 2.1744 }, 500),
      {
        id: 'eixample-polygon',
        wkt: 'POLYGON((2.15 41.38, 2.18 41.38, 2.18 41.41, 2.15 41.41, 2.15 41.38))'
      }
    ];
    
    const matchingZones = await service.checkPoint(allZones, checkPoint);
    console.log('Point:', checkPoint);
    console.log('Matching zones:', matchingZones);

    // Example 5: Is inside circle (convenience method)
    console.log('\n--- Example 5: Is Point Inside Circle (Convenience) ---');
    console.log('Use Case: Proximity check\n');
    
    const warehouse = { lat: 41.3874, lng: 2.1686 };
    const delivery = { lat: 41.3880, lng: 2.1690 };
    
    const isNearWarehouse = await service.isInsideCircle(
      warehouse,
      500, // 500m radius
      delivery
    );
    
    console.log('Warehouse:', warehouse);
    console.log('Delivery:', delivery);
    console.log('Is within 500m radius:', isNearWarehouse);

    // Example 6: Filter points in shape
    console.log('\n--- Example 6: Filter Points to Only Those Inside Zone ---');
    console.log('Use Case: Customer filtering for delivery eligibility\n');
    
    const deliveryZone = service.createCircle(
      'delivery-zone',
      { lat: 41.3874, lng: 2.1686 },
      2000 // 2km radius
    );
    
    const allCustomers = [
      { id: 'customer-1', coord: { lat: 41.3874, lng: 2.1686 } }, // Downtown - Inside
      { id: 'customer-2', coord: { lat: 41.3880, lng: 2.1690 } }, // Nearby - Inside
      { id: 'customer-3', coord: { lat: 41.4036, lng: 2.1744 } }, // Sagrada Família - Inside
      { id: 'customer-4', coord: { lat: 42.0, lng: 3.0 } },        // Far away - Outside
      { id: 'customer-5', coord: { lat: 41.3809, lng: 2.1228 } }, // Camp Nou - Outside
    ];
    
    const eligibleCustomers = await service.filterPointsInShape(
      deliveryZone,
      allCustomers
    );
    
    console.log(`Total customers: ${allCustomers.length}`);
    console.log(`Eligible customers: ${eligibleCustomers.length}`);
    console.log(JSON.stringify(eligibleCustomers, null, 2));

    // Example 7: Create and check rectangle geofence
    console.log('\n--- Example 7: Rectangle Geofence ---');
    console.log('Use Case: Rectangular service area\n');
    
    const rect = service.createRectangle(
      'service-area',
      { lat: 41.37, lng: 2.15 }, // Southwest corner
      { lat: 41.40, lng: 2.19 }  // Northeast corner
    );
    
    const testPoints = [
      { id: 'point-1', coord: { lat: 41.3874, lng: 2.1686 } }, // Inside (Plaça Catalunya)
      { id: 'point-2', coord: { lat: 41.4036, lng: 2.1744 } }, // Outside (too north)
      { id: 'point-3', coord: { lat: 41.3800, lng: 2.1700 } }, // Inside
    ];
    
    const result7 = await service.check([rect], testPoints);
    console.log('Rectangle WKT:', rect.wkt);
    console.log(JSON.stringify(result7, null, 2));

    console.log('\n=== All Examples Completed Successfully ===');

  } catch (error) {
    console.error('Example failed:', error);
    process.exit(1);
  }
}

runExamples();
