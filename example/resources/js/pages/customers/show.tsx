/**
 * Detalhe de um cliente, com edição e exclusão. O mockup
 * responde a exclusão com o redirecionamento declarado em
 * `mockup/routes.json`; o servidor apaga o registro.
 */
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { CustomerCard } from '@/components/customer-card';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import type { CustomerShowProps } from '@/types/customers';

export default function CustomersShow({ customer, error }: CustomerShowProps) {
    function destroy() {
        if (!customer) {
            return;
        }

        if (window.confirm(`Delete ${customer.name}? This cannot be undone.`)) {
            router.delete(`/customers/${customer.id}`);
        }
    }

    return (
        <>
            <Head title={customer?.name ?? 'Customer'} />
            <div className="flex max-w-2xl flex-col gap-6">
                <Link
                    href="/customers"
                    className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:underline"
                >
                    <ArrowLeft className="size-4" />
                    Back to customers
                </Link>

                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title={customer?.name ?? 'Customer'}
                        description="Account details and the actions available for this customer."
                    />
                    {customer ? (
                        <div className="flex gap-2">
                            <Button variant="outline" asChild>
                                <Link href={`/customers/${customer.id}/edit`}>
                                    <Pencil />
                                    Edit
                                </Link>
                            </Button>
                            <Button variant="destructive" onClick={destroy}>
                                <Trash2 />
                                Delete
                            </Button>
                        </div>
                    ) : null}
                </div>

                {error ? (
                    <CustomerCard
                        state="error"
                        errorMessage={error}
                        onRetry={() => router.reload()}
                    />
                ) : customer === undefined ? (
                    <CustomerCard state="loading" />
                ) : (
                    <CustomerCard customer={customer} />
                )}
            </div>
        </>
    );
}
