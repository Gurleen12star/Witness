/**
 * An error the API reports to the caller as it is: a stable machine-readable code, a message
 * safe to show, and the HTTP status. Anything that isn't an AppError becomes a generic 500, so
 * internal details never leak.
 */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Per-field messages for form errors. */
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (code: string, message: string, fields?: Record<string, string>) =>
  new AppError(400, code, message, fields);
export const unauthorized = (message = "Log in to continue.") =>
  new AppError(401, "unauthorized", message);
export const forbidden = (code: string, message: string) => new AppError(403, code, message);
export const notFound = (message = "Not found.") => new AppError(404, "not_found", message);
export const conflict = (code: string, message: string) => new AppError(409, code, message);
export const tooManyRequests = (retryAfterSeconds: number) =>
  Object.assign(
    new AppError(429, "rate_limited", "Too many tries. Wait a little, then try again."),
    {
      retryAfterSeconds,
    },
  );
