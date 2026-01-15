import type { Coordinate } from './common.js';

// ============================================================================
// RAW API RESPONSE TYPES (from Cercalia API)
// ============================================================================

/**
 * Common value wrapper used in Cercalia XML/JSON responses
 */
interface CercaliaValue {
  value?: string;
  '@value'?: string;
  $valor?: string;
}

/**
 * Coordinate in raw API response
 */
interface CercaliaCoord {
  '@x'?: string;
  '@y'?: string;
  x?: string;
  y?: string;
  value?: string;
}

/**
 * Geographic element components in raw API response
 */
interface CercaliaGeoElement {
  '@id'?: string;
  id?: string;
  value?: string;
  '@value'?: string;
  $valor?: string;
  '@name'?: string;
  name?: string;
}

/**
 * Geographic element structure in raw API response
 */
export interface CercaliaPoiGeographicElement {
  housenumber?: CercaliaGeoElement;
  street?: CercaliaGeoElement;
  city?: CercaliaGeoElement;
  municipality?: CercaliaGeoElement;
  subregion?: CercaliaGeoElement;
  region?: CercaliaGeoElement;
  country?: CercaliaGeoElement;
}

/**
 * Pixels object in raw API response
 */
interface CercaliaPixels {
  '@x'?: string;
  '@y'?: string;
  x?: string;
  y?: string;
}

/**
 * POI object in raw API response
 */
export interface CercaliaPoiItem {
  '@id'?: string;
  '@category_id'?: string;
  '@subcategory_id'?: string;
  '@geometry'?: string;
  '@dist'?: string;
  '@pos'?: string;
  '@routedist'?: string;
  '@routetime'?: string;
  '@routerealtime'?: string;
  '@routeweight'?: string;
  id?: string;
  category_id?: string;
  subcategory_id?: string;
  geometry?: string;
  dist?: string;
  pos?: string;
  routedist?: string;
  routetime?: string;
  routerealtime?: string;
  routeweight?: string;
  name?: CercaliaValue | string;
  info?: CercaliaValue | string;
  coord?: CercaliaCoord;
  ge?: CercaliaPoiGeographicElement;
  pixels?: CercaliaPixels;
}

/**
 * POI list container in raw API response
 */
interface CercaliaPoiList {
  '@num'?: string;
  '@poi'?: CercaliaPoiItem | CercaliaPoiItem[];
  num?: string;
  poi?: CercaliaPoiItem | CercaliaPoiItem[];
}

/**
 * Proximity response container (used in prox command)
 */
interface CercaliaProximity {
  '@center'?: string;
  '@num'?: string;
  '@rad'?: string;
  '@type'?: string;
  '@inverse'?: string;
  '@weight'?: string;
  '@buffer'?: string;
  '@cs'?: string;
  '@tolerance'?: string;
  '@wkt'?: string;
  center?: string;
  num?: string;
  rad?: string;
  type?: string;
  inverse?: string;
  weight?: string;
  buffer?: string;
  cs?: string;
  tolerance?: string;
  wkt?: string;
  poilist?: CercaliaPoiList;
}

/**
 * Getpoicats response container (used in geom and map commands)
 */
interface CercaliaGetPoicats {
  poicats?: {
    poicat?: Array<CercaliaValue> | CercaliaValue;
  };
  poilist?: CercaliaPoiList;
  '@gridsize'?: string;
  gridsize?: string;
  poicat?: Array<CercaliaValue> | CercaliaValue;
}

/**
 * Gpoicats response container (used in map command with grid filtering)
 */
interface CercaliaGpoicats extends CercaliaGetPoicats {}

/**
 * Map response container (used in map command)
 */
interface CercaliaMap {
  '@smap'?: string;
  '@style'?: string;
  smap?: string;
  style?: string;
  img?: Record<string, string | { coord?: Array<Record<string, string>> }>;
  label?: Record<string, string>;
  poicats?: Record<string, unknown>;
  shapes?: Record<string, unknown>;
  getpoicats?: CercaliaGetPoicats;
  gpoicats?: CercaliaGpoicats;
}

