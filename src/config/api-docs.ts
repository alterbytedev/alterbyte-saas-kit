import { z } from "zod";

/**
 * The API routes that are documented at `/api/openapi.json`. A route that is not listed here
 * is not documented: list it when other systems call it. `auth` says what a caller needs.
 */
export interface ApiOperation {
  path: string;
  method: "get" | "post";
  summary: string;
  tags: string[];
  auth: "none" | "session";
  query?: z.ZodObject;
  body?: z.ZodType;
}

export const apiOperations: readonly ApiOperation[] = [
  { path: "/api/health", method: "get", summary: "Is the site up", tags: ["System"], auth: "none" },
  // samples:start
  { path: "/api/samples/photos", method: "get", summary: "One page of photos, by cursor", tags: ["Samples"], auth: "session", query: z.object({ cursor: z.string().optional() }) },
  { path: "/api/samples/survey/export", method: "get", summary: "The answers of the survey as CSV", tags: ["Samples"], auth: "session" },
  // samples:end
];

/** Turns a list of operations into an OpenAPI 3.1 document. Schemas come from Zod, the same as the checks. */
export function buildOpenApi(base: string, operations: readonly ApiOperation[] = apiOperations) {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const operation of operations) {
    const parameters = operation.query
      ? Object.entries(z.toJSONSchema(operation.query, { io: "input" }).properties ?? {}).map(([name, schema]) => ({
          name,
          in: "query",
          required: false,
          schema,
        }))
      : [];
    const requestBody = operation.body
      ? { content: { "application/json": { schema: z.toJSONSchema(operation.body, { io: "input" }) } } }
      : undefined;
    paths[operation.path] = {
      ...paths[operation.path],
      [operation.method]: {
        summary: operation.summary,
        tags: operation.tags,
        parameters,
        ...(requestBody && { requestBody }),
        security: operation.auth === "session" ? [{ session: [] }] : [],
        responses: { "200": { description: "OK" }, ...(operation.auth === "session" && { "401": { description: "Sign in first" } }) },
      },
    };
  }
  return {
    openapi: "3.1.0",
    info: { title: "API", version: "1.0.0", description: "Routes of the app that other systems may call." },
    servers: [{ url: base }],
    paths,
    components: {
      securitySchemes: {
        // On https the cookie has a __Secure- prefix; it is the cookie of the sign-in.
        session: { type: "apiKey", in: "cookie", name: "better-auth.session_token", description: "Sign-in cookie" },
      },
    },
  };
}
