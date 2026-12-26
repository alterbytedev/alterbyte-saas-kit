"use client";

import { useEffect, useRef } from "react";

/**
 * Calls `onMessage` for each message of a live stream (see `liveStream` on the server). The browser
 * reconnects by itself when the connection drops, and then `onReconnect` asks for what was missed. Close the stream when the component leaves.
 */
export function useLiveUpdates(url: string, onMessage: (message: unknown) => void, onReconnect?: () => void) {
  const latest = useRef({ onMessage, onReconnect });
  useEffect(() => {
    latest.current = { onMessage, onReconnect };
  }, [onMessage, onReconnect]);

  useEffect(() => {
    const source = new EventSource(url);
    let opened = false;
    source.addEventListener("open", () => {
      if (opened) latest.current.onReconnect?.();
      opened = true;
    });
    source.addEventListener("message", (event) => {
      latest.current.onMessage(JSON.parse(event.data as string) as unknown);
    });
    return () => source.close();
  }, [url]);
}
