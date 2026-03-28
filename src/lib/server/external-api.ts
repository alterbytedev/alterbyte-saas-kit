import "server-only";

import { env } from "@/config/env";

const DEFAULT_TIMEOUT_MS = 10000;

export interface FetchExternalDataOptions {
  token?: string;
  timeout?: number;
}

export async function fetchExternalData<T = unknown>(
  url: string,
  options: FetchExternalDataOptions = {}
): Promise<T> {
  const token = options.token ?? env.EXTERNAL_API_TOKEN;
  const timeout = options.timeout ?? DEFAULT_TIMEOUT_MS;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`External API error: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as T;
    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error) {
      if (error.name === "AbortError") {
        throw new Error("External API request timed out");
      }
      throw error;
    }
    throw new Error("Failed to fetch external data");
  }
}
