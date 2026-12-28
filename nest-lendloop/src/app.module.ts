import { DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ENV } from './config/env';
import type { Env } from './config/env';
import { HealthController } from './health/health.controller';
import { EmailDriver } from './notifications/drivers/email.driver';
import { MockDriver } from './notifications/drivers/mock.driver';
import { NOTIFICATION_DRIVER } from './notifications/drivers/notification-driver';
import { NotificationsController } from './notifications/notifications.controller';
import { RecipientsService } from './recipients/recipients.service';

export const REQUESTS_PER_MINUTE = 120;

@Module({})
export class AppModule {
  /** The environment is passed in, so tests can use their own values. */
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ThrottlerModule.forRoot([{ ttl: 60_000, limit: REQUESTS_PER_MINUTE }]),
      ],
      controllers: [HealthController, NotificationsController],
      providers: [
        { provide: ENV, useValue: env },
        // Counts every request, before the signature is checked.
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        RecipientsService,
        {
          provide: NOTIFICATION_DRIVER,
          useFactory: () =>
            env.DELIVERY_DRIVER === 'email'
              ? new EmailDriver(env.RESEND_API_KEY, env.EMAIL_FROM)
              : new MockDriver(),
        },
      ],
    };
  }
}
