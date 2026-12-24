import { FAR, FROM, NEAR, STARS, STEP } from '../data/chihuahua';
import { moonCycle } from './moon';
import { fromChihuahua, planets, sun } from './orbit';
import type { Air, Storm } from './storm';
import type { Weather } from './weather';

/**
 * The sky over Chihuahua, looking from the east around to the south, drawn with characters on a canvas grid.
 * The skyline comes from elevation data; stars and planets are placed for this moment, and the light follows the real Sun.
 * Only the disc is staged: Moon by night and Sun by day, always near the middle.
 * The clouds, the rain and the wind are the ones there are now; the simulation behind them is only loaded when there are any.
 * The projects are a constellation over it: their stars are links in the page, and the line between them is drawn here.
 * Every frame computes what each cell should show and repaints only the cells that changed.
 */

type RGB = readonly [number, number, number];

const BG: RGB = [11, 13, 11];
const INK = {
  star: [134, 148, 226],
  pale: [230, 234, 223],
  hill: [148, 164, 142],
  far: [92, 110, 108],
  city: [206, 200, 176],
  violet: [186, 146, 248],
  sun: [240, 214, 150],
} satisfies Record<string, RGB>;

const INKS = Object.values(INK);
const inkIndex = Object.fromEntries(Object.keys(INK).map((k, i) => [k, i])) as Record<keyof typeof INK, number>;

const LEVELS = 12;
const SHADES = INKS.map((ink) =>
  Array.from({ length: LEVELS + 1 }, (_, i) => {
    const a = i / LEVELS;
    return `rgb(${ink.map((v, c) => Math.round(BG[c]! + (v - BG[c]!) * a)).join(' ')})`;
  }),
);

const HILL_RAMP = ' .:-=+*#';
const MOON_RAMP = '=+*#%@';
const CLOUD_RAMP = '.:-=+*#';
/** Ordered dithering: turns the brightness of the sky into evenly spaced dots. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number, from: number, to: number) => {
  const x = clamp((v - from) / (to - from));
  return x * x * (3 - 2 * x);
};
const easeOut = (x: number) => 1 - (1 - x) ** 4;

function hash(x: number, y: number): number {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = hash(xi, yi) + (hash(xi + 1, yi) - hash(xi, yi)) * sx;
  const bottom = hash(xi, yi + 1) + (hash(xi + 1, yi + 1) - hash(xi, yi + 1)) * sx;
  return top + (bottom - top) * sy;
}

const SPAN = (NEAR.length - 1) * STEP;

/** The weather as the simulation needs it. Only the part of the wind that crosses the view moves the clouds sideways. */
function airOf({ cloud, fall, wind, from }: Weather): Air {
  const across = wind * Math.cos(((from + 90 - (FROM + SPAN / 2)) * Math.PI) / 180);
  return { cloud, rain: fall, wind: clamp(across / 600, -0.08, 0.08), slant: clamp(across / 90, -0.6, 0.6) };
}

/** Where the plain starts, as a fraction of the rows. */
const PLAIN = 0.84;
/** Hills are drawn taller than they look, or they would be one row high. */
const ROWS_PER_DEGREE = 0.062;
const SKY_TOP = 64;

const HILLS = [
  { name: 'El Coronel', bearing: 64, from: 55, to: 72 },
  { name: 'Cerro Grande', bearing: 153, from: 146, to: 162 },
];

/** Skyline height at x (0–1) as a fraction of the rows. */
function ridge(samples: readonly number[], x: number): number {
  const at = clamp(x) * (samples.length - 1);
  const i = Math.min(samples.length - 2, Math.floor(at));
  return PLAIN - (samples[i]! + (samples[i + 1]! - samples[i]!) * (at - i)) * ROWS_PER_DEGREE;
}

interface Star {
  x: number;
  y: number;
  magnitude: number;
  name?: string;
  planet: boolean;
}

