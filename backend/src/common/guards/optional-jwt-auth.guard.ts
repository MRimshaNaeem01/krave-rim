import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Allows anonymous access while still attaching req.user when a valid bearer
 * token is present. Used for homepage recommendations.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(_err: any, user: TUser): TUser | null {
    return user || null;
  }
}
