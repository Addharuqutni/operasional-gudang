import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import type { Request } from "express";

function fallbackCode(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return "BAD_REQUEST";
    case HttpStatus.UNAUTHORIZED:
      return "UNAUTHORIZED";
    case HttpStatus.FORBIDDEN:
      return "FORBIDDEN";
    case HttpStatus.NOT_FOUND:
      return "NOT_FOUND";
    case HttpStatus.CONFLICT:
      return "CONFLICT";
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return "VALIDATION_ERROR";
    default:
      return "INTERNAL_ERROR";
  }
}

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = "Terjadi kesalahan internal.";
    let code = fallbackCode(status);
    let details: unknown = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const errorBody = exception.getResponse();
      code = fallbackCode(status);

      if (typeof errorBody === "string") {
        message = errorBody;
      } else if (typeof errorBody === "object" && errorBody !== null) {
        const body = errorBody as Record<string, unknown>;
        if (Array.isArray(body.message)) {
          message = body.message.join(", ");
        } else if (typeof body.message === "string") {
          message = body.message;
        }

        if (typeof body.code === "string") {
          code = body.code;
        }

        if ("details" in body) {
          details = body.details;
        }
      }
    } else if (exception instanceof Error) {
      if (process.env.NODE_ENV === "production") {
        message = "Terjadi kesalahan internal.";
      } else {
        message = exception.message;
        details = exception.stack;
      }
    }

    const payload: Record<string, unknown> = {
      status,
      message,
      code,
      path: request.url,
      timestamp: new Date().toISOString()
    };

    if (details !== undefined) {
      payload.details = details;
    }

    response.status(status).json(payload);
  }
}
