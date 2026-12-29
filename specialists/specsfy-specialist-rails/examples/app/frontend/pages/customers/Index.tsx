import { useForm } from "@inertiajs/react";

export interface CustomerItem {
  id: number;
  name: string;
  email: string;
  status: "active" | "archived";
}

interface CustomersIndexProps {
  customers: CustomerItem[];
}

export default function CustomersIndex({ customers }: CustomersIndexProps) {
  const { data, setData, post, processing, errors, reset } = useForm({
    name: "",
    email: "",
    status: "active" as const,
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    post("/customers", { onSuccess: () => reset() });
  }

  return (
    <main>
      <h1>Clientes</h1>
      <form onSubmit={handleSubmit}>
        <input
          value={data.name}
          onChange={(event) => setData("name", event.target.value)}
          placeholder="Nome"
        />
        {errors.name && <p role="alert">{errors.name}</p>}
        <input
          type="email"
          value={data.email}
          onChange={(event) => setData("email", event.target.value)}
          placeholder="E-mail"
        />
        {errors.email && <p role="alert">{errors.email}</p>}
        <button type="submit" disabled={processing}>
          Salvar
        </button>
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
