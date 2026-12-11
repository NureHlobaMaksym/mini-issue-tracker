import { ERROR_CODES } from "../constants/error-codes.js";
import { HttpStatus } from "@nestjs/common";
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
  new ApiError(
    HttpStatus.UNPROCESSABLE_ENTITY,
    ERROR_CODES.VALIDATION_ERROR,
    message,
    field,
  );
