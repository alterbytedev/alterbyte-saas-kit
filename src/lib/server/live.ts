import "server-only";

import { EventEmitter } from "node:events";

/**
 * Messages to the browsers that are watching a channel now. It lives in this server process: with
 * several servers, a message reaches only the browsers of the server that sent it. Then move it to
 * PostgreSQL LISTEN/NOTIFY or a broker, and keep `publish` and `liveStream` as they are.
 */
const bus = (globalThis as typeof globalThis & { __liveBus?: EventEmitter }).__liveBus ?? new EventEmitter();
bus.setMaxListeners(0);
(globalThis as typeof globalThis & { __liveBus?: EventEmitter }).__liveBus = bus;

/** Sends a message to everyone who watches the channel. Only the channel name says who may read it. */
export function publish(channel: string, message: unknown): void {
  bus.emit(channel, message);
}

const HEARTBEAT_MS = 25_000;

/**
 * A stream of Server-Sent Events for one channel, until the browser leaves. A comment line every
 * 25 seconds keeps proxies from closing the connection.
 */
export function liveStream(request: Request, channel: string): Response {
  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      if (request.signal.aborted) return controller.close();
      // Something at once, so the browser and the proxies between know that the stream is open.
      controller.enqueue(encoder.encode(": open\n\n"));
      const onMessage = (message: unknown) => {
        controller.enqueue(encoder.encode(`event: message\ndata: ${JSON.stringify(message)}\n\n`));
      };
      bus.on(channel, onMessage);
      const heartbeat = setInterval(() => controller.enqueue(encoder.encode(": ping\n\n")), HEARTBEAT_MS);
      let open = true;
      cleanup = () => {
        if (!open) return;
        open = false;
        clearInterval(heartbeat);
        bus.off(channel, onMessage);
      };
      request.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // Already closed by the browser's side.
        }
      });
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
