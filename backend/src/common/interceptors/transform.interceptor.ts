import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T> | T> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((result) => {
        // Allow controllers to return { message, data, meta } for custom shaping
        if (result && typeof result === 'object' && result.__raw === true) {
          const { __raw, ...rest } = result;
          return rest;
        }
        if (result && typeof result === 'object' && 'data' in result && 'message' in result) {
          const { message, data, meta, ...rest } = result as any;
          return {
            success: true,
            message,
            data,
            ...(meta ? { meta } : {}),
            ...(('success' in rest) ? {} : {}),
          };
        }
        return {
          success: true,
          message: (result && result.message) || 'OK',
          data: result ?? null,
        };
      }),
    );
  }
}
