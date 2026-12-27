import { NearbyCategory, NearbyPlace } from '../types/location';
import { haversineDistanceMeters, makeLocationId } from '../utils/format';

/**
 * Nearby Places discovery service using OpenStreetMap Overpass API
 * with an automatic mirror endpoint and Nominatim bounded fallback.
 */

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

interface OverpassElement {
  id: number;
  type: 'node' | 'way' | 'relation';
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const nearbyCache = new Map<string, NearbyPlace[]>();

function classifyTags(tags: Record<string, string>): Exclude<NearbyCategory, 'all'> | null {
  if (tags.tourism === 'museum' || tags.amenity === 'arts_centre') return 'museums';
  if (
    tags.tourism === 'hotel' ||
    tags.tourism === 'resort' ||
    tags.tourism === 'guest_house' ||
    tags.tourism === 'hostel'
  ) {
    return 'hotels';
  }
  if (tags.amenity === 'restaurant' || tags.amenity === 'fast_food' || tags.amenity === 'food_court') {
    return 'restaurants';
  }
  if (tags.amenity === 'cafe' || tags.amenity === 'bakery') return 'cafes';
  if (tags.leisure === 'park' || tags.leisure === 'garden' || tags.leisure === 'nature_reserve') {
    return 'parks';
  }
  if (
    tags.historic === 'monument' ||
    tags.historic === 'memorial' ||
    tags.historic === 'castle' ||
    tags.historic === 'ruins' ||
    tags.historic === 'archaeological_site' ||
    tags.man_made === 'tower'
  ) {
    return 'landmarks';
  }
  if (
    tags.tourism === 'attraction' ||
    tags.tourism === 'viewpoint' ||
    tags.tourism === 'gallery' ||
    tags.tourism === 'theme_park' ||
    tags.tourism === 'zoo'
  ) {
    return 'attractions';
  }
  return null;
}

function buildOverpassQuery(
  lat: number,
  lon: number,
  radiusMeters: number,
  category: NearbyCategory
): string {
  const r = Math.min(Math.max(radiusMeters, 500), 15000);
  const around = `(around:${r},${lat.toFixed(5)},${lon.toFixed(5)})`;

  const selectors: string[] = [];
  if (category === 'all' || category === 'attractions') {
    selectors.push(`node["tourism"~"attraction|viewpoint|gallery|zoo|theme_park"]${around};`);
    selectors.push(`way["tourism"~"attraction|viewpoint|gallery"]${around};`);
  }
  if (category === 'all' || category === 'restaurants') {
    selectors.push(`node["amenity"="restaurant"]${around};`);
  }
  if (category === 'all' || category === 'cafes') {
    selectors.push(`node["amenity"="cafe"]${around};`);
  }
  if (category === 'all' || category === 'parks') {
    selectors.push(`node["leisure"~"park|garden"]${around};`);
    selectors.push(`way["leisure"~"park|garden"]${around};`);
  }
  if (category === 'all' || category === 'museums') {
    selectors.push(`node["tourism"="museum"]${around};`);
    selectors.push(`way["tourism"="museum"]${around};`);
  }
  if (category === 'all' || category === 'hotels') {
    selectors.push(`node["tourism"~"hotel|resort|guest_house"]${around};`);
  }
  if (category === 'all' || category === 'landmarks') {
    selectors.push(`node["historic"~"monument|memorial|castle|ruins"]${around};`);
    selectors.push(`way["historic"~"monument|castle|ruins"]${around};`);
  }

  return `[out:json][timeout:18];(\n${selectors.join('\n')}\n);out center 80;`;
}

function elementToNearbyPlace(
  el: OverpassElement,
  originLat: number,
  originLon: number
): NearbyPlace | null {
  const tags = el.tags || {};
  const name = tags['name:en'] || tags.name;
  if (!name) return null;

  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  if (typeof lat !== 'number' || typeof lon !== 'number') return null;

  const nearbyCategory = classifyTags(tags);
  if (!nearbyCategory) return null;

  const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
  const city = tags['addr:city'] || tags['addr:town'] || tags['addr:suburb'];
  const addressParts = [street, city, tags['addr:state'], tags['addr:country']].filter(Boolean);

  return {
    id: `ovp_${el.type}_${el.id}`,
    name,
    displayName: addressParts.length > 0 ? `${name}, ${addressParts.join(', ')}` : name,
    address:
      addressParts.length > 0
        ? addressParts.join(', ')
        : `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`,
    city,
    state: tags['addr:state'],
    country: tags['addr:country'],
    postcode: tags['addr:postcode'],
    lat,
    lon,
    category: tags.tourism || tags.amenity || tags.leisure || tags.historic,
    type: nearbyCategory,
    source: 'overpass',
    distanceMeters: haversineDistanceMeters(originLat, originLon, lat, lon),
    nearbyCategory,
    website: tags.website || tags['contact:website'],
    phone: tags.phone || tags['contact:phone'],
    openingHours: tags.opening_hours,
    cuisine: tags.cuisine,
    tags,
  };
}

const CATEGORY_FALLBACK_QUERY: Record<NearbyCategory, string> = {
  all: 'tourist attraction',
  attractions: 'attraction',
  restaurants: 'restaurant',
  parks: 'park',
  museums: 'museum',
  hotels: 'hotel',
  cafes: 'cafe',
  landmarks: 'monument',
};

async function nominatimFallback(
  lat: number,
  lon: number,
  radiusMeters: number,
  category: NearbyCategory,
  signal?: AbortSignal
): Promise<NearbyPlace[]> {
  const deltaLat = radiusMeters / 111000;
  const deltaLon = radiusMeters / (111000 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const viewbox = [
    (lon - deltaLon).toFixed(4),
    (lat + deltaLat).toFixed(4),
    (lon + deltaLon).toFixed(4),
    (lat - deltaLat).toFixed(4),
  ].join(',');

  const q = CATEGORY_FALLBACK_QUERY[category];
  const params = new URLSearchParams({
    q,
    format: 'jsonv2',
    bounded: '1',
    viewbox,
    limit: '25',
    addressdetails: '1',
    'accept-language': 'en',
  });

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error('Unable to load nearby places right now.');

  const rows = (await res.json()) as Array<{
    place_id: number;
    lat: string;
    lon: string;
    name?: string;
    display_name: string;
    address?: Record<string, string>;
  }>;

  const fallbackCat: Exclude<NearbyCategory, 'all'> =
    category === 'all' ? 'attractions' : category;

  return rows.map((row) => {
    const pLat = parseFloat(row.lat);
    const pLon = parseFloat(row.lon);
    const name = row.name || row.display_name.split(',')[0].trim();
    return {
      id: `nom_poi_${row.place_id}`,
      name,
      displayName: row.display_name,
      address: row.display_name,
      city: row.address?.city || row.address?.town,
      country: row.address?.country,
      lat: pLat,
      lon: pLon,
      source: 'nominatim',
      category: fallbackCat,
      type: fallbackCat,
      nearbyCategory: fallbackCat,
      distanceMeters: haversineDistanceMeters(lat, lon, pLat, pLon),
    };
  });
}

export async function fetchNearbyPlaces(
  lat: number,
  lon: number,
  options?: {
    category?: NearbyCategory;
    radiusMeters?: number;
    signal?: AbortSignal;
  }
): Promise<NearbyPlace[]> {
  const category = options?.category ?? 'all';
  const radiusMeters = options?.radiusMeters ?? 3000;
  const cacheKey = `${lat.toFixed(3)}|${lon.toFixed(3)}|${radiusMeters}|${category}`;
  const cached = nearbyCache.get(cacheKey);
  if (cached) return cached;

  const query = buildOverpassQuery(lat, lon, radiusMeters, category);

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 14000);
      const onExternalAbort = () => controller.abort();
      options?.signal?.addEventListener('abort', onExternalAbort, { once: true });

      const res = await fetch(endpoint, {
        method: 'POST',
        body: new URLSearchParams({ data: query }),
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      options?.signal?.removeEventListener('abort', onExternalAbort);

      if (!res.ok) continue;

      const data = (await res.json()) as { elements?: OverpassElement[] };
      const seen = new Set<string>();
      const results: NearbyPlace[] = [];

      for (const el of data.elements ?? []) {
        const place = elementToNearbyPlace(el, lat, lon);
        if (!place) continue;
        const dedupeKey = `${place.name.toLowerCase()}_${place.nearbyCategory}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        results.push(place);
      }

      results.sort((a, b) => a.distanceMeters - b.distanceMeters);
      const trimmed = results.slice(0, 48);
      if (trimmed.length > 0) {
        nearbyCache.set(cacheKey, trimmed);
        return trimmed;
      }
      // If Overpass returned 0 elements, try Nominatim fallback once
      break;
    } catch (err) {
      if (options?.signal?.aborted) throw err;
      // Try next mirror or fallback
    }
  }

  const fallback = await nominatimFallback(lat, lon, radiusMeters, category, options?.signal);
  const sorted = fallback.sort((a, b) => a.distanceMeters - b.distanceMeters);
  // Deduplicate by id fallback
  const unique = sorted.filter(
    (item, idx, arr) =>
      arr.findIndex(
        (x) =>
          makeLocationId(x.lat, x.lon, x.name) === makeLocationId(item.lat, item.lon, item.name)
      ) === idx
  );
  nearbyCache.set(cacheKey, unique);
  return unique;
}
