/** Errors are codes, so the web app can show them in Arabic or English. */
export class AppError extends Error {
  statusCode = 400
}
