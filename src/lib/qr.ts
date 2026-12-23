/**
 * Makes a QR code: a square of dark (true) and light modules, without the light
 * edge around it. Follows ISO/IEC 18004 with bytes as content and correction
 * level M, which still reads with about 15% of it covered.
 */
export function createQr(text: string): boolean[][] {
  const data = new TextEncoder().encode(text);
  const version = VERSIONS.findIndex((_, index) => data.length <= getCapacity(index + 1) - (index + 1 < 10 ? 2 : 3)) + 1;
  if (version === 0) throw new Error(`Too long for a QR code: ${data.length} bytes`);

  const grid = new Grid(version);
  grid.drawData(addCorrection(getCodewords(data, version), version));
  return grid.withBestMask();
}

/** Correction codewords for each block, and the number of blocks, from version 1. Level M. */
const VERSIONS: [correction: number, blocks: number][] = [
  [10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4], [18, 4], [22, 4], [22, 5], [26, 5],
];

/** Modules left for data after the fixed patterns. */
function getDataModules(version: number): number {
  let count = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const marks = Math.floor(version / 7) + 2;
    count -= (25 * marks - 10) * marks - 55;
    if (version >= 7) count -= 36;
  }
  return count;
}

const getTotal = (version: number) => Math.floor(getDataModules(version) / 8);

/** Codewords for content, without those for correction. */
function getCapacity(version: number): number {
  const [correction, blocks] = VERSIONS[version - 1];
  return getTotal(version) - correction * blocks;
}

function getCodewords(data: Uint8Array, version: number): number[] {
  const capacity = getCapacity(version);
  const bits: number[] = [];
  const add = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >> i) & 1);
  };
  add(0b0100, 4); // Bytes
  add(data.length, version < 10 ? 8 : 16);
  data.forEach((byte) => add(byte, 8));
  add(0, Math.min(4, capacity * 8 - bits.length));
  add(0, (8 - (bits.length % 8)) % 8);

  const codewords = Array.from({ length: bits.length / 8 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(""), 2));
  for (let filler = 0xec; codewords.length < capacity; filler ^= 0xec ^ 0x11) codewords.push(filler);
  return codewords;
}

/** Multiplies in the field that Reed-Solomon uses for QR codes. */
function multiply(x: number, y: number): number {
  let result = 0;
  for (let i = 7; i >= 0; i -= 1) {
    result = (result << 1) ^ ((result >>> 7) * 0x11d);
    result ^= ((y >>> i) & 1) * x;
  }
  return result;
}

function getDivisor(degree: number): number[] {
  const result = [...Array<number>(degree - 1).fill(0), 1];
  let root = 1;
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < degree; j += 1) {
      result[j] = multiply(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = multiply(root, 2);
  }
  return result;
}

function getRemainder(block: number[], divisor: number[]): number[] {
  const result = Array<number>(divisor.length).fill(0);
  for (const byte of block) {
    const factor = byte ^ result.shift()!;
    result.push(0);
    divisor.forEach((value, i) => (result[i] ^= multiply(value, factor)));
  }
  return result;
}

