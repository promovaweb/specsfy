/**
 * Lista de clientes em DataGrid de largura total com coluna ID, busca e filtro de situação.
 * A mesma página atende o mockup (`mockup/data/customers.ts`) e o servidor (`CustomerController@index`).
 */
import { Head, Link, router } from '@inertiajs/react';
import { Contact, Eye, Pencil, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataGrid } from '@/components/ui/data-grid';
import type { DataGridColumn } from '@/components/ui/data-grid';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type {
    Customer,
    CustomerIndexProps,
    CustomerStatus,
} from '@/types/customers';

function formatDate(value: string): string {
    return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(
        new Date(value),
    );
}

export default function CustomersIndex({
    customers,
    filters,
    error,
}: CustomerIndexProps) {
    const [search, setSearch] = useState(filters.search);
    const [status, setStatus] = useState<CustomerStatus | 'all'>(
        filters.status,
    );

    function applyFilters(nextStatus: CustomerStatus | 'all' = status) {
        router.get(
            '/customers',
            {
                search: search.trim() || undefined,
                status: nextStatus === 'all' ? undefined : nextStatus,
            },
            {
                only: ['customers', 'filters', 'error'],
                preserveState: true,
                replace: true,
            },
        );
    }

    function clearFilters() {
        setSearch('');
        setStatus('all');
        router.get(
            '/customers',
            {},
            {
                only: ['customers', 'filters', 'error'],
                preserveState: true,
                replace: true,
            },
        );
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        applyFilters();
    }

    function retry() {
        router.reload({ only: ['customers', 'error'] });
    }

    const hasActiveFilters =
        filters.search.trim() !== '' || filters.status !== 'all';

    const columns: Array<DataGridColumn<Customer>> = [
        {
            id: 'id',
            header: 'ID',
            headerClassName: 'w-16',
            cellClassName: 'font-mono text-muted-foreground tabular-nums',
            render: (customer) => `#${customer.id}`,
        },
        {
            id: 'name',
            header: 'Cliente',
            render: (customer) => (
                <div className="min-w-0">
                    <Link
                        href={`/customers/${customer.id}`}
                        onClick={(event) => event.stopPropagation()}
                        className="block truncate font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                        {customer.name}
                    </Link>
                    <span className="hidden truncate text-xs text-muted-foreground sm:block">
                        {customer.email}
                    </span>
                </div>
            ),
        },
        {
            id: 'company',
            header: 'Clínica ou empresa',
            headerClassName: 'hidden md:table-cell',
            cellClassName: 'hidden text-muted-foreground md:table-cell',
            render: (customer) => customer.company,
        },
        {
            id: 'status',
            header: 'Situação',
            render: (customer) => (
                <Badge
                    variant={
                        customer.status === 'active' ? 'success' : 'secondary'
                    }
                >
                    {customer.status === 'active' ? 'Ativo' : 'Inativo'}
                </Badge>
            ),
        },
        {
            id: 'createdAt',
            header: 'Desde',
            headerClassName: 'hidden xl:table-cell',
            cellClassName:
                'hidden whitespace-nowrap text-muted-foreground tabular-nums xl:table-cell',
            render: (customer) => formatDate(customer.createdAt),
        },
        {
            id: 'actions',
            header: 'Ações',
            align: 'right',
            render: (customer) => (
                <div
                    className="inline-flex items-center justify-end gap-1"
                    onClick={(event) => event.stopPropagation()}
                >
                    <Button
                        variant="ghost"
                        size="sm"
                        asChild
                        aria-label={`Ver detalhes de ${customer.name}`}
                    >
                        <Link href={`/customers/${customer.id}`}>
                            <Eye className="size-4" aria-hidden="true" />
                            <span className="sr-only lg:not-sr-only">Ver</span>
                        </Link>
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        asChild
                        aria-label={`Editar ${customer.name}`}
                    >
                        <Link href={`/customers/${customer.id}/edit`}>
                            <Pencil className="size-4" aria-hidden="true" />
                            <span className="sr-only lg:not-sr-only">
                                Editar
                            </span>
                        </Link>
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <>
            <Head title="Clientes" />
            <div className="flex flex-col gap-6">
                <PageHeader
                    title="Clientes"
                    description="Consulte a base de clientes atendidos pelas clínicas, filtre por situação e abra o cadastro completo."
                    actions={
                        <Button asChild>
                            <Link href="/customers/create">
                                <Plus className="size-4" aria-hidden="true" />
                                Novo cliente
                            </Link>
                        </Button>
                    }
                />

                <form
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-end"
                >
                    <div className="grid flex-1 gap-2">
                        <Label htmlFor="customer-search">Buscar cliente</Label>
                        <Input
                            id="customer-search"
                            type="search"
                            value={search}
                            maxLength={100}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Nome, e-mail ou clínica"
                        />
                    </div>
                    <div className="grid w-full gap-2 sm:w-48">
                        <Label htmlFor="customer-filter-status">Situação</Label>
                        <Select
                            value={status}
                            onValueChange={(value) => {
                                const next = value as CustomerStatus | 'all';
                                setStatus(next);
                                applyFilters(next);
                            }}
                        >
                            <SelectTrigger id="customer-filter-status">
                                <SelectValue placeholder="Todas as situações" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas</SelectItem>
                                <SelectItem value="active">Ativos</SelectItem>
                                <SelectItem value="inactive">
                                    Inativos
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button type="submit" variant="outline">
                            <Search className="size-4" aria-hidden="true" />
                            Filtrar
                        </Button>
                        {hasActiveFilters ? (
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={clearFilters}
                            >
                                <X className="size-4" aria-hidden="true" />
                                Limpar
                            </Button>
                        ) : null}
                    </div>
                </form>

                <DataGrid
                    columns={columns}
                    rows={customers}
                    loading={customers === undefined}
                    error={error}
                    onRetry={retry}
                    getRowKey={(customer) => customer.id}
                    getRowLabel={(customer) =>
                        `Abrir detalhes do cliente ${customer.name}`
                    }
                    onRowActivate={(customer) =>
                        router.visit(`/customers/${customer.id}`)
                    }
                    headerStart={
                        customers !== undefined ? (
                            <span className="tabular-nums">
                                {customers.length}{' '}
                                {customers.length === 1
                                    ? 'cliente encontrado'
                                    : 'clientes encontrados'}
                            </span>
                        ) : (
                            <span>Carregando clientes...</span>
                        )
                    }
                    headerEnd={
                        hasActiveFilters ? (
                            <span>Filtros aplicados</span>
                        ) : (
                            <span>Clique em uma linha para abrir</span>
                        )
                    }
                    emptyIcon={<Contact className="size-5" />}
                    emptyTitle="Nenhum cliente encontrado"
                    emptyDescription={
                        hasActiveFilters
                            ? 'Nenhum cliente corresponde aos filtros escolhidos. Limpe a busca para ver toda a base.'
                            : 'Cadastre seu primeiro cliente para começar a organizar atendimentos e histórico.'
                    }
                    emptyAction={
                        hasActiveFilters ? (
                            <Button variant="outline" onClick={clearFilters}>
                                Limpar filtros
                            </Button>
                        ) : (
                            <Button asChild>
                                <Link href="/customers/create">
                                    <Plus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Cadastrar cliente
                                </Link>
                            </Button>
                        )
                    }
                />
            </div>
        </>
    );
}

CustomersIndex.layout = {
    breadcrumbs: [
        {
            title: 'Clientes',
            href: '/customers',
        },
    ],
};
