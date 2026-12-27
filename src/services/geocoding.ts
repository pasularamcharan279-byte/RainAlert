import { LocationData } from '../types/location';
import { makeLocationId } from '../utils/format';

/**
 * Worldwide Geocoding Service
 * Uses Photon (Komoot) and Nominatim (OpenStreetMap) with:
 * - Smart ranking & deduplication so districts/cities/states appear above random POIs
 * - Automatic Photon cooldown when rate-limited (429/503/HTML)
 * - Clean Nominatim query normalization for "district", "mandal", etc.
 * - Abort-aware throttling and in-memory caching
 */

interface PhotonFeature {
  geometry: {
    coordinates: [number, number]; // [lon, lat]
  };
  properties: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    country?: string;
    countrycode?: string;
    state?: string;
    county?: string;
    city?: string;
    town?: string;
    village?: string;
    locality?: string;
    district?: string;
    street?: string;
    housenumber?: string;
    postcode?: string;
    osm_key?: string;
    osm_value?: string;
    type?: string;
    extent?: [number, number, number, number]; // [west, north, east, south]
  };
}

interface NominatimItem {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  category?: string;
  type?: string;
  addresstype?: string;
  boundingbox?: [string, string, string, string]; // [south, north, west, east]
  address?: {
    house_number?: string;
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state_district?: string;
    county?: string;
    state?: string;
    region?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
  };
}

const searchCache = new Map<string, LocationData[]>();
const reverseCache = new Map<string, LocationData>();

let lastNominatimCall = 0;
let photonCooldownUntil = 0;

function abortError(): Error {
  const err = new Error('The operation was aborted.');
  err.name = 'AbortError';
  return err;
}

async function throttleNominatim(signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) throw abortError();
  const minInterval = 950;
  const now = Date.now();
  const wait = minInterval - (now - lastNominatimCall);
  if (wait > 0) {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, wait);
      const onAbort = () => {
        window.clearTimeout(timer);
        reject(abortError());
      };
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }
  if (signal?.aborted) throw abortError();
  lastNominatimCall = Date.now();
}

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json') || ct.includes('geojson');
}

function friendlyPlaceType(raw?: string, category?: string): string | undefined {
  if (!raw && !category) return undefined;
  const val = (raw || '').toLowerCase();
  if (val === 'state_district' || val === 'county') return 'District';
  if (val === 'administrative') {
    return category === 'boundary' ? 'District / Region' : 'Region';
  }
  if (val === 'state' || val === 'province') return 'State';
  if (val === 'city') return 'City';
  if (val === 'town') return 'Town';
  if (val === 'village' || val === 'hamlet') return 'Village';
  if (val === 'suburb' || val === 'neighbourhood' || val === 'locality') return 'Area';
  return raw;
}

