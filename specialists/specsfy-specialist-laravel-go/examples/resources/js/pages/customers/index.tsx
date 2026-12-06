/**
 * `customers/index`: the same page serves the mockup (props from
 * `mockup/data/customers.ts`) and the server (props from the handler or
 * controller), with no rewrite when the backend arrives.
 */
import { Head, Link, router } from '@inertiajs/react';
import { type FormEvent, useState } from 'react';
import { CustomerCard } from '../../components/customer-card';
import type { CustomerIndexProps, CustomerStatus } from '../../types/customers';

export default function CustomersIndex({ customers, filters, error }: CustomerIndexProps) {
  const [search, setSearch] = useState(filters.search);
  const [status, setStatus] = useState<CustomerStatus | 'all'>(filters.status);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.get(
      '/customers',
      { search: search.trim() || undefined, status: status === 'all' ? undefined : status },
      { only: ['customers', 'filters', 'error'], preserveState: true, replace: true },
    );
  }

  return (
    <>
      <Head title="Customers" />
      <main className="mx-auto max-w-5xl space-y-6 p-6">
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">Customers</h1>
          <Link href="/customers/create" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-slate-950">
            New customer
          </Link>
        </header>

        <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
          <label className="grid flex-1 gap-1 text-sm font-medium">
            Search
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} className="rounded-md border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value as CustomerStatus | 'all')} className="rounded-md border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <button type="submit" className="rounded-md border border-slate-300 px-4 py-2 text-sm dark:border-slate-700">Filter</button>
        </form>

        {error ? (
          <CustomerCard state="error" errorMessage={error} onRetry={() => router.reload({ only: ['customers', 'error'] })} />
        ) : customers === undefined ? (
          <CustomerCard state="loading" />
        ) : customers.length === 0 ? (
          <CustomerCard state="empty" />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {customers.map((customer) => (
              <li key={customer.id}>
                <Link href={`/customers/${customer.id}`} className="block">
                  <CustomerCard customer={customer} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
