/**
 * Typed fetch helper with JSON parsing and error extraction.
 * Use for client-side API calls.
 */
export async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message =
      (data as { error?: string })?.error ?? `Request failed: ${res.status}`;
    throw new Error(message);
  }

  return data as T;
}

/**
 * Fetch a list with x-total-count header support.
 */
export async function apiFetchList<T>(
  url: string,
  options?: RequestInit
): Promise<{ data: T[]; total: number }> {
  const res = await fetch(url, options);

  const data = await res.json().catch(() => []);

  if (!res.ok) {
    const body = Array.isArray(data) ? {} : (data as { error?: string });
    const message = body?.error ?? `Request failed: ${res.status}`;
    throw new Error(message);
  }

  const total = parseInt(res.headers.get("x-total-count") ?? "0", 10);
  const items = Array.isArray(data) ? data : [];

  return { data: items as T[], total };
}
