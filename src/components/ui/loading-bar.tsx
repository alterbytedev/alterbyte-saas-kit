/**
 * Thin progress bar pinned to the top of the screen on every device.
 * Used by `Link` and by `loading.tsx` files, so all pages look the same.
 */
export function LoadingBar() {
  return (
    <div
      data-slot="loading-bar"
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-60 h-1 overflow-hidden"
    >
      <div className="h-full w-1/3 animate-loading-bar rounded-full bg-home-accent motion-reduce:w-full motion-reduce:animate-pulse" />
    </div>
  );
}
