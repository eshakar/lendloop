import { BadGatewayException, Logger } from '@nestjs/common';
import { maskEmail } from '../../recipients/mask-email';
import type {
  NotificationDriver,
  OutgoingMessage,
} from './notification-driver';

const TIMEOUT_MS = 3_000;

/** Sends through Resend, which remembers each idempotency key for 24 hours. */
export class EmailDriver implements NotificationDriver {
  private readonly logger = new Logger(EmailDriver.name);

  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(message: OutgoingMessage): Promise<void> {
    const eventId = message.idempotencyKey;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': eventId,
      },
      body: JSON.stringify({
        from: this.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch(() => null);

    if (!response?.ok) {
      // Only the status is logged. Resend's error text can repeat the address.
      this.logger.error('Email not accepted', {
        eventId,
        status: response?.status ?? 'unreachable',
      });
      throw new BadGatewayException('The email provider did not accept it');
    }
    this.logger.log('Email accepted', { eventId, to: maskEmail(message.to) });
  }
}
