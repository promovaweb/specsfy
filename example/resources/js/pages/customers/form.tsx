/**
 * Formulário de cliente em página própria: cria quando `customer` é nulo
 * e edita quando vem preenchido.
 */
import { Head, useForm } from '@inertiajs/react';
import { CustomerCard } from '@/components/customer-card';
import { CustomerForm } from '@/components/customer-form';
import { PageHeader } from '@/components/page-header';
import type { CustomerFormData, CustomerFormProps } from '@/types/customers';

export default function CustomersForm({ customer, error }: CustomerFormProps) {
    const editing = Boolean(customer);
    const form = useForm<CustomerFormData>({
        name: customer?.name ?? '',
        email: customer?.email ?? '',
        company: customer?.company ?? '',
        status: customer?.status ?? 'active',
    });

    function submit() {
        if (customer) {
            form.put(`/customers/${customer.id}`, { preserveScroll: true });

            return;
        }

        form.post('/customers', { preserveScroll: true });
    }

    const title = editing ? `Editar ${customer?.name}` : 'Novo cliente';

    return (
        <>
            <Head title={title} />
            <div className="flex max-w-3xl flex-col gap-6">
                <PageHeader
                    backHref={
                        customer ? `/customers/${customer.id}` : '/customers'
                    }
                    backLabel={
                        customer
                            ? 'Voltar para detalhes'
                            : 'Voltar para clientes'
                    }
                    title={title}
                    description="Informe nome, e-mail, clínica ou empresa e situação do cadastro."
                />

                {error ? (
                    <CustomerCard state="error" errorMessage={error} />
                ) : customer === undefined ? (
                    <CustomerCard state="loading" />
                ) : (
                    <CustomerForm
                        data={form.data}
                        errors={form.errors}
                        processing={form.processing}
                        submitLabel={
                            editing ? 'Salvar alterações' : 'Cadastrar cliente'
                        }
                        onChange={(field, value) =>
                            form.setData((data) => ({
                                ...data,
                                [field]: value,
                            }))
                        }
                        onSubmit={submit}
                    />
                )}
            </div>
        </>
    );
}

CustomersForm.layout = (props: CustomerFormProps) => ({
    breadcrumbs: [
        {
            title: 'Clientes',
            href: '/customers',
        },
        {
            title: props.customer
                ? `Editar ${props.customer.name}`
                : 'Novo cliente',
            href: props.customer
                ? `/customers/${props.customer.id}/edit`
                : '/customers/create',
        },
    ],
});
