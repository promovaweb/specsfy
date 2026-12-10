/**
 * Cartão de resumo de um cliente, usado no detalhe do recurso Clientes
 * e nas stories do Storybook. Cobre os estados pronto, vazio, carregando e erro.
 */
import { Link } from '@inertiajs/react';
import {
    AlertCircle,
    Building2,
    Calendar,
    Hash,
    Mail,
    RotateCw,
    UserRound,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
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
    return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(
        new Date(value),
    );
}

/** Cartão do cliente com os estados pronto, vazio, carregando e erro. */
export function CustomerCard({
    customer = null,
    state = 'ready',
    errorMessage = 'Não foi possível carregar este cliente.',
    href,
    onRetry,
}: CustomerCardProps) {
    if (state === 'loading') {
        return (
            <article
                aria-busy="true"
                aria-label="Carregando cliente"
                className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-xs"
            >
                <div className="flex items-center justify-between gap-4">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </div>
            </article>
        );
    }

    if (state === 'error') {
        return (
            <Alert variant="destructive">
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertTitle>Erro ao carregar o cliente</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                    <span>{errorMessage}</span>
                    {onRetry ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onRetry}
                        >
                            <RotateCw className="size-3.5" aria-hidden="true" />
                            Tentar novamente
                        </Button>
                    ) : null}
                </AlertDescription>
            </Alert>
        );
    }

    if (state === 'empty' || customer === null) {
        return (
            <EmptyState
                icon={<UserRound className="size-5" />}
                title="Nenhum cliente selecionado"
                description="Escolha um cliente na lista ou cadastre um novo registro para ver os detalhes."
            />
        );
    }

    const name = href ? (
        <Link
            href={href}
            className="text-foreground transition-colors hover:text-primary hover:underline"
        >
            {customer.name}
        </Link>
    ) : (
        customer.name
    );

    return (
        <article className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div className="min-w-0 space-y-1">
                    <h2 className="truncate font-heading text-lg font-semibold text-foreground">
                        {name}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Cadastro ativo na base de clientes da clínica
                    </p>
                </div>
                <Badge
                    variant={
                        customer.status === 'active' ? 'success' : 'secondary'
                    }
                >
                    {customer.status === 'active' ? 'Ativo' : 'Inativo'}
                </Badge>
            </div>

            <dl className="grid gap-5 text-sm sm:grid-cols-2">
                <div className="space-y-1">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                        <Hash className="size-4" aria-hidden="true" />
                        <span>ID do cliente</span>
                    </dt>
                    <dd className="font-mono font-medium text-foreground tabular-nums">
                        #{customer.id}
                    </dd>
                </div>

                <div className="space-y-1">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                        <Building2 className="size-4" aria-hidden="true" />
                        <span>Clínica ou empresa</span>
                    </dt>
                    <dd className="truncate font-medium text-foreground">
                        {customer.company}
                    </dd>
                </div>

                <div className="space-y-1">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                        <Mail className="size-4" aria-hidden="true" />
                        <span>E-mail</span>
                    </dt>
                    <dd className="truncate font-medium text-foreground">
                        {customer.email}
                    </dd>
                </div>

                <div className="space-y-1">
                    <dt className="flex items-center gap-1.5 text-muted-foreground">
                        <Calendar className="size-4" aria-hidden="true" />
                        <span>Cliente desde</span>
                    </dt>
                    <dd className="font-medium text-foreground tabular-nums">
                        {formatDate(customer.createdAt)}
                    </dd>
                </div>
            </dl>
        </article>
    );
}