function photonToLocation(feature: PhotonFeature): LocationData {
  const [lon, lat] = feature.geometry.coordinates;
  const p = feature.properties;
  const city = p.city || p.town || p.village || p.locality || p.county;
  const streetLine = [p.housenumber, p.street].filter(Boolean).join(' ');
  const name =
    p.name ||
    streetLine ||
    city ||
    p.state ||
    p.country ||
    `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

  const addressParts = [
    streetLine && streetLine !== name ? streetLine : undefined,
    p.district && p.district !== name ? p.district : undefined,
    city && city !== name ? city : undefined,
    p.county && p.county !== name && p.county !== city ? p.county : undefined,
    p.state && p.state !== name && p.state !== city ? p.state : undefined,
    p.postcode,
    p.country && p.country !== name ? p.country : undefined,
  ].filter(Boolean) as string[];

  const address =
    addressParts.length > 0 ? Array.from(new Set(addressParts)).join(', ') : name;
  const displayName = [name, ...Array.from(new Set(addressParts))].filter(Boolean).join(', ');

  let boundingBox: [number, number, number, number] | undefined;
  if (p.extent && p.extent.length === 4) {
    const [west, north, east, south] = p.extent;
    boundingBox = [south, west, north, east];
  }

  return {
    id: p.osm_id ? `photon_${p.osm_type || 'n'}_${p.osm_id}` : makeLocationId(lat, lon, name),
    name,
    displayName,
    address,
    country: p.country,
    countryCode: p.countrycode?.toUpperCase(),
    state: p.state || p.county,
    city,
    postcode: p.postcode,
    lat,
    lon,
    category: p.osm_key,
    type: friendlyPlaceType(p.type || p.osm_value, p.osm_key),
    source: 'photon',
    boundingBox,
  };
}

function nominatimToLocation(item: NominatimItem): LocationData {
  const lat = parseFloat(item.lat);
  const lon = parseFloat(item.lon);
  const addr = item.address || {};
  const city = addr.city || addr.town || addr.village || addr.municipality || addr.county;
  const primaryPart = item.display_name.split(',')[0]?.trim();
  const name = item.name || primaryPart || city || addr.country || 'Selected Location';

  const streetLine = [addr.house_number, addr.road].filter(Boolean).join(' ');
  const parts = [
    streetLine && streetLine !== name ? streetLine : undefined,
    addr.suburb || addr.neighbourhood,
    addr.state_district && addr.state_district !== name ? addr.state_district : undefined,
    city && city !== name ? city : undefined,
    addr.state && addr.state !== name ? addr.state : addr.region,
    addr.postcode,
    addr.country && addr.country !== name ? addr.country : undefined,
  ].filter(Boolean) as string[];

  let boundingBox: [number, number, number, number] | undefined;
  if (item.boundingbox && item.boundingbox.length === 4) {
    const [south, north, west, east] = item.boundingbox.map(Number);
    boundingBox = [south, west, north, east];
  }

  const labelType = friendlyPlaceType(item.addresstype || item.type, item.category);

  return {
    id: `nom_${item.place_id}`,
    name,
    displayName: item.display_name,
    address: parts.length > 0 ? Array.from(new Set(parts)).join(', ') : item.display_name,
    country: addr.country,
    countryCode: addr.country_code?.toUpperCase(),
    state: addr.state || addr.region || addr.state_district || addr.county,
    city,
    postcode: addr.postcode,
    lat,
    lon,
    category: item.category,
    type: labelType,
    source: 'nominatim',
    boundingBox,
  };
}

function rankPlace(loc: LocationData, isAdminQuery: boolean): number {
  const cat = (loc.category || '').toLowerCase();
  const typ = (loc.type || '').toLowerCase();
  let score = 0;

  if (typ.includes('district') || typ.includes('state') || typ.includes('region')) {
    score += isAdminQuery ? 100 : 40;
  } else if (cat === 'boundary') {
    score += isAdminQuery ? 90 : 35;
  } else if (typ === 'city' || typ === 'town') {
    score += 38;
  } else if (typ === 'village' || typ === 'area') {
    score += 18;
  } else if (cat === 'amenity' || cat === 'building' || cat === 'highway') {
    score -= isAdminQuery ? 30 : 5;
  }

  return score;
}

function dedupeAndRank(items: LocationData[], isAdminQuery: boolean, limit: number): LocationData[] {
  const seen = new Set<string>();
  const unique: LocationData[] = [];

  const sorted = [...items].sort((a, b) => rankPlace(b, isAdminQuery) - rankPlace(a, isAdminQuery));

  for (const item of sorted) {
    const key = [
      item.name.trim().toLowerCase(),
      (item.state || '').trim().toLowerCase(),
      (item.country || '').trim().toLowerCase(),
      (item.type || '').trim().toLowerCase(),
      item.lat.toFixed(1),
      item.lon.toFixed(1),
    ].join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
    if (unique.length >= limit) break;
  }

  return unique;
}

async function queryNominatim(
  q: string,
  limit: number,
  signal?: AbortSignal
): Promise<LocationData[]> {
  await throttleNominatim(signal);
  const nomParams = new URLSearchParams({
    q,
    format: 'jsonv2',
    addressdetails: '1',
    limit: String(Math.max(limit, 8)),
    'accept-language': 'en',
  });

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${nomParams.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`Location search failed (HTTP ${res.status}). Please try again.`);
  }
  if (!isJsonResponse(res)) {
    throw new Error('Geocoding service returned an unexpected response.');
  }

  const data = (await res.json()) as NominatimItem[];
  return data.map(nominatimToLocation);
}

async function queryPhoton(
  q: string,
  limit: number,
  signal?: AbortSignal,
  biasLat?: number,
  biasLon?: number
): Promise<LocationData[]> {
  if (Date.now() < photonCooldownUntil) return [];

  const params = new URLSearchParams({
    q,
    limit: String(Math.max(limit, 10)),
    lang: 'en',
  });
  if (typeof biasLat === 'number' && typeof biasLon === 'number') {
    params.set('lat', biasLat.toFixed(2));
    params.set('lon', biasLon.toFixed(2));
  }

  const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok || !isJsonResponse(res)) {
    // Pause Photon briefly when rate-limited (429/503/HTML) so we don't stall searches.
    photonCooldownUntil = Date.now() + 12000;
    return [];
  }

  const data = (await res.json()) as { features?: PhotonFeature[] };
  return (data.features ?? []).map(photonToLocation);
}

const ADMIN_KEYWORD_RE = /\b(district|dist\.?|mandal|taluk|tehsil|county|state|province|division)\b/i;

function normalizeDistrictQuery(q: string): string {
  return q
    .replace(/\b(district|dist\.?)\b/gi, '')
    .replace(/\brangareddy\b/gi, 'Ranga Reddy')
    .replace(/\bhanamkonda\b/gi, 'Hanumakonda')
    .replace(/\bkumaram\s+bheem(\s+asifabad)?\b/gi, 'Asifabad')
    .replace(/\bkomaram\s+bheem(\s+asifabad)?\b/gi, 'Asifabad')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function searchLocations(
  query: string,
  options?: {
    limit?: number;
    signal?: AbortSignal;
    biasLat?: number;
    biasLon?: number;
  }
): Promise<LocationData[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const limit = options?.limit ?? 7;
  const cacheKey = `${trimmed.toLowerCase()}|${limit}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  const isAdminQuery =
    ADMIN_KEYWORD_RE.test(trimmed) ||
    /\b(rangareddy|hanamkonda|k[ou]maram\s+bheem)\b/i.test(trimmed);

  const normalized = normalizeDistrictQuery(trimmed);
  let results: LocationData[] = [];

  // For district/mandal/state queries, Nominatim returns far cleaner administrative boundaries
  // instead of random hospitals or buildings containing the word "district".
  if (isAdminQuery) {
    try {
      results = await queryNominatim(trimmed, limit, options?.signal);
      const hasAdminHit = results.some(
        (r) =>
          r.category === 'boundary' ||
          (r.type || '').toLowerCase().includes('district') ||
          (r.type || '').toLowerCase().includes('city') ||
          (r.type || '').toLowerCase().includes('town') ||
          (r.type || '').toLowerCase().includes('state')
      );
      if ((!hasAdminHit || results.length === 0) && normalized && normalized !== trimmed) {
        const extra = await queryNominatim(normalized, limit, options?.signal);
        results = [...extra, ...results];
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
    }

    if (results.length === 0) {
      try {
        results = await queryPhoton(
          normalized || trimmed,
          limit,
          options?.signal,
          options?.biasLat,
          options?.biasLon
        );
      } catch (err) {
        if ((err as Error).name === 'AbortError') throw err;
      }
    }
  } else {
    // Attempt 1: Photon (fast type-ahead search)
    try {
      results = await queryPhoton(
        trimmed,
        limit,
        options?.signal,
        options?.biasLat,
        options?.biasLon
      );
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
    }

    // Attempt 2: Nominatim fallback (when Photon is empty or rate-limited)
    if (results.length === 0) {
      results = await queryNominatim(trimmed, limit, options?.signal);
    }
  }

  const ranked = dedupeAndRank(results, isAdminQuery, limit);
  if (ranked.length > 0) {
    searchCache.set(cacheKey, ranked);
  }
  return ranked;
}

export async function reverseGeocode(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<LocationData> {
  const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
  const cached = reverseCache.get(key);
  if (cached) return cached;

  // Attempt 1: Photon reverse (skip if cooling down)
  if (Date.now() >= photonCooldownUntil) {
    try {
      const res = await fetch(
        `https://photon.komoot.io/reverse?lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&lang=en`,
        { signal, headers: { Accept: 'application/json' } }
      );
      if (res.ok && isJsonResponse(res)) {
        const data = (await res.json()) as { features?: PhotonFeature[] };
        const first = data.features?.[0];
        if (first) {
          const loc = photonToLocation(first);
          const exact: LocationData = { ...loc, lat, lon };
          reverseCache.set(key, exact);
          return exact;
        }
      } else {
        photonCooldownUntil = Date.now() + 12000;
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
    }
  }

  // Attempt 2: Nominatim reverse
  try {
    await throttleNominatim(signal);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&format=jsonv2&addressdetails=1&accept-language=en`,
      { signal, headers: { Accept: 'application/json' } }
    );
    if (res.ok && isJsonResponse(res)) {
      const data = (await res.json()) as NominatimItem;
      if (data && data.lat && data.lon) {
        const loc = nominatimToLocation(data);
        const exact: LocationData = { ...loc, lat, lon };
        reverseCache.set(key, exact);
        return exact;
      }
    }
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
  }

  return {
    id: makeLocationId(lat, lon, 'pinned'),
    name: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
    displayName: `${lat.toFixed(5)}°, ${lon.toFixed(5)}°`,
    address: `Coordinates: ${lat.toFixed(5)}, ${lon.toFixed(5)}`,
    lat,
    lon,
    source: 'manual',
    category: 'coordinate',
    type: 'point',
  };
}
