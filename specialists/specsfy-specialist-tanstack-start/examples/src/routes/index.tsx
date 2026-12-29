import { Link, createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  component: HomePage,
});

function HomePage() {
  return (
    <main>
      <h1>Specsfy TanStack Start Example</h1>
      <Link to="/customers">Clientes</Link>
    </main>
  );
}
