import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { recordError } = await import("@/lib/server/services/error.service");
    // Outside any request, such as work that goes on after the answer was sent.
    process.on("unhandledRejection", (error) => {
      void recordError(error, { source: "server", kind: "background" });
    });

    // A deploy does this in its build. Doing it here would make every cold start wait.
    if (process.env.NODE_ENV === "production") return;
    const { syncAccess } = await import("@/lib/server/sync-access");
    try {
      await syncAccess();
    } catch (error) {
      console.error("[sync-access] failed:", error);
      await recordError(error, { source: "server", kind: "start" });
    }
  }
}

/** Next.js also prints the error in the log of the host. */
export const onRequestError: Instrumentation.onRequestError = async (...details) => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { captureRequestError } = await import("@/lib/server/capture-request-error");
    await captureRequestError(...details);
  }
};
