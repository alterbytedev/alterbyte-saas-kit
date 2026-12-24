import "server-only";

import { lookup } from "node:dns/promises";
import type { IncomingMessage } from "node:http";
import { get } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { detectType, PICTURE_TYPES } from "./file-check";

const TIMEOUT = 10_000;
const MAX_REDIRECTS = 4;

/** Every range that is not the public internet, from the registries of IANA. */
const notPublic = new BlockList();
for (const [range, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) notPublic.addSubnet(range, bits, "ipv4");
// Inside 2000::/3: ways to write an IPv4 address (Teredo, 6to4), and examples.
for (const [range, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) notPublic.addSubnet(range, bits, "ipv6");
const publicIPv6 = new BlockList();
publicIPv6.addSubnet("2000::", 3, "ipv6");

export function isPublicAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return !notPublic.check(address, "ipv4");
  return version === 6 && publicIPv6.check(address, "ipv6") && !notPublic.check(address, "ipv6");
}

/** A reason that the person who pasted the picture can read. */
class PictureError extends Error {}

/**
 * Used by the connection itself, so it goes to the address that was checked. A
 * check before connecting would not do: the name can point elsewhere a moment later.
 */
const lookupPublic: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { all: true }).then(
    (addresses) => {
      if (addresses.length === 0 || !addresses.every(({ address }) => isPublicAddress(address))) {
        return callback(new PictureError("This address is not on the public internet"), "", 0);
      }
      if (options.all) callback(null, addresses);
      else callback(null, addresses[0].address, addresses[0].family);
    },
    (error: NodeJS.ErrnoException) => callback(error, "", 0)
  );
};

function open(url: URL, signal: AbortSignal): Promise<IncomingMessage> {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (url.protocol !== "https:" || url.port !== "" || url.username || url.password) {
    throw new PictureError("Only pictures from an https address can be fetched");
  }
  // An address instead of a name is never looked up, so `lookupPublic` would not see it.
  if (isIP(host) && !isPublicAddress(host)) throw new PictureError("This address is not on the public internet");
  return new Promise((resolve, reject) => {
    get(url, { agent: false, signal, lookup: lookupPublic, headers: { Accept: "image/*", "User-Agent": "Mozilla/5.0 (compatible; picture import)" } }, resolve)
      .on("error", reject);
  });
}

async function readBytes(response: IncomingMessage, maxSize: number): Promise<Uint8Array> {
  const tooLarge = () => new PictureError("This picture is too large");
  if (Number(response.headers["content-length"]) > maxSize) throw tooLarge();
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of response as AsyncIterable<Buffer>) {
    size += part.length;
    if (size > maxSize) throw tooLarge();
    parts.push(part);
  }
  return Buffer.concat(parts);
}

type Fetched =
  | { ok: true; bytes: Uint8Array; type: (typeof PICTURE_TYPES)[number] }
  | { ok: false; status: 422; error: string };

/**
 * Gets a picture from another website, for text that someone pasted. The address
 * comes from outside, and this server can reach things that a visitor cannot, so
 * it only ever connects to the public internet, also after a redirect.
 */
export async function fetchPicture(address: string, { maxSize }: { maxSize: number }): Promise<Fetched> {
  const signal = AbortSignal.timeout(TIMEOUT);
  let response: IncomingMessage | undefined;
  try {
    if (!URL.canParse(address)) throw new PictureError("This is not an address of a picture");
    let url = new URL(address);
    for (let redirects = 0; ; redirects++) {
      response = await open(url, signal);
      const { statusCode = 0, headers } = response;
      if (statusCode >= 300 && statusCode < 400 && headers.location && URL.canParse(headers.location, url)) {
        if (redirects === MAX_REDIRECTS) throw new PictureError("This website does not give the picture");
        response.destroy();
        url = new URL(headers.location, url);
        continue;
      }
      if (statusCode !== 200) throw new PictureError("This website does not give the picture");
      const bytes = await readBytes(response, maxSize);
      const type = detectType(bytes, PICTURE_TYPES);
      if (!type) throw new PictureError("This is not a picture that can be used here");
      return { ok: true, bytes, type };
    }
  } catch (error) {
    // Everything else is the other website: gone, too slow, a wrong certificate. Not an error of this app.
    return { ok: false, status: 422, error: error instanceof PictureError ? error.message : "This website cannot be reached" };
  } finally {
    response?.destroy();
  }
}
