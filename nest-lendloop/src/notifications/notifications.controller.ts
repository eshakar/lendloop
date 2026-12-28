import {
  Body,
  Controller,
  HttpCode,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RecipientsService } from '../recipients/recipients.service';
import { SignatureGuard } from '../security/signature.guard';
import { NOTIFICATION_DRIVER } from './drivers/notification-driver';
import type { NotificationDriver } from './drivers/notification-driver';
import { ParseNotificationPipe } from './notification.schema';
import type { Notification } from './notification.schema';
import { renderMessage } from './templates';

@Controller('notifications')
@UseGuards(SignatureGuard)
export class NotificationsController {
  constructor(
    private readonly recipients: RecipientsService,
    @Inject(NOTIFICATION_DRIVER) private readonly driver: NotificationDriver,
  ) {}

  /** Answers only once the message is delivered, so n8n knows whether to retry. */
  @Post()
  @HttpCode(200)
  async send(
    @Body(ParseNotificationPipe) notification: Notification,
  ): Promise<{ status: 'delivered' }> {
    const { idempotencyKey, recipientId } = notification;
    const to = await this.recipients.findEmail(recipientId, idempotencyKey);
    await this.driver.send({
      idempotencyKey,
      to,
      ...renderMessage(notification),
    });
    return { status: 'delivered' };
  }
}
