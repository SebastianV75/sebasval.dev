/**
 * One real piece of each project, set in characters.
 * Nothing here is invented: every block copies a document or a run that the project produces.
 */

/** tone: quiet, plain, violet mark, or wire. step: position in the hover sequence. */
export type Tone = 'quiet' | 'plain' | 'mark' | 'wire';
export interface Run {
  text: string;
  tone: Tone;
  step?: number;
}
interface Cell {
  ch: string;
  tone: Tone;
  step?: number;
}

const UP = 1;
const RIGHT = 2;
const DOWN = 4;
const LEFT = 8;
const JOINTS: Record<number, string> = {
  [UP | DOWN]: '│',
  [LEFT | RIGHT]: '─',
  [DOWN | RIGHT]: '┌',
  [DOWN | LEFT]: '┐',
  [UP | RIGHT]: '└',
  [UP | LEFT]: '┘',
  [UP | DOWN | RIGHT]: '├',
  [UP | DOWN | LEFT]: '┤',
  [LEFT | RIGHT | DOWN]: '┬',
  [LEFT | RIGHT | UP]: '┴',
  [UP | DOWN | LEFT | RIGHT]: '┼',
  [UP]: '│',
  [DOWN]: '│',
  [LEFT]: '─',
  [RIGHT]: '─',
};

class Sheet {
  private cells = new Map<string, Cell>();
  private joints = new Map<string, number>();
  private width = 0;
  private height = 0;

  private set(x: number, y: number, cell: Cell) {
    this.cells.set(`${x},${y}`, cell);
    this.width = Math.max(this.width, x + 1);
    this.height = Math.max(this.height, y + 1);
  }

  text(x: number, y: number, text: string, tone: Tone = 'quiet', step?: number, stride = 1) {
    [...text].forEach((ch, i) => this.set(x + i, y, { ch, tone, step: step === undefined ? undefined : step + i * stride }));
    return this;
  }

  /** Connected line through the given corners; crossings join by themselves. Returns the step after the last cell. */
  line(points: readonly (readonly [number, number])[], tone: Tone = 'quiet', step?: number): number {
    let at = step ?? 0;
    const touch = (x: number, y: number, side: number) => {
      const key = `${x},${y}`;
      const known = this.joints.get(key);
      const sides = (known ?? 0) | side;
      this.joints.set(key, sides);
      const kept = known === undefined ? undefined : this.cells.get(key);
      this.set(x, y, { ch: JOINTS[sides]!, tone: kept?.tone ?? tone, step: kept ? kept.step : step === undefined ? undefined : at });
    };
    for (let i = 1; i < points.length; i++) {
      let [x, y] = points[i - 1]!;
      const [toX, toY] = points[i]!;
      const dx = Math.sign(toX - x);
      const dy = Math.sign(toY - y);
      const out = dx > 0 ? RIGHT : dx < 0 ? LEFT : dy > 0 ? DOWN : UP;
      const back = dx > 0 ? LEFT : dx < 0 ? RIGHT : dy > 0 ? UP : DOWN;
      while (x !== toX || y !== toY) {
        touch(x, y, out);
        x += dx;
        y += dy;
        at++;
        touch(x, y, back);
      }
    }
    return at;
  }

  box(x: number, y: number, w: number, h: number, label = '') {
    const r = x + w - 1;
    const b = y + h - 1;
    this.line([[x, y], [r, y], [r, b], [x, b], [x, y]], 'plain');
    if (label) this.text(x + Math.floor((w - label.length) / 2), y + Math.floor((h - 1) / 2), label, 'plain');
    return this;
  }

  rows(): Run[][] {
    return Array.from({ length: this.height }, (_, y) => {
      const row: Run[] = [];
      for (let x = 0; x < this.width; x++) {
        const { ch, tone, step } = this.cells.get(`${x},${y}`) ?? { ch: ' ', tone: 'quiet' as const, step: undefined };
        const last = row.at(-1);
        if (last && step === undefined && last.step === undefined && last.tone === tone) last.text += ch;
        else row.push({ text: ch, tone, step });
      }
      return row;
    });
  }
}

/** The single-line diagram EcoTienda attaches to an 8-panel installation. */
function ecotienda() {
  const s = new Sheet();
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    s.box(x, 0, 6, 3).text(x + 2, 1, '╱╲', 'plain');
    s.box(x, 5, 6, 3).text(x + 2, 6, '╲╱', 'plain');
  }
  s.box(8, 9, 6, 4, 'DC').box(18, 9, 10, 4, 'inversor').box(32, 9, 6, 4, 'AC');
  s.line([[35, 3], [0, 3], [0, 11], [8, 11]], 'wire', 0);
  s.line([[35, 3], [35, 4], [1, 4], [1, 10], [8, 10]], 'wire', 0);
  for (let i = 0; i < 4; i++) {
    s.line([[5 + i * 8, 2], [5 + i * 8, 3]], 'wire', 30 - i * 8);
    s.line([[6 + i * 8, 5], [6 + i * 8, 4]], 'wire', 30 - i * 8);
  }
  let at = s.line([[13, 10], [18, 10]], 'wire', 56);
  at = s.line([[27, 10], [32, 10]], 'wire', at + 4);
  at = s.line([[37, 10], [42, 10], [42, 13]], 'wire', at + 4);
  s.text(39, 14, 'medidor');
  s.line([[42, 15], [42, 16]], 'wire', at + 1);
  s.text(39, 17, 'red CFE', 'plain');
  return s.rows();
}

