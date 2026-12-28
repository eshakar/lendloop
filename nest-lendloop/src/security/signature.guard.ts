import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { ENV } from '../config/env';
import type { Env } from '../config/env';
import { sign, signaturesMatch } from './signing';

const MAX_AGE_MS = 5 * 60 * 1000;

/**
 * Lets a request through only if n8n signed it in the last five minutes.
 * The body is still raw bytes here. It is parsed only after this check passes.
 */
@Injectable()
export class SignatureGuard implements CanActivate {
  constructor(@Inject(ENV) private readonly env: Env) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const timestamp = request.header('X-LendLoop-Timestamp') ?? '';
    const received = request.header('X-LendLoop-Signature') ?? '';
    const body: unknown = request.body;

    const isRecent =
      /^\d{13}$/.test(timestamp) &&
      Math.abs(Date.now() - Number(timestamp)) <= MAX_AGE_MS;

    if (isRecent && Buffer.isBuffer(body)) {
      const expected = sign(this.env.N8N_TO_NEST_SECRET, {
        timestamp,
        method: request.method,
        path: request.path,
        body,
      });
      if (signaturesMatch(expected, received)) return true;
    }

    // The same answer for every reason, so a caller learns nothing.
    throw new UnauthorizedException();
  }
}
