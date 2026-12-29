import { Form, data, redirect } from 'react-router';
import type { Route } from './+types/customers';

export interface Customer {
  id: string;
  name: string;
  email: string;
}

const store: Customer[] = [];

export async function loader() {
  return { customers: [...store] };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();

  if (!name || !email.includes('@')) {
    return data(
      { fieldErrors: { name: !name ? 'Nome obrigatório' : undefined, email: !email.includes('@') ? 'Email inválido' : undefined } },
      { status: 422 },
    );
  }

  store.unshift({ id: crypto.randomUUID(), name, email });
  return redirect('/customers');
}

export default function CustomersRoute({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <main>
      <h1>Clientes</h1>
      <Form method="post">
        <input name="name" placeholder="Nome" />
        {actionData?.fieldErrors?.name && <p role="alert">{actionData.fieldErrors.name}</p>}
        <input name="email" type="email" placeholder="Email" />
        {actionData?.fieldErrors?.email && <p role="alert">{actionData.fieldErrors.email}</p>}
        <button type="submit">Salvar</button>
      </Form>
      <ul>
        {loaderData.customers.map((customer) => (
          <li key={customer.id}>
            {customer.name} ({customer.email})
          </li>
        ))}
      </ul>
    </main>
  );
}
