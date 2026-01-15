import { CercaliaClient } from './cercalia-client.js';
import { logger } from '../utils/logger.js';
import type { 
  Coordinate, 
  CercaliaConfig,
  StaticMapOptions,
  StaticMapResult,
  StaticMapMarker,
  StaticMapShape,
  StaticMapCircle,
  StaticMapRectangle,
  StaticMapSector,
  StaticMapLine,
  StaticMapPolyline,
  StaticMapLabel,
  RGBAColor,
  StaticMapExtent,
} from '../types.js';

/**
 * Cercalia Static Maps API response interface
 */
interface CercaliaStaticMapResponse {
  proximity?: {
    '@center'?: string;
    '@num'?: string;
    '@op'?: string;
  };
  candidates?: {
    '@num'?: string;
    '@pos'?: string;
    '@total'?: string;
    candidate?: Array<{
      '@desc'?: string;
      '@name'?: string;
      '@urlparams'?: string;
      urlparams?: {
        param?: Array<{
          '@name': string;
          '@value': string;
        }>;
      };
    }>;
  };
  map?: {
    '@cmode'?: string;
    '@smap'?: string;
    '@style'?: string;
    img?: {
      '@center': string;
      '@format': string;
      '@height': string;
      '@href': string;
      '@scale': string;
      '@width': string;
      extent?: {
        coord: Array<{
          '@x': string;
          '@y': string;
        }>;
      };
    };
    label?: {
      '@op'?: string;
      '@pt'?: string;
      value?: string;
    };
    poicats?: Record<string, unknown>;
    shapes?: {
      shape?: Array<{
        '@type': string;
        outline?: {
          '@color': string;
          '@width': string;
        };
        fill?: {
          '@color': string;
        };
        params?: {
          coord?: {
            '@x': string;
            '@y': string;
          } | Array<{
            '@x': string;
            '@y': string;
          }>;
          rad?: {
            value: string;
          };
        };
      }>;
    };
  };
  error?: {
    '@id': string;
    value?: string;
  };
  server?: {
    value: string;
  };
  instance?: {
    value: string;
  };
}

/**
 * StaticMapsService - Generate static map images with markers, shapes and labels
 * 
 * Based on the Cercalia Static Maps API:
 * https://docs.cercalia.com/docs/cercalia-webservices/static-maps/
 * 
 * Features:
 * - Paint markers on the map
 * - Draw shapes: circles, rectangles, sectors, lines, polylines
 * - Add labels
 * - Get image URL or raw image data
 */
export class StaticMapsService extends CercaliaClient {
  private readonly maxWidth = 1680;
  private readonly maxHeight = 1280;

  constructor(config: CercaliaConfig) {
    super(config);
  }

