import { LocationData, SavedPlace } from '../types/location';

const SAVED_KEY = 'world_explorer_saved_places_v1';
const RECENT_KEY = 'world_explorer_recent_searches_v1';
const MAX_RECENT = 8;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
  }
}

export function loadSavedPlaces(): SavedPlace[] {
  const items = safeRead<SavedPlace[]>(SAVED_KEY, []);
  return Array.isArray(items) ? items : [];
}

export function persistSavedPlaces(places: SavedPlace[]): void {
  safeWrite(SAVED_KEY, places);
}

export function loadRecentSearches(): LocationData[] {
  const items = safeRead<LocationData[]>(RECENT_KEY, []);
  return Array.isArray(items) ? items : [];
}

export function persistRecentSearches(items: LocationData[]): void {
  safeWrite(RECENT_KEY, items.slice(0, MAX_RECENT));
}
