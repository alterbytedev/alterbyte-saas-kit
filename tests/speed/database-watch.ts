import { connect, createServer, type AddressInfo } from "node:net";
import { Client } from "pg";

/** One question to the database and its answer. Times in milliseconds. */
interface Query {
  sql: string;
  start: number;
  end: number;
  /** What the database needed, without the delay. */
  took: number;
}

export interface Measured {
  queries: number;
  /** Questions that waited for the answer to another one. Each costs a trip to the database, however fast it is. */
  steps: number;
  /** Milliseconds the database needed for the slowest one. */
  slowest: number;
  /** Large tables that were read from the first row to the last, because no index fits. */
  scans: string[];
  /** All of them, with when they ran. For the message of a test that fails. */
  log: string[];
}

/** The way to the database and back. In production it is another computer, here it would be nothing. */
const TRIP = 10;

/** Calls back for each complete message of the PostgreSQL protocol: a letter, a length, the content. */
function readMessages(onMessage: (type: string, content: Buffer) => void, hasGreeting: boolean) {
  let rest = Buffer.alloc(0);
  let greeting = hasGreeting;
  return (data: Buffer) => {
    rest = Buffer.concat([rest, data]);
    for (;;) {
      const start = greeting ? 0 : 1;
      if (rest.length < start + 4) return;
      const size = start + rest.readInt32BE(start);
      if (rest.length < size) return;
      if (!greeting) onMessage(String.fromCharCode(rest[0]), rest.subarray(5, size));
      greeting = false;
      rest = rest.subarray(size);
    }
  };
}

/** A smaller table is read faster without an index. */
const LARGE = 1000;

interface Plan {
  "Node Type": string;
  "Relation Name"?: string;
  Plans?: Plan[];
}

const findScans = (plan: Plan): string[] => [
  ...(plan["Node Type"] === "Seq Scan" && plan["Relation Name"] ? [plan["Relation Name"]] : []),
  ...(plan.Plans ?? []).flatMap(findScans),
];

/**
 * Asks PostgreSQL how it runs a question. Time does not show a missing index: this
 * computer reads 200,000 rows in 40 ms, and the slow day comes when there are more.
 */
async function makePlanner(url: string) {
  const client = new Client({ connectionString: url });
  await client.connect();
  const { rows } = await client.query<{ name: string }>("SELECT relname AS name FROM pg_class WHERE relkind = 'r' AND reltuples >= $1", [LARGE]);
  const large = new Set(rows.map(({ name }) => name));
  const known = new Map<string, string[]>();
  return {
    async getScans(sql: string): Promise<string[]> {
      if (!/^\s*(select|update|delete|insert)/i.test(sql)) return [];
      if (!known.has(sql)) {
        const answer = await client.query<{ "QUERY PLAN": [{ Plan: Plan }] }>(`EXPLAIN (GENERIC_PLAN, FORMAT JSON) ${sql}`);
        known.set(sql, findScans(answer.rows[0]["QUERY PLAN"][0].Plan).filter((table) => large.has(table)));
      }
      return known.get(sql)!;
    },
    close: () => client.end(),
  };
}

const readText = (content: Buffer, from: number) => content.toString("utf8", from, content.indexOf(0, from));

/**
 * Stands between the app and the database: every question goes through it, so it
 * sees what a page really asks, whichever library asks it.
 */
export async function watchDatabase(url: string) {
  const target = new URL(url);
  const planner = await makePlanner(url);
  let log: Query[] = [];
  let busy = 0;

  const server = createServer((app) => {
    const database = connect(Number(target.port || 5432), target.hostname);
    let sql = "";
    let current: Query | undefined;
    const fromApp = readMessages((type, content) => {
      if (type === "P") sql = readText(content, content.indexOf(0) + 1);
      if (type === "Q") sql = readText(content, 0);
      if (type !== "Q" && type !== "S") return;
      busy++;
      current = { sql, start: performance.now(), end: 0, took: 0 };
      log.push(current);
    }, true);
    const fromDatabase = readMessages((type) => {
      if (type !== "Z" || !current) return;
      current.end = performance.now();
      current.took = current.end - current.start - TRIP;
      current = undefined;
      busy--;
    }, false);
    app.on("data", (data) => {
      fromApp(data);
      setTimeout(() => database.write(data), TRIP);
    });
    database.on("data", (data) => {
      fromDatabase(data);
      app.write(data);
    });
    for (const [one, other] of [[app, database], [database, app]]) {
      one.on("close", () => other.destroy());
      one.on("error", () => other.destroy());
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const own = new URL(url);
  own.hostname = "127.0.0.1";
  own.port = String((server.address() as AddressInfo).port);

  return {
    url: own.href,
    close: () => {
      server.close();
      return planner.close();
    },
    async measure(action: () => Promise<unknown>): Promise<Measured> {
      log = [];
      await action();
      while (busy > 0) await new Promise((resolve) => setTimeout(resolve, 5));
      const depths: number[] = [];
      log.forEach(({ start }, index) => {
        depths[index] = 1 + Math.max(0, ...log.slice(0, index).map(({ end }, before) => (end <= start ? depths[before] : 0)));
      });
      const begin = log[0]?.start ?? 0;
      const scans = new Set<string>();
      for (const { sql } of log) for (const table of await planner.getScans(sql)) scans.add(table);
      return {
        queries: log.length,
        steps: Math.max(0, ...depths),
        slowest: Math.max(0, ...log.map(({ took }) => took)),
        scans: [...scans],
        log: log.map(({ sql, start, end, took }) =>
          `  ${Math.round(start - begin)}-${Math.round(end - begin)} ms, ${took.toFixed(1)} ms of it in the database: ${sql.replace(/"public"\./g, "").replace(/\s+/g, " ").trim().slice(0, 200)}`
        ),
      };
    },
  };
}

/** The best of a few times. The computer being busy makes one slower, never faster. */
export async function measureBest(watch: Pick<Awaited<ReturnType<typeof watchDatabase>>, "measure">, action: () => Promise<unknown>, times = 3): Promise<Measured> {
  await action(); // Opens connections and fills caches.
  const all: Measured[] = [];
  for (let time = 0; time < times; time++) all.push(await watch.measure(action));
  const least = (key: "queries" | "steps" | "slowest") => Math.min(...all.map((one) => one[key]));
  return { queries: least("queries"), steps: least("steps"), slowest: least("slowest"), scans: all[times - 1].scans, log: all[times - 1].log };
}
