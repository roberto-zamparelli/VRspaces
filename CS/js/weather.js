// Current weather at Formentor from Open-Meteo (free, no key; CC BY 4.0), refreshed every 15 minutes,
// with presets that replace it on request. Values: cover 0..1, rain mm/h, wind km/h, windDir (deg, from).
export const SITE = { lat: 39.929, lng: 3.124 };
const URL_API = `https://api.open-meteo.com/v1/forecast?latitude=${SITE.lat}&longitude=${SITE.lng}` +
  '&current=temperature_2m,weather_code,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=Europe%2FMadrid';

export const PRESETS = {
  sereno: { code: 0, cover: 0.05, rain: 0, wind: 8, windDir: 30 },
  'poco nuvoloso': { code: 2, cover: 0.35, rain: 0, wind: 12, windDir: 30 },
  nuvoloso: { code: 3, cover: 0.7, rain: 0, wind: 18, windDir: 300 },
  coperto: { code: 3, cover: 1, rain: 0, wind: 20, windDir: 300 },
  nebbia: { code: 45, cover: 0.9, rain: 0, wind: 4, windDir: 90 },
  pioggia: { code: 63, cover: 1, rain: 4, wind: 28, windDir: 220 },
  temporale: { code: 95, cover: 1, rain: 9, wind: 45, windDir: 220 },
};

// WMO weather codes in Italian.
const CODES = [[0, 'sereno'], [1, 'quasi sereno'], [2, 'poco nuvoloso'], [3, 'coperto'], [45, 'nebbia'], [48, 'nebbia con brina'],
  [51, 'pioviggine leggera'], [53, 'pioviggine'], [55, 'pioviggine intensa'], [56, 'pioviggine gelata'], [57, 'pioviggine gelata'],
  [61, 'pioggia leggera'], [63, 'pioggia'], [65, 'pioggia forte'], [66, 'pioggia gelata'], [67, 'pioggia gelata'],
  [71, 'neve leggera'], [73, 'neve'], [75, 'neve forte'], [77, 'nevischio'], [80, 'rovesci leggeri'], [81, 'rovesci'], [82, 'rovesci violenti'],
  [85, 'rovesci di neve'], [86, 'rovesci di neve'], [95, 'temporale'], [96, 'temporale con grandine'], [99, 'temporale con grandine']];
export const describe = code => (CODES.find(c => c[0] === code) || [0, '—'])[1];
export const isFog = code => code === 45 || code === 48;
export const isStorm = code => code >= 95;
export const isSnow = code => (code >= 71 && code <= 77) || code === 85 || code === 86;

export function createWeather(onChange) {
  const state = { live: null, preset: null, error: false };
  const current = () => state.preset ? { ...PRESETS[state.preset], temp: state.live?.temp ?? null, preset: true } : state.live || { ...PRESETS['poco nuvoloso'], temp: null, fallback: true };
  async function refresh() {
    try {
      const r = await fetch(URL_API);
      if (!r.ok) throw new Error(r.status);
      const c = (await r.json()).current;
      let rain = c.precipitation || 0;
      // WMO codes say "rain" even when the hourly amount rounds to zero
      if (!rain && ((c.weather_code >= 51 && c.weather_code <= 67) || c.weather_code >= 80)) rain = c.weather_code % 10 >= 5 ? 3 : 1;
      state.live = { code: c.weather_code, cover: (c.cloud_cover ?? 30) / 100, rain, wind: c.wind_speed_10m ?? 10, windDir: c.wind_direction_10m ?? 0, temp: c.temperature_2m };
      state.error = false;
    } catch (e) { state.error = true; }
    onChange(current(), state);
  }
  refresh();
  setInterval(refresh, 15 * 60000);
  return {
    get: current, state,
    setPreset(name) { state.preset = PRESETS[name] ? name : null; onChange(current(), state); },
  };
}