/**
 * Error response from Cercalia API
 */
interface CercaliaError {
  '@id'?: string;
  id?: string;
  value?: string;
  '@value'?: string;
  $valor?: string;
}

/**
 * Root response wrapper for proximity searches
 */
export interface CercaliaProximityResponse {
  cercalia: {
    '@cmd'?: string;
    '@version'?: string;
    cmd?: string;
    version?: string;
    proximity?: CercaliaProximity;
    error?: CercaliaError;
    server?: CercaliaValue;
    instance?: CercaliaValue;
  };
}

/**
 * Root response wrapper for geometry/route searches
 */
export interface CercaliaGeomResponse {
  cercalia: {
    '@cmd'?: string;
    '@version'?: string;
    cmd?: string;
    version?: string;
    getpoicats?: CercaliaGetPoicats;
    error?: CercaliaError;
    server?: CercaliaValue;
    instance?: CercaliaValue;
  };
}

/**
 * Root response wrapper for map extent searches
 */
export interface CercaliaMapResponse {
  cercalia: {
    '@cmd'?: string;
    '@version'?: string;
    cmd?: string;
    version?: string;
    proximity?: CercaliaProximity;
    map?: CercaliaMap;
    error?: CercaliaError;
    server?: CercaliaValue;
    instance?: CercaliaValue;
  };
}

// ============================================================================
// SDK OUTPUT TYPES (clean, typed interfaces for SDK consumers)
// ============================================================================

export type PoiCategoryCode =
  | 'C001' | 'C002' | 'C003' | 'C004' | 'C005' | 'C006' | 'C007' | 'C008' | 'C009' | 'C010'
  | 'C011' | 'C012' | 'C013' | 'C014' | 'C015' | 'C016' | 'C017' | 'C018' | 'C019' | 'C020'
  | 'C021' | 'C022' | 'C023' | 'C024' | 'C025' | 'C026' | 'C027' | 'C028' | 'C029' | 'C030'
  | 'C031' | 'C032' | 'C033' | 'C034' | 'C035' | 'C036' | 'C037' | 'C038' | 'C039' | 'C040'
  | 'C041' | 'C042' | 'C043' | 'C044' | 'C045' | 'C046' | 'C047' | 'C048' | 'C049' | 'C050'
  | 'C051' | 'C052' | 'C053' | 'C054' | 'C055' | 'C056' | 'C057' | 'C058' | 'C059' | 'C060'
  | 'C061' | 'C062' | 'C063' | 'C064' | 'C065' | 'C066' | 'C067' | 'C068' | 'C069' | 'C070'
  | 'C071' | 'C072' | 'C074' | 'C075' | 'C076' | 'C077' | 'C078' | 'C079' | 'C080' | 'C081'
  | 'C082' | 'C083' | 'C084' | 'C085' | 'C086' | 'C087' | 'C088' | 'C089' | 'C090' | 'C091'
  | 'C092' | 'C093' | 'C094' | 'C095' | 'C096' | 'C097' | 'C098' | 'C099' | 'C100' | 'C101'
  | 'C102' | 'C103' | 'C105' | 'C106' | 'C107' | 'C108' | 'C109' | 'C110' | 'C111' | 'C112'
  | 'D00GAS' | 'D00GNC' | 'D104' | 'D00CAP' | 'D00TRA' | 'D00BUS' | 'D00GUA' | 'D00ESC'
  | 'D00RAD' | 'D00PNG' | 'D00CAM' | 'D00M05'
  | string;

export type PoiRouteWeight = 'time' | 'distance' | 'money' | 'realtime' | 'fast' | 'short';

export interface PoiGeographicElement {
  houseNumber?: string;
  street?: string;
  streetCode?: string;
  locality?: string;
  localityCode?: string;
  municipality?: string;
  municipalityCode?: string;
  subregion?: string;
  subregionCode?: string;
  region?: string;
  regionCode?: string;
  country?: string;
  countryCode?: string;
}

