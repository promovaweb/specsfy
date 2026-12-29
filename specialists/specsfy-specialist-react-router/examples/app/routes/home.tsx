import { Link } from 'react-router';

export default function Home() {
  return (
    <main>
      <h1>Specsfy React Router Example</h1>
      <Link to="/customers">Clientes</Link>
    </main>
  );
}
