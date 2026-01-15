import type { Coordinate } from './common.js';

export interface RGBAColor {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface StaticMapMarker {
  coord: Coordinate;
  icon?: number;
}

export interface StaticMapExtent {
  upperLeft: Coordinate;
  lowerRight: Coordinate;
}

export interface StaticMapShapeBase {
  type: 'CIRCLE' | 'RECTANGLE' | 'SECTOR' | 'LINE' | 'POLYLINE' | 'LABEL';
  outlineColor: RGBAColor;
  outlineSize: number;
  fillColor: RGBAColor;
}

export interface StaticMapCircle extends StaticMapShapeBase {
  type: 'CIRCLE';
  center: Coordinate;
  radius: number;
}

export interface StaticMapRectangle extends StaticMapShapeBase {
  type: 'RECTANGLE';
  upperLeft: Coordinate;
  lowerRight: Coordinate;
}

export interface StaticMapSector extends StaticMapShapeBase {
  type: 'SECTOR';
  center: Coordinate;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
  endAngle: number;
}

export interface StaticMapLine extends StaticMapShapeBase {
  type: 'LINE';
  start: Coordinate;
  end: Coordinate;
}

export interface StaticMapPolyline extends StaticMapShapeBase {
  type: 'POLYLINE';
  coordinates: Coordinate[];
}

export interface StaticMapLabel extends StaticMapShapeBase {
  type: 'LABEL';
  center: Coordinate;
  text: string;
}

export type StaticMapShape =
  | StaticMapCircle
  | StaticMapRectangle
  | StaticMapSector
  | StaticMapLine
  | StaticMapPolyline
  | StaticMapLabel;

export interface StaticMapOptions {
  width?: number;
  height?: number;
  cityName?: string;
  countryCode?: string;
  coordinateSystem?: 'gdd' | string;
  extent?: StaticMapExtent;
  center?: Coordinate;
  labelOp?: 0 | 1;
  markers?: StaticMapMarker[];
  shapes?: StaticMapShape[];
  returnImage?: boolean;
}

export interface StaticMapResult {
  imageUrl?: string;
  imagePath?: string;
  width?: number;
  height?: number;
  format?: 'gif' | 'png' | 'jpg';
  scale?: number;
  center?: Coordinate;
  extent?: StaticMapExtent;
  label?: string;
  imageData?: ArrayBuffer;
}
