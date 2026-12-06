export type CustomerStatus = 'active' | 'inactive' | 'pending';

export type CustomerPlan = 'starter' | 'growth' | 'enterprise';

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
  plan: CustomerPlan;
  monthlyValueCents: number;
}

export interface CustomerCardProps {
  customer?: CustomerSummary | null;
  variant?: 'default' | 'compact';
  state?: 'ready' | 'empty' | 'loading' | 'error';
  errorMessage?: string;
  onSelect?: (customerId: string) => void;
  onRetry?: () => void;
}

const STATUS_STYLES: Record<CustomerStatus, string> = {
  active:
    'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  pending:
    'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  inactive:
    'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}

export function CustomerCard({
  customer = null,
  variant = 'default',
  state = 'ready',
  errorMessage = 'Could not load customer details.',
  onSelect,
  onRetry,
}: CustomerCardProps) {
  if (state === 'loading') {
    return (
      <article
        aria-busy="true"
        aria-label="Loading customer"
        className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="h-4 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-2 h-3 w-56 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-4 h-3 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
      </article>
    );
  }

  if (state === 'error') {
    return (
      <article
        role="alert"
        className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950"
      >
        <p className="text-sm font-medium text-red-900 dark:text-red-100">
          {errorMessage}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            Retry
          </button>
        )}
      </article>
    );
  }

  if (state === 'empty' || !customer) {
    return (
      <article className="rounded-lg border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          No customer selected
        </p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Choose a customer from the list to inspect account details.
        </p>
      </article>
    );
  }

  const paddingClass = variant === 'compact' ? 'p-3' : 'p-5';

  return (
    <article
      className={`rounded-lg border border-slate-200 bg-white ${paddingClass} dark:border-slate-800 dark:bg-slate-900`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-slate-950 dark:text-white">
            {customer.name}
          </h2>
          <p className="truncate text-sm text-slate-600 dark:text-slate-400">
            {customer.company}
          </p>
          {variant === 'default' && (
            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
              {customer.email}
            </p>
          )}
        </div>
        <span
          className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[customer.status]}`}
        >
          {customer.status}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
        <span className="capitalize text-slate-600 dark:text-slate-400">
          Plan: <strong className="text-slate-900 dark:text-slate-100">{customer.plan}</strong>
        </span>
        <span className="font-semibold tabular-nums text-slate-950 dark:text-white">
          {formatCurrency(customer.monthlyValueCents)}/mo
        </span>
      </div>

      {onSelect && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => onSelect(customer.id)}
            className="w-full rounded-md bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
          >
            View customer
          </button>
        </div>
      )}
    </article>
  );
}
