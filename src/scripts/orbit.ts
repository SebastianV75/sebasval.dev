/**
 * Where the Sun and the naked-eye planets are, from JPL's approximate orbital elements (valid 1800–2050).
 * https://ssd.jpl.nasa.gov/planets/approx_pos.html
 */

const RAD = Math.PI / 180;

/** Semi-major axis, eccentricity, inclination, mean longitude, perihelion and node at J2000; then their change per century. */
type Elements = readonly (readonly [number, number])[];

const EARTH: Elements = [
  [1.00000261, 0.00000562], [0.01671123, -0.00004392], [-0.00001531, -0.01294668],
  [100.46457166, 35999.37244981], [102.93768193, 0.32327364], [0, 0],
];

/** Spanish and English names, usual brightness (magnitude) and orbit. */
const PLANETS: readonly { name: string; magnitude: number; orbit: Elements }[] = [
  { name: 'Mercurio|Mercury', magnitude: 0.2, orbit: [
    [0.38709927, 0.00000037], [0.20563593, 0.00001906], [7.00497902, -0.00594749],
    [252.2503235, 149472.67411175], [77.45779628, 0.16047689], [48.33076593, -0.12534081]] },
  { name: 'Venus', magnitude: -4.1, orbit: [
    [0.72333566, 0.0000039], [0.00677672, -0.00004107], [3.39467605, -0.0007889],
    [181.9790995, 58517.81538729], [131.60246718, 0.00268329], [76.67984255, -0.27769418]] },
  { name: 'Marte|Mars', magnitude: 0.7, orbit: [
    [1.52371034, 0.00001847], [0.0933941, 0.00007882], [1.84969142, -0.00813131],
    [-4.55343205, 19140.30268499], [-23.94362959, 0.44441088], [49.55953891, -0.29257343]] },
  { name: 'Júpiter|Jupiter', magnitude: -2.2, orbit: [
    [5.202887, -0.00011607], [0.04838624, -0.00013253], [1.30439695, -0.00183714],
    [34.39644051, 3034.74612775], [14.72847983, 0.21252668], [100.47390909, 0.20469106]] },
  { name: 'Saturno|Saturn', magnitude: 0.7, orbit: [
    [9.53667594, -0.0012506], [0.05386179, -0.00050991], [2.48599187, 0.00193609],
    [49.95424423, 1222.49362201], [92.59887831, -0.41897216], [113.66242448, -0.28867794]] },
];

/** Position around the Sun in the plane of Earth's orbit, in astronomical units. */
function around(orbit: Elements, centuries: number): [number, number, number] {
  const [a, e, i, L, perihelion, node] = orbit.map(([start, rate]) => start + rate * centuries) as [number, number, number, number, number, number];
  const M = (L - perihelion) * RAD;
  let E = M;
  for (let n = 0; n < 8; n++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e);
  const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = (perihelion - node) * RAD;
  const o = node * RAD;
  const tilt = i * RAD;
  const u = x * Math.cos(w) - y * Math.sin(w);
  const v = x * Math.sin(w) + y * Math.cos(w);
  return [u * Math.cos(o) - v * Math.sin(o) * Math.cos(tilt), u * Math.sin(o) + v * Math.cos(o) * Math.cos(tilt), v * Math.sin(tilt)];
}

/** Right ascension and declination, in degrees, of a direction given in the plane of Earth's orbit. */
function equatorial([x, y, z]: readonly [number, number, number]) {
  const tilt = 23.43928 * RAD;
  const north = y * Math.sin(tilt) + z * Math.cos(tilt);
  return {
    ra: Math.atan2(y * Math.cos(tilt) - z * Math.sin(tilt), x) / RAD,
    dec: Math.asin(north / Math.hypot(x, y, z)) / RAD,
  };
}

export const daysSince2000 = (now: Date) => (now.getTime() - Date.UTC(2000, 0, 1, 12)) / 86_400_000;

export function sun(now: Date) {
  const [x, y, z] = around(EARTH, daysSince2000(now) / 36525);
  return equatorial([-x, -y, -z]);
}

export function planets(now: Date) {
  const centuries = daysSince2000(now) / 36525;
  const earth = around(EARTH, centuries);
  return PLANETS.map(({ name, magnitude, orbit }) => {
    const [x, y, z] = around(orbit, centuries);
    return { name, magnitude, ...equatorial([x - earth[0], y - earth[1], z - earth[2]]) };
  });
}

/** Height above the horizon and compass bearing, in degrees, seen from downtown Chihuahua. */
export function fromChihuahua(ra: number, dec: number, now: Date) {
  const latitude = 28.6353 * RAD;
  const sidereal = 280.46062 + 360.98564737 * daysSince2000(now) - 106.0777;
  const hour = (sidereal - ra) * RAD;
  const d = dec * RAD;
  const altitude = Math.asin(Math.sin(latitude) * Math.sin(d) + Math.cos(latitude) * Math.cos(d) * Math.cos(hour)) / RAD;
  const bearing =
    Math.atan2(-Math.cos(d) * Math.sin(hour), Math.sin(d) * Math.cos(latitude) - Math.cos(d) * Math.cos(hour) * Math.sin(latitude)) / RAD;
  return { altitude, bearing: (bearing + 360) % 360 };
}
