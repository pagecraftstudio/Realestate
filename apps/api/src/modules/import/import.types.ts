/** Errors are codes, so the web app can show them in Arabic or English. */
export class AppError extends Error {
  constructor(message: string, public statusCode = 400) {
    super(message)
  }
}
