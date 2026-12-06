/**
 * First page of the mockup, created by `specsfy mockup init`. Replace it
 * with the screens of the specs; the props come from mockup/data/welcome.ts
 * now and from the Laravel back-end later.
 */
import { Head, Link } from '@inertiajs/react';

/** Props of the page. */
export interface WelcomeProps {
  title: string;
  items: Array<{ id: string; name: string }>;
  error?: string | null;
}

export default function Welcome({ title, items, error }: WelcomeProps) {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <Head title={title} />
      <h1 className="text-2xl font-semibold">{title}</h1>
      {error ? <p className="mt-4 rounded bg-red-50 p-3 text-red-700">{error}</p> : null}
      {items.length ? (
        <ul className="mt-4 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="rounded border p-3">{item.name}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-gray-500">Nothing here yet.</p>
      )}
      <Link href="/" className="mt-6 inline-block underline">Reload</Link>
    </main>
  );
}
