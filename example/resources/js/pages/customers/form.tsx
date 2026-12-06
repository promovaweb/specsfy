/**
 * Formulário de cliente: cria quando `customer` é nulo e edita
 * quando vem preenchido. O `useForm` envia `POST /customers` ou
 * `PUT /customers/{id}`; o servidor valida e redireciona com `303`.
 */
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { CustomerCard } from '@/components/customer-card';
import { CustomerForm } from '@/components/customer-form';
import Heading from '@/components/heading';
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

    const title = editing ? `Edit ${customer?.name}` : 'New customer';

    return (
        <>
            <Head title={title} />
            <div className="flex max-w-3xl flex-col gap-6">
                <Link
                    href="/customers"
                    className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:underline"
                >
                    <ArrowLeft className="size-4" />
                    Back to customers
                </Link>
                <Heading
                    title={title}
                    description="Name, email, company and status of the account."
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
                            editing ? 'Save changes' : 'Create customer'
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
