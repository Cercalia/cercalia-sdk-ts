// Common types
export type {
  Coordinate,
  BoundingBox,
  CercaliaConfig,
  OpenAIConfig,
  ServerConfig,
} from './common.js';

// Cercalia API Response types
export type {
  CercaliaValue,
  CercaliaError,
  CercaliaCoord,
  CercaliaApiResponse,
  CercaliaGeographicElement,
  CercaliaCandidate,
  CercaliaCandidatesResponse,
  CercaliaRouteStage,
  CercaliaRouteStop,
  CercaliaRoute,
  CercaliaRoutingResponse,
  CercaliaIsochroneLevel,
  CercaliaIsochroneResponse,
  CercaliaPoi,
  CercaliaPoiResponse,
  CercaliaSuggestItem,
  CercaliaCoordinateSystem,
  CercaliaLanguageCode,
} from './api-response.js';
export {
  getCercaliaAttr,
  getCercaliaValue,
  ensureCercaliaArray,
} from './api-response.js';

// Geocoding types
export type {
  GeocodingCandidate,
  GeocodingCandidateType,
  GeocodingOptions,
  PostalCodeCity,
  GeocodingLevel,
} from './geocoding.js';

// Reverse Geocoding types
export type {
  ReverseGeocodeLevel,
  ReverseGeocodingOptions,
  ReverseGeocodeOptions,
  TimezoneInfo,
  TimezoneOptions,
  TimezoneResult,
  SigpacInfo,
  ReverseGeocodingResult,
  ReverseGeocodeResult,
} from './reversegeocoding.js';

// Routing types
export type {
  VehicleType,
  RouteNetwork,
  RouteWeight,
  RouteStep,
  RouteResult,
  RoutingWaypoint,
  RoutingOptions,
} from './routing.js';

// Suggest types
export type {
  SuggestGeoType,
  SuggestOptions,
  SuggestGeocodeOptions,
  SuggestResult,
  SuggestGeocodeResult,
} from './suggest.js';

// POI types
export type {
  PoiCategoryCode,
  PoiRouteWeight,
  PoiGeographicElement,
  Poi,
  PoiNearestOptions,
  PoiNearestWithRoutingOptions,
  PoiAlongRouteOptions,
  PoiInExtentOptions,
  MapExtent,
  PoiInPolygonOptions,
  WeatherDayForecast,
  WeatherForecast,
  CercaliaProximityResponse,
  CercaliaGeomResponse,
  CercaliaMapResponse,
  CercaliaPoiItem,
  CercaliaPoiGeographicElement,
} from './poi.js';
export { SKY_CONDITIONS, POI_CATEGORY_NAMES } from './poi.js';

// Isochrone types
export type {
  IsochroneWeight,
  IsochroneMethod,
  IsochroneOptions,
  IsochroneResult,
} from './isochrone.js';

// Proximity types
export type {
  ProximityOptions,
  ProximityItem,
  ProximityResult,
} from './proximity.js';

// Geoment types
export type {
  GeomentMunicipalityOptions,
  GeomentPostalCodeOptions,
  GeomentPoiOptions,
  GeographicElementType,
  GeographicElementResult,
  CercaliaGeomentResponse,
  CercaliaGeomentElement,
} from './geoment.js';

// Static Maps types
export type {
  RGBAColor,
  StaticMapMarker,
  StaticMapExtent,
  StaticMapShapeBase,
  StaticMapCircle,
  StaticMapRectangle,
  StaticMapSector,
  StaticMapLine,
  StaticMapPolyline,
  StaticMapLabel,
  StaticMapShape,
  StaticMapOptions,
  StaticMapResult,
} from './staticmaps.js';

// Snap-to-Road types
export type {
  SnapToRoadPoint,
  SnapToRoadOptions,
  SnapToRoadSegment,
  SnapToRoadResult,
} from './snaptoroad.js';

// Geofencing types
export type {
  GeofenceShape,
  GeofencePoint,
  GeofenceMatch,
  GeofenceResult,
  GeofenceOptions,
  CercaliaInsideGeomsResponse,
  CercaliaGeometry,
  CercaliaMo,
} from './geofencing.js';

