"use client";

import { useEffect, useRef } from "react";

/**
 * Calls `onMessage` for each message of a live stream (see `liveStream` on the server). The browser
 * reconnects by itself when the connection drops. Close the stream when the component leaves.
 */
export function useLiveUpdates(url: string, onMessage: (message: unknown) => void) {
  const latest = useRef(onMessage);
  useEffect(() => {
    latest.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    const source = new EventSource(url);
    source.addEventListener("message", (event) => {
      latest.current(JSON.parse(event.data as string) as unknown);
    });
    return () => source.close();
  }, [url]);
}
