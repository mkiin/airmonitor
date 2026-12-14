import { STATUS_CODES } from "node:http";
import type { Context, ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";

const statusByKind = {
  invalid: 400,
  notFound: 404,
  unsupportedMethod: 405,
  internal: 500,
} as const;

export const InvalidInput = {
  kind: "invalid",
  code: "VALIDATION_ERROR",
  message: "Invalid input",
} as const;

export const ReadingNotFound = {
  kind: "notFound",
  code: "READING_NOT_FOUND",
  message: "No readings found",
} as const;

export const UnsupportedMethod = {
  kind: "unsupportedMethod",
  code: "METHOD_NOT_ALLOWED",
  message: "Method not allowed",
} as const;

type Failure = typeof InvalidInput | typeof ReadingNotFound | typeof UnsupportedMethod;

class ApiError extends Error {
  readonly kind: Failure["kind"];
  readonly code: Failure["code"];

  constructor(failure: Failure, message?: string) {
    super(message ?? failure.message);
    this.kind = failure.kind;
    this.code = failure.code;
  }
}

export function fail(failure: Failure, message?: string) {
  return new ApiError(failure, message);
}

export function errorBody<Code extends string>(code: Code, message: string) {
  return { error: { code, message } };
}

export function failureResponse<Kind extends keyof typeof statusByKind, Code extends string>(
  c: Context,
  failure: { kind: Kind; code: Code; message: string },
) {
  return c.json(errorBody(failure.code, failure.message), statusByKind[failure.kind]);
}

// Hono RPC cannot infer responses produced by onError from a thrown exception.
export type FailureResponse<F extends Failure> = ReturnType<
  typeof failureResponse<F["kind"], F["code"]>
>;

export const onError: ErrorHandler = (error, c) => {
  if (error instanceof ApiError) {
    return failureResponse(c, error);
  }
  if (error instanceof HTTPException) {
    const message = STATUS_CODES[error.status] ?? "Request failed";
    return c.json(errorBody("HTTP_ERROR", message), error.status);
  }
  console.error(error);
  return c.json(errorBody("INTERNAL_ERROR", "Internal server error"), statusByKind.internal);
};