export interface Poi {
  id: string;
  name: string;
  info?: string;
  categoryCode: string;
  subcategoryCode?: string;
  geometry?: string;
  distance?: number;
  position?: number;
  routeDistance?: number;
  routeTime?: number;
  routeRealtime?: number;
  routeWeight?: number;
  coord: Coordinate;
  ge?: PoiGeographicElement;
  pixels?: { x: number; y: number };
}

export interface PoiNearestOptions {
  categories: PoiCategoryCode[];
  limit?: number;
  radius?: number;
}

export interface PoiNearestWithRoutingOptions extends PoiNearestOptions {
  weight: PoiRouteWeight;
  inverse?: 0 | 1;
  includeRealtime?: boolean;
  departureTime?: string;
}

export interface PoiAlongRouteOptions {
  routeId: string;
  routeWeight: PoiRouteWeight;
  categories: PoiCategoryCode[];
  buffer?: number;
  tolerance?: number;
}

export interface PoiInExtentOptions {
  categories: PoiCategoryCode[];
  includeMap?: boolean;
  gridSize?: number;
}

export interface MapExtent {
  upperLeft: Coordinate;
  lowerRight: Coordinate;
}

export interface PoiInPolygonOptions {
  categories: PoiCategoryCode[];
  wkt: string;
}

export interface WeatherDayForecast {
  date: string;
  precipitationChance0012?: number;
  precipitationChance1224?: number;
  snowLevel0012?: number;
  snowLevel1224?: number;
  skyConditions0012?: number;
  skyConditions1224?: number;
  windSpeed0012?: number;
  windSpeed1224?: number;
  temperatureMax?: number;
  temperatureMin?: number;
}

export interface WeatherForecast {
  locationName: string;
  coord: Coordinate;
  lastUpdate?: string;
  forecasts: WeatherDayForecast[];
}

export const SKY_CONDITIONS: Record<number, string> = {
  11: 'Clear',
  12: 'Slightly cloudy',
  13: 'Cloudy intervals',
  14: 'Cloudy',
  15: 'Very cloudy',
  16: 'Very cloudy',
  17: 'Thin clouds',
  23: 'Cloudy intervals with rain',
  24: 'Cloudy with rain',
  25: 'Very cloudy with rain',
  26: 'Cloudy with rain',
  33: 'Cloudy intervals with snow',
  34: 'Cloudy with snow',
  35: 'Very cloudy with snow',
  36: 'Cloudy with snow',
  43: 'Cloudy intervals with rain',
  44: 'Cloudy with light rain',
  45: 'Very cloudy with light rain',
  46: 'Cloudy with light rain',
  51: 'Cloudy intervals with storm',
  52: 'Cloudy with storm',
  53: 'Very cloudy with storm',
  54: 'Cloudy with storm',
  61: 'Cloudy intervals with storm and light rain',
  62: 'Cloudy with storm and light rain',
  63: 'Very cloudy with storm and light rain',
  64: 'Cloudy with storm and light rain',
  71: 'Cloudy intervals with light snow',
  72: 'Cloudy with light snow',
  73: 'Very cloudy with light snow',
  74: 'Cloudy with light snow',
};

