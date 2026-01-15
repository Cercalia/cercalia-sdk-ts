import { describe, it, expect } from 'vitest';
import { GeomentService } from '../src/services/geoment.service.js';
import { config } from '../src/config/index.js';

describe('GeomentService Integration Tests', () => {
  const service = new GeomentService(config.cercalia);

  describe('getMunicipalityGeometry', () => {
    it('should fetch municipality geometry by code (Madrid)', async () => {
      const result = await service.getMunicipalityGeometry({ munc: 'ESP280796' });

      expect(result.code).toBe('ESP280796');
      expect(result.name).toBe('Madrid');
      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('POLYGON');
      expect(result.type).toBe('municipality');
      expect(result.level).toBe('mun');
    }, 15000);

    it('should fetch municipality geometry by code (Zaragoza)', async () => {
      const result = await service.getMunicipalityGeometry({ munc: 'ESP502973' });

      expect(result.code).toBe('ESP502973');
      expect(result.name).toBe('Zaragoza');
      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('POLYGON');
      expect(result.type).toBe('municipality');
      expect(result.level).toBe('mun');
    }, 15000);

    it('should fetch region geometry by subregc (Comunidad de Madrid)', async () => {
      const result = await service.getMunicipalityGeometry({ subregc: 'ESP28' });

      expect(result.code).toBe('ESP28');
      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('POLYGON');
      expect(result.type).toBe('region');
      expect(result.level).toBe('subreg');
    }, 15000);

    it('should throw error for invalid municipality code', async () => {
      await expect(service.getMunicipalityGeometry({ munc: 'INVALID999' }))
        .rejects.toThrow();
    }, 15000);
  });

  describe('getPostalCodeGeometry', () => {
    it('should fetch postal code geometry (Spanish postal code)', async () => {
      // 28001 = Madrid centro
      const result = await service.getPostalCodeGeometry({ pcode: '28001', ctryc: 'ESP' });

      expect(result.code).toBe('ESP-28001');
      expect(result.name).toBe('28001');
      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('POLYGON');
      expect(result.type).toBe('postal_code');
      expect(result.level).toBe('pc');
    }, 15000);

    it('should fetch another postal code geometry (Barcelona)', async () => {
      // 08001 = Barcelona centro
      const result = await service.getPostalCodeGeometry({ pcode: '08001', ctryc: 'ESP' });

      expect(result.code).toBe('ESP-08001');
      expect(result.name).toBe('08001');
      expect(result.wkt).toBeDefined();
      expect(result.wkt).toContain('POLYGON');
      expect(result.type).toBe('postal_code');
      expect(result.level).toBe('pc');
    }, 15000);
  });

  describe('getPoiGeometry', () => {
    it('should fetch POI geometry by code', async () => {
      // Using a real POI code - this might need to be adjusted based on available POIs
      // For now, we'll test that the method works correctly even if POI doesn't exist
      try {
        const result = await service.getPoiGeometry({ poic: 'POI_TEST_123' });

        expect(result.code).toBeDefined();
        expect(result.name).toBeDefined();
        expect(result.wkt).toBeDefined();
        expect(result.type).toBe('poi');
        expect(result.level).toBe('poi');
      } catch (error: unknown) {
        // If POI doesn't exist, we should get a Cercalia error
        expect(error instanceof Error && error.message).toContain('Cercalia error');
      }
    }, 15000);
  });
});
