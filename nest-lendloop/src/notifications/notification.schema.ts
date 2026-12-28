import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { z } from 'zod';

const commonFields = {
  idempotencyKey: z.string().min(1).max(200),
  recipientId: z.string().regex(/^user_[A-Za-z0-9]{1,60}$/),
  toolName: z.string().min(1).max(100),
  endDate: z.iso.date(),
};

const loanChangeSchema = z.strictObject({
  ...commonFields,
  template: z.enum([
    'loan.created',
    'loan.approved',
    'loan.declined',
    'loan.cancelled',
    'loan.returned',
  ]),
  startDate: z.iso.date(),
});

const overdueSchema = z.strictObject({
  ...commonFields,
  template: z.literal('loan.overdue'),
  daysOverdue: z.int().positive(),
});

/** Each template gets only its own fields. Unknown fields are rejected. */
export const notificationSchema = z.discriminatedUnion('template', [
  loanChangeSchema,
  overdueSchema,
]);

export type Notification = z.infer<typeof notificationSchema>;

/** Turns the raw, already verified body into a checked notification. */
@Injectable()
export class ParseNotificationPipe implements PipeTransform<
  Buffer,
  Notification
> {
  transform(body: Buffer): Notification {
    const result = notificationSchema.safeParse(parseJson(body));
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path.join('.'));
      throw new BadRequestException(
        `Invalid notification. Check: ${fields.filter(Boolean).join(', ') || 'body'}`,
      );
    }
    return result.data;
  }
}

function parseJson(body: Buffer): unknown {
  try {
    return JSON.parse(body.toString('utf8'));
  } catch {
    return undefined;
  }
}
