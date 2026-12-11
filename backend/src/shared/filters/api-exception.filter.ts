import { ERROR_CODES } from "../constants/error-codes.js";
import {
  Catch,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import type { FastifyReply } from "fastify";
import { ApiError } from "../errors/api-error.js";
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    if (error instanceof ApiError)
      return reply.status(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.field ? { field: error.field } : {}),
        },
      });
    const status =
      error instanceof HttpException
        ? error.getStatus()
        : (
            error as {
              statusCode?: number;
            }
          )?.statusCode;
    if (
      [
        HttpStatus.BAD_REQUEST,
        HttpStatus.UNSUPPORTED_MEDIA_TYPE,
        HttpStatus.PAYLOAD_TOO_LARGE,
      ].includes(status ?? 0)
    )
      return reply.status(HttpStatus.UNPROCESSABLE_ENTITY).send({
        error: {
          code: ERROR_CODES.VALIDATION_ERROR,
          message: "Передайте коректний JSON-об’єкт.",
          field: "body",
        },
      });
    if (status === HttpStatus.NOT_FOUND)
      return reply.status(status).send({
        error: {
          code: ERROR_CODES.NOT_FOUND,
          message: "Сторінку не знайдено.",
        },
      });
    console.error(
      error instanceof Error ? error.message : "Internal server error",
    );
    return reply.status(HttpStatus.INTERNAL_SERVER_ERROR).send({
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: "Внутрішня помилка сервера.",
      },
    });
  }
}
