import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const code = this.toCode(exception, status);
    const { message, details } = this.extractBody(exception);

    response.status(status).json({
      success: false,
      error: { code, message, details },
    });
  }

  private toCode(exception: unknown, status: HttpStatus): string {
    if (
      status === HttpStatus.UNPROCESSABLE_ENTITY ||
      status === HttpStatus.BAD_REQUEST
    ) {
      return 'VALIDATION_ERROR';
    }
    if (status === HttpStatus.UNAUTHORIZED) return 'UNAUTHORIZED';
    if (status === HttpStatus.FORBIDDEN) return 'FORBIDDEN';
    if (status === HttpStatus.NOT_FOUND) return 'NOT_FOUND';
    if (exception instanceof HttpException) return 'HTTP_ERROR';
    return 'INTERNAL_ERROR';
  }

  private extractBody(exception: unknown): {
    message: string;
    details: unknown[];
  } {
    if (!(exception instanceof HttpException)) {
      return { message: 'Internal server error', details: [] };
    }

    const body = exception.getResponse();

    if (typeof body === 'string') {
      return { message: body, details: [] };
    }

    if (typeof body === 'object' && body !== null) {
      const b = body as Record<string, unknown>;
      const rawMessage = b['message'];
      if (Array.isArray(rawMessage)) {
        return { message: 'Validation failed', details: rawMessage };
      }
      return {
        message:
          typeof rawMessage === 'string' ? rawMessage : exception.message,
        details: Array.isArray(b['details']) ? b['details'] : [],
      };
    }

    return { message: exception.message, details: [] };
  }
}
