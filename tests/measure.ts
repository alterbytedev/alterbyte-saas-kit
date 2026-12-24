/** The mathematics of docs/ai/speed.md#choose-between-two-ways, for the tests and for `npm run compare`. */

const STEP = 8;
/** Milliseconds. Shorter than this and the clock says little. */
const LONG_ENOUGH = 0.5;
const LARGEST = 200_000;

/** The best of a few times. The computer being busy makes one slower, never faster. */
export function measure(run: () => unknown, times = 3): number {
  let best = Infinity;
  for (let time = 0; time < times; time++) {
    const start = performance.now();
    run();
    best = Math.min(best, performance.now() - start);
  }
  return best;
}

/**
 * The `k` in `time = c · n^k`: 1 when every item is looked at once, about 1.1 when
 * they are sorted, 2 when every item is compared with all others. From two
 * sizes, because `k = log(T₂ / T₁) / log(n₂ / n₁)`. A fast computer changes `c`, not `k`.
 */
export function getExponent(prepare: (size: number) => () => unknown): number {
  let size = 100;
  let time = measure(prepare(size));
  while (time < LONG_ENOUGH && size < LARGEST) {
    size *= 2;
    time = measure(prepare(size));
  }
  const longer = measure(prepare(size * STEP));
  return Math.log(longer / Math.max(time, 0.05)) / Math.log(STEP);
}

export interface Comparison {
  size: number;
  /** Milliseconds per way, in the order they were given. */
  times: number[];
  /** Position of the fastest, or -1 when they are within a fifth of each other. */
  winner: number;
}

/** Runs two or more ways to do the same on growing sizes. Throws when their answers differ: a fast wrong answer is no answer. */
export function compare<Input>(prepare: (size: number) => Input, ways: ((input: Input) => unknown)[], sizes: number[]): Comparison[] {
  return sizes.map((size) => {
    const input = prepare(size);
    const answers = ways.map((way) => JSON.stringify(way(input)));
    if (new Set(answers).size > 1) throw new Error(`The ways give different answers for ${size} items`);
    const times = ways.map((way) => measure(() => way(input), 9));
    const fastest = Math.min(...times);
    const isClose = times.filter((time) => time <= fastest * 1.2).length > 1;
    return { size, times, winner: isClose ? -1 : times.indexOf(fastest) };
  });
}
