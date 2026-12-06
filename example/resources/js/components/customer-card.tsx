/**
 * Cartão de um cliente, usado na lista e no detalhe do recurso Customers.
 * Mostra os quatro estados que o mockup e o Storybook exercitam:
 * pronto, vazio, carregando e erro.
 */
import { Link } from '@inertiajs/react';
import { Building2, Mail, RotateCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Customer } from '@/types/customers';

export type CustomerCardState = 'ready' | 'empty' | 'loading' | 'error';

export type CustomerCardProps = {
    customer?: Customer | null;
    state?: CustomerCardState;
    errorMessage?: string;
    href?: string;
    onRetry?: () => void;
};

function formatDate(value: string): string {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(
        new Date(value),
    );
}

/** Cartão do cliente com os estados pronto, vazio, carregando e erro. */
export function CustomerCard({
    customer = null,
    state = 'ready',
    errorMessage = 'Could not load this customer.',
    href,
    onRetry,
}: CustomerCardProps) {
    if (state === 'loading') {
        return (
            <article
                aria-busy="true"
                aria-label="Loading customer"
                className="flex flex-col gap-3 rounded-lg border bg-card p-4"
            >
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-56" />
                <Skeleton className="h-4 w-24" />
            </article>
        );
    }

    if (state === 'error') {
        return (
            <article
                role="alert"
                className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4"
            >
                <p className="text-sm font-medium text-destructive">
                    {errorMessage}
                </p>
                {onRetry ? (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-fit"
                        onClick={onRetry}
                    >
                        <RotateCw />
                        Retry
                    </Button>
                ) : null}
            </article>
        );
    }

    if (state === 'empty' || customer === null) {
        return (
            <article className="rounded-lg border border-dashed p-6 text-center">
                <p className="text-sm font-medium">No customer to show</p>
                <p className="mt-1 text-sm text-muted-foreground">
                    Pick a customer from the list or create a new one.
                </p>
            </article>
        );
    }

    const name = href ? (
        <Link href={href} className="hover:underline">
            {customer.name}
        </Link>
    ) : (
        customer.name
    );

    return (
        <article className="flex flex-col gap-3 rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
                <h2 className="truncate text-base font-semibold">{name}</h2>
                <Badge
                    variant={
                        customer.status === 'active' ? 'default' : 'secondary'
                    }
                    className="capitalize"
                >
                    {customer.status}
                </Badge>
            </div>
            <dl className="grid gap-1 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                    <dt className="sr-only">Company</dt>
                    <Building2 className="size-4" aria-hidden="true" />
                    <dd className="truncate">{customer.company}</dd>
                </div>
                <div className="flex items-center gap-2">
                    <dt className="sr-only">Email</dt>
                    <Mail className="size-4" aria-hidden="true" />
                    <dd className="truncate">{customer.email}</dd>
                </div>
            </dl>
            <p className="text-xs text-muted-foreground">
                Customer since {formatDate(customer.createdAt)}
            </p>
        </article>
    );
}
