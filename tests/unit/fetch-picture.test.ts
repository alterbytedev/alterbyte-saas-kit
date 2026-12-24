// @vitest-environment node
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { beforeEach, describe, expect, it, vi } from "vitest";

const names: Record<string, string[]> = {
  "pictures.com": ["93.184.216.34"],
  "inside.com": ["10.0.0.5"],
  "half.com": ["93.184.216.34", "127.0.0.1"],
};
vi.mock("node:dns/promises", () => ({
  lookup: async (host: string) => (names[host] ?? []).map((address) => ({ address, family: 4 })),
}));

/** What each address answers, without a network. Looks the name up as Node does. */
const pages: Record<string, { status?: number; location?: string; body?: Uint8Array; length?: number }> = {};
const opened: string[] = [];
vi.mock("node:https", () => ({
  get: (url: URL, options: { lookup: (host: string, options: object, done: (error: Error | null) => void) => void }, answer: (response: unknown) => void) => {
    const request = new EventEmitter();
    const connect = (error: Error | null) => {
      if (error) return void request.emit("error", error);
      opened.push(url.href);
      const { status = 200, location, body = new Uint8Array(), length } = pages[url.href] ?? { status: 404 };
      const headers = { location, "content-length": length };
      answer(Object.assign(Readable.from([Buffer.from(body)]), { statusCode: status, headers }));
    };
    if (/^[\d.]+$|^\[/.test(url.hostname)) queueMicrotask(() => connect(null));
    else options.lookup(url.hostname, { all: true }, connect);
    return request;
  },
}));

import { fetchPicture, isPublicAddress } from "@/lib/server/fetch-picture";

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const fetchIt = (address: string) => fetchPicture(address, { maxSize: 100 });

beforeEach(() => {
  opened.length = 0;
  for (const key of Object.keys(pages)) delete pages[key];
});

describe("isPublicAddress", () => {
  it.each([
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255",
    "::1", "::", "fe80::1", "fc00::1", "fd12:3456::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "64:ff9b::a00:1", "2002:7f00:1::", "2001:db8::1", "2001:0:1::", "ff02::1", "not an address",
  ])("%s is not", (address) => expect(isPublicAddress(address)).toBe(false));

  it.each(["8.8.8.8", "93.184.216.34", "172.32.0.1", "2606:4700::1111", "2001:4860:4860::8888"])("%s is", (address) =>
    expect(isPublicAddress(address)).toBe(true));
});

describe("fetchPicture", () => {
  it("gets a picture, also after a redirect, and goes by its content", async () => {
    pages["https://pictures.com/a"] = { status: 302, location: "/b.txt" };
    pages["https://pictures.com/b.txt"] = { body: png };
    expect(await fetchIt("https://pictures.com/a")).toMatchObject({ ok: true, type: "image/png" });
  });

  it.each([
    "https://localhost/a", "https://127.0.0.1/a", "https://2130706433/a", "https://0x7f.1/a", "https://[::1]/a", "https://[::ffff:10.0.0.1]/a",
    "https://169.254.169.254/latest/meta-data", "https://inside.com/a", "https://half.com/a", "http://pictures.com/a", "https://pictures.com:8443/a",
    "https://user:secret@pictures.com/a", "file:///etc/passwd", "nothing",
  ])("never opens %s", async (address) => {
    expect(await fetchIt(address)).toMatchObject({ ok: false, status: 422 });
    expect(opened).toEqual([]);
  });

  it.each(["https://10.0.0.1/", "https://inside.com/", "http://pictures.com/b", "file:///etc/passwd"])("does not follow a redirect to %s", async (location) => {
    pages["https://pictures.com/a"] = { status: 301, location };
    expect(await fetchIt("https://pictures.com/a")).toMatchObject({ ok: false });
    expect(opened).toEqual(["https://pictures.com/a"]);
  });

  it("stops at endless redirects, other files and large ones", async () => {
    pages["https://pictures.com/loop"] = { status: 302, location: "/loop" };
    pages["https://pictures.com/html"] = { body: new TextEncoder().encode("<svg onload=alert(1)>") };
    pages["https://pictures.com/large"] = { body: new Uint8Array(200) };
    pages["https://pictures.com/says-large"] = { body: png, length: 5000 };
    for (const path of ["loop", "html", "large", "says-large", "gone"]) {
      expect(await fetchIt(`https://pictures.com/${path}`), path).toMatchObject({ ok: false, status: 422 });
    }
    expect(opened.filter((address) => address.endsWith("loop"))).toHaveLength(5);
  });
});
