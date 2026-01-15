import { describe, it, expect } from 'vitest';
import { GeocodingService } from '../src/services/geocoding.service.js';

describe('GeocodingService Integration Tests', () => {
  const config = {
    apiKey: process.env.CERCALIA_API_KEY || 'YOUR_API_KEY',
    baseUrl: 'https://lb.cercalia.com/services/v2/json'
  };

  const service = new GeocodingService(config);

  it('should geocode a real address (Provença 589, Barcelona)', async () => {
    const results = await service.geocode({ street: 'provença 589', locality: 'barcelona', countryCode: 'ESP' });

    expect(results.length).toBeGreaterThan(0);
    const bestMatch = results[0];
    
    // We expect Barcelona, but let's be more flexible with exact names if API returns variations
    expect(bestMatch.municipality).toMatch(/Barcelona/i);
    expect(bestMatch.locality).toMatch(/Barcelona/i);
    expect(bestMatch.localityCode).toBeDefined();
    expect(bestMatch.municipalityCode).toBeDefined();
    expect(bestMatch.countryCode).toBe('ESP');
    expect(bestMatch.label).toBeDefined();
    expect(bestMatch.coord.lat).toBeCloseTo(41.41, 1);
    expect(bestMatch.coord.lng).toBeCloseTo(2.18, 1);
  });

  it('should handle city only search', async () => {
    const results = await service.geocode({ locality: 'Girona', countryCode: 'ESP' });
    expect(results.length).toBeGreaterThan(0);
    const bestMatch = results[0];
    expect(bestMatch.municipality).toMatch(/Girona/i);
    expect(bestMatch.level).toBeDefined();
  });

  it('should handle postal code search', async () => {
    const results = await service.geocode({ postalCode: '08025', countryCode: 'ESP' });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].postalCode).toBe('08025');
  });

  it('should handle search by locality', async () => {
    const results = await service.geocode({ locality: 'Madrid' });
    expect(results.length).toBeGreaterThan(0);
    // The API returns multiple Madrids, but the one in Comunidad de Madrid should be in the results
    const madridCity = results.find(r => r.region && r.region.match(/Comunidad de Madrid/i));
    expect(madridCity).toBeDefined();
    expect(madridCity?.municipality).toMatch(/Madrid/i);
  });

  it('should geocode a road milestone (M-45 KM 12)', async () => {
    const results = await service.geocodeRoad('M-45', 12, { countryCode: 'ESP' });

    expect(results.length).toBeGreaterThan(0);
    const bestMatch = results[0];
    
    expect(bestMatch.type).toBe('milestone');
    expect(bestMatch.subregionCode).toBeDefined();
    expect(bestMatch.regionCode).toBeDefined();
    expect(bestMatch.level).toMatch(/pk|rd/); // Cercalia can return pk or rd for milestones
    // Coordinates for M-45 KM 12 from documentation are around 40.33, -3.66
    expect(bestMatch.coord.lat).toBeCloseTo(40.33, 1);
    expect(bestMatch.coord.lng).toBeCloseTo(-3.66, 1);
  });

  it('should return empty list for non-existent address', async () => {
    const results = await service.geocode({ locality: 'ESTOESUNADIRECCIONINEXISTENTE 123456789' });
    expect(results).toEqual([]);
  });

  it('should handle multiple candidates for ambiguous address', async () => {
    // Using ctn with a city name that has multiple matches
    const results = await service.geocode({ locality: 'Madrid', countryCode: 'ESP' });
    expect(results.length).toBeGreaterThan(0);
    // Should return at least the main Madrid
    const madridCity = results.find(r => r.region && r.region.match(/Comunidad de Madrid/i));
    expect(madridCity).toBeDefined();
  });

  it('should geocode with region and subregion (Sabadell, Cataluña, Barcelona)', async () => {
    const results = await service.geocode({ 
      locality: 'Sabadell', 
      region: 'Cataluña', 
      subregion: 'Barcelona',
      countryCode: 'ESP' 
    });

    expect(results.length).toBeGreaterThan(0);
    const bestMatch = results[0];
    expect(bestMatch.municipality).toBe('Sabadell');
    // The API might return "Catalunya" or "Cataluña"
    expect(bestMatch.region).toMatch(/Catalu(ñ|ny)a/);
  });

  describe('Documentation Examples', () => {
    it('should geocode diagonal 22, barcelona (structured search example)', async () => {
      const results = await service.geocode({ 
        street: 'diagonal 22', 
        locality: 'barcelona', 
        countryCode: 'esp' 
      });

      expect(results.length).toBeGreaterThan(0);
      const bestMatch = results[0];
      expect(bestMatch.name).toMatch(/Diagonal/i);
      expect(bestMatch.locality).toBe('Barcelona');
    });

    it('should geocode road milestone M-45 KM 12 (road milestone example)', async () => {
      const results = await service.geocodeRoad('M-45', 12, { 
        subregion: 'Madrid', 
        countryCode: 'ESP' 
      });

      expect(results.length).toBeGreaterThan(0);
      const bestMatch = results[0];
      expect(bestMatch.type).toBe('milestone');
      expect(bestMatch.name).toMatch(/M-45/);
      expect(bestMatch.coord.lat).toBeCloseTo(40.33, 1);
      expect(bestMatch.coord.lng).toBeCloseTo(-3.66, 1);
    });

    it('should geocode A-231 KM 13 (ambiguous road example)', async () => {
      const results = await service.geocodeRoad('A-231', 13, { countryCode: 'ESP' });
      
      expect(results.length).toBeGreaterThan(1);
      // Example shows 2 candidates: La Fresneda and Villanueva de las Manzanas
      const fresneda = results.find(r => r.municipality === 'La Fresneda');
      const villanueva = results.find(r => r.municipality === 'Villanueva de las Manzanas');
      
      expect(fresneda).toBeDefined();
      expect(villanueva).toBeDefined();
    });

    it('should get cities by postal code 40160 (Torrecaballeros example)', async () => {
      const cities = await service.geocodeCitiesByPostalCode('40160', 'ESP');
      
      expect(cities.length).toBeGreaterThan(0);
      // According to documentation, should return Torrecaballeros and Cabanillas del Monte
      const torrecaballeros = cities.find(c => c.name === 'Torrecaballeros');
      const cabanillas = cities.find(c => c.name === 'Cabanillas del Monte');
      
      expect(torrecaballeros).toBeDefined();
      expect(torrecaballeros?.municipalityCode).toBeDefined();
      expect(torrecaballeros?.subregion).toBe('Segovia');
      expect(torrecaballeros?.subregionCode).toBeDefined();
      expect(torrecaballeros?.region).toBe('Castilla y León');
      expect(torrecaballeros?.regionCode).toBeDefined();
      expect(torrecaballeros?.countryCode).toBe('ESP');
      
      expect(cabanillas).toBeDefined();
    });
  });
});
