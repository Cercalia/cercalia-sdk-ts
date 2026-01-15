import type {
  Coordinate,
  Poi,
  PoiGeographicElement,
  PoiNearestOptions,
  PoiNearestWithRoutingOptions,
  PoiAlongRouteOptions,
  PoiInExtentOptions,
  PoiInPolygonOptions,
  MapExtent,
  WeatherForecast,
  WeatherDayForecast,
  CercaliaProximityResponse,
  CercaliaGeomResponse,
  CercaliaMapResponse,
  CercaliaPoiItem,
  CercaliaPoiGeographicElement,
} from '../types.js';
import { getCercaliaAttr, getCercaliaValue } from '../types.js';
import { CercaliaClient } from './cercalia-client.js';

/**
 * PoiService - Points of Interest search using Cercalia API
 * 
 * Supports multiple search modes:
 * - Nearest POIs by straight-line distance (cmd=prox)
 * - Nearest POIs with routing (cmd=prox with weight)
 * - POIs along a route (cmd=geom)
 * - POIs inside a map extent (cmd=map)
 * - POIs inside a polygon (cmd=prox with wkt)
 * - Weather forecast (cmd=prox with D00M05 category)
 * 
 * @see https://docs.cercalia.com/docs/cercalia-webservices/points-of-interest/
 */
export class PoiService extends CercaliaClient {
  
