export interface OutgoingMessage {
  idempotencyKey: string;
  to: string;
  subject: string;
  text: string;
}

/** One way of delivering a message. Sending the same key twice must deliver once. */
export interface NotificationDriver {
  send(message: OutgoingMessage): Promise<void>;
}

/** Injection token for the driver chosen by DELIVERY_DRIVER. */
export const NOTIFICATION_DRIVER = Symbol('NOTIFICATION_DRIVER');
