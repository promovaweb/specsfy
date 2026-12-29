import { env } from 'cloudflare:workers';

export interface Customer {
  id: number;
  name: string;
  email: string;
}

export async function handleCustomers(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === 'GET' && url.pathname === '/api/customers') {
    const { results } = await env.DB.prepare(
      'SELECT id, name, email FROM customers ORDER BY id DESC',
    ).all<Customer>();
    return Response.json({ items: results });
  }

  if (request.method === 'POST' && url.pathname === '/api/customers') {
    const body = (await request.json().catch(() => null)) as Partial<Customer> | null;
    const name = body?.name?.trim() ?? '';
    const email = body?.email?.trim().toLowerCase() ?? '';

    if (!name || !email.includes('@')) {
      return Response.json(
        {
          error: 'Invalid customer payload',
          fieldErrors: { name: 'Required', email: 'Valid email required' },
        },
        { status: 422 },
      );
    }

    const inserted = await env.DB.prepare(
      'INSERT INTO customers (name, email) VALUES (?, ?) RETURNING id, name, email',
    )
      .bind(name, email)
      .first<Customer>();

    return Response.json(inserted, { status: 201 });
  }

  return Response.json({ error: 'Not found' }, { status: 404 });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/customers')) {
      return handleCustomers(request);
    }
    return Response.json({ error: 'Not found' }, { status: 404 });
  },
} satisfies ExportedHandler;
