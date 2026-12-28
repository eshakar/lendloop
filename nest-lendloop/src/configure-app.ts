import type { NestApplicationOptions } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';

// Nest's own JSON parser is off, because a body must be verified before it is parsed.
export const appOptions: NestApplicationOptions = { bodyParser: false };

/** Shared by main.ts and the tests, so the tests run the real setup. */
export function configureApp(app: NestExpressApplication): void {
  app.useBodyParser('raw', { type: 'application/json', limit: '10kb' });
  app.disable('x-powered-by');
  app.enableShutdownHooks();
}