  /**
   * Generate a static map with optional markers and shapes
   * 
   * @example Paint markers in the map
   * ```typescript
   * const result = await staticMaps.generateMap({
   *   cityName: 'girona',
   *   countryCode: 'ESP',
   *   width: 350,
   *   height: 250,
   * });
   * ```
   * 
   * @example Paint polylines, areas and labels
   * ```typescript
   * const result = await staticMaps.generateMap({
   *   width: 400,
   *   height: 300,
   *   extent: {
   *     upperLeft: { lat: 41.439132726, lng: 2.003108336 },
   *     lowerRight: { lat: 41.390497829, lng: 2.197135455 },
   *   },
   *   shapes: [
   *     {
   *       type: 'CIRCLE',
   *       outlineColor: { r: 255, g: 0, b: 0, a: 128 },
   *       outlineSize: 2,
   *       fillColor: { r: 0, g: 255, b: 0, a: 128 },
   *       center: { lat: 41.439132726, lng: 2.003108336 },
   *       radius: 2000,
   *     },
   *     {
   *       type: 'POLYLINE',
   *       outlineColor: { r: 255, g: 0, b: 0 },
   *       outlineSize: 2,
   *       fillColor: { r: 255, g: 0, b: 0 },
   *       coordinates: [
   *         { lat: 41.401902461, lng: 2.142455003 },
   *         { lat: 41.404628181, lng: 2.155965665 },
   *         { lat: 41.433339308, lng: 2.179860852 },
   *       ],
   *     },
   *   ],
   * });
   * ```
   */
  async generateMap(options: StaticMapOptions): Promise<StaticMapResult> {
    const coordSystem = options.coordinateSystem || 'gdd';
    const params: Record<string, string> = {
      cmd: 'map',
      mocs: coordSystem,
      cs: coordSystem,
    };

    // Image dimensions
    if (options.width) {
      params['width'] = String(Math.min(options.width, this.maxWidth));
    }
    if (options.height) {
      params['height'] = String(Math.min(options.height, this.maxHeight));
    }

    // Location by city name
    if (options.cityName) {
      params['ctn'] = options.cityName;
    }
    if (options.countryCode) {
      params['ctryc'] = options.countryCode;
    }

    // Map extent
    if (options.extent) {
      const extentStr = `${options.extent.upperLeft.lat},${options.extent.upperLeft.lng}|${options.extent.lowerRight.lat},${options.extent.lowerRight.lng}`;
      params['extent'] = extentStr;
    }

    // Center coordinate
    if (options.center) {
      params['mo'] = `${options.center.lat},${options.center.lng}`;
    }

    // Label options
    if (options.labelOp !== undefined) {
      params['labelop'] = String(options.labelOp);
    }

    // Markers
    if (options.markers && options.markers.length > 0) {
      const molist = this.formatMarkers(options.markers);
      params['molist'] = molist;
    }

    // Shapes
    if (options.shapes && options.shapes.length > 0) {
      const shapeStr = this.formatShapes(options.shapes);
      params['shape'] = shapeStr;
    }

    // Note: We don't use img=1 parameter anymore.
    // Instead, we always get JSON response first (to handle candidates)
    // and then fetch the actual image from the @href URL when returnImage is true.

    try {
      const data = await this.request<CercaliaStaticMapResponse>(params, 'StaticMaps');
      
      // If returning image directly, we need special handling
      // First make a JSON request to check for candidates and get the href
      if (options.returnImage) {
        
        // Handle candidates case
        if (data.candidates && !data.map) {
          const candidates = data.candidates.candidate;
          if (candidates && candidates.length > 0) {
            const firstCandidate = candidates[0];
            const ctcParam = firstCandidate.urlparams?.param?.find(p => p['@name'] === 'ctc');
            if (ctcParam) {
              logger.info(`[DEBUG] StaticMaps: Using candidate ${firstCandidate['@desc']} with ctc=${ctcParam['@value']} for image`);
              
              const newParams: Record<string, string> = {
                cmd: 'map',
                mocs: options.coordinateSystem || 'gdd',
                ctc: ctcParam['@value'],
              };
              if (options.width) newParams['width'] = String(Math.min(options.width, this.maxWidth));
              if (options.height) newParams['height'] = String(Math.min(options.height, this.maxHeight));
              
              // First get the JSON response to extract href
              const retryData = await this.request<CercaliaStaticMapResponse>(newParams, 'StaticMaps (Retry)');
              
              if (retryData.map?.img?.['@href']) {
                const baseUrl = new URL(this.config.baseUrl).origin;
                const imageUrl = `${baseUrl}${retryData.map.img['@href']}`;
                const imageResponse = await fetch(imageUrl);
                const buffer = await imageResponse.arrayBuffer();
                return { imageData: buffer, format: 'gif' };
              }
            }
          }
          throw new Error('No valid candidate found for image generation');
        }
        
        // If we have map data, download the image from href
        if (data.map?.img?.['@href']) {
          const baseUrl = new URL(this.config.baseUrl).origin;
          const imageUrl = `${baseUrl}${data.map.img['@href']}`;
          const imageResponse = await fetch(imageUrl);
          const buffer = await imageResponse.arrayBuffer();
          return { imageData: buffer, format: 'gif' };
        }
        
        throw new Error('No image data available in response');
      }

      // If we received candidates instead of a map, use the first candidate to make a new request
      if (data.candidates && !data.map) {
        const candidates = data.candidates.candidate;
        if (candidates && candidates.length > 0) {
          const firstCandidate = candidates[0];
          const ctcParam = firstCandidate.urlparams?.param?.find(p => p['@name'] === 'ctc');
          if (ctcParam) {
            logger.info(`[DEBUG] StaticMaps: Using candidate ${firstCandidate['@desc']} with ctc=${ctcParam['@value']}`);
            // Make a new request with the ctc parameter instead of city name
            
            const newParams: Record<string, string> = {
              cmd: 'map',
              ctc: ctcParam['@value'],
            };
            
            if (options.width) newParams['width'] = String(Math.min(options.width, this.maxWidth));
            if (options.height) newParams['height'] = String(Math.min(options.height, this.maxHeight));
            if (options.coordinateSystem) {
              newParams['mocs'] = options.coordinateSystem;
              newParams['cs'] = options.coordinateSystem;
            }
            if (options.shapes && options.shapes.length > 0) {
              newParams['shape'] = this.formatShapes(options.shapes);
            }
            if (options.markers && options.markers.length > 0) {
              newParams['molist'] = this.formatMarkers(options.markers);
            }
            if (options.returnImage) {
              newParams['img'] = '1';
            }
            
            // If returnImage was true, we would handle it differently (binary), but here options.returnImage is false/undefined as we are in the else block effectively? 
            // Wait, logic above returned if options.returnImage was true.
            // So here options.returnImage is falsy. But I copied the logic "if (options.returnImage) newParams['img'] = '1'".
            // The original code had a retry block that handled binary response if returnImage was true.
            // But I handled returnImage block above.
            // So here we are just handling the JSON retry.

            const retryData = await this.request<CercaliaStaticMapResponse>(newParams, 'StaticMaps (Retry Candidate)');
            
            if (!retryData.map?.img) {
              throw new Error('No map data in response after retry');
            }
            
            return this.parseMapResponse(retryData);
          }
        }
        throw new Error('No map data in response - received candidates but no valid ctc parameter');
      }

      const map = data.map;
      if (!map || !map.img) {
        throw new Error('No map data in response');
      }

      return this.parseMapResponse(data);
    } catch (error) {
      logger.error('[StaticMaps] Error:', error);
      throw error;
    }
  }

