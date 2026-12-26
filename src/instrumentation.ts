import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { env } = await import("@/config/env");
    // Vercel keeps no server running for a timer: vercel.json asks for the jobs there.
    if (env.CRON_ENABLED && !env.VERCEL_ENV) {
      const { startCron } = await import("@/lib/server/cron");
      startCron();
    }
    const { recordError } = await import("@/lib/server/services/error.service");
    // Outside any request, such as work that goes on after the answer was sent.
    process.on("unhandledRejection", (error) => {
      void recordError(error, { source: "server", kind: "background" });
    });
  }
}

/** Next.js also prints the error in the log of the host. */
export const onRequestError: Instrumentation.onRequestError = async (...details) => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { captureRequestError } = await import("@/lib/server/capture-request-error");
    await captureRequestError(...details);
  }
};
