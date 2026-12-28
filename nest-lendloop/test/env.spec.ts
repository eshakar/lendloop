import { loadEnv } from '../src/config/env';

const valid = {
  N8N_TO_NEST_SECRET: 'x'.repeat(32),
  CLERK_SECRET_KEY: 'test-clerk-key',
};

describe('loadEnv', () => {
  it('uses the mock driver by default', () => {
    expect(loadEnv(valid).DELIVERY_DRIVER).toBe('mock');
  });

  it('names missing variables', () => {
    expect(() => loadEnv({})).toThrow(/N8N_TO_NEST_SECRET, CLERK_SECRET_KEY/);
  });

  it('requires Resend settings for the email driver', () => {
    expect(() => loadEnv({ ...valid, DELIVERY_DRIVER: 'email' })).toThrow(
      /RESEND_API_KEY, EMAIL_FROM/,
    );
  });

  it('never puts a value in the error message', () => {
    expect.assertions(1);
    try {
      loadEnv({ ...valid, N8N_TO_NEST_SECRET: 'too-short-secret' });
    } catch (error) {
      expect(String(error)).not.toContain('too-short-secret');
    }
  });
});
