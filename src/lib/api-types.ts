/**
 * Generic API response wrapper.
 * All API routes return either { data } on success or { error } on failure.
 */
export type ApiResponse<T> =
  | { data: T; error?: never }
  | { data?: never; error: string };