  /**
   * Get the nearest POIs by straight-line distance
   * 
   * Example from docs:
   * https://lb.cercalia.com/services/v2/json?cmd=prox&mo=40.3691,-3.589&mocs=gdd&rqpoicats=C001&num=2&rad=10000&key=YOUR_API_KEY
   * 
   * @param center - Search center coordinate (lat, lng)
   * @param options - Search options (categories, limit, radius)
   * @returns Array of POI results ordered by proximity
   */
  async searchNearest(center: Coordinate, options: PoiNearestOptions): Promise<Poi[]> {
    const params: Record<string, string> = {
      cmd: 'prox',
      mocs: 'gdd',
      mo: `${center.lat},${center.lng}`,
      rqpoicats: options.categories.join(','),
    };

    if (options.limit) {
      params.num = String(options.limit);
    }
    if (options.radius) {
      params.rad = String(options.radius);
    }

    try {
      const c = await this.request<CercaliaProximityResponse['cercalia']>(params, 'POI Nearest');
      return this.parsePoiResponse({ cercalia: c });
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'code' in error && error.code === '30006') return [];
      throw error;
    }
  }

  /**
   * Get the nearest POIs using routing distance/time
   * 
   * Example from docs:
   * https://lb.cercalia.com/services/v2/json?cmd=prox&mo=40.3691,-3.589&rqpoicats=C001&num=2&weight=time&mocs=gdd&inverse=0&key=YOUR_API_KEY
   * 
   * @param center - Search center coordinate
   * @param options - Search options including routing weight
   * @returns Array of POI results with routing info
   */
  async searchNearestWithRouting(
    center: Coordinate,
    options: PoiNearestWithRoutingOptions
  ): Promise<Poi[]> {
    const params: Record<string, string> = {
      cmd: 'prox',
      mocs: 'gdd',
      mo: `${center.lat},${center.lng}`,
      rqpoicats: options.categories.join(','),
      weight: options.weight,
    };

    if (options.limit) {
      params.num = String(options.limit);
    }
    if (options.radius) {
      params.rad = String(options.radius);
    }
    if (options.inverse !== undefined) {
      params.inverse = String(options.inverse);
    }
    if (options.includeRealtime) {
      params.iweight = 'realtime';
    }
    if (options.departureTime) {
      params.departuretime = options.departureTime;
    }

    try {
      const c = await this.request<CercaliaProximityResponse['cercalia']>(params, 'POI Nearest With Routing');
      return this.parsePoiResponse({ cercalia: c });
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'code' in error && error.code === '30006') return [];
      throw error;
    }
  }

  /**
   * Get POIs along a route
   * 
   * Example from docs:
   * https://lb.cercalia.com/services/v2/json?cmd=geom&routeweight=time&tolerance=5&routeid=2767920,2778988|0.6167333,0.6414299&getpoicats=C001&buffer=50&key=YOUR_API_KEY
   * 
   * @param options - Route and search options
   * @returns Array of POIs along the route
   */
  async searchAlongRoute(options: PoiAlongRouteOptions): Promise<Poi[]> {
    const params: Record<string, string> = {
      cmd: 'geom',
      routeid: options.routeId,
      routeweight: options.routeWeight,
      getpoicats: options.categories.join(','),
    };

    if (options.buffer) {
      params.buffer = String(options.buffer);
    }
    if (options.tolerance) {
      params.tolerance = String(options.tolerance);
    }

    try {
      const c = await this.request<CercaliaGeomResponse['cercalia']>(params, 'POI Along Route');
      return this.parseGeomPoiResponse({ cercalia: c });
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'code' in error && error.code === '30006') return [];
      throw error;
    }
  }

  /**
   * Get POIs inside a map extent
   * 
   * Example from docs:
   * https://lb.cercalia.com/services/v2/json?cmd=map&map=0&extent=42.144102962,-0.414886914|42.139342832,-0.407628526&cs=gdd&getpoicats=D00GAS&key=YOUR_API_KEY
   * 
   * @param extent - Map extent (upper-left and lower-right corners)
   * @param options - Search options
   * @returns Array of POIs in the extent
   */
  async searchInExtent(extent: MapExtent, options: PoiInExtentOptions): Promise<Poi[]> {
    const extentStr = `${extent.upperLeft.lat},${extent.upperLeft.lng}|${extent.lowerRight.lat},${extent.lowerRight.lng}`;
    
    const params: Record<string, string> = {
      cmd: 'map',
      map: options.includeMap ? '1' : '0',
      extent: extentStr,
      cs: 'gdd',
      mocs: 'gdd',
    };

    // Use gpoicats for zoom filtering, getpoicats for no filtering
    if (options.gridSize) {
      params.gpoicats = options.categories.join(',');
      params.gridsize = String(options.gridSize);
    } else {
      params.getpoicats = options.categories.join(',');
    }

    try {
      const c = await this.request<CercaliaMapResponse['cercalia']>(params, 'POI In Extent');
      return this.parseMapPoiResponse({ cercalia: c }, options.gridSize !== undefined);
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'code' in error && error.code === '30006') return [];
      throw error;
    }
  }

  /**
   * Get POIs inside a polygon
   * 
   * Example from docs:
   * https://lb.cercalia.com/services/v2/json?cmd=prox&rqpoicats=C001&cs=4326&wkt=POLYGON((2.149028778076172 41.39586980544921,...))&key=YOUR_API_KEY
   * 
   * @param options - Polygon and category options
   * @returns Array of POIs inside the polygon
   */
  async searchInPolygon(options: PoiInPolygonOptions): Promise<Poi[]> {
    const params: Record<string, string> = {
      cmd: 'prox',
      cs: '4326',
      rqpoicats: options.categories.join(','),
      wkt: options.wkt,
    };

    try {
      const c = await this.request<CercaliaProximityResponse['cercalia']>(params, 'POI In Polygon');
      return this.parsePoiResponse({ cercalia: c });
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'code' in error && error.code === '30006') return [];
      throw error;
    }
  }

  /**
   * Get weather forecast for a location
   * 
   * Example from docs:
   * https://lb.cercalia.com/services/v2/json?cmd=prox&rqpoicats=D00M05&mocs=gdd&mo=41.39818,2.1490287&key=YOUR_API_KEY
   * 
   * @param center - Location coordinate
   * @returns Weather forecast data
   */
  async getWeatherForecast(center: Coordinate): Promise<WeatherForecast | null> {
    const params: Record<string, string> = {
      cmd: 'prox',
      mocs: 'gdd',
      mo: `${center.lat},${center.lng}`,
      rqpoicats: 'D00M05',
    };

    try {
      const c = await this.request<CercaliaProximityResponse['cercalia']>(params, 'Weather Forecast');
      return this.parseWeatherResponse({ cercalia: c });
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'code' in error && error.code === '30006') return null;
      throw error;
    }
  }

  /**
   * Parse standard proximity POI response
   */
  private parsePoiResponse(data: CercaliaProximityResponse): Poi[] {
    const c = data.cercalia;
    
    // Check for error even if request didn't throw (some APIs return 200 with error body)
    // Though CercaliaClient handles this mostly, structure might differ slightly or we want specific check here
    if (c.error) {
      const errorId = getCercaliaAttr(c.error, 'id');
      // Error 30006 means no results found
      if (errorId === '30006') {
        return [];
      }
      throw new Error(`Cercalia error: ${getCercaliaValue(c.error) || JSON.stringify(c.error)}`);
    }

    const proximity = c.proximity;
    if (!proximity || !proximity.poilist) {
      return [];
    }

    const poiList = proximity.poilist;
    const pois = (getCercaliaAttr(poiList, 'poi') || poiList.poi) as CercaliaPoiItem | CercaliaPoiItem[] | undefined;
    
    if (!pois) {
      return [];
    }

    const poiArray = Array.isArray(pois) ? pois : [pois];
    return poiArray.map((poi) => this.parsePoi(poi));
  }

  /**
   * Parse geometry (route) POI response
   */
  private parseGeomPoiResponse(data: CercaliaGeomResponse): Poi[] {
    const c = data.cercalia;
    
    if (c.error) {
      const errorId = getCercaliaAttr(c.error, 'id');
      if (errorId === '30006') {
        return [];
      }
      throw new Error(`Cercalia error: ${getCercaliaValue(c.error) || JSON.stringify(c.error)}`);
    }

    const getpoicats = c.getpoicats;
    if (!getpoicats || !getpoicats.poilist) {
      return [];
    }

    const pois = (getCercaliaAttr(getpoicats.poilist, 'poi') || getpoicats.poilist.poi) as CercaliaPoiItem | CercaliaPoiItem[] | undefined;
    if (!pois) {
      return [];
    }

    const poiArray = Array.isArray(pois) ? pois : [pois];
    return poiArray.map((poi) => this.parsePoi(poi));
  }

  /**
   * Parse map extent POI response
   */
  private parseMapPoiResponse(data: CercaliaMapResponse, useGridFilter: boolean): Poi[] {
    const c = data.cercalia;
    
    if (c.error) {
      const errorId = getCercaliaAttr(c.error, 'id');
      if (errorId === '30006') {
        return [];
      }
      throw new Error(`Cercalia error: ${getCercaliaValue(c.error) || JSON.stringify(c.error)}`);
    }

    const map = c.map;
    if (!map) {
      return [];
    }

    // Check for gpoicats (with grid filtering) or getpoicats (without)
    const poicatsContainer = useGridFilter ? map.gpoicats : map.getpoicats;
    if (!poicatsContainer || !poicatsContainer.poilist) {
      return [];
    }

    const pois = (getCercaliaAttr(poicatsContainer.poilist, 'poi') || poicatsContainer.poilist.poi) as CercaliaPoiItem | CercaliaPoiItem[] | undefined;
    if (!pois) {
      return [];
    }

    const poiArray = Array.isArray(pois) ? pois : [pois];
    return poiArray.map((poi) => this.parsePoi(poi));
  }

  /**
   * Parse a single POI from API response
   */
  private parsePoi(poi: CercaliaPoiItem): Poi {
    // Validate coordinates exist (Regla de Oro 3: Coordenadas Estrictas)
    const coordX = getCercaliaAttr(poi.coord, 'x');
    const coordY = getCercaliaAttr(poi.coord, 'y');
    if (!coordX || !coordY) {
      throw new Error('POI coordinates are missing');
    }

    const coord: Coordinate = {
      lat: parseFloat(coordY),
      lng: parseFloat(coordX),
    };

    const ge = poi.ge ? this.parseGeographicElement(poi.ge) : undefined;

    const result: Poi = {
      id: getCercaliaAttr(poi, 'id') || '',
      name: getCercaliaValue(poi.name) || '',
      categoryCode: getCercaliaAttr(poi, 'category_id') || '',
      coord,
    };

    // Optional fields
    const info = getCercaliaValue(poi.info);
    if (info) {
      result.info = info;
    }

    const subCode = getCercaliaAttr(poi, 'subcategory_id');
    if (subCode && subCode !== '-1') {
      result.subcategoryCode = subCode;
    }

    const geometry = getCercaliaAttr(poi, 'geometry');
    if (geometry) {
      result.geometry = geometry;
    }

    const dist = getCercaliaAttr(poi, 'dist');
    if (dist !== undefined && dist !== null && dist !== '') {
      result.distance = parseInt(dist, 10);
    }

    const pos = getCercaliaAttr(poi, 'pos');
    if (pos !== undefined && pos !== null && pos !== '') {
      result.position = parseInt(pos, 10);
    }

    const routedist = getCercaliaAttr(poi, 'routedist');
    if (routedist) {
      result.routeDistance = parseInt(routedist, 10);
    }

    const routetime = getCercaliaAttr(poi, 'routetime');
    if (routetime) {
      result.routeTime = parseInt(routetime, 10);
    }

    const routerealtime = getCercaliaAttr(poi, 'routerealtime');
    if (routerealtime) {
      result.routeRealtime = parseInt(routerealtime, 10);
    }

    const routeweight = getCercaliaAttr(poi, 'routeweight');
    if (routeweight) {
      result.routeWeight = parseInt(routeweight, 10);
    }

    if (ge) {
      result.ge = ge;
    }

    if (poi.pixels) {
      result.pixels = {
        x: parseInt(getCercaliaAttr(poi.pixels, 'x') || '0', 10),
        y: parseInt(getCercaliaAttr(poi.pixels, 'y') || '0', 10),
      };
    }

    return result;
  }

  /**
   * Parse geographic element from POI
   */
  private parseGeographicElement(ge: CercaliaPoiGeographicElement): PoiGeographicElement {
    const result: PoiGeographicElement = {};

    if (ge.housenumber) {
      result.houseNumber = getCercaliaValue(ge.housenumber);
    }
    if (ge.street) {
      result.street = getCercaliaValue(ge.street) || getCercaliaAttr(ge.street, 'name');
      result.streetCode = getCercaliaAttr(ge.street, 'id');
    }
    // Mapear city -> locality (Regla de Oro 4: locality en vez de city)
    if (ge.city) {
      result.locality = getCercaliaValue(ge.city);
      result.localityCode = getCercaliaAttr(ge.city, 'id');
    }
    if (ge.municipality) {
      result.municipality = getCercaliaValue(ge.municipality);
      // Regla de Oro 2: Sufijo Code con errata intencionada
      result.municipalityCode = getCercaliaAttr(ge.municipality, 'id');
    }
    if (ge.subregion) {
      result.subregion = getCercaliaValue(ge.subregion);
      result.subregionCode = getCercaliaAttr(ge.subregion, 'id');
    }
    if (ge.region) {
      result.region = getCercaliaValue(ge.region);
      result.regionCode = getCercaliaAttr(ge.region, 'id');
    }
    if (ge.country) {
      result.country = getCercaliaValue(ge.country);
      result.countryCode = getCercaliaAttr(ge.country, 'id');
    }

    return result;
  }

  /**
   * Parse weather forecast response
   */
  private parseWeatherResponse(data: CercaliaProximityResponse): WeatherForecast | null {
    const c = data.cercalia;
    
    if (c.error) {
      const errorId = getCercaliaAttr(c.error, 'id');
      if (errorId === '30006') {
        return null;
      }
      throw new Error(`Cercalia error: ${getCercaliaValue(c.error) || JSON.stringify(c.error)}`);
    }

    const proximity = c.proximity;
    if (!proximity || !proximity.poilist) {
      return null;
    }

    const pois = proximity.poilist.poi;
    if (!pois) {
      return null;
    }

    const poi = Array.isArray(pois) ? pois[0] : pois;

    if (!poi) {
      return null;
    }

    // Validate coordinates exist (Regla de Oro 3: Coordenadas Estrictas)
    const coordX = getCercaliaAttr(poi.coord, 'x');
    const coordY = getCercaliaAttr(poi.coord, 'y');
    if (!coordX || !coordY) {
      throw new Error('Weather POI coordinates are missing');
    }

    const coord: Coordinate = {
      lat: parseFloat(coordY),
      lng: parseFloat(coordX),
    };

    // Parse the info field which contains weather data
    // Format: "timestamp|day1|day2|day3|day4|day5|day6"
    const infoStr = getCercaliaValue(poi.info) || '';
    const forecasts = this.parseWeatherInfo(infoStr);

    return {
      locationName: getCercaliaValue(poi.name) || '',
      coord,
      lastUpdate: forecasts.lastUpdate,
      forecasts: forecasts.days,
    };
  }

  /**
   * Parse weather info string into structured forecast data
   */
  private parseWeatherInfo(info: string): { lastUpdate?: string; days: WeatherDayForecast[] } {
    if (!info) {
      return { days: [] };
    }

    const parts = info.split('|');
    if (parts.length < 2) {
      return { days: [] };
    }

    const lastUpdate = parts[0];
    const days: WeatherDayForecast[] = [];

    // Parse days - format varies by day number
    // Day 1-2: date|precip0012|precip1224|snow0012|snow1224|sky0012|sky1224|wind0012|wind1224|maxTemp|minTemp
    // Day 3: date|precip0012|precip1224|snow0012|snow1224|sky0012|sky1224|maxTemp|minTemp
    // Day 4-6: date|precip|snow|sky|maxTemp|minTemp

    let i = 1;
    let dayNum = 1;

    while (i < parts.length && dayNum <= 6) {
      const date = parts[i];
      if (!date || !date.includes('-')) {
        i++;
        continue;
      }

      const forecast: WeatherDayForecast = { date };

      if (dayNum <= 2) {
        // Full format with 00-12 and 12-24 splits
        if (i + 10 <= parts.length) {
          forecast.precipitationChance0012 = this.parseOptionalNumber(parts[i + 1]);
          forecast.precipitationChance1224 = this.parseOptionalNumber(parts[i + 2]);
          forecast.snowLevel0012 = this.parseOptionalNumber(parts[i + 3]);
          forecast.snowLevel1224 = this.parseOptionalNumber(parts[i + 4]);
          forecast.skyConditions0012 = this.parseOptionalNumber(parts[i + 5]);
          forecast.skyConditions1224 = this.parseOptionalNumber(parts[i + 6]);
          forecast.windSpeed0012 = this.parseOptionalNumber(parts[i + 7]);
          forecast.windSpeed1224 = this.parseOptionalNumber(parts[i + 8]);
          forecast.temperatureMax = this.parseOptionalNumber(parts[i + 9]);
          forecast.temperatureMin = this.parseOptionalNumber(parts[i + 10]);
          i += 11;
        } else {
          break;
        }
      } else if (dayNum === 3) {
        // Day 3 has no wind
        if (i + 8 <= parts.length) {
          forecast.precipitationChance0012 = this.parseOptionalNumber(parts[i + 1]);
          forecast.precipitationChance1224 = this.parseOptionalNumber(parts[i + 2]);
          forecast.snowLevel0012 = this.parseOptionalNumber(parts[i + 3]);
          forecast.snowLevel1224 = this.parseOptionalNumber(parts[i + 4]);
          forecast.skyConditions0012 = this.parseOptionalNumber(parts[i + 5]);
          forecast.skyConditions1224 = this.parseOptionalNumber(parts[i + 6]);
          forecast.temperatureMax = this.parseOptionalNumber(parts[i + 7]);
          forecast.temperatureMin = this.parseOptionalNumber(parts[i + 8]);
          i += 9;
        } else {
          break;
        }
      } else {
        // Days 4-6 simplified format
        if (i + 5 <= parts.length) {
          forecast.precipitationChance0012 = this.parseOptionalNumber(parts[i + 1]);
          forecast.snowLevel0012 = this.parseOptionalNumber(parts[i + 2]);
          forecast.skyConditions0012 = this.parseOptionalNumber(parts[i + 3]);
          forecast.temperatureMax = this.parseOptionalNumber(parts[i + 4]);
          forecast.temperatureMin = this.parseOptionalNumber(parts[i + 5]);
          i += 6;
        } else {
          break;
        }
      }

      days.push(forecast);
      dayNum++;
    }

    return { lastUpdate, days };
  }

  /**
   * Parse an optional number, returning undefined for empty strings
   */
  private parseOptionalNumber(value: string | undefined): number | undefined {
    if (!value || value.trim() === '') {
      return undefined;
    }
    const num = parseFloat(value);
    return isNaN(num) ? undefined : num;
  }
}
