import L from 'leaflet';
import { MapTileConfig, NearbyCategory } from '../../types/location';

export const MAP_STYLES: MapTileConfig[] = [
  {
    id: 'dark',
    label: 'Midnight',
    description: 'CARTO Dark Matter',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
    subdomains: 'abcd',
  },
  {
    id: 'voyager',
    label: 'Voyager',
    description: 'CARTO Color Atlas',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
    subdomains: 'abcd',
  },
  {
    id: 'osm',
    label: 'Standard',
    description: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
  {
    id: 'topo',
    label: 'Terrain',
    description: 'OpenTopoMap',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, SRTM | &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
    maxZoom: 17,
    subdomains: 'abc',
  },
];

export const CATEGORY_COLORS: Record<Exclude<NearbyCategory, 'all'>, string> = {
  attractions: '#6C8CFF',
  restaurants: '#F59E0B',
  parks: '#43D9C5',
  museums: '#C084FC',
  hotels: '#38BDF8',
  cafes: '#FB923C',
  landmarks: '#F472B6',
};

export function createPrimaryPin(color = '#6C8CFF'): L.DivIcon {
  return L.divIcon({
    className: 'explorer-marker-wrapper',
    html: `
      <div style="position:relative;width:36px;height:44px;display:flex;align-items:flex-end;justify-content:center;">
        <span class="marker-ping" style="position:absolute;bottom:4px;width:20px;height:20px;border-radius:9999px;background:${color};opacity:0.45;"></span>
        <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 6px 14px rgba(0,0,0,0.55));position:relative;z-index:2;">
          <path d="M17 1C8.716 1 2 7.716 2 16c0 10.5 15 24 15 24s15-13.5 15-24C32 7.716 25.284 1 17 1Z" fill="${color}" stroke="#F8FAFC" stroke-width="2"/>
          <circle cx="17" cy="16" r="5.5" fill="#080D19"/>
          <circle cx="17" cy="16" r="2.2" fill="#F8FAFC"/>
        </svg>
      </div>
    `,
    iconSize: [36, 44],
    iconAnchor: [18, 42],
    popupAnchor: [0, -38],
  });
}

export function createUserPin(): L.DivIcon {
  return L.divIcon({
    className: 'explorer-marker-wrapper',
    html: `
      <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
        <span class="marker-ping" style="position:absolute;width:24px;height:24px;border-radius:9999px;background:#43D9C5;opacity:0.5;"></span>
        <span style="position:relative;z-index:2;width:14px;height:14px;border-radius:9999px;background:#43D9C5;border:3px solid #080D19;box-shadow:0 0 0 2px #43D9C5,0 4px 12px rgba(0,0,0,0.5);"></span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

export function createCategoryDot(
  color: string,
  active = false
): L.DivIcon {
  const size = active ? 22 : 16;
  return L.divIcon({
    className: 'explorer-marker-wrapper',
    html: `
      <div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2.5px solid #080D19;box-shadow:0 0 ${active ? '16px' : '8px'} ${color}99,0 3px 8px rgba(0,0,0,0.55);transition:transform 0.2s ease;"></div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 4],
  });
}

export function createRoutePin(label: 'A' | 'B', color: string): L.DivIcon {
  return L.divIcon({
    className: 'explorer-marker-wrapper',
    html: `
      <div style="width:28px;height:28px;border-radius:9999px;background:${color};border:2.5px solid #080D19;color:#080D19;font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,0.55);">${label}</div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}
