import {
  BadGatewayException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { z } from 'zod';
import { ENV } from '../config/env';
import type { Env } from '../config/env';

const TIMEOUT_MS = 2_500;

// The only parts of Clerk's user record this service reads.
const clerkUserSchema = z.object({
  primary_email_address_id: z.string().nullable(),
  email_addresses: z.array(
    z.object({ id: z.string(), email_address: z.string() }),
  ),
});

/** Finds an email address at send time. It is never stored or returned to n8n. */
@Injectable()
export class RecipientsService {
  private readonly logger = new Logger(RecipientsService.name);

  constructor(@Inject(ENV) private readonly env: Env) {}

  async findEmail(recipientId: string, eventId: string): Promise<string> {
    const response = await fetch(
      `https://api.clerk.com/v1/users/${encodeURIComponent(recipientId)}`,
      {
        headers: { Authorization: `Bearer ${this.env.CLERK_SECRET_KEY}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    ).catch(() => null);

    if (!response?.ok) {
      this.logger.error('Clerk lookup failed', {
        eventId,
        status: response?.status ?? 'unreachable',
      });
      throw new BadGatewayException('Could not look up the recipient');
    }

    const user = clerkUserSchema.safeParse(
      await response.json().catch(() => null),
    ).data;
    const primary = user?.email_addresses.find(
      (address) => address.id === user.primary_email_address_id,
    );
    if (!primary) {
      this.logger.error('Recipient has no primary email', { eventId });
      throw new BadGatewayException('The recipient has no primary email');
    }
    return primary.email_address;
  }
}
