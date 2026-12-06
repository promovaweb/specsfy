import type { FormEvent, ReactNode } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AppLayout from '../../layouts/app-layout';
import type {
  CustomerFormData,
  CustomerFormProps,
  CustomerPlan,
  CustomerStatus,
} from '../../types/customers';

export default function CustomerFormPage({
  mode,
  customer,
  submitUrl,
}: CustomerFormProps) {
  const { data, setData, post, put, processing, errors } =
    useForm<CustomerFormData>({
      name: customer?.name ?? '',
      email: customer?.email ?? '',
      company: customer?.company ?? '',
      status: customer?.status ?? 'active',
      plan: customer?.plan ?? 'starter',
      monthlyValueCents: customer?.monthlyValueCents ?? 9900,
    });

  const heading = mode === 'create' ? 'New customer' : `Edit ${customer?.name ?? 'customer'}`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === 'create') {
      post(submitUrl, { preserveScroll: true });
      return;
    }
    put(submitUrl, { preserveScroll: true });
  }

  return (
    <>
      <Head title={heading} />
      <section className="max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
          <Link
            href="/customers"
            className="text-sm text-slate-600 hover:underline dark:text-slate-400"
          >
            Back to customers
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="block text-sm font-medium">
                Full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={data.name}
                onChange={(event) => setData('name', event.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'name-error' : undefined}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.name && (
                <p id="name-error" role="alert" className="mt-1 text-xs text-red-600">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={data.email}
                onChange={(event) => setData('email', event.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.email && (
                <p id="email-error" role="alert" className="mt-1 text-xs text-red-600">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="company" className="block text-sm font-medium">
                Company
              </label>
              <input
                id="company"
                name="company"
                type="text"
                required
                value={data.company}
                onChange={(event) => setData('company', event.target.value)}
                aria-invalid={Boolean(errors.company)}
                aria-describedby={errors.company ? 'company-error' : undefined}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.company && (
                <p id="company-error" role="alert" className="mt-1 text-xs text-red-600">
                  {errors.company}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="monthlyValueCents" className="block text-sm font-medium">
                Monthly value (cents)
              </label>
              <input
                id="monthlyValueCents"
                name="monthlyValueCents"
                type="number"
                min={0}
                step={100}
                value={data.monthlyValueCents}
                onChange={(event) =>
                  setData('monthlyValueCents', Number(event.target.value))
                }
                aria-invalid={Boolean(errors.monthlyValueCents)}
                aria-describedby={
                  errors.monthlyValueCents ? 'monthlyValueCents-error' : undefined
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.monthlyValueCents && (
                <p
                  id="monthlyValueCents-error"
                  role="alert"
                  className="mt-1 text-xs text-red-600"
                >
                  {errors.monthlyValueCents}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="plan" className="block text-sm font-medium">
                Plan
              </label>
              <select
                id="plan"
                name="plan"
                value={data.plan}
                onChange={(event) =>
                  setData('plan', event.target.value as CustomerPlan)
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="starter">Starter</option>
                <option value="growth">Growth</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>

            <div>
              <label htmlFor="status" className="block text-sm font-medium">
                Status
              </label>
              <select
                id="status"
                name="status"
                value={data.status}
                onChange={(event) =>
                  setData('status', event.target.value as CustomerStatus)
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/customers"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={processing}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-950"
            >
              {processing ? 'Saving...' : mode === 'create' ? 'Create customer' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>
    </>
  );
}

CustomerFormPage.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;
