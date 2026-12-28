import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { loadEnv } from '../src/config/env';

describe('GET /health', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const env = loadEnv({
      N8N_TO_NEST_SECRET: 'x'.repeat(32),
      CLERK_SECRET_KEY: 'test-clerk-key',
    });
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.forRoot(env)],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('reports ok', () =>
    request(app.getHttpServer()).get('/health').expect(200, { status: 'ok' }));
});