  /**
   * Parse map response into StaticMapResult
   */
  private parseMapResponse(data: CercaliaStaticMapResponse): StaticMapResult {
    const map = data.map!;
    const img = map.img!;
    const href = img['@href'];
    const baseUrl = new URL(this.config.baseUrl).origin;
    const imageUrl = `${baseUrl}${href}`;

    // Parse extent from response
    let responseExtent: StaticMapExtent | undefined;
    if (img.extent?.coord && img.extent.coord.length >= 2) {
      responseExtent = {
        upperLeft: {
          lat: parseFloat(img.extent.coord[0]['@y']),
          lng: parseFloat(img.extent.coord[0]['@x']),
        },
        lowerRight: {
          lat: parseFloat(img.extent.coord[1]['@y']),
          lng: parseFloat(img.extent.coord[1]['@x']),
        },
      };
    }

    // Parse center
    let center: Coordinate | undefined;
    if (img['@center']) {
      const [lng, lat] = img['@center'].split(',').map(parseFloat);
      center = { lat, lng };
    }

    // Parse label
    let label: string | undefined;
    if (map.label?.value) {
      label = map.label.value;
    }

    return {
      imageUrl,
      imagePath: href,
      width: parseInt(img['@width'], 10),
      height: parseInt(img['@height'], 10),
      format: img['@format'] as 'gif' | 'png' | 'jpg',
      scale: parseInt(img['@scale'], 10),
      center,
      extent: responseExtent,
      label,
    };
  }

  /**
   * Generate a map centered on a city with a label
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateCityMap('Girona', 'ESP', { width: 350, height: 250 });
   * logger.info(result.imageUrl); // Full URL to download the image
   * ```
   */
  async generateCityMap(
    cityName: string,
    countryCode: string = 'ESP',
    options?: { width?: number; height?: number }
  ): Promise<StaticMapResult> {
    return this.generateMap({
      cityName,
      countryCode,
      width: options?.width,
      height: options?.height,
    });
  }