export const POI_CATEGORY_NAMES: Record<string, string> = {
  'C001': 'Gas station',
  'C002': 'Parking & rest area',
  'C003': 'Service area',
  'C004': 'Train station',
  'C005': 'Airport',
  'C006': 'Ferry terminal',
  'C007': 'Parking',
  'C008': 'Car sales',
  'C009': 'Hospital',
  'C010': 'Mall',
  'C011': 'Post Office',
  'C012': 'Public administration',
  'C013': 'Hotel',
  'C014': 'Restaurant',
  'C015': 'Stadium',
  'C016': 'Airport access',
  'C017': 'Mountain pass',
  'C018': 'Embassy',
  'C019': 'Border crossing',
  'C020': 'Mountain peak',
  'C021': 'Panoramic view',
  'C022': 'Beach',
  'C023': 'Camping',
  'C024': 'ATM',
  'C025': 'Cinema',
  'C026': 'Pharmacy',
  'C027': 'University / School',
  'C028': 'Mechanical workshop',
  'C029': 'Tourist information',
  'C030': 'Museum',
  'C031': 'Theater',
  'C032': 'Sports Center',
  'C033': 'Police station',
  'C034': 'Pool',
  'C035': 'Place of worship',
  'C036': 'Casino',
  'C037': 'Tourist attraction',
  'C038': 'Ice skating rink',
  'C039': 'Park and recreation area',
  'C040': 'Courthouse',
  'C041': 'Opera',
  'C042': 'Concert hall',
  'C043': 'Convention Center',
  'C044': 'Leisure port',
  'C045': 'Theme park',
  'C046': 'Golf course',
  'C047': 'Library',
  'C048': 'Zoo',
  'C049': 'Subway',
  'C050': 'Industrial Estate',
  'C051': 'Tram stop',
  'C052': 'Windshield workshop',
  'C053': 'Tire repair shop',
  'C054': 'Motorcycle workshop',
  'C055': 'Truck workshop',
  'C056': 'Car dealership',
  'C057': 'Motorcycle dealer',
  'C058': 'Yacht dealer',
  'C059': 'RV dealer',
  'C060': 'Truck dealer',
  'C061': 'Van dealer',
  'C062': 'Coach dealer',
  'C063': 'Snow vehicle dealer',
  'C064': 'Transport & logistics company',
  'C065': 'Healthcare company',
  'C066': 'Mining & Oil & Gas company',
  'C067': 'Construction company',
  'C068': 'Business & offices',
  'C069': 'Coastal park',
  'C070': 'Ski resort',
  'C071': 'Bus & taxi services',
  'C072': 'Botanic park',
  'C074': 'Water park',
  'C075': 'Wildlife park',
  'C076': 'Bed & Breakfast',
  'C077': 'Hotel resort',
  'C078': 'Supermarket & Hypermarket',
  'C079': 'Military airport',
  'C080': 'Airfield',
  'C081': 'Interurban bus stop',
  'C082': 'Taxi stop',
  'C083': 'Coach stop',
  'C084': 'Bookstore',
  'C085': 'CD & DVD store',
  'C086': 'Clothing & accessories',
  'C087': 'Convenience store',
  'C088': 'Electronics store',
  'C089': 'Real estate',
  'C090': 'Outlet store',
  'C091': 'Florist',
  'C092': 'Food store',
  'C093': 'Gift shop',
  'C094': 'Home & garden store',
  'C095': 'Jewelry store',
  'C096': 'Kiosk',
  'C097': 'Optical store',
  'C098': 'Sports equipment store',
  'C099': 'Toy store',
  'C100': 'Travel agency',
  'C101': 'Building materials store',
  'C102': 'Other store',
  'C103': 'Mobile phone store',
  'C105': 'Car rental',
  'C106': 'Bank',
  'C107': 'Market',
  'C108': 'Truck parking',
  'C109': 'Car wash',
  'C110': 'Industry',
  'C111': 'Car rental parking',
  'C112': 'Public transport stop',
  'D00GAS': 'Gas station with daily prices (Spain)',
  'D00GNC': 'CNG gas station (Spain)',
  'D104': 'EV charging point',
  'D00CAP': 'Primary care center (Spain)',
  'D00TRA': 'Tramway (Spain)',
  'D00BUS': 'Urban bus stop',
  'D00GUA': 'Nursery',
  'D00ESC': 'School',
  'D00RAD': 'Speed camera (Spain)',
  'D00PNG': 'Dangerous road point (Spain)',
  'D00CAM': 'Traffic camera',
  'D00M05': 'Weather info',
};
