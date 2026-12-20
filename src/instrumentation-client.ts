import { addBreadcrumb, reportBrowserError } from "@/lib/browser-errors";

// Runs before the app starts, so errors while starting are reported too.
addBreadcrumb(`Opened ${window.location.pathname}`);

window.addEventListener("error", (event) => {
  // Files that fail to load also come here, without an error.
  if (event.error) reportBrowserError(event.error);
});
window.addEventListener("unhandledrejection", (event) => reportBrowserError(event.reason));

export function onRouterTransitionStart(url: string) {
  addBreadcrumb(`Went to ${new URL(url, window.location.origin).pathname}`);
}
