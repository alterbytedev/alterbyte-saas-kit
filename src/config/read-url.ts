import "server-only";

/** A name without a dot, such as `localhost` or `automation` in Docker, only exists on the own network. */
const isInternal = ({ hostname }: URL) => !hostname.includes(".") || hostname === "127.0.0.1" || hostname.endsWith(".internal");

/** The address of another system in a setting. Without https, someone on the way can read and change what is sent. */
export function readUrl(name: string, value: string): URL {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (!url || !(url.protocol === "https:" || (url.protocol === "http:" && isInternal(url)))) {
    throw new Error(`${name} has to be an https address`);
  }
  return url;
}
