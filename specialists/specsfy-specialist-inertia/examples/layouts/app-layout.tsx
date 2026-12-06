import type { PropsWithChildren } from 'react';
import { Link, usePage } from '@inertiajs/react';
import type { SharedProps } from '../types/customers';

export default function AppLayout({ children }: PropsWithChildren) {
  const { url, props } = usePage<SharedProps>();
  const { auth, team, flash, navigation } = props;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-6">
            <span className="text-sm font-semibold tracking-tight">
              {team.name}
            </span>
            <nav aria-label="Primary navigation" className="flex items-center gap-4">
              {navigation.map((item) => {
                const active = url.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={
                      active
                        ? 'text-sm font-semibold text-slate-950 underline underline-offset-4 dark:text-white'
                        : 'text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          {auth.user && (
            <div className="text-sm text-slate-600 dark:text-slate-300">
              {auth.user.name}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {flash.success && (
          <div
            role="status"
            className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
          >
            {flash.success}
          </div>
        )}
        {flash.error && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100"
          >
            {flash.error}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
