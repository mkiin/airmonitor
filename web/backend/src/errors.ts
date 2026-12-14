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

export function errorBody<Code extends string>(code: Code, message: string) {
  return { error: { code, message } };
}

export function failureResponse<Kind extends keyof typeof statusByKind, Code extends string>(
  c: Context,
  failure: { kind: Kind; code: Code; message: string },
  message = failure.message,
) {
  return c.json(errorBody(failure.code, message), statusByKind[failure.kind]);
}

export const onError: ErrorHandler = (error, c) => {
  if (error instanceof HTTPException) {
    const message = STATUS_CODES[error.status] ?? "Request failed";
    return c.json(errorBody("HTTP_ERROR", message), error.status);
  }
  console.error(error);
  return c.json(errorBody("INTERNAL_ERROR", "Internal server error"), statusByKind.internal);
};