/** What is above the horizon right now, with x and height as 0–1 fractions. Daylight hides the faint ones first. */
function skyNow(now: Date, lang: string) {
  const sunAltitude = fromChihuahua(sun(now).ra, sun(now).dec, now).altitude;
  const faintest = 4.5 - 9.5 * smooth(sunAltitude, -13, 1);
  const place = (ra: number, dec: number, magnitude: number, names: string | undefined, planet: boolean): Star[] => {
    if (magnitude > faintest) return [];
    const { altitude, bearing } = fromChihuahua(ra, dec, now);
    const x = (bearing - FROM) / SPAN;
    const up = altitude / SKY_TOP;
    if (x < 0 || x >= 1 || up <= 0 || up >= 1) return [];
    return [{ x, y: PLAIN * (1 - up), magnitude, planet, name: names?.split('|')[lang === 'es' || !names.includes('|') ? 0 : 1] }];
  };
  return {
    sunAltitude,
    stars: [
      ...planets(now).flatMap((p) => place(p.ra, p.dec, p.magnitude, p.name, true)),
      ...STARS.flatMap(([ra, dec, magnitude, names]) => place(ra, dec, magnitude, names, false)),
    ],
  };
}

/** Picks the character whose ink sits closest to the ridge inside its cell, so shallow slopes stay smooth. */
function ridgeGlyph(y: number, nextY: number): string {
  const slope = nextY - y;
  if (slope < -0.42) return '/';
  if (slope > 0.42) return '\\';
  const inside = y - Math.floor(y);
  return inside < 0.3 ? '\u00af' : inside < 0.68 ? '-' : '_';
}

