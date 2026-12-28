import { DynamicModule, Module } from '@nestjs/common';
import { ENV, Env } from './config/env';
import { HealthController } from './health/health.controller';

@Module({})
export class AppModule {
  /** The environment is passed in, so tests can use their own values. */
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      controllers: [HealthController],
      providers: [{ provide: ENV, useValue: env }],
    };
  }
}
