/**
 * Detalhe de um cliente, com edição e exclusão protegida por AlertDialog.
 */
import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { CustomerCard } from '@/components/customer-card';
import { PageHeader } from '@/components/page-header';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { CustomerShowProps } from '@/types/customers';

export default function CustomersShow({ customer, error }: CustomerShowProps) {
    function confirmDestroy() {
        if (!customer) {
            return;
        }

        router.delete(`/customers/${customer.id}`);
    }

    return (
        <>
            <Head title={customer?.name ?? 'Cliente'} />
            <div className="flex max-w-3xl flex-col gap-6">
                <PageHeader
                    backHref="/customers"
                    backLabel="Voltar para clientes"
                    title={customer?.name ?? 'Detalhes do cliente'}
                    description="Informações cadastrais e ações disponíveis para este cliente."
                    badge={
                        customer ? (
                            <Badge
                                variant={
                                    customer.status === 'active'
                                        ? 'success'
                                        : 'secondary'
                                }
                            >
                                {customer.status === 'active'
                                    ? 'Ativo'
                                    : 'Inativo'}
                            </Badge>
                        ) : null
                    }
                    actions={
                        customer ? (
                            <>
                                <Button asChild>
                                    <Link
                                        href={`/customers/${customer.id}/edit`}
                                    >
                                        <Pencil
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Editar
                                    </Link>
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="outline">
                                            <Trash2
                                                className="size-4 text-destructive"
                                                aria-hidden="true"
                                            />
                                            Excluir
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>
                                                Excluir {customer.name}?
                                            </AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Esta ação remove o cadastro de{' '}
                                                {customer.name} da base de
                                                clientes e não pode ser
                                                desfeita.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>
                                                Cancelar
                                            </AlertDialogCancel>
                                            <AlertDialogAction
                                                onClick={confirmDestroy}
                                            >
                                                Confirmar exclusão
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </>
                        ) : null
                    }
                />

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

CustomersShow.layout = (props: CustomerShowProps) => ({
    breadcrumbs: [
        {
            title: 'Clientes',
            href: '/customers',
        },
        {
            title: props.customer?.name ?? 'Detalhes',
            href: props.customer
                ? `/customers/${props.customer.id}`
                : '/customers',
        },
    ],
});
