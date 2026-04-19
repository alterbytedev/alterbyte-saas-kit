export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { syncPermissions } = await import("@/lib/server/sync-permissions");
    await syncPermissions();
  }
}
