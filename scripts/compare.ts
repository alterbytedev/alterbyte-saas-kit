/**
 * Compares ways to do the same: `npm run compare <file>`. The file exports
 * `prepare`, which makes the input for a size, and `ways`, the functions by name.
 * Prints how fast each one is and grows. How to choose is in docs/ai/speed.md.
 */
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { compare, getExponent } from "../tests/measure";

interface Ways {
  prepare: (size: number) => unknown;
  ways: Record<string, (input: unknown) => unknown>;
  /** Close to what the app has, and to what it may have in some years. */
  sizes?: number[];
}

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Give the file with the ways: npm run compare my-ways.ts");
  const { prepare, ways, sizes = [10, 100, 1000, 10_000] } = (await import(pathToFileURL(resolve(file)).href)) as Ways;
  const names = Object.keys(ways);
  const results = compare(prepare, Object.values(ways), sizes);

  console.table(
    results.map(({ size, times, winner }) => ({
      items: size,
      ...Object.fromEntries(names.map((name, index) => [`${name} (ms)`, Number(times[index].toFixed(4))])),
      fastest: winner < 0 ? "about the same" : names[winner],
    }))
  );
  for (const name of names) {
    const k = getExponent((size) => {
      const input = prepare(size);
      return () => ways[name](input);
    });
    console.log(`${name}: grows with n^${k.toFixed(2)}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