  /**
   * Generate a map with a circle shape
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateMapWithCircle(
   *   { lat: 41.439132726, lng: 2.003108336 },
   *   2000, // radius in meters
   *   {
   *     outlineColor: { r: 255, g: 0, b: 0, a: 128 },
   *     fillColor: { r: 0, g: 255, b: 0, a: 128 },
   *   }
   * );
   * ```
   */
  async generateMapWithCircle(
    center: Coordinate,
    radius: number,
    style?: {
      outlineColor?: RGBAColor;
      outlineSize?: number;
      fillColor?: RGBAColor;
    },
    options?: { width?: number; height?: number }
  ): Promise<StaticMapResult> {
    const circle: StaticMapCircle = {
      type: 'CIRCLE',
      center,
      radius,
      outlineColor: style?.outlineColor || { r: 255, g: 0, b: 0 },
      outlineSize: style?.outlineSize || 2,
      fillColor: style?.fillColor || { r: 0, g: 255, b: 0, a: 128 },
    };

    return this.generateMap({
      center,
      shapes: [circle],
      width: options?.width,
      height: options?.height,
      coordinateSystem: 'gdd',
    });
  }

  /**
   * Generate a map with a rectangle shape
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateMapWithRectangle(
   *   { lat: 41.98, lng: 2.82 }, // upper left
   *   { lat: 41.96, lng: 2.84 }, // lower right
   * );
   * ```
   */
  async generateMapWithRectangle(
    upperLeft: Coordinate,
    lowerRight: Coordinate,
    style?: {
      outlineColor?: RGBAColor;
      outlineSize?: number;
      fillColor?: RGBAColor;
    },
    options?: { width?: number; height?: number; cityName?: string }
  ): Promise<StaticMapResult> {
    const rectangle: StaticMapRectangle = {
      type: 'RECTANGLE',
      upperLeft,
      lowerRight,
      outlineColor: style?.outlineColor || { r: 255, g: 0, b: 0 },
      outlineSize: style?.outlineSize || 3,
      fillColor: style?.fillColor || { r: 0, g: 255, b: 0, a: 128 },
    };

    return this.generateMap({
      cityName: options?.cityName,
      shapes: [rectangle],
      width: options?.width,
      height: options?.height,
    });
  }

  /**
   * Generate a map with a polyline
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateMapWithPolyline([
   *   { lat: 41.401902461, lng: 2.142455003 },
   *   { lat: 41.404628181, lng: 2.155965665 },
   *   { lat: 41.433339308, lng: 2.179860852 },
   * ]);
   * ```
   */
  async generateMapWithPolyline(
    coordinates: Coordinate[],
    style?: {
      outlineColor?: RGBAColor;
      outlineSize?: number;
    },
    options?: { width?: number; height?: number }
  ): Promise<StaticMapResult> {
    const polyline: StaticMapPolyline = {
      type: 'POLYLINE',
      coordinates,
      outlineColor: style?.outlineColor || { r: 255, g: 0, b: 0 },
      outlineSize: style?.outlineSize || 2,
      fillColor: style?.outlineColor || { r: 255, g: 0, b: 0 },
    };

    // Calculate extent from coordinates
    const lats = coordinates.map(c => c.lat);
    const lngs = coordinates.map(c => c.lng);
    const padding = 0.01; // Add some padding around the polyline

    return this.generateMap({
      extent: {
        upperLeft: { lat: Math.max(...lats) + padding, lng: Math.min(...lngs) - padding },
        lowerRight: { lat: Math.min(...lats) - padding, lng: Math.max(...lngs) + padding },
      },
      shapes: [polyline],
      width: options?.width,
      height: options?.height,
      coordinateSystem: 'gdd',
      labelOp: 0,
    });
  }

  /**
   * Generate a map with markers
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateMapWithMarkers([
   *   { coord: { lat: 41.3851, lng: 2.1734 }, icon: 1 },
   *   { coord: { lat: 41.4034, lng: 2.1741 }, icon: 2 },
   * ]);
   * ```
   */
  async generateMapWithMarkers(
    markers: StaticMapMarker[],
    options?: { width?: number; height?: number }
  ): Promise<StaticMapResult> {
    // Calculate extent from markers
    const lats = markers.map(m => m.coord.lat);
    const lngs = markers.map(m => m.coord.lng);
    const padding = 0.01;

    return this.generateMap({
      extent: {
        upperLeft: { lat: Math.max(...lats) + padding, lng: Math.min(...lngs) - padding },
        lowerRight: { lat: Math.min(...lats) - padding, lng: Math.max(...lngs) + padding },
      },
      markers,
      width: options?.width,
      height: options?.height,
      coordinateSystem: 'gdd',
    });
  }

