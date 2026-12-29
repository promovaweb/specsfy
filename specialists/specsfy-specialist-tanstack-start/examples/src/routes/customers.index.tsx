import { createFileRoute, useRouter } from '@tanstack/react-router';
import { createCustomer, listCustomers } from '../server/customers';

export const Route = createFileRoute('/customers/')({
  loader: () => listCustomers(),
  component: CustomersPage,
});

function CustomersPage() {
  const customers = Route.useLoaderData();
  const router = useRouter();

  async function handleSubmit(formData: FormData) {
    await createCustomer({
      data: {
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
      },
    });
    await router.invalidate();
  }

  return (
    <main>
      <h1>Clientes</h1>
      <form action={handleSubmit}>
        <input name="name" placeholder="Nome" required />
        <input name="email" type="email" placeholder="Email" required />
        <button type="submit">Adicionar</button>
      </form>
      <ul>
        {customers.map((customer) => (
          <li key={customer.id}>
            {customer.name} ({customer.email})
          </li>
        ))}
      </ul>
    </main>
  );
}
