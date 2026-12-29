import { env, exports } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';

describe('GET/POST /api/customers', () => {
  beforeEach(async () => {
    await env.DB.exec(
      'CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE);',
    );
  });

  it('creates and lists a customer in isolated D1 storage', async () => {
    const createRes = await exports.default.fetch('https://example.com/api/customers', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Ada Lovelace', email: 'ada@example.com' }),
    });
    expect(createRes.status).toBe(201);

    const listRes = await exports.default.fetch('https://example.com/api/customers');
    expect(listRes.status).toBe(200);
    const data = (await listRes.json()) as { items: Array<{ name: string; email: string }> };
    expect(data.items).toHaveLength(1);
    expect(data.items[0].email).toBe('ada@example.com');
  });

  it('rejects invalid payload with 422', async () => {
    const res = await exports.default.fetch('https://example.com/api/customers', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: '', email: 'invalid' }),
    });
    expect(res.status).toBe(422);
  });
});