/** Splits the content in blocks, adds the correction of each and mixes them, so damage in one place hits all a little. */
function addCorrection(codewords: number[], version: number): number[] {
  const [length, count] = VERSIONS[version - 1];
  const total = getTotal(version);
  const shortBlocks = count - (total % count);
  const shortData = Math.floor(total / count) - length;
  const divisor = getDivisor(length);

  let position = 0;
  const blocks = Array.from({ length: count }, (_, i) => {
    const data = codewords.slice(position, (position += shortData + (i < shortBlocks ? 0 : 1)));
    return { data, correction: getRemainder(data, divisor) };
  });
  const mixed: number[] = [];
  for (let i = 0; i <= shortData; i += 1) for (const { data } of blocks) if (i < data.length) mixed.push(data[i]);
  for (let i = 0; i < length; i += 1) for (const { correction } of blocks) mixed.push(correction[i]);
  return mixed;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

class Grid {
  private readonly size: number;
  private readonly modules: boolean[][];
  /** Modules that belong to a fixed pattern, so data and masks leave them alone. */
  private readonly fixed: boolean[][];

  constructor(private readonly version: number) {
    this.size = version * 4 + 17;
    const empty = () => Array.from({ length: this.size }, () => Array<boolean>(this.size).fill(false));
    this.modules = empty();
    this.fixed = empty();
    this.drawPatterns();
  }

  private set(x: number, y: number, dark: boolean) {
    this.modules[y][x] = dark;
    this.fixed[y][x] = true;
  }

  private drawPatterns() {
    const last = this.size - 1;
    for (let i = 0; i < this.size; i += 1) {
      this.set(6, i, i % 2 === 0);
      this.set(i, 6, i % 2 === 0);
    }
    for (const [cx, cy] of [[3, 3], [last - 3, 3], [3, last - 3]]) {
      for (let dy = -4; dy <= 4; dy += 1) {
        for (let dx = -4; dx <= 4; dx += 1) {
          const [x, y] = [cx + dx, cy + dy];
          const ring = Math.max(Math.abs(dx), Math.abs(dy));
          if (x >= 0 && x <= last && y >= 0 && y <= last) this.set(x, y, ring !== 2 && ring !== 4);
        }
      }
    }
    const marks = this.getMarks();
    marks.forEach((cx, i) =>
      marks.forEach((cy, j) => {
        const isCorner = (i === 0 && j === 0) || (i === 0 && j === marks.length - 1) || (i === marks.length - 1 && j === 0);
        if (isCorner) return;
        for (let dy = -2; dy <= 2; dy += 1) {
          for (let dx = -2; dx <= 2; dx += 1) this.set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      })
    );
    this.drawFormat(0);
    this.drawVersion();
  }

  /** Where the small squares are. */
  private getMarks(): number[] {
    if (this.version === 1) return [];
    const count = Math.floor(this.version / 7) + 2;
    const step = Math.ceil((this.version * 4 + 4) / (count * 2 - 2)) * 2;
    const rest = Array.from({ length: count - 1 }, (_, i) => this.size - 7 - i * step).reverse();
    return [6, ...rest];
  }

  private drawFormat(mask: number) {
    // The two bits of level M are 00, so the mask is all there is.
    let rest = mask;
    for (let i = 0; i < 10; i += 1) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const bits = ((mask << 10) | rest) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    const last = this.size - 1;

    for (let i = 0; i <= 5; i += 1) this.set(8, i, bit(i));
    this.set(8, 7, bit(6));
    this.set(8, 8, bit(7));
    this.set(7, 8, bit(8));
    for (let i = 9; i < 15; i += 1) this.set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i += 1) this.set(last - i, 8, bit(i));
    for (let i = 8; i < 15; i += 1) this.set(8, this.size - 15 + i, bit(i));
    this.set(8, this.size - 8, true);
  }

  private drawVersion() {
    if (this.version < 7) return;
    let rest = this.version;
    for (let i = 0; i < 12; i += 1) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (this.version << 12) | rest;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((bits >>> i) & 1) === 1;
      const [a, b] = [this.size - 11 + (i % 3), Math.floor(i / 3)];
      this.set(a, b, dark);
      this.set(b, a, dark);
    }
  }

  /** Fills the free modules from the bottom right, two columns at a time, up and down. */
  drawData(codewords: number[]) {
    let i = 0;
    for (let right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < this.size; step += 1) {
        for (const x of [right, right - 1]) {
          const y = ((right + 1) & 2) === 0 ? this.size - 1 - step : step;
          if (this.fixed[y][x] || i >= codewords.length * 8) continue;
          this.modules[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
          i += 1;
        }
      }
    }
  }

  /** Tries the eight masks and keeps the one that is easiest to read. */
  withBestMask(): boolean[][] {
    let best: { score: number; modules: boolean[][] } | undefined;
    MASKS.forEach((isOn, mask) => {
      this.drawFormat(mask);
      const modules = this.modules.map((row, y) => row.map((dark, x) => dark !== (!this.fixed[y][x] && isOn(x, y))));
      const score = getPenalty(modules);
      if (!best || score < best.score) best = { score, modules };
    });
    return best!.modules;
  }
}

/** Points against a mask: long runs, blocks, shapes like the corners, and too much of one colour. */
function getPenalty(modules: boolean[][]): number {
  const size = modules.length;
  const columns = modules.map((_, x) => modules.map((row) => row[x]));
  let score = 0;
  for (const line of [...modules, ...columns]) {
    const text = line.map((dark) => (dark ? "1" : "0")).join("");
    for (const { length } of text.match(/0{5,}|1{5,}/g) ?? []) score += length - 2;
    for (let i = 0; i + 11 <= size; i += 1) if (/^(10111010000|00001011101)$/.test(text.slice(i, i + 11))) score += 40;
  }
  let dark = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (modules[y][x]) dark += 1;
      if (x + 1 < size && y + 1 < size && [modules[y][x + 1], modules[y + 1][x], modules[y + 1][x + 1]].every((other) => other === modules[y][x])) score += 3;
    }
  }
  return score + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
}
