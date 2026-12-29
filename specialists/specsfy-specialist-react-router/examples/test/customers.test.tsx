import { describe, expect, it } from 'vitest';
import { action, loader } from '../app/routes/customers';

describe('customers route loader/action', () => {
  it('returns 422 when form payload is invalid', async () => {
    const form = new FormData();
    form.set('name', '');
    form.set('email', 'invalid');
    const request = new Request('http://localhost/customers', { method: 'POST', body: form });

    const response = await action({
      request,
      params: {},
      context: {} as never,
      url: new URL(request.url),
      pattern: '/customers',
    });
    expect(response).toMatchObject({ init: { status: 422 } });
  });

  it('creates a customer and redirects to /customers', async () => {
    const form = new FormData();
    form.set('name', 'Linus Torvalds');
    form.set('email', 'linus@example.com');
    const request = new Request('http://localhost/customers', { method: 'POST', body: form });

    const response = await action({
      request,
      params: {},
      context: {} as never,
      url: new URL(request.url),
      pattern: '/customers',
    });
    expect(response instanceof Response).toBe(true);
    expect((response as Response).status).toBe(302);

    const { customers } = await loader();
    expect(customers.some((c) => c.email === 'linus@example.com')).toBe(true);
  });
});