export function startSky(canvas: HTMLCanvasElement, host: HTMLElement, lang: string, guides: readonly HTMLElement[]) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  /** Same width at which Home.astro moves the stars. In rem, so it also follows the reader's text size. */
  const compact = matchMedia('(width < 50rem)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let cycle = moonCycle(new Date());
  let sky = skyNow(new Date(), lang);

  let cols = 0;
  let rows = 0;
  let cw = 0; // cell size in device pixels
  let ch = 0;
  let narrow = false;
  let dpr = 1;
  let painted = new Int32Array(0);
  let near = new Float32Array(0);
  let far = new Float32Array(0);

  let storm: Storm | undefined;
  let air: Air = { cloud: 0, rain: 0, wind: 0, slant: 0 };
  let snows = false;
  let thunder = false;
  let nextBolt = 0;
  /** Whether the clouds of the current weather have had time to form. */
  let formed = true;
  /** Seconds since the sky was told to clear. */
  let clearing = 0;
  /** Where the pointer's light was in the last frame. */
  const was = { x: 0, y: 0 };

  const light = { x: 0, y: 0, toX: 0, toY: 0, power: 0, toPower: 0 };
  const planted: { col: number; row: number; at: number }[] = [];
  const stars = new Map<number, Star>();
  /** Names written in the scene: hills and planets always, stars only next to the pointer. `star` is the cell of the one it names, if any. */
  const labels: { text: string; col: number; row: number; x: number; y: number; reach: number; always: boolean; lit: number; star: number }[] = [];
  const lettering = new Map<number, { glyph: string; lit: number; always: boolean }>();

  /** Cells of the constellation: 0 is free sky, ROOM is kept empty behind a name, and the rest is the line, numbered from 1. */
  let thread = new Uint16Array(0);
  let threadLength = 0;
  /** Character of each numbered step. */
  let strokes: string[] = [];
  const ROOM = 0xffff;
  /** Where each project's star falls along the line. */
  let knots: number[] = [];
  /** The project being pointed at or focused, and how lit the line around it is. */
  let guide = -1;
  let guided = -1;
  let guideLit = 0;

  /** Seconds the scene has been moving. It stops while paused, so resuming continues from the same place. */
  let clock = 0;
  let paused = false;
  const isCalm = () => still.matches || paused;
  let last = 0;
  let frame = 0;
  let visible = true;

  function layout() {
    const box = host.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    narrow = compact.matches;
    const size = box.width < 640 ? 9 : 10.5;
    cw = Math.round(size * 0.6 * dpr);
    ch = Math.round(size * 1.14 * dpr);
    cols = Math.ceil((box.width * dpr) / cw);
    rows = Math.ceil((box.height * dpr) / ch);
    canvas.width = cols * cw;
    canvas.height = rows * ch;
    canvas.style.width = `${canvas.width / dpr}px`;
    canvas.style.height = `${canvas.height / dpr}px`;
    ctx!.font = `500 ${size * dpr}px OpenMono, monospace`;
    ctx!.textBaseline = 'middle';
    ctx!.textAlign = 'center';
    painted = new Int32Array(cols * rows);
    near = Float32Array.from({ length: cols + 1 }, (_, c) => ridge(NEAR, c / cols) * rows);
    far = Float32Array.from({ length: cols + 1 }, (_, c) => ridge(FAR, c / cols) * rows);
    placeThread(box);
    placeNames();
    storm?.resize(cols, rows, near);
  }

  function placeThread(box: DOMRect) {
    thread = new Uint16Array(cols * rows);
    threadLength = 0;
    strokes = [''];
    knots = [];
    const toCell = (x: number, y: number) => [Math.floor(((x - box.left) * dpr) / cw), Math.floor(((y - box.top) * dpr) / ch)] as const;
    const at = guides.map((el) => {
      const star = el.firstElementChild!.getBoundingClientRect();
      return toCell(star.left + star.width / 2, star.top + star.height / 2);
    });
    at.forEach(([col, row], i) => {
      const [toCol, toRow] = at[i + 1] ?? [col, row];
      knots.push(threadLength);
      const steps = Math.max(Math.abs(toCol - col), Math.abs(toRow - row));
      for (let step = 0; step < steps; step++) {
        threadLength++;
        const c = Math.round(col + ((toCol - col) * step) / steps);
        const r = Math.round(row + ((toRow - row) * step) / steps);
        const turn = Math.round(row + ((toRow - row) * (step + 1)) / steps) - r;
        strokes.push(turn === 0 ? '-' : turn > 0 === toCol > col ? '\\' : '/');
        // Dashes, or an unbroken line on a phone, where the stars are only a few cells apart.
        if (!narrow && step % 2 && turn === 0) continue;
        if (c >= 0 && c < cols && r >= 0 && r < rows) thread[r * cols + c] = threadLength;
      }
    });
    // Only the letters keep the sky away: the link around them is larger, and would hide short lines whole.
    for (const text of guides.flatMap((el) => [...el.children])) {
      const room = text.getBoundingClientRect();
      if (!room.width) continue;
      const inset = room.height / 4;
      const [left, top] = toCell(room.left - 4, room.top + inset);
      const [right, bottom] = toCell(room.right + 4, room.bottom - inset);
      for (let r = Math.max(0, top); r <= Math.min(rows - 1, bottom); r++) thread.fill(ROOM, r * cols + Math.max(0, left), r * cols + Math.min(cols, right + 1));
    }
  }

  /** Whether a name would run into one of the projects. */
  const isTaken = (label: { text: string; col: number; row: number }) => {
    const start = label.row * cols + label.col;
    return thread.subarray(start, start + label.text.length).includes(ROOM);
  };

  /** The disc in the middle: Moon by night; by day the Sun, which rises and sets behind the hills. */
  function disc() {
    const W = cols * cw;
    const H = rows * ch;
    const r = Math.min(W * 0.13, H * 0.17);
    const isSun = sky.sunAltitude > -1.5;
    const up = isSun ? smooth(sky.sunAltitude, -4, 16) : 1;
    return { x: W * (narrow ? 0.5 : 0.58), y: H * (0.36 + (1 - up) * 0.5), r, isSun };
  }

  function placeNames() {
    const lit = new Map(labels.map((label) => [label.text, label.lit]));
    const d = disc();
    stars.clear();
    labels.length = 0;
    for (const star of sky.stars) {
      const col = Math.floor(star.x * cols);
      const row = Math.floor(star.y * rows);
      const key = row * cols + col;
      if (stars.has(key)) continue; // brightest first
      stars.set(key, star);
      if (!star.name || row >= Math.min(near[col]!, far[col]!)) continue;
      const x = (col + 0.5) * cw;
      const y = (row + 0.5) * ch;
      if (Math.hypot(x - d.x, y - d.y) < d.r * 1.15) continue; // behind the disc
      const left = col + star.name.length + 3 > cols;
      labels.push({
        text: star.name,
        col: left ? col - star.name.length - 1 : col + 2,
        row,
        x,
        y,
        reach: 46 * dpr,
        always: star.planet && cols >= 90,
        lit: lit.get(star.name) ?? 0,
        star: key,
      });
    }
    for (const hill of HILLS) {
      const a = Math.floor(((hill.from - FROM) / SPAN) * cols);
      const b = Math.ceil(((hill.to - FROM) / SPAN) * cols);
      const mid = Math.round(((hill.bearing - FROM) / SPAN) * cols);
      const peak = Math.min(...near.slice(a, b));
      labels.push({
        text: hill.name,
        col: Math.round(clamp(mid - hill.name.length / 2, 1, cols - hill.name.length - 1)),
        row: Math.floor(peak) - 2,
        x: (mid + 0.5) * cw,
        y: ((peak + PLAIN * rows) / 2) * ch,
        reach: ((b - a) / 2) * cw,
        always: true,
        lit: lit.get(hill.name) ?? 0,
        star: -1,
      });
    }
    labels.splice(0, labels.length, ...labels.filter((label) => !isTaken(label)));
  }

  function draw(now: number) {
    const calm = isCalm();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // Standing still, the scene is always past its entrance.
    clock = calm ? Math.max(clock, 3) : clock + dt;
    const t = clock;

    // Pointer light follows with a short lag so it feels like it has weight.
    const follow = 1 - Math.exp(-dt * 11);
    light.x += (light.toX - light.x) * follow;
    light.y += (light.toY - light.y) * follow;
    light.power += (light.toPower - light.power) * (1 - Math.exp(-dt * 7));

    if (storm) {
      const pointer = { x: light.x / cw, y: light.y / ch, dx: (light.x - was.x) / cw, dy: (light.y - was.y) / ch, push: light.power };
      // Standing still there is no time for them to form, so they are there at once.
      if (!calm) storm.step(dt, air, pointer);
      else if (!formed) for (let i = 0; i < 50; i++) storm.step(0.1, air);
      formed = true;
      if (!calm && thunder && now > nextBolt) {
        // Bolts fall where it rains, never more than one every few seconds.
        const col = Math.floor((0.04 + Math.random() * 0.92) * cols);
        if (nextBolt && storm.rain[Math.floor(rows * 0.6) * cols + col]! > 0.3) storm.strike(col);
        nextBolt = now + 2600 + Math.random() * 5200;
      }
      clearing = air.cloud ? 0 : clearing + dt;
      if (!air.cloud && (calm || clearing > 12)) storm = undefined;
    }
    was.x = light.x;
    was.y = light.y;
    const flash = calm ? 0 : (storm?.flash.power ?? 0);

    lettering.clear();
    for (const label of labels) {
      if (label.star >= 0 && storm && storm.cloud[label.star]! > 0.2) continue;
      const on = light.toPower > 0 && Math.hypot(light.toX - label.x, light.toY - label.y) < label.reach;
      label.lit = clamp(label.lit + (calm ? 1 : dt / 0.18) * (on ? 1 : -1));
      if (!label.always && !label.lit) continue;
      [...label.text].forEach((glyph, i) =>
        lettering.set(label.row * cols + label.col + i, { glyph, lit: label.lit, always: label.always }),
      );
    }

    if (guide >= 0) guided = guide;
    guideLit = clamp(guideLit + (calm ? 1 : dt / 0.18) * (guide >= 0 ? 1 : -1));
    const litFrom = knots[guided - 1] ?? knots[guided] ?? 0;
    const litTo = knots[guided + 1] ?? threadLength;
    /** The line is drawn star by star once the sky is in place. */
    const drawn = calm ? threadLength : smooth(t, 1.3, 2.9) * threadLength;

    const reveal = calm ? 2 : easeOut(clamp(t / 1.9)) * 1.35;
    const { x: moonX, y: moonY, r: moonR, isSun } = disc();
    const day = smooth(sky.sunAltitude, -12, 10);
    /** Strongest with the Sun on the horizon. */
    const dusk = Math.exp(-((sky.sunAltitude / 6) ** 2));
    const moonSide = cycle < 0.5 ? 1 : -1;
    const terminator = Math.cos(cycle * Math.PI * 2);
    const reach = 150 * dpr;
    const plain = Math.round(PLAIN * rows);
    const avenue = plain + Math.round((rows - plain) * 0.45);

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col;
        const px = (col + 0.5) * cw;
        const py = (row + 0.5) * ch;
        const grain = hash(col, row);

        let glyph = ' ';
        let ink = inkIndex.star;
        let level = 0;
        let open = false;

        const n0 = near[col]!;
        const n1 = near[col + 1]!;
        const f0 = far[col]!;

        if (row >= plain) {
          // The city: streetlights packed at the foot of the hills, thinner towards the viewer, and one avenue with traffic.
          const depth = (row - plain) / Math.max(1, rows - plain);
          const block = noise(col * 0.09 + 5, row * 0.5);
          ink = inkIndex.city;
          if (row === avenue) {
            const lane = Math.floor(col - t * 5);
            if (hash(lane, 900) > 0.95) {
              glyph = '-';
              level = 0.75;
            } else if (col % 4 === 0) {
              glyph = '.';
              level = 0.4;
            }
          } else if (grain < (0.2 + block * 0.5) * (1 - depth) ** 1.3) {
            const kind = hash(col + 11, row + 29);
            const flicker = kind > 0.94 ? 0.35 * Math.sin(t * 1.3 + kind * 900) * (1 - day) : 0;
            glyph = kind > 0.86 ? ':' : kind > 0.8 ? "'" : '.';
            level = (0.34 + kind * 0.5 + flicker) * (1 - depth * 0.6) * (1 - day * 0.45);
          }
        } else if (row >= Math.min(Math.floor(n0), Math.floor(n1) + 1)) {
          if (row <= Math.max(Math.floor(n0), Math.floor(n1))) {
            glyph = ridgeGlyph(n0, n1);
            ink = inkIndex.pale;
            level = 0.8;
          } else {
            // Scrub: the noise field slides slowly, which reads as wind.
            const depth = (row - n0) / Math.max(1, plain - n0);
            const wind = noise(col * 0.06 - t * 0.55, row * 0.22 + 40);
            const grass = noise(col * 0.45, row * 0.8) * 0.72 + grain * 0.34 + (wind - 0.5) * 0.55 - depth * 0.3;
            glyph = HILL_RAMP[Math.floor(clamp(grass, 0, 0.99) * HILL_RAMP.length)]!;
            ink = inkIndex.hill;
            level = 0.34 + wind * 0.42 - depth * 0.14 + day * 0.16;
          }
        } else if (row >= Math.floor(f0)) {
          ink = inkIndex.far;
          if (row === Math.floor(f0)) {
            glyph = ridgeGlyph(f0, far[col + 1]!);
            level = 0.62;
          } else if (grain > 0.66) {
            glyph = grain > 0.88 ? ':' : '.';
            level = 0.42;
          }
        } else {
          open = true;
          const dx = px - moonX;
          const dy = py - moonY;
          const distance = Math.hypot(dx, dy);
          if (distance < moonR && isSun) {
            const boil = noise(col * 0.5 + t * 0.25, row * 0.8 - t * 0.15);
            const round = 1 - (distance / moonR) ** 2 * 0.5;
            glyph = MOON_RAMP[Math.floor(clamp(boil * 0.45 + round * 0.6, 0, 0.99) * MOON_RAMP.length)]!;
            ink = inkIndex.sun;
            level = 0.6 + round * 0.4;
          } else if (distance < moonR) {
            const half = Math.sqrt(moonR * moonR - dy * dy);
            const lit = dx * moonSide > terminator * half;
            if (lit) {
              const crater = noise(col * 0.42 + 8, row * 0.75 + 3);
              const round = 1 - (distance / moonR) ** 3 * 0.35;
              glyph = MOON_RAMP[Math.floor(clamp(crater * 0.75 + round * 0.4, 0, 0.99) * MOON_RAMP.length)]!;
              ink = inkIndex.pale;
              level = 0.62 + round * 0.38;
            } else {
              glyph = distance > moonR - cw * 1.4 ? ':' : grain > 0.74 ? '.' : ' ';
              level = 0.5;
            }
          } else if (distance > moonR * 1.15) {
            const star = stars.get(i);
            if (star) {
              const twinkle = Math.sin(t * (0.5 + grain * 1.6) + grain * 40);
              glyph = star.planet ? 'o' : star.magnitude < 1.3 ? '*' : star.magnitude < 2.6 ? '+' : '.';
              level = clamp(0.95 - star.magnitude * 0.13, 0.36, 1) + twinkle * 0.12;
              if (star.magnitude < 1.3) ink = inkIndex.pale;
            } else if (day > 0.01) {
              // Daylight: brighter towards the horizon and around the Sun, with haze drifting through.
              const height = row / Math.max(1, Math.min(n0, f0));
              const halo = isSun ? Math.exp(-(distance / moonR - 1) * 0.9) : 0;
              const haze = noise(col * 0.035 - t * 0.05, row * 0.16 + 9);
              const shine = (day * (0.04 + height ** 2.2 * 0.42) + dusk * height ** 3 * 0.25) * (0.45 + haze * 1.1) + halo * day * 0.5;
              if (shine > BAYER[(row % 4) * 4 + (col % 4)]!) {
                const warm = halo > 0.3 || dusk * height ** 2 > 0.3 + grain * 0.4;
                glyph = halo > 0.55 ? ':' : '.';
                ink = warm ? inkIndex.sun : inkIndex.star;
                level = (warm ? 0.4 : 0.36) + halo * 0.35 + shine * 0.4;
              }
            }
          }
        }

        if (storm && row < plain) {
          const cloud = storm.cloud[i]!;
          const glow = storm.glow[i]!;
          // Dithered, so its edge breaks into dots instead of ending in a line.
          if (open && cloud + (BAYER[(row % 4) * 4 + (col % 4)]! - 0.5) * 0.2 > 0.14) {
            const thick = clamp((cloud - 0.1) * 1.15);
            // The Moon or the Sun behind it, when it is thin enough.
            const through = Math.exp(-((Math.hypot(px - moonX, py - moonY) / moonR) ** 2) * 0.45) * (1 - thick * 0.75);
            glyph = CLOUD_RAMP[Math.floor(clamp(thick * 0.86 + (grain - 0.5) * 0.16 + glow * 0.2, 0, 0.99) * CLOUD_RAMP.length)]!;
            // Its edge is bright on the side that faces the disc, and its belly is dark.
            const away = Math.hypot(moonX - px, moonY - py) || 1;
            const toCol = col + Math.round(((moonX - px) / away) * 4);
            const toRow = row + Math.round(((moonY - py) / away) * 2.4 - 0.6);
            const facing = toRow < 0 || toCol < 0 || toCol >= cols ? 0 : clamp((cloud - storm.cloud[toRow * cols + toCol]!) * 3.2);
            const rim = facing * (0.35 + 0.65 * Math.exp(-away / (cols * cw * 0.3)));
            const low = dusk * (row / plain);
            const sunset = low > 0.42 + grain * 0.3;
            ink = sunset || (isSun && (through > 0.3 || rim > 0.3)) ? inkIndex.sun : through > 0.3 ? inkIndex.pale : inkIndex.hill;
            level = 0.24 + (1 - thick) * 0.16 + rim * 0.46 + day * 0.12 + through * 0.5;
            // Lit from inside by the bolt.
            if (glow > 0.05 && !calm) {
              ink = glow > 0.32 ? inkIndex.pale : inkIndex.star;
              level = Math.max(level, 0.34 + glow * 0.8);
            }
          }
          const rain = storm.rain[i]!;
          if (rain > 0.06 && (open || grain > 0.45)) {
            // Each lane falls at its own speed. Snow is slower, and sways.
            const lane = Math.floor(col - row * air.slant + (snows ? Math.sin(t * 0.7 + row * 0.25) * 1.2 : 0));
            const speed = hash(lane, 77);
            const drop = snows ? Math.floor(row - t * (3 + speed * 3) + speed * 50) : Math.floor((row - t * (26 + speed * 16)) / 3 + speed * 50);
            if (hash(lane, drop) < rain * (snows ? 0.16 : 0.4)) {
              glyph = snows ? (speed > 0.7 ? '*' : '.') : speed > 0.55 ? '|' : speed > 0.2 ? "'" : ',';
              ink = snows ? inkIndex.pale : inkIndex.star;
              level = (snows ? 0.5 : 0.3) + rain * 0.22 + speed * 0.16;
            }
          }
          if (storm.bolt[i]! > 0.12 && !calm) {
            glyph = storm.bolt[i]! > 0.6 ? '#' : '+';
            ink = inkIndex.pale;
            level = 0.35 + storm.bolt[i]!;
          }
        }
        // The hills and the wet streets take the light of the bolt, more the closer they are.
        if (flash > 0.03 && !open && glyph !== ' ') level += flash * 0.75 * Math.exp(-(((col - storm!.flash.col) / (cols * 0.2)) ** 2));

        const link = thread[i]!;
        if (link === ROOM) {
          glyph = ' ';
        } else if (open && link && link <= drawn && Math.hypot(px - moonX, py - moonY) > moonR * 1.15) {
          const near = guideLit && link > litFrom && link <= litTo ? guideLit : 0;
          // The tip shines while the line is being drawn.
          const tip = drawn < threadLength ? clamp(1 - (drawn - link) / 14) : 0;
          glyph = strokes[link]!;
          ink = inkIndex.violet;
          level = 0.6 + Math.max(near, tip) * 0.4;
        }

        if (open && link !== ROOM) {
          for (const star of planted) {
            const age = calm ? 1 : (now - star.at) / 1000;
            if (star.col === col && star.row === row) {
              glyph = age < 0.12 ? '.' : age < 0.24 ? '+' : '*';
              ink = inkIndex.violet;
              level = 0.75 + 0.25 * Math.sin(age * 1.7);
            } else if (!calm && age < 0.6) {
              const ring = easeOut(age / 0.6) * 5 * ch;
              const away = Math.hypot((col - star.col) * cw, (row - star.row) * ch);
              if (Math.abs(away - ring) < ch * 0.45) {
                glyph = '.';
                ink = inkIndex.violet;
                level = 0.9 * (1 - age / 0.6);
              }
            }
          }
        }

        // The pointer lights a hidden dot grid and tints whatever it touches.
        if (light.power > 0.02 && link !== ROOM) {
          const d = Math.hypot(px - light.x, py - light.y) / reach;
          if (d < 1) {
            const glow = (1 - d) ** 1.6 * light.power;
            if (glyph === ' ') {
              if (col % 2 === 0 && glow > 0.03) {
                glyph = '.';
                ink = inkIndex.violet;
                level = 0.25 + glow * 0.9;
              }
            } else {
              if (glow > 0.16) ink = inkIndex.violet;
              level += glow * 0.6;
            }
          }
        }

        const letter = lettering.get(i);
        if (letter) {
          glyph = letter.glyph;
          ink = letter.lit > 0.4 ? inkIndex.violet : inkIndex.hill;
          level = letter.always ? 0.8 + letter.lit * 0.2 : letter.lit;
        }

        // First load: the scene is typed in from left to right, with a violet edge.
        if (reveal < 1.35) {
          const gate = (col / cols) * 0.85 + grain * 0.4;
          if (gate > reveal) {
            glyph = ' ';
          } else if (gate > reveal - 0.05 && glyph !== ' ') {
            ink = inkIndex.violet;
            level = 1;
          }
        }

        const shade = glyph === ' ' ? 0 : Math.round(clamp(level) * LEVELS);
        const key = shade === 0 ? 0 : (glyph.charCodeAt(0) << 8) | (ink << 4) | shade;
        if (painted[i] === key) continue;
        painted[i] = key;
        ctx!.clearRect(col * cw, row * ch, cw, ch);
        if (key) {
          ctx!.fillStyle = SHADES[ink]![shade]!;
          ctx!.fillText(glyph, px, py);
        }
      }
    }
  }

  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    if (now - last < 30) return;
    draw(now);
  }

  /** The sky moves slowly: placing everything again once a minute is enough. */
  function advance() {
    cycle = moonCycle(new Date());
    sky = skyNow(new Date(), lang);
    placeNames();
    if (isCalm()) refresh();
  }

  /** Runs the loop only while the scene is on screen; paused or with reduced motion it paints once per change. */
  function refresh() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    if (isCalm()) draw(performance.now());
    else frame = requestAnimationFrame(loop);
  }

  const toCanvas = (event: PointerEvent | MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    return { x: (event.clientX - box.left) * dpr, y: (event.clientY - box.top) * dpr };
  };

  host.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || isCalm()) return;
    const at = toCanvas(event);
    light.toX = at.x;
    light.toY = at.y;
    if (light.toPower === 0 && light.power < 0.05) {
      light.x = at.x;
      light.y = at.y;
    }
    light.toPower = 1;
  });
  host.addEventListener('pointerleave', () => (light.toPower = 0));

  host.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a, button')) return;
    const at = toCanvas(event);
    const col = Math.floor(at.x / cw);
    const row = Math.floor(at.y / ch);
    if (row >= Math.floor(Math.min(near[col] ?? 0, far[col] ?? 0))) return;
    // In a thunderstorm, a click on the cloud calls a bolt; anywhere else it plants a star.
    if (thunder && storm && !isCalm() && storm.cloud[row * cols + col]! > 0.3) {
      const now = performance.now();
      if (storm.flash.power < 0.01) storm.strike(col);
      nextBolt = now + 4000;
      return;
    }
    planted.push({ col, row, at: performance.now() });
    if (planted.length > 24) planted.shift();
    if (isCalm()) refresh();
  });

  guides.forEach((el, i) => {
    const point = (on: boolean) => () => {
      if (on) guide = i;
      else if (guide === i) guide = guides.findIndex((other) => other.matches(':focus-visible, :hover'));
      if (isCalm()) refresh();
    };
    el.addEventListener('pointerenter', point(true));
    el.addEventListener('focus', point(true));
    el.addEventListener('pointerleave', point(false));
    el.addEventListener('blur', point(false));
  });

  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    refresh();
  }).observe(host);
  new ResizeObserver(() => {
    layout();
    draw(performance.now());
  }).observe(host);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) advance();
    refresh();
  });
  setInterval(advance, 60_000);
  still.addEventListener('change', refresh);

  layout();
  refresh();

  return {
    pause(stop: boolean) {
      paused = stop;
      light.power = light.toPower = 0;
      refresh();
    },
    async show(weather: Weather) {
      air = airOf(weather);
      snows = weather.kind === 'snow';
      thunder = weather.kind === 'thunder';
      formed = false;
      if (!storm && air.cloud) {
        try {
          const { createStorm } = await import('./storm');
          storm = await createStorm();
          storm.resize(cols, rows, near);
        } catch {
          return; // Without it, the sky stays clear.
        }
      }
      if (isCalm()) refresh();
    },
  };
}
