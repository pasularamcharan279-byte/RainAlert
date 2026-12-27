import { LocationData, RouteResult, RouteStep, TravelMode } from '../types/location';

/**
 * Routing & Directions Service powered by OSRM (Open Source Routing Machine).
 * Public demo server supports driving reliably and returns GeoJSON geometry + steps.
 */

interface OsrmStep {
  distance: number;
  duration: number;
  name?: string;
  maneuver: {
    type?: string;
    modifier?: string;
  };
}

interface OsrmResponse {
  code: string;
  message?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: {
      coordinates: [number, number][]; // [lon, lat]
    };
    legs?: Array<{
      steps?: OsrmStep[];
    }>;
  }>;
}

const MODE_PROFILE: Record<TravelMode, string> = {
  driving: 'driving',
  walking: 'foot',
  cycling: 'bike',
};

// Average speed fallbacks used when the public OSRM demo server returns driving geometry for foot/bike.
const ESTIMATED_SPEED_MPS: Record<TravelMode, number> = {
  driving: 16.5,
  walking: 1.35, // ~4.8 km/h
  cycling: 4.4, // ~16 km/h
};

function formatManeuver(step: OsrmStep): string {
  const type = step.maneuver?.type ?? 'continue';
  const mod = step.maneuver?.modifier ? ` ${step.maneuver.modifier}` : '';
  const road = step.name && step.name.trim().length > 0 ? ` onto ${step.name}` : '';

  switch (type) {
    case 'depart':
      return `Head${mod}${road || ' to start your route'}`;
    case 'arrive':
      return 'Arrive at your destination';
    case 'turn':
      return `Turn${mod}${road}`;
    case 'new name':
      return `Continue${road}`;
    case 'roundabout':
    case 'rotary':
      return `Enter roundabout and exit${mod}${road}`;
    case 'merge':
      return `Merge${mod}${road}`;
    case 'on ramp':
      return `Take ramp${mod}${road}`;
    case 'off ramp':
      return `Take exit${mod}${road}`;
    case 'fork':
      return `Keep${mod} at fork${road}`;
    case 'end of road':
      return `At end of road, turn${mod}${road}`;
    default:
      return `Continue${mod}${road}`;
  }
}

export async function calculateRoute(
  origin: LocationData,
  destination: LocationData,
  mode: TravelMode = 'driving',
  signal?: AbortSignal
): Promise<RouteResult> {
  const profile = MODE_PROFILE[mode];
  const coords = `${origin.lon.toFixed(6)},${origin.lat.toFixed(6)};${destination.lon.toFixed(6)},${destination.lat.toFixed(6)}`;
  const url = `https://router.project-osrm.org/route/v1/${profile}/${coords}?overview=full&geometries=geojson&steps=true`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Routing service unavailable (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as OsrmResponse;
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error(
      data.message || 'No drivable route found between these two locations (they may be separated by water).'
    );
  }

  const route = data.routes[0];
  const coordinates: [number, number][] = route.geometry.coordinates.map(([lon, lat]) => [
    lat,
    lon,
  ]);

  const rawSteps = route.legs?.[0]?.steps ?? [];
  const steps: RouteStep[] = rawSteps.map((s) => ({
    instruction: formatManeuver(s),
    distance: s.distance,
    duration: s.duration,
    name: s.name,
    maneuverType: s.maneuver?.type,
    modifier: s.maneuver?.modifier,
  }));

  let duration = route.duration;
  let note: string | undefined;

  // Note: router.project-osrm.org currently routes all profiles with the car graph.
  // Detect when non-driving returns unrealistic highway speed and adjust transparently.
  if (mode !== 'driving' && route.distance > 0) {
    const impliedSpeed = route.distance / Math.max(route.duration, 1);
    if (impliedSpeed > ESTIMATED_SPEED_MPS[mode] * 1.45) {
      duration = route.distance / ESTIMATED_SPEED_MPS[mode];
      note = `Duration estimated for ${mode} speed along the primary road network.`;
    }
  }

  return {
    origin,
    destination,
    mode,
    distance: route.distance,
    duration,
    coordinates,
    steps,
    note,
  };
}
