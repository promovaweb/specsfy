import { type FormEvent, type ReactNode, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '../../layouts/app-layout';
import type {
  CustomerIndexProps,
  CustomerStatus,
} from '../../types/customers';

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}

export default function CustomersIndex({
  customers,
  filters,
  meta,
  error,
}: CustomerIndexProps) {
  const [search, setSearch] = useState(filters.search);
  const [status, setStatus] = useState<CustomerStatus | 'all'>(filters.status);

  function applyFilters(nextSearch: string, nextStatus: CustomerStatus | 'all') {
    router.get(
      '/customers',
      {
        search: nextSearch || undefined,
        status: nextStatus === 'all' ? undefined : nextStatus,
      },
      {
        only: ['customers', 'filters', 'meta', 'error'],
        preserveState: true,
        preserveScroll: true,
        replace: true,
      },
    );
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters(search, status);
  }

  function handleRetry() {
    router.reload({
      only: ['customers', 'meta', 'error'],
    });
  }

  return (
    <>
      <Head title="Customers" />
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {meta.total} registered customers
            </p>
          </div>
          <Link
            href="/customers/create"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
          >
            New customer
          </Link>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-60">
            <label htmlFor="customer-search" className="block text-sm font-medium">
              Search
            </label>
            <input
              id="customer-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, email or company"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div>
            <label htmlFor="customer-status" className="block text-sm font-medium">
              Status
            </label>
            <select
              id="customer-status"
              value={status}
              onChange={(event) => {
                const nextStatus = event.target.value as CustomerStatus | 'all';
                setStatus(nextStatus);
                applyFilters(search, nextStatus);
              }}
              className="mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <button
            type="submit"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Filter
          </button>
        </form>

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950"
          >
            <p className="text-sm font-medium text-red-900 dark:text-red-100">
              {error}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-3 rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
            >
              Retry
            </button>
          </div>
        ) : customers.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
            <p className="text-sm font-medium">No customers found</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Adjust your filters or add the first customer to this team.
            </p>
            <Link
              href="/customers/create"
              className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-slate-950"
            >
              Create customer
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-950">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Customer</th>
                  <th className="px-4 py-3 text-left font-medium">Company</th>
                  <th className="px-4 py-3 text-left font-medium">Plan</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">MRR</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/customers/${customer.id}`}
                        className="font-medium hover:underline"
                      >
                        {customer.name}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {customer.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">{customer.company}</td>
                    <td className="px-4 py-3 capitalize">{customer.plan}</td>
                    <td className="px-4 py-3 capitalize">{customer.status}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(customer.monthlyValueCents)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/customers/${customer.id}/edit`}
                        className="text-slate-700 hover:underline dark:text-slate-300"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

CustomersIndex.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;
