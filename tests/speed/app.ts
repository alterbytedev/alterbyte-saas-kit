import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { ADMIN, getSpeedDatabase } from "./database";
import { watchDatabase } from "./database-watch";

function findFreePort(): Promise<number> {
  return new Promise((resolve) => {
    const server = createServer().listen(0, () => {
      const { port } = server.address() as AddressInfo;
      server.close(() => resolve(port));
    });
  });
}

/** The production build with the filled database, and a super admin who is signed in. */
export async function startApp() {
  if (!existsSync(".next/BUILD_ID")) throw new Error("There is no build yet. Use `npm run speed`, or `npm run build:app` first.");
  const watch = await watchDatabase(getSpeedDatabase());
  const port = await findFreePort();
  const address = `http://localhost:${port}`;
  const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    env: { ...process.env, NODE_ENV: "production", DATABASE_URL: watch.url, APP_URL: address, BETTER_AUTH_URL: address },
    stdio: ["ignore", "ignore", "inherit"],
  });

  for (let attempt = 0; !(await fetch(`${address}/api/health`).then(({ ok }) => ok, () => false)); attempt++) {
    if (attempt === 100) throw new Error("The app did not start. Try `npm start`.");
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  const signIn = await fetch(`${address}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: address },
    body: JSON.stringify(ADMIN),
  });
  if (!signIn.ok) throw new Error(`Signing in failed: ${await signIn.text()}`);
  const cookie = signIn.headers.getSetCookie().map((one) => one.split(";")[0]).join("; ");

  return {
    watch,
    address,
    cookie,
    open: (path: string) => fetch(address + path, { headers: { cookie }, redirect: "manual" }),
    stop() {
      app.kill();
      return watch.close();
    },
  };
}
