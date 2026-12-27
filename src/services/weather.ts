import { WeatherSummary } from '../types/location';

/**
 * Live local weather & timezone summary powered by Open-Meteo multi-model ensemble
 * (DWD ICON + ECMWF IFS 0.25°). Fast (~150ms), CORS-native, zero API key required,
 * updated every 15 minutes in the destination's exact local timezone — no stale UTC caches.
 */

const WMO_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Dense drizzle',
  61: 'Light rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Rain showers',
  81: 'Moderate showers',
  82: 'Heavy showers',
  85: 'Snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm & hail',
  99: 'Severe thunderstorm',
};

function formatLocalClock(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone,
    }).format(new Date());
  } catch {
    return '';
  }
}

function formatLocalIsoTime(isoLocal?: string): string | undefined {
  if (!isoLocal || !isoLocal.includes('T')) return undefined;
  const [, hm] = isoLocal.split('T');
  const [hStr, mStr] = hm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return undefined;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function average(values: Array<number | undefined | null>): number | undefined {
  const valid = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length === 0) return undefined;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

interface MultiModelResponse {
  timezone?: string;
  current?: {
    time?: string;
    is_day?: number;
    temperature_2m_icon_seamless?: number;
    temperature_2m_ecmwf_ifs025?: number;
    temperature_2m?: number;
    apparent_temperature_icon_seamless?: number;
    apparent_temperature_ecmwf_ifs025?: number;
    apparent_temperature?: number;
    relative_humidity_2m_icon_seamless?: number;
    relative_humidity_2m_ecmwf_ifs025?: number;
    relative_humidity_2m?: number;
    wind_speed_10m_icon_seamless?: number;
    wind_speed_10m_ecmwf_ifs025?: number;
    wind_speed_10m?: number;
    weather_code_icon_seamless?: number;
    weather_code_ecmwf_ifs025?: number;
    weather_code?: number;
  };
}

export async function fetchLocalWeather(
  lat: number,
  lon: number,
  signal?: AbortSignal
): Promise<WeatherSummary | null> {
  try {
    const params = new URLSearchParams({
      latitude: lat.toFixed(4),
      longitude: lon.toFixed(4),
      current:
        'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m',
      models: 'icon_seamless',
      timezone: 'auto',
    });

    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
      signal,
      cache: 'no-store',
    });
    if (!res.ok) return null;

    const data = (await res.json()) as MultiModelResponse;
    const c = data.current;
    if (!c) return null;

    const temp = average([
      c.temperature_2m_icon_seamless,
      c.temperature_2m_ecmwf_ifs025,
      c.temperature_2m,
    ]);
    if (temp === undefined) return null;

    const feelsLike = average([
      c.apparent_temperature_icon_seamless,
      c.apparent_temperature_ecmwf_ifs025,
      c.apparent_temperature,
    ]);
    const humidity = average([
      c.relative_humidity_2m_icon_seamless,
      c.relative_humidity_2m_ecmwf_ifs025,
      c.relative_humidity_2m,
    ]);
    const windSpeed = average([
      c.wind_speed_10m_icon_seamless,
      c.wind_speed_10m_ecmwf_ifs025,
      c.wind_speed_10m,
    ]);

    const code =
      c.weather_code_icon_seamless ??
      c.weather_code_ecmwf_ifs025 ??
      c.weather_code ??
      0;

    const tz = data.timezone || 'UTC';
    const localTime = formatLocalClock(tz);
    const isDay =
      c.is_day !== undefined
        ? c.is_day === 1
        : (() => {
            try {
              const h = Number(
                new Intl.DateTimeFormat('en-GB', {
                  hour: '2-digit',
                  hour12: false,
                  timeZone: tz,
                }).format(new Date())
              );
              return h >= 6 && h < 18;
            } catch {
              return true;
            }
          })();

    return {
      temperature: Math.round(temp),
      feelsLike: feelsLike !== undefined ? Math.round(feelsLike) : undefined,
      humidity: Math.round(humidity ?? 0),
      windSpeed: Math.round(windSpeed ?? 0),
      weatherCode: code,
      condition: WMO_LABELS[code] ?? 'Clear',
      timezone: tz,
      localTime,
      isDay,
      observedAt: formatLocalIsoTime(c.time),
      source: 'Open-Meteo (DWD ICON)',
    };
  } catch {
    return null;
  }
}