  /**
   * Generate a map with a label at a specific position
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateMapWithLabel(
   *   { lat: 41.3851, lng: 2.1734 },
   *   'Barcelona',
   * );
   * ```
   */
  async generateMapWithLabel(
    center: Coordinate,
    text: string,
    style?: {
      outlineColor?: RGBAColor;
      outlineSize?: number;
      fillColor?: RGBAColor;
    },
    options?: { width?: number; height?: number }
  ): Promise<StaticMapResult> {
    const label: StaticMapLabel = {
      type: 'LABEL',
      center,
      text,
      outlineColor: style?.outlineColor || { r: 0, g: 0, b: 0 },
      outlineSize: style?.outlineSize || 1,
      fillColor: style?.fillColor || { r: 255, g: 255, b: 255 },
    };

    return this.generateMap({
      center,
      shapes: [label],
      width: options?.width,
      height: options?.height,
      coordinateSystem: 'gdd',
    });
  }

  /**
   * Generate a map with a sector shape
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateMapWithSector(
   *   { lat: 41.3851, lng: 2.1734 },
   *   500, // inner radius
   *   1000, // outer radius
   *   0, // start angle
   *   90, // end angle
   * );
   * ```
   */
  async generateMapWithSector(
    center: Coordinate,
    innerRadius: number,
    outerRadius: number,
    startAngle: number,
    endAngle: number,
    style?: {
      outlineColor?: RGBAColor;
      outlineSize?: number;
      fillColor?: RGBAColor;
    },
    options?: { width?: number; height?: number }
  ): Promise<StaticMapResult> {
    const sector: StaticMapSector = {
      type: 'SECTOR',
      center,
      innerRadius,
      outerRadius,
      startAngle,
      endAngle,
      outlineColor: style?.outlineColor || { r: 255, g: 0, b: 0 },
      outlineSize: style?.outlineSize || 2,
      fillColor: style?.fillColor || { r: 0, g: 255, b: 0, a: 128 },
    };

    return this.generateMap({
      center,
      shapes: [sector],
      width: options?.width,
      height: options?.height,
      coordinateSystem: 'gdd',
    });
  }

  /**
   * Generate a map with a line between two points
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateMapWithLine(
   *   { lat: 41.3851, lng: 2.1734 },
   *   { lat: 41.4034, lng: 2.1741 },
   * );
   * ```
   */
  async generateMapWithLine(
    start: Coordinate,
    end: Coordinate,
    style?: {
      outlineColor?: RGBAColor;
      outlineSize?: number;
    },
    options?: { width?: number; height?: number }
  ): Promise<StaticMapResult> {
    const line: StaticMapLine = {
      type: 'LINE',
      start,
      end,
      outlineColor: style?.outlineColor || { r: 255, g: 0, b: 0 },
      outlineSize: style?.outlineSize || 2,
      fillColor: { r: 0, g: 0, b: 0 }, // Not used for lines
    };

    const padding = 0.01;
    const lats = [start.lat, end.lat];
    const lngs = [start.lng, end.lng];

    return this.generateMap({
      extent: {
        upperLeft: { lat: Math.max(...lats) + padding, lng: Math.min(...lngs) - padding },
        lowerRight: { lat: Math.min(...lats) - padding, lng: Math.max(...lngs) + padding },
      },
      shapes: [line],
      width: options?.width,
      height: options?.height,
      coordinateSystem: 'gdd',
    });
  }

