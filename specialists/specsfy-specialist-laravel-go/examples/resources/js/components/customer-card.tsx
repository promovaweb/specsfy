/**
 * Customer card with the four states the mockup and Storybook exercise:
 * ready, empty, loading and error. Plain React and Tailwind, no kit.
 */
import type { Customer } from '../types/customers';

export type CustomerCardState = 'ready' | 'empty' | 'loading' | 'error';

export interface CustomerCardProps {
  customer?: Customer | null;
  state?: CustomerCardState;
  errorMessage?: string;
  onRetry?: () => void;
}

export function CustomerCard({
  customer = null,
  state = 'ready',
  errorMessage = 'Could not load this customer.',
  onRetry,
}: CustomerCardProps) {
  if (state === 'loading') {
    return (
      <article aria-busy="true" aria-label="Loading customer" className="space-y-2 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-56 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      </article>
    );
  }

  if (state === 'error') {
    return (
      <article role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
        <p className="text-sm font-medium text-red-900 dark:text-red-100">{errorMessage}</p>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="mt-3 rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800">
            Retry
          </button>
        ) : null}
      </article>
    );
  }

  if (state === 'empty' || customer === null) {
    return (
      <article className="rounded-lg border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
        <p className="text-sm font-medium">No customer to show</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Add a customer to fill this list.</p>
      </article>
    );
  }

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <h2 className="truncate text-base font-semibold">{customer.name}</h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize dark:bg-slate-800">{customer.status}</span>
      </div>
      <p className="truncate text-sm text-slate-600 dark:text-slate-400">{customer.company}</p>
      <p className="truncate text-xs text-slate-500">{customer.email}</p>
    </article>
  );
}
