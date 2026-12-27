export interface LocationData {
  id: string;
  name: string;
  displayName: string;
  address: string;
  country?: string;
  countryCode?: string;
  state?: string;
  city?: string;
  postcode?: string;
  lat: number;
  lon: number;
  category?: string;
  type?: string;
  source: 'photon' | 'nominatim' | 'overpass' | 'geolocation' | 'manual';
  boundingBox?: [number, number, number, number]; // [south, west, north, east]
  tags?: Record<string, string>;
}

export interface SavedPlace extends LocationData {
  savedAt: string;
  notes?: string;
  collection?: string;
}

export type NearbyCategory =
  | 'all'
  | 'attractions'
  | 'restaurants'
  | 'parks'
  | 'museums'
  | 'hotels'
  | 'cafes'
  | 'landmarks';

export interface NearbyPlace extends LocationData {
  distanceMeters: number;
  nearbyCategory: Exclude<NearbyCategory, 'all'>;
  website?: string;
  phone?: string;
  openingHours?: string;
  cuisine?: string;
}

export type TravelMode = 'driving' | 'walking' | 'cycling';

export interface RouteStep {
  instruction: string;
  distance: number; // meters
  duration: number; // seconds
  name?: string;
  maneuverType?: string;
  modifier?: string;
}

export interface RouteResult {
  origin: LocationData;
  destination: LocationData;
  mode: TravelMode;
  distance: number; // meters
  duration: number; // seconds
  coordinates: [number, number][]; // [lat, lon]
  steps: RouteStep[];
  note?: string;
}

export type MapStyleId = 'dark' | 'voyager' | 'osm' | 'topo';

export interface MapTileConfig {
  id: MapStyleId;
  label: string;
  description: string;
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string;
}

export interface WeatherSummary {
  temperature: number;
  feelsLike?: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  condition: string;
  timezone: string;
  localTime: string;
  isDay: boolean;
  observedAt?: string;
  source?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'error' | 'warning';
}
