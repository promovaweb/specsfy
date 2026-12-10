import { AlertCircle, RefreshCw } from 'lucide-react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export type DataGridColumn<T> = {
    id: string;
    header: string;
    align?: 'left' | 'right';
    headerClassName?: string;
    cellClassName?: string;
    render: (row: T) => ReactNode;
};

export type DataGridProps<T> = {
    columns: Array<DataGridColumn<T>>;
    rows?: T[];
    getRowKey: (row: T) => string | number;
    onRowActivate?: (row: T) => void;
    getRowLabel?: (row: T) => string;
    loading?: boolean;
    loadingRows?: number;
    error?: string | null;
    onRetry?: () => void;
    emptyIcon?: ReactNode;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyAction?: ReactNode;
    headerStart?: ReactNode;
    headerEnd?: ReactNode;
    footer?: ReactNode;
    className?: string;
};

/**
 * Full-width DataGrid composition adapted from ReUI (MIT) to Agenda Clara tokens.
 * Supports clickable/keyboard-accessible rows, independent row actions, and
 * explicit loading, empty and error states without layout shift.
 */
export function DataGrid<T>({
    columns,
    rows,
    getRowKey,
    onRowActivate,
    getRowLabel,
    loading = false,
    loadingRows = 5,
    error = null,
    onRetry,
    emptyIcon,
    emptyTitle = 'Nenhum registro encontrado',
    emptyDescription = 'Ajuste os filtros ou crie um novo registro para começar.',
    emptyAction,
    headerStart,
    headerEnd,
    footer,
    className,
}: DataGridProps<T>) {
    function handleRowKeyDown(event: KeyboardEvent<HTMLTableRowElement>, row: T) {
        if (!onRowActivate) {
            return;
        }
        if (event.target !== event.currentTarget) {
            return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onRowActivate(row);
        }
    }

    if (error) {
        return (
            <Alert variant="destructive" className={className}>
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertTitle>Não foi possível carregar os dados</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                    <span>{error}</span>
                    {onRetry ? (
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={onRetry}
                        >
                            <RefreshCw className="size-3.5" aria-hidden="true" />
                            Tentar novamente
                        </Button>
                    ) : null}
                </AlertDescription>
            </Alert>
        );
    }

    const isEmpty = !loading && (!rows || rows.length === 0);

    return (
        <section
            data-slot="data-grid"
            className={cn(
                'overflow-hidden rounded-xl border border-border bg-card shadow-xs',
                className,
            )}
        >
            {headerStart || headerEnd ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle/60 px-4 py-3 text-sm text-muted-foreground sm:px-5">
                    <div>{headerStart}</div>
                    <div>{headerEnd}</div>
                </div>
            ) : null}

            {isEmpty ? (
                <div className="p-5">
                    <EmptyState
                        icon={emptyIcon}
                        title={emptyTitle}
                        description={emptyDescription}
                        action={emptyAction}
                    />
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead className="border-b border-border bg-surface-subtle/70 text-muted-foreground">
                            <tr>
                                {columns.map((column) => (
                                    <th
                                        key={column.id}
                                        scope="col"
                                        className={cn(
                                            'px-3.5 py-3 font-medium whitespace-nowrap sm:px-5 sm:py-3.5',
                                            column.align === 'right' &&
                                                'text-right',
                                            column.headerClassName,
                                        )}
                                    >
                                        {column.header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading
                                ? Array.from(
                                      { length: loadingRows },
                                      (_, index) => (
                                          <tr
                                              key={`skeleton-${index}`}
                                              aria-busy="true"
                                          >
                                              {columns.map((column) => (
                                                  <td
                                                      key={column.id}
                                                      className="px-5 py-4"
                                                  >
                                                      <Skeleton className="h-4 w-full max-w-36" />
                                                  </td>
                                              ))}
                                          </tr>
                                      ),
                                  )
                                : rows?.map((row) => {
                                      const interactive = Boolean(onRowActivate);
                                      return (
                                          <tr
                                              key={getRowKey(row)}
                                              tabIndex={
                                                  interactive ? 0 : undefined
                                              }
                                              aria-label={
                                                  interactive
                                                      ? getRowLabel?.(row)
                                                      : undefined
                                              }
                                              onClick={
                                                  interactive
                                                      ? () =>
                                                            onRowActivate?.(row)
                                                      : undefined
                                              }
                                              onKeyDown={
                                                  interactive
                                                      ? (event) =>
                                                            handleRowKeyDown(
                                                                event,
                                                                row,
                                                            )
                                                      : undefined
                                              }
                                              className={cn(
                                                  'transition-colors',
                                                  interactive &&
                                                      'cursor-pointer hover:bg-surface-subtle/70 focus-visible:bg-surface-subtle/80 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                                              )}
                                          >
                                              {columns.map((column) => (
                                                  <td
                                                      key={column.id}
                                                      className={cn(
                                                          'px-3.5 py-3.5 align-middle text-foreground sm:px-5 sm:py-4',
                                                          column.align ===
                                                              'right' &&
                                                              'text-right',
                                                          column.cellClassName,
                                                      )}
                                                  >
                                                      {column.render(row)}
                                                  </td>
                                              ))}
                                          </tr>
                                      );
                                  })}
                        </tbody>
                    </table>
                </div>
            )}

            {footer ? (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-subtle/40 px-5 py-3">
                    {footer}
                </div>
            ) : null}
        </section>
    );
}
