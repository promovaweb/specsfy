/**
 * HTTP helpers of `specsfy serve` (spec 0030): the `{ ok, data }` and
 * `{ ok: false, error }` envelopes, the API failure class and the mapping
 * from the binary's `AppError` exit codes to the contract error codes.
 */
import { AppError } from "../app/errors.ts";
import { ExitCode } from "../app/exit-codes.ts";
import type { ErrorCode } from "./contract.ts";

/** Failure raised inside a route; becomes the failure envelope with `status`. */
export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiFailure";
  }
}

const HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

/** Success envelope. */
export function ok(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify({ ok: true, data }), { status, headers: { ...HEADERS, ...headers } });
}

/** Failure envelope. */
export function fail(status: number, code: ErrorCode, message: string, details?: Record<string, unknown>): Response {
  return new Response(JSON.stringify({ ok: false, error: { code, message, ...(details ? { details } : {}) } }), { status, headers: HEADERS });
}

/** Converts any thrown value into a failure response. */
export function failureResponse(e: unknown): Response {
  if (e instanceof ApiFailure) return fail(e.status, e.code, e.message, e.details);
  if (e instanceof AppError) {
    switch (e.code) {
      case ExitCode.USAGE:
        return fail(400, "invalid_input", e.message, e.details);
      case ExitCode.NOT_FOUND:
        return fail(404, "not_found", e.message, e.details);
      case ExitCode.PERMISSION:
        return fail(403, "forbidden_path", e.message, e.details);
      case ExitCode.GATE_FAILED:
        return fail(412, "precondition_failed", e.message, e.details);
      case ExitCode.SERVER_UNAVAILABLE:
        return fail(503, "server_unavailable", e.message, e.details);
      default:
        return fail(500, "internal", e.message, e.details);
    }
  }
  return fail(500, "internal", e instanceof Error ? e.message : String(e));
}

/** Reads a JSON body; an empty body is `{}`, anything else that is not an object is `invalid_input`. */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (!text.trim()) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ApiFailure(400, "invalid_input", "Request body must be JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new ApiFailure(400, "invalid_input", "Request body must be a JSON object.");
  return parsed as Record<string, unknown>;
}

/** Optional string field of a body; `invalid_input` when present with another type. */
export function optionalString(body: Record<string, unknown>, key: string): string | undefined {
  const value = body[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new ApiFailure(400, "invalid_input", `${key} must be a string.`, { field: key });
  return value;
}

/** Required string field of a body. */
export function requiredString(body: Record<string, unknown>, key: string): string {
  const value = optionalString(body, key);
  if (value === undefined || !value.trim()) throw new ApiFailure(400, "invalid_input", `Missing field: ${key}.`, { field: key });
  return value;
}
