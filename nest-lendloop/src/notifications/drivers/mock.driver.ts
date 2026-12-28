import { Logger } from '@nestjs/common';
import { maskEmail } from '../../recipients/mask-email';
import type {
  NotificationDriver,
  OutgoingMessage,
} from './notification-driver';

/** Writes a log line instead of sending an email. */
export class MockDriver implements NotificationDriver {
  private readonly logger = new Logger(MockDriver.name);

  // Kept in memory only, so it is empty again after a restart.
  private readonly sentKeys = new Set<string>();

  send(message: OutgoingMessage): Promise<void> {
    const eventId = message.idempotencyKey;
    if (this.sentKeys.has(eventId)) {
      this.logger.log('Mock message skipped, already sent', { eventId });
    } else {
      this.sentKeys.add(eventId);
      this.logger.log('Mock message sent', {
        eventId,
        to: maskEmail(message.to),
        subject: message.subject,
      });
    }
    return Promise.resolve();
  }
}
