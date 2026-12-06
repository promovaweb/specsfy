/**
 * Lista de clientes. A mesma página atende o mockup, com os dados
 * de `mockup/data/customers.ts`, e o servidor, com
 * `CustomerController@index`. `customers` ausente mostra o carregamento.
 */
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CustomerCard } from '@/components/customer-card';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CustomerIndexProps, CustomerStatus } from '@/types/customers';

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

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        applyFilters();
    }

    function retry() {
        router.reload({ only: ['customers', 'error'] });
    }

    return (
        <>
            <Head title="Customers" />
            <div className="flex flex-col gap-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title="Customers"
                        description="Accounts that buy from the team, with their company and status."
                    />
                    <Button asChild>
                        <Link href="/customers/create">
                            <Plus />
                            New customer
                        </Link>
                    </Button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-end"
                >
                    <div className="grid flex-1 gap-2">
                        <Label htmlFor="customer-search">Search</Label>
                        <Input
                            id="customer-search"
                            type="search"
                            value={search}
                            maxLength={100}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Name, email or company"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="customer-filter-status">Status</Label>
                        <select
                            id="customer-filter-status"
                            value={status}
                            onChange={(event) => {
                                const next = event.target.value as
                                    CustomerStatus | 'all';
                                setStatus(next);
                                applyFilters(next);
                            }}
                            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                        >
                            <option value="all">All</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                    <Button type="submit" variant="outline">
                        <Search />
                        Filter
                    </Button>
                </form>

                {error ? (
                    <CustomerCard
                        state="error"
                        errorMessage={error}
                        onRetry={retry}
                    />
                ) : customers === undefined ? (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        <CustomerCard state="loading" />
                        <CustomerCard state="loading" />
                        <CustomerCard state="loading" />
                    </div>
                ) : customers.length === 0 ? (
                    <CustomerCard state="empty" />
                ) : (
                    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {customers.map((customer) => (
                            <li key={customer.id}>
                                <CustomerCard
                                    customer={customer}
                                    href={`/customers/${customer.id}`}
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}
