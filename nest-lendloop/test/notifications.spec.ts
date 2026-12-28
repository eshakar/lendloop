import { ConsoleLogger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule, REQUESTS_PER_MINUTE } from '../src/app.module';
import { loadEnv } from '../src/config/env';
import { appOptions, configureApp } from '../src/configure-app';
import { sign } from '../src/security/signing';

const SECRET = 'example-secret-for-tests-only-0123456789';
const EMAIL = 'sam.private@example.com';

const notification = {
  idempotencyKey: 'loan1:loan.approved',
  template: 'loan.approved',
  recipientId: 'user_abc123',
  toolName: 'Cordless drill',
  startDate: '2030-01-01',
  endDate: '2030-01-03',
};

const clerkUser = {
  primary_email_address_id: 'idn_2',
  email_addresses: [
    { id: 'idn_1', email_address: 'old@example.com' },
    { id: 'idn_2', email_address: EMAIL },
  ],
};

describe('POST /notifications', () => {
  let app: NestExpressApplication;
  let fetchMock: jest.SpyInstance;
  let output: string;

  async function start(extraEnv: Record<string, string> = {}): Promise<void> {
    const env = loadEnv({
      N8N_TO_NEST_SECRET: SECRET,
      CLERK_SECRET_KEY: 'test-clerk-key',
      ...extraEnv,
    });
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.forRoot(env)],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({
      ...appOptions,
      logger: new ConsoleLogger({ json: true, flattenParams: true }),
    });
    configureApp(app);
    await app.init();
  }

  beforeEach(() => {
    output = '';
    const capture = (chunk: string | Uint8Array): boolean => {
      output += String(chunk);
      return true;
    };
    jest.spyOn(process.stdout, 'write').mockImplementation(capture);
    jest.spyOn(process.stderr, 'write').mockImplementation(capture);
    fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => Promise.resolve(Response.json(clerkUser)));
  });

  afterEach(async () => {
    await app.close();
    jest.restoreAllMocks();
  });

  function post(
    payload: unknown,
    options: { secret?: string; ageMs?: number; signedBody?: string } = {},
  ): request.Test {
    const body =
      typeof payload === 'string' ? payload : JSON.stringify(payload);
    const timestamp = String(Date.now() - (options.ageMs ?? 0));
    return request(app.getHttpServer())
      .post('/notifications')
      .set('Content-Type', 'application/json')
      .set('X-LendLoop-Timestamp', timestamp)
      .set(
        'X-LendLoop-Signature',
        sign(options.secret ?? SECRET, {
          timestamp,
          method: 'POST',
          path: '/notifications',
          body: options.signedBody ?? body,
        }),
      )
      .send(body);
  }

  const sentCount = () => output.split('"Mock message sent"').length - 1;

  describe('signature', () => {
    const denied = { message: 'Unauthorized', statusCode: 401 };

    it('accepts a valid one', async () => {
      await start();
      await post(notification).expect(200, { status: 'delivered' });
      expect(sentCount()).toBe(1);
    });

    it('rejects a wrong secret, an old request and a changed body alike', async () => {
      await start();
      await post(notification, { secret: 'x'.repeat(32) }).expect(401, denied);
      await post(notification, { ageMs: 6 * 60_000 }).expect(401, denied);
      await post(notification, { ageMs: -6 * 60_000 }).expect(401, denied);
      await post(notification, { signedBody: '{}' }).expect(401, denied);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects a request without signature headers', async () => {
      await start();
      await request(app.getHttpServer())
        .post('/notifications')
        .send(notification)
        .expect(401, denied);
    });
  });

  describe('validation', () => {
    it('rejects unknown fields, bad values and broken JSON', async () => {
      await start();
      await post({ ...notification, email: EMAIL }).expect(400);
      await post({ ...notification, template: 'other' }).expect(400);
      await post({ ...notification, recipientId: '../users' }).expect(400);
      await post('{broken').expect(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects a body over 10 kB', async () => {
      await start();
      await post({ ...notification, toolName: 'x'.repeat(11_000) }).expect(413);
    });
  });

  it('sends an overdue reminder, and only with the fields it needs', async () => {
    await start();
    const { idempotencyKey, recipientId, toolName, endDate } = notification;
    const reminder = {
      idempotencyKey,
      recipientId,
      toolName,
      endDate,
      template: 'loan.overdue',
      daysOverdue: 2,
    };
    await post({ ...reminder, startDate: '2030-01-01' }).expect(400);
    await post(reminder).expect(200);
    expect(output).toContain('Reminder: please return Cordless drill');
  });

  it('delivers the same idempotency key once', async () => {
    await start();
    await post(notification).expect(200);
    await post(notification).expect(200);
    expect(sentCount()).toBe(1);
  });

  it('logs the event ID but never the email address', async () => {
    await start();
    await post(notification).expect(200);
    expect(output).toContain('"eventId":"loan1:loan.approved"');
    expect(output).toContain('s***@example.com');
    expect(output).not.toContain(EMAIL);
  });

  it('answers 502 when Clerk fails, so the event is retried', async () => {
    await start();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 }));
    await post(notification).expect(502);
    expect(sentCount()).toBe(0);
  });

  it('passes the idempotency key to Resend and hides its error text', async () => {
    await start({
      DELIVERY_DRIVER: 'email',
      RESEND_API_KEY: 'test-resend-key',
      EMAIL_FROM: 'LendLoop <hello@example.com>',
    });
    await post(notification).expect(200);
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(new Headers(init.headers).get('Idempotency-Key')).toBe(
      notification.idempotencyKey,
    );

    fetchMock
      .mockResolvedValueOnce(Response.json(clerkUser))
      .mockResolvedValueOnce(new Response(`Bad ${EMAIL}`, { status: 422 }));
    const response = await post(notification).expect(502);
    expect(response.text + output).not.toContain(EMAIL);
  });

  it('limits how many requests are accepted per minute', async () => {
    await start();
    for (let i = 0; i < REQUESTS_PER_MINUTE; i++) {
      await request(app.getHttpServer()).get('/health').expect(200);
    }
    await request(app.getHttpServer()).get('/health').expect(429);
  });
});
