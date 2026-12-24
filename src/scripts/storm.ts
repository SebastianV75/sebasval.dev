import wasm from './storm.wasm?url';

/** The clouds, the rain and the bolts. The air is simulated in Blood (storm/storm.blood); this only holds its memory. */
interface Exports {
  memory: WebAssembly.Memory;
  __wasm_call_ctors?: () => void;
  blood_alloc(size: number, align: number): number;
  blood_free(at: number, size: number): void;
  sky_step(air: number, airLength: number, ground: number, groundLength: number, cols: number, rows: number, t: number, dt: number, cloud: number, rain: number, wind: number, drift: number, slant: number, x: number, y: number, dx: number, dy: number, push: number): number;
  sky_bolt(air: number, airLength: number, ground: number, groundLength: number, cols: number, rows: number, x: number, seed: number): number;
}

/** Same as in storm.blood. The first four are the ones to draw. */
const LAYERS = 10;

export interface Air {
  /** 0–1: how much of the sky is covered, and how hard it rains. */
  cloud: number;
  rain: number;
  /** Widths of the sky per second, negative towards the left. */
  wind: number;
  /** Columns the rain moves for each row it falls. */
  slant: number;
}

export async function createStorm() {
  const { instance } = await WebAssembly.instantiateStreaming(fetch(wasm), {});
  const x = instance.exports as unknown as Exports;
  x.__wasm_call_ctors?.();

  let cols = 0;
  let rows = 0;
  let air = 0;
  let ground = 0;
  let layers: Float32Array[] = [];
  let clock = 0;
  let drift = 0;
  /** How far the simulation has to be pushed for the clouds to cover what they should: where they form is left to chance. */
  let push = 0;
  /** What the hills and the city receive from the last bolt, and where it fell. */
  const flash = { power: 0, col: 0 };

  function look() {
    const size = cols * rows;
    layers = Array.from({ length: LAYERS }, (_, i) => new Float32Array(x.memory.buffer, air + i * size * 4, size));
  }

  return {
    flash,
    get cloud() {
      return layers[0]!;
    },
    get rain() {
      return layers[1]!;
    },
    get glow() {
      return layers[2]!;
    },
    get bolt() {
      return layers[3]!;
    },
    step(dt: number, now: Air, pointer = { x: 0, y: 0, dx: 0, dy: 0, push: 0 }) {
      const wind = now.wind * cols;
      clock += dt;
      drift += wind * dt;
      flash.power *= Math.exp(-dt * 5.5);
      if (now.cloud) {
        const above = layers[0]!.subarray(0, cols * Math.floor(rows / 2));
        let covered = 0;
        for (const cloud of above) if (cloud > 0.14) covered++;
        push = Math.min(0.6, Math.max(-0.5, push + (now.cloud - covered / above.length) * dt * 0.3));
      }
      x.sky_step(air, cols * rows * LAYERS, ground, cols, cols, rows, clock, dt, now.cloud && Math.max(0.05, now.cloud + push), now.rain, wind, drift, now.slant, pointer.x, pointer.y, pointer.dx, pointer.dy, pointer.push);
      if (!layers[0]!.length) look(); // The memory grew, which detaches the views.
    },
    /** Keeps the clouds and the rain where they were, stretched to the new grid. */
    resize(toCols: number, toRows: number, ridge: Float32Array) {
      const before = layers.slice(0, 2).map((layer) => layer.slice());
      const [fromCols, fromRows] = [cols, rows];
      if (air) {
        x.blood_free(air, cols * rows * LAYERS * 4);
        x.blood_free(ground, cols * 4);
      }
      cols = toCols;
      rows = toRows;
      air = x.blood_alloc(cols * rows * LAYERS * 4, 16) >>> 0;
      ground = x.blood_alloc(cols * 4, 16) >>> 0;
      new Float32Array(x.memory.buffer, ground, cols).set(ridge.subarray(0, cols));
      look();
      for (const layer of layers) layer.fill(0);
      before.forEach((layer, i) => {
        for (let row = 0; row < rows; row++) {
          const from = Math.floor((row * fromRows) / rows) * fromCols;
          for (let col = 0; col < cols; col++) layers[i]![row * cols + col] = layer[from + Math.floor((col * fromCols) / cols)]!;
        }
      });
    },
    strike(col: number) {
      x.sky_bolt(air, cols * rows * LAYERS, ground, cols, cols, rows, col, Math.floor(Math.random() * 100_000));
      flash.power = 1;
      flash.col = col;
    },
  };
}

export type Storm = Awaited<ReturnType<typeof createStorm>>;
