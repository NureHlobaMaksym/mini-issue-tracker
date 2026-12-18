export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public field?: string,
  ) {
    super(message);
  }
}
export const validationError = (message: string, field: string) =>
  new ApiError(422, "validation_error", message, field);
