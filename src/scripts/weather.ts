/** The weather in downtown Chihuahua right now, from Open-Meteo. */
const URL =
  'https://api.open-meteo.com/v1/forecast?latitude=28.6353&longitude=-106.0777&current=temperature_2m,cloud_cover,weather_code,wind_speed_10m,wind_direction_10m';
/** Open-Meteo updates it this often. */
const EVERY = 15 * 60_000;

export type Kind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'thunder';

export interface Weather {
  kind: Kind;
  celsius: number;
  /** 0–1. */
  cloud: number;
  /** How hard it rains or snows, 0–1. */
  fall: number;
  /** km/h, and the bearing the wind comes from. */
  wind: number;
  from: number;
}

/** WMO codes: what falls from the sky, and how hard. */
const FALLS: Record<number, [Kind, number]> = {
  ...Object.fromEntries([51, 53, 55, 56, 57].map((code) => [code, ['rain', 0.35]])),
  ...Object.fromEntries([61, 66, 80].map((code) => [code, ['rain', 0.5]])),
  ...Object.fromEntries([63, 81].map((code) => [code, ['rain', 0.75]])),
  ...Object.fromEntries([65, 67, 82].map((code) => [code, ['rain', 1]])),
  ...Object.fromEntries([71, 77, 85].map((code) => [code, ['snow', 0.45]])),
  ...Object.fromEntries([73, 75, 86].map((code) => [code, ['snow', 0.9]])),
  95: ['thunder', 0.85],
  96: ['thunder', 1],
  99: ['thunder', 1],
};

function read(now: Record<string, unknown>): Weather {
  const number = (key: string) => {
    const value = now[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Open-Meteo sent no ${key}`);
    return value;
  };
  const code = number('weather_code');
  const [falls, fall] = FALLS[code] ?? [undefined, 0];
  const cover = number('cloud_cover') / 100;
  return {
    kind: falls ?? (code === 45 || code === 48 ? 'fog' : cover < 0.15 ? 'clear' : cover < 0.7 ? 'partly' : 'cloudy'),
    celsius: Math.round(number('temperature_2m')) || 0, // Never "-0".
    // Rain needs somewhere to fall from, even when the station sees gaps.
    cloud: fall ? Math.max(cover, 0.85) : cover < 0.05 ? 0 : cover,
    fall,
    wind: number('wind_speed_10m'),
    from: number('wind_direction_10m'),
  };
}

/** Calls `tell` with the weather now and each time it is updated, while someone is looking. When it can't be known, it isn't called. */
export function watchWeather(tell: (weather: Weather) => void) {
  let asked = -Infinity;
  const ask = async () => {
    if (document.hidden || Date.now() - asked < EVERY) return;
    asked = Date.now();
    try {
      const answer = await fetch(URL, { signal: AbortSignal.timeout(10_000), credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (answer.ok) tell(read((await answer.json()).current));
    } catch {}
  };
  ask();
  setInterval(ask, 60_000);
  document.addEventListener('visibilitychange', ask);
}