/** A quote from Coti's demo account. */
function coti() {
  const s = new Sheet();
  const w = 44;
  const right = (y: number, text: string, tone: Tone = 'quiet', step?: number) => s.text(w - text.length, y, text, tone, step);
  s.text(0, 0, '╱╲'.repeat(w / 2));
  s.text(0, 2, 'COT-2026-0102', 'plain');
  right(2, '6 dic 2026');
  s.text(0, 3, 'Pintura de casa completa por dentro');
  s.text(0, 5, 'Resane y plastecido');
  s.text(24, 5, ' 48 m²');
  right(5, '$5,760.00');
  s.text(0, 6, 'Pintura vinílica');
  s.text(24, 6, '210 m²');
  right(6, '$19,950.00');
  s.text(0, 7, 'IVA 16%');
  right(7, '$4,113.60');
  s.text(0, 9, 'Total', 'plain');
  s.text(6, 9, '.'.repeat(w - 17));
  right(9, '$29,823.60', 'mark', 0);
  s.text(0, 11, '╲╱'.repeat(w / 2));
  return s.rows();
}

/** A clause and its checked quote, from Verbatim's demo file. */
function verbatim() {
  const s = new Sheet();
  s.text(0, 0, 'acta-constitutiva.pdf').text(40, 0, 'p. 2');
  s.line([[0, 1], [43, 1]]);
  s.text(0, 3, 'TERCERA. DURACIÓN.').text(19, 3, 'La duración de la', 'mark', 0);
  s.text(0, 4, 'sociedad será de 99 años', 'mark', 18).text(24, 4, ', contados a');
  s.text(0, 5, 'partir de la fecha de otorgamiento de');
  s.text(0, 6, 'esta escritura.');
  s.line([[0, 8], [43, 8]]);
  s.text(0, 9, 'Duración').text(10, 9, '99 años', 'plain').text(29, 9, 'cita verificada');
  return s.rows();
}

/** First steps of the test bench that proves the 4-bit CPU: registers after each clock pulse. */
function compuerta() {
  const s = new Sheet();
  s.text(0, 0, 'CPU de 4 bits').text(22, 0, 'R1').text(30, 0, 'R2').text(38, 0, 'R3');
  s.line([[0, 1], [39, 1]]);
  const steps: [string, string, string, string, number][] = [
    ['R1 <- entrada 5', '5', '0', '0', 1],
    ['R2 <- entrada 3', '5', '3', '0', 2],
    ['R3 <- entrada 6', '5', '3', '6', 3],
    ['R1 <- R1 - R2', '2', '3', '6', 1],
    ['R3 - R1 compara', '2', '3', '6', 0],
    ['R2 <- R1', '2', '2', '6', 2],
    ['R3 <- entrada C', '2', '2', 'C', 3],
  ];
  steps.forEach(([name, r1, r2, r3, changed], i) => {
    const y = i + 2;
    s.text(0, y, name);
    [r1, r2, r3].forEach((value, r) => {
      const hit = changed === r + 1;
      s.text(23 + r * 8, y, value, hit ? 'mark' : 'quiet', hit ? i * 12 : undefined);
    });
  });
  return s.rows();
}

/** The Markdown file hushnote leaves after a meeting. */
function hushnote() {
  const s = new Sheet();
  s.text(0, 0, '2026-11-17-product-sync.md');
  s.line([[0, 1], [39, 1]]);
  s.text(0, 2, '## Decisions', 'plain');
  s.text(0, 3, '- The beta ships on Friday.');
  s.text(0, 4, '- Maya owns the pricing page copy.');
  s.text(0, 6, '## Action items', 'plain');
  s.text(0, 7, '- [ ] Dani fixes the sign-up bug');
  s.text(0, 8, '- [ ] Maya sends the pricing copy');
  s.text(0, 9, '- [').text(3, 9, 'x', 'mark', 0).text(4, 9, '] Prepare the Acme demo');
  return s.rows();
}

export const art = {
  ecotienda: ecotienda(),
  coti: coti(),
  verbatim: verbatim(),
  compuerta: compuerta(),
  hushnote: hushnote(),
};
