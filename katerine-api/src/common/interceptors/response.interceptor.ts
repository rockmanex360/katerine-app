import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { bigintsToNumbers } from '../bigint-to-number';
import { withImageUrls } from '../images/image-urls';

export interface ApiResponse<T> {
  success: true;
  data: T;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  intercept(
    _ctx: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<T>> {
    // Everything leaves the API here: photo URLs are added to menu items, and
    // BigInt money columns become plain numbers so the contract is unchanged.
    return next.handle().pipe(
      map((data) => ({
        success: true,
        data: withImageUrls(bigintsToNumbers(data)) as T,
      })),
    );
  }
}
