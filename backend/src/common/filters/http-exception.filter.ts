import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: Array<{ field?: string; message: string }> | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse() as any;
      if (typeof res === 'string') {
        message = res;
      } else if (res && typeof res === 'object') {
        if (Array.isArray(res.message)) {
          message = 'Validation failed';
          errors = res.message.map((m: any) =>
            typeof m === 'string' ? { message: m } : { field: m.property, message: Object.values(m.constraints || {}).join(', ') || 'Invalid value' },
          );
        } else {
          message = res.message || message;
          if (res.errors) errors = res.errors;
        }
      }
    } else if (exception instanceof Error) {
      // Do not leak internals in production
      if (process.env.NODE_ENV !== 'production') {
        message = exception.message || message;
      }
      // eslint-disable-next-line no-console
      console.error('Unhandled error:', exception);
    }

    response.status(status).json({
      success: false,
      message,
      statusCode: status,
      ...(errors ? { errors } : {}),
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
