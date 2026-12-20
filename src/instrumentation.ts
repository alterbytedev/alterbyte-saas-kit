export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { syncAccess } = await import("@/lib/server/sync-access");
    try {
      await syncAccess();
    } catch (error) {
      console.error("[sync-access] failed:", error);
    }
  }
}
