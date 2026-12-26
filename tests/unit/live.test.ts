import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { liveStream, publish } from "@/lib/server/live";

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

describe("live channels", () => {
  it("sends a message to the browsers that watch the channel, as an event", async () => {
    const controller = new AbortController();
    const response = liveStream(new Request("http://localhost/api/live", { signal: controller.signal }), "room:1");
    expect(response.headers.get("Content-Type")).toContain("text/event-stream");
    const reader = response.body!.getReader();
    expect(text((await reader.read()).value!)).toBe(": open\n\n");
    publish("room:1", { satisfaction: 4 });
    const { value } = await reader.read();
    expect(text(value!)).toBe('event: message\ndata: {"satisfaction":4}\n\n');
    controller.abort();
  });

  it("does not send messages of another channel", async () => {
    const controller = new AbortController();
    const response = liveStream(new Request("http://localhost/api/live", { signal: controller.signal }), "room:2");
    const reader = response.body!.getReader();
    expect(text((await reader.read()).value!)).toBe(": open\n\n");
    publish("room:other", { secret: true });
    publish("room:2", { ok: true });
    const { value } = await reader.read();
    expect(text(value!)).toContain('{"ok":true}');
    expect(text(value!)).not.toContain("secret");
    controller.abort();
  });

  it("stops listening when the browser leaves", async () => {
    const controller = new AbortController();
    const response = liveStream(new Request("http://localhost/api/live", { signal: controller.signal }), "room:3");
    controller.abort();
    await response.body!.cancel().catch(() => undefined);
    const listeners = (globalThis as unknown as { __liveBus: { listenerCount(name: string): number } }).__liveBus.listenerCount("room:3");
    expect(listeners).toBe(0);
  });

  it("does not listen for a browser that left before it began", () => {
    const signal = AbortSignal.abort();
    liveStream(new Request("http://localhost/api/live", { signal }), "room:4");
    const listeners = (globalThis as unknown as { __liveBus?: { listenerCount(name: string): number } }).__liveBus?.listenerCount("room:4") ?? 0;
    expect(listeners).toBe(0);
  });
});
