import { describe, expect, it } from 'vitest';
import { readPublicEnv } from '../src/lib/env';

describe('readPublicEnv', () => {
  it('normalizes trailing slash and uses /api default', () => {
    expect(readPublicEnv({ VITE_APP_NAME: 'Specsfy Demo' })).toEqual({
      appName: 'Specsfy Demo',
      apiBaseUrl: '/api',
    });
    expect(
      readPublicEnv({ VITE_APP_NAME: 'Specsfy Demo', VITE_API_BASE_URL: 'https://api.example.com/' }),
    ).toEqual({
      appName: 'Specsfy Demo',
      apiBaseUrl: 'https://api.example.com',
    });
  });

  it('throws when VITE_APP_NAME is missing', () => {
    expect(() => readPublicEnv({})).toThrow('VITE_APP_NAME is required');
  });
});
