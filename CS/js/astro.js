// Sun and moon positions, moon phase and sidereal time, after the formulas in V. Agafonkin's SunCalc
// (themselves from "Astronomy Answers" by Aa. van Dijk). Accurate to a fraction of a degree, plenty for a sky.
const rad = Math.PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad * 23.4397;

const toDays = date => date.valueOf() / dayMs - 0.5 + J1970 - J2000;
const rightAscension = (l, b) => Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
const declination = (l, b) => Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
const azimuth = (H, phi, dec) => Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
const altitude = (H, phi, dec) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
const siderealTime = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;

function sunCoords(d) {
  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + Math.PI;
  return { dec: declination(L, 0), ra: rightAscension(L, 0) };
}
function moonCoords(d) {
  const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d);
  const l = L + rad * 6.289 * Math.sin(M), b = rad * 5.128 * Math.sin(F), dist = 385001 - 20905 * Math.cos(M);
  return { ra: rightAscension(l, b), dec: declination(l, b), dist };
}
const refraction = h => { if (h < 0) h = 0; return 0.0002967 / Math.tan(h + 0.00312536 / (h + 0.08901179)); };

// Compass azimuth (radians from north, clockwise) and altitude (radians) as seen from lat/lng.
function horizontal(H, phi, dec) { return { az: azimuth(H, phi, dec) + Math.PI, alt: altitude(H, phi, dec) }; }

export function sunPosition(date, lat, lng) {
  const lw = -rad * lng, phi = rad * lat, d = toDays(date), c = sunCoords(d);
  return horizontal(siderealTime(d, lw) - c.ra, phi, c.dec);
}
export function moonPosition(date, lat, lng) {
  const lw = -rad * lng, phi = rad * lat, d = toDays(date), c = moonCoords(d);
  const p = horizontal(siderealTime(d, lw) - c.ra, phi, c.dec);
  p.alt += refraction(p.alt);
  return p;
}
// fraction: illuminated part (0 new .. 1 full); phase: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter.
export function moonIllumination(date) {
  const d = toDays(date), s = sunCoords(d), m = moonCoords(d), sdist = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sdist * Math.sin(phi), m.dist - sdist * Math.cos(phi));
  const angle = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  return { fraction: (1 + Math.cos(inc)) / 2, phase: 0.5 + 0.5 * inc * (angle < 0 ? -1 : 1) / Math.PI };
}
// Horizontal position of a star given right ascension (hours) and declination (degrees).
export function starPosition(date, lat, lng, raH, decD) {
  const lw = -rad * lng, phi = rad * lat, d = toDays(date);
  return horizontal(siderealTime(d, lw) - raH * 15 * rad, phi, decD * rad);
}
// Unit vector in world axes (x = east, y = up, z = south) for a compass azimuth and altitude.
export function dirFromAzAlt(az, alt, out) {
  return out.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
}
// Times (Date) today when the sun crosses an altitude (degrees), rising and setting; found by scanning.
export function sunCrossings(dayStart, lat, lng, altDeg = -0.833) {
  const out = { rise: null, set: null }, step = 5 * 60000;
  let prev = sunPosition(dayStart, lat, lng).alt / rad - altDeg;
  for (let t = step; t <= dayMs; t += step) {
    const cur = sunPosition(new Date(dayStart.valueOf() + t), lat, lng).alt / rad - altDeg;
    if (prev < 0 && cur >= 0 && !out.rise) out.rise = new Date(dayStart.valueOf() + t - step * cur / (cur - prev));
    if (prev >= 0 && cur < 0 && !out.set) out.set = new Date(dayStart.valueOf() + t - step * cur / (cur - prev));
    prev = cur;
  }
  return out;
}
