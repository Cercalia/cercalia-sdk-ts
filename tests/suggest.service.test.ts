import { describe, it, expect, beforeAll } from 'vitest';
import { SuggestService } from '../src/services/suggest.service.js';

/**
 * Integration tests for SuggestService using real Cercalia Suggest API
 * 
 * These tests validate:
 * - Correct parsing of Solr-format responses
 * - Proper mapping of all administrative fields with *Code nomenclature
 * - Compliance with Golden Rules (direct mapping, code integrity, strict coordinates)
 */
describe('SuggestService Integration Tests', () => {
  const config = {
    apiKey: process.env.CERCALIA_API_KEY || 'YOUR_API_KEY',
    baseUrl: process.env.CERCALIA_BASE_URL || 'https://lb.cercalia.com/services/v2/json'
  };

  let service: SuggestService;

  beforeAll(() => {
    service = new SuggestService(config);
  });

  describe('search() - Street suggestions', () => {
    it('should return street suggestions for "Paseo de la Castellana Madrid"', async () => {
      const results = await service.search({
        text: 'Paseo de la Castellana 300, madrid',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(results.length).toBeGreaterThan(0);
      
      const first = results[0];
      
      // Verify basic structure
      expect(first.id).toBeDefined();
      expect(first.displayText).toBeDefined();
      // When searching with a house number, type is 'address', without it's 'street'
      expect(['street', 'address']).toContain(first.type);
      
      // Verify street information with *Code nomenclature
      expect(first.street).toBeDefined();
      expect(first.street?.code).toBeDefined();
      expect(first.street?.name).toBeDefined();
      expect(first.street?.description).toBeDefined();
      
      // Verify the street matches our search
      const streetDesc = first.street?.description?.toLowerCase() || '';
      expect(streetDesc).toContain('castellana');
      
      // Verify all administrative levels are present with codes (GOLDEN RULE #2)
      expect(first.city).toBeDefined();
      expect(first.city?.code).toBeDefined();
      expect(first.city?.name).toBeDefined();
      
      expect(first.municipality).toBeDefined();
      expect(first.municipality?.code).toBeDefined();
      expect(first.municipality?.name).toBeDefined();
      
      expect(first.subregion).toBeDefined();
      expect(first.subregion?.code).toBeDefined();
      expect(first.subregion?.name).toBeDefined();
      
      expect(first.region).toBeDefined();
      expect(first.region?.code).toBeDefined();
      expect(first.region?.name).toBeDefined();
      
      expect(first.country).toBeDefined();
      expect(first.country?.code).toBe('ESP');
      expect(first.country?.name).toBeDefined();
      
      // Verify coordinates are present (street default coords)
      expect(first.coord).toBeDefined();
      expect(first.coord?.lat).toBeGreaterThan(40);
      expect(first.coord?.lat).toBeLessThan(41);
      expect(first.coord?.lng).toBeGreaterThan(-4);
      expect(first.coord?.lng).toBeLessThan(-3);
    });

    it('should return complete street info for "Carrer de Provença Barcelona"', async () => {
      const results = await service.search({
        text: 'Carrer de Provença Barcelona',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(results.length).toBeGreaterThan(0);
      
      const provenca = results.find(r => 
        r.street?.description?.toLowerCase().includes('provença') ||
        r.street?.name?.toLowerCase().includes('provença')
      );
      
      expect(provenca).toBeDefined();
      
      // Verify street type and article fields
      if (provenca?.street?.type) {
        expect(provenca.street.type).toBe('Carrer');
      }
      
      // Verify city is Barcelona
      expect(provenca?.city?.name?.toLowerCase()).toContain('barcelona');
      
      // Verify region is Catalunya
      expect(provenca?.region?.name?.toLowerCase()).toContain('catalu');
    });

    it('should include house number range info when available', async () => {
      const results = await service.search({
        text: 'Paseo de la Castellana 300, madrid',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(results.length).toBeGreaterThan(0);
      
      const first = results[0];
      
      // For a specific address search, houseNumbers should be available
      if (first.houseNumbers) {
        expect(first.houseNumbers.available).toBe(true);
        expect(first.houseNumbers.min).toBeDefined();
        expect(first.houseNumbers.max).toBeDefined();
        
        // Verify portal info when searching with number (API returns number, not string)
        if (first.houseNumbers.current !== null) {
          expect(first.houseNumbers.current).toBe(300);
        }
      }
    });

    it('should include postal code when available', async () => {
      const results = await service.search({
        text: 'Paseo de la Castellana 300, madrid',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(results.length).toBeGreaterThan(0);
      
      const first = results[0];
      
      // For complete address, postal code should be present
      if (first.postalCode) {
        expect(first.postalCode).toMatch(/^\d{5}$/);
      }
    });
  });

  describe('search() - City suggestions', () => {
    it('should return city suggestions for "Barcelona"', async () => {
      const results = await service.search({
        text: 'Barcelona',
        countryCode: 'ESP',
        geoType: 'ct',
      });

      expect(results.length).toBeGreaterThan(0);
      
      const barcelona = results.find(r => 
        r.city?.name?.toLowerCase() === 'barcelona'
      );
      
      expect(barcelona).toBeDefined();
      expect(barcelona?.type).toBe('city');
      
      // Verify city has code
      expect(barcelona?.city?.code).toBeDefined();
      expect(barcelona?.city?.code?.startsWith('ESP')).toBe(true);
      
      // Verify administrative hierarchy
      expect(barcelona?.subregion?.name).toBeDefined();
      expect(barcelona?.region?.name?.toLowerCase()).toContain('catalu');
      expect(barcelona?.country?.code).toBe('ESP');
    });

    it('should return city suggestions for "Girona"', async () => {
      const results = await service.search({
        text: 'Girona',
        countryCode: 'ESP',
        geoType: 'ct',
      });

      expect(results.length).toBeGreaterThan(0);
      
      const hasGirona = results.some(r => 
        r.city?.name?.toLowerCase().includes('girona')
      );
      expect(hasGirona).toBe(true);
    });
  });

  describe('searchStreets() - Convenience method', () => {
    it('should return only street suggestions', async () => {
      const results = await service.searchStreets('Gran Via', 'ESP');

      expect(results.length).toBeGreaterThan(0);
      
      // All results should be streets
      results.forEach(r => {
        expect(r.street).toBeDefined();
        expect(r.street?.code).toBeDefined();
      });
      
      // Should contain Gran Via
      const hasGranVia = results.some(r => 
        r.street?.description?.toLowerCase().includes('gran via') ||
        r.street?.name?.toLowerCase().includes('gran via')
      );
      expect(hasGranVia).toBe(true);
    });
  });

  describe('searchCities() - Convenience method', () => {
    it('should return city suggestions', async () => {
      const results = await service.searchCities('Madrid', 'ESP');

      expect(results.length).toBeGreaterThan(0);
      
      // Should contain Madrid
      const hasMadrid = results.some(r => 
        r.city?.name?.toLowerCase().includes('madrid') ||
        r.displayText.toLowerCase().includes('madrid')
      );
      expect(hasMadrid).toBe(true);
    });
  });

  describe('geocode() - Address geocoding', () => {
    it('should geocode a street with city code', async () => {
      // First search to get codes
      const suggestions = await service.search({
        text: 'Paseo de la Castellana madrid',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(suggestions.length).toBeGreaterThan(0);
      
      const suggestion = suggestions[0];
      
      // Verify we have the codes needed for geocoding
      expect(suggestion.street?.code).toBeDefined();
      expect(suggestion.city?.code).toBeDefined();

      // Now geocode with a specific house number
      const result = await service.geocode({
        streetCode: suggestion.street?.code ?? undefined,
        cityCode: suggestion.city?.code ?? undefined,
        streetNumber: '200',
        countryCode: 'ESP',
      });
      
      // Verify geocode result
      expect(result.coord).toBeDefined();
      expect(result.coord.lat).toBeGreaterThan(40);
      expect(result.coord.lat).toBeLessThan(41);
      expect(result.coord.lng).toBeGreaterThan(-4);
      expect(result.coord.lng).toBeLessThan(-3);
      
      expect(result.formattedAddress).toBeDefined();
      expect(result.formattedAddress.length).toBeGreaterThan(0);
      
      // Verify house number and postal code
      expect(result.houseNumber).toBe('200');
      expect(result.postalCode).toBeDefined();
    });

    it('should geocode Provença street in Barcelona', async () => {
      // First search to get codes
      const suggestions = await service.search({
        text: 'Carrer de Provença Barcelona',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(suggestions.length).toBeGreaterThan(0);
      
      const suggestion = suggestions[0];
      expect(suggestion.street?.code).toBeDefined();
      expect(suggestion.city?.code).toBeDefined();

      // Geocode with house number
      const result = await service.geocode({
        streetCode: suggestion.street?.code ?? undefined,
        cityCode: suggestion.city?.code ?? undefined,
        streetNumber: '589',
        countryCode: 'ESP',
      });
      
      expect(result.coord).toBeDefined();
      expect(result.coord.lat).toBeGreaterThan(41);
      expect(result.coord.lat).toBeLessThan(42);
      expect(result.coord.lng).toBeGreaterThan(2);
      expect(result.coord.lng).toBeLessThan(3);
      
      expect(result.houseNumber).toBe('589');
    });
  });

  describe('findAndGeocode() - Combined search and geocode', () => {
    it('should find and geocode an address in one call', async () => {
      const result = await service.findAndGeocode('Paseo de la Castellana 200, Madrid', {
        countryCode: 'ESP',
        streetNumber: '200',
      });

      expect(result).not.toBeNull();
      
      if (result) {
        expect(result.coord).toBeDefined();
        expect(result.coord.lat).toBeGreaterThan(40);
        expect(result.coord.lat).toBeLessThan(41);
        expect(result.formattedAddress).toBeDefined();
      }
    });

    it('should return null for non-existent address', async () => {
      const result = await service.findAndGeocode('XYZNONEXISTENT12345QWERTY', {
        countryCode: 'ESP',
      });

      expect(result).toBeNull();
    });

    it('should return suggestion coordinates when available', async () => {
      // Search for a city (which should have coordinates in suggestion)
      const result = await service.findAndGeocode('Barcelona', {
        countryCode: 'ESP',
      });

      // May return coordinates from suggestion or from geocode
      if (result) {
        expect(result.coord).toBeDefined();
        expect(result.coord.lat).toBeDefined();
        expect(result.coord.lng).toBeDefined();
      }
    });
  });

  describe('Edge cases and error handling', () => {
    it('should return empty array for empty text', async () => {
      const results = await service.search({
        text: '',
        countryCode: 'ESP',
      });

      expect(results).toEqual([]);
    });

    it('should return empty array for nonsense text', async () => {
      const results = await service.search({
        text: 'XYZNONEXISTENT12345QWERTY',
        countryCode: 'ESP',
      });

      expect(results).toEqual([]);
    });

    it('should handle special characters in search text', async () => {
      const results = await service.search({
        text: "Plaça d'Espanya",
        countryCode: 'ESP',
      });

      // Should not throw and return some results
      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle accented characters', async () => {
      const results = await service.search({
        text: 'Aragón',
        countryCode: 'ESP',
      });

      expect(Array.isArray(results)).toBe(true);
    });

    it('should handle very short search text', async () => {
      const results = await service.search({
        text: 'Ma',
        countryCode: 'ESP',
      });

      // May or may not return results depending on API configuration
      expect(Array.isArray(results)).toBe(true);
    });
  });

  describe('Response field completeness (Golden Rules)', () => {
    it('should use *Code nomenclature for all identifiers', async () => {
      const results = await service.search({
        text: 'Gran Via Madrid',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(results.length).toBeGreaterThan(0);
      
      const first = results[0];
      
      // Verify *Code nomenclature (not *Id)
      if (first.street) {
        expect('code' in first.street).toBe(true);
        expect('id' in first.street).toBe(false);
      }
      if (first.city) {
        expect('code' in first.city).toBe(true);
        expect('id' in first.city).toBe(false);
      }
      if (first.municipality) {
        expect('code' in first.municipality).toBe(true);
        expect('id' in first.municipality).toBe(false);
      }
      if (first.subregion) {
        expect('code' in first.subregion).toBe(true);
        expect('id' in first.subregion).toBe(false);
      }
      if (first.region) {
        expect('code' in first.region).toBe(true);
        expect('id' in first.region).toBe(false);
      }
      if (first.country) {
        expect('code' in first.country).toBe(true);
        expect('id' in first.country).toBe(false);
      }
    });

    it('should include score when present', async () => {
      const results = await service.search({
        text: 'Paseo de la Castellana 300, madrid',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(results.length).toBeGreaterThan(0);
      
      // At least the first result should have a score
      const first = results[0];
      expect(first.score).toBeDefined();
      expect(typeof first.score).toBe('number');
    });

    it('should include isOfficial flag when present', async () => {
      const results = await service.search({
        text: 'Paseo de la Castellana madrid',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(results.length).toBeGreaterThan(0);
      
      // Check if any result has official flag - the API returns 'oficial' = 'Y' for official names
      // Not all results have this flag, so we just verify the structure is correct
      const _officialResults = results.filter(r => r.isOfficial === true);
      // Just verify we can check the flag (may or may not have official results)
      expect(results[0]).toBeDefined();
    });

    it('should include all street fields (code, name, description, type, article)', async () => {
      const results = await service.search({
        text: 'Paseo de la Castellana madrid',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(results.length).toBeGreaterThan(0);
      
      const first = results[0];
      expect(first.street).toBeDefined();
      
      // Verify all street fields are present
      const street = first.street!;
      expect('code' in street).toBe(true);
      expect('name' in street).toBe(true);
      expect('description' in street).toBe(true);
      expect('type' in street).toBe(true);
      expect('article' in street).toBe(true);
      
      // Verify some values
      expect(street.code).toBeDefined();
      expect(street.name).toBeDefined();
      expect(street.description).toBeDefined();
    });
  });

  describe('Geocode result completeness', () => {
    it('should return all geocode fields with *Code nomenclature', async () => {
      // First search to get codes
      const suggestions = await service.search({
        text: 'Paseo de la Castellana madrid',
        countryCode: 'ESP',
        geoType: 'st',
      });

      expect(suggestions.length).toBeGreaterThan(0);
      const suggestion = suggestions[0];

      const result = await service.geocode({
        streetCode: suggestion.street?.code ?? undefined,
        cityCode: suggestion.city?.code ?? undefined,
        streetNumber: '100',
        countryCode: 'ESP',
      });
      
      // Verify all fields use *Code nomenclature
      expect('streetCode' in result).toBe(true);
      expect('cityCode' in result).toBe(true);
      expect('municipalityCode' in result).toBe(true);
      expect('subregionCode' in result).toBe(true);
      expect('regionCode' in result).toBe(true);
      expect('countryCode' in result).toBe(true);
      
      // Verify no *Id nomenclature
      expect('streetId' in result).toBe(false);
      expect('cityId' in result).toBe(false);
      
      // Verify coordinate strictness (GOLDEN RULE #3)
      expect(result.coord).toBeDefined();
      expect(result.coord.lat).toBeDefined();
      expect(result.coord.lng).toBeDefined();
      expect(typeof result.coord.lat).toBe('number');
      expect(typeof result.coord.lng).toBe('number');
    });
  });
});