  /**
   * Download the static map image as a buffer
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateCityMap('Barcelona', 'ESP');
   * const imageBuffer = await staticMaps.downloadImage(result.imageUrl);
   * // Save to file or send as response
   * ```
   */
  async downloadImage(imageUrl: string): Promise<ArrayBuffer> {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.status} ${response.statusText}`);
    }
    return response.arrayBuffer();
  }

  /**
   * Generate map and return image data directly
   * 
   * @example
   * ```typescript
   * const result = await staticMaps.generateMapAsImage({
   *   cityName: 'Barcelona',
   *   countryCode: 'ESP',
   *   width: 400,
   *   height: 300,
   * });
   * // result.imageData contains the raw image bytes
   * ```
   */
  async generateMapAsImage(options: Omit<StaticMapOptions, 'returnImage'>): Promise<StaticMapResult> {
    return this.generateMap({
      ...options,
      returnImage: true,
    });
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  /**
   * Format RGBA color to Cercalia format: "R,G,B,A" or "R,G,B"
   */
  private formatColor(color: RGBAColor): string {
    if (color.a !== undefined) {
      return `${color.r},${color.g},${color.b},${color.a}`;
    }
    return `${color.r},${color.g},${color.b}`;
  }

  /**
   * Format markers for molist parameter
   * Format: [Y,X|icon],[Y,X|icon],...
   */
  private formatMarkers(markers: StaticMapMarker[]): string {
    return markers.map(m => {
      const coord = `${m.coord.lat},${m.coord.lng}`;
      if (m.icon !== undefined) {
        return `[${coord}|${m.icon}]`;
      }
      return `[${coord}]`;
    }).join(',');
  }

  /**
   * Format shapes for shape parameter
   * Format: [outline color|outline size|fill color|shape type|specific params],...
   */
  private formatShapes(shapes: StaticMapShape[]): string {
    return shapes.map(shape => this.formatShape(shape)).join(',');
  }

  /**
   * Format a single shape
   */
  private formatShape(shape: StaticMapShape): string {
    const outlineColor = this.formatColor(shape.outlineColor);
    const outlineSize = shape.outlineSize;
    const fillColor = this.formatColor(shape.fillColor);

    switch (shape.type) {
      case 'CIRCLE': {
        const circle = shape as StaticMapCircle;
        // Format: [outlineColor|outlineSize|fillColor|CIRCLE|Y,X|radius]
        return `[${outlineColor}|${outlineSize}|${fillColor}|CIRCLE|${circle.center.lat},${circle.center.lng}|${circle.radius}]`;
      }

      case 'RECTANGLE': {
        const rect = shape as StaticMapRectangle;
        // Format: [outlineColor|outlineSize|fillColor|RECTANGLE|Y1,X1|Y2,X2]
        // Note: The API seems to use UTM coordinates in the example, but we'll use gdd
        return `[${outlineColor}|${outlineSize}|${fillColor}|RECTANGLE|${rect.upperLeft.lat},${rect.upperLeft.lng}|${rect.lowerRight.lat},${rect.lowerRight.lng}]`;
      }

      case 'SECTOR': {
        const sector = shape as StaticMapSector;
        // Format: [outlineColor|outlineSize|fillColor|SECTOR|center|innerRadius|outerRadius|startAngle|endAngle]
        return `[${outlineColor}|${outlineSize}|${fillColor}|SECTOR|${sector.center.lat},${sector.center.lng}|${sector.innerRadius}|${sector.outerRadius}|${sector.startAngle}|${sector.endAngle}]`;
      }

      case 'LINE': {
        const line = shape as StaticMapLine;
        // Format: [outlineColor|outlineSize|fillColor|LINE|startY,startX|endY,endX]
        // Note: Fill color is not used for lines, but we include it for format consistency
        return `[${outlineColor}|${outlineSize}|${fillColor}|LINE|${line.start.lat},${line.start.lng}|${line.end.lat},${line.end.lng}]`;
      }

      case 'POLYLINE': {
        const polyline = shape as StaticMapPolyline;
        // Format: [outlineColor|outlineSize|fillColor|POLYLINE|Y1,X1|Y2,X2|...|Yn,Xn]
        const coords = polyline.coordinates.map((coord: Coordinate) => `${coord.lat},${coord.lng}`).join('|');
        return `[${outlineColor}|${outlineSize}|${fillColor}|POLYLINE|${coords}]`;
      }

      case 'LABEL': {
        const label = shape as StaticMapLabel;
        // Format: [outlineColor|outlineSize|fillColor|LABEL|Y,X|text]
        return `[${outlineColor}|${outlineSize}|${fillColor}|LABEL|${label.center.lat},${label.center.lng}|${label.text}]`;
      }

      default:
        throw new Error(`Unknown shape type: ${(shape as StaticMapShape).type}`);
    }
  }
}
