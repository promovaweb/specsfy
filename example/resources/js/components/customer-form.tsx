/**
 * Campos do formulário de cliente. Componente controlado: a
 * página `customers/form` liga `data`, `errors` e `processing` ao `useForm`
 * do Inertia; o Storybook exercita os estados sem servidor.
 */
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CustomerFormData, CustomerStatus } from '@/types/customers';

export type CustomerFormErrors = Partial<
    Record<keyof CustomerFormData, string>
>;

export type CustomerFormProps = {
    data: CustomerFormData;
    errors?: CustomerFormErrors;
    processing?: boolean;
    submitLabel: string;
    onChange: <K extends keyof CustomerFormData>(
        field: K,
        value: CustomerFormData[K],
    ) => void;
    onSubmit: () => void;
};

const fields: Array<{
    name: 'name' | 'email' | 'company';
    label: string;
    type: string;
}> = [
    { name: 'name', label: 'Name', type: 'text' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'company', label: 'Company', type: 'text' },
];

/** Formulário de cliente com erros por campo e estado de envio. */
export function CustomerForm({
    data,
    errors = {},
    processing = false,
    submitLabel,
    onChange,
    onSubmit,
}: CustomerFormProps) {
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        onSubmit();
    }

    return (
        <form
            noValidate
            onSubmit={handleSubmit}
            aria-busy={processing}
            className="grid gap-4 rounded-lg border bg-card p-6 sm:grid-cols-2"
        >
            {fields.map((field) => (
                <div key={field.name} className="grid gap-2">
                    <Label htmlFor={`customer-${field.name}`}>
                        {field.label}
                    </Label>
                    <Input
                        id={`customer-${field.name}`}
                        name={field.name}
                        type={field.type}
                        value={data[field.name]}
                        onChange={(event) =>
                            onChange(field.name, event.target.value)
                        }
                        aria-invalid={Boolean(errors[field.name])}
                        aria-describedby={
                            errors[field.name]
                                ? `customer-${field.name}-error`
                                : undefined
                        }
                    />
                    {errors[field.name] ? (
                        <p
                            id={`customer-${field.name}-error`}
                            className="text-sm text-destructive"
                        >
                            {errors[field.name]}
                        </p>
                    ) : null}
                </div>
            ))}

            <div className="grid gap-2">
                <Label htmlFor="customer-status">Status</Label>
                <select
                    id="customer-status"
                    name="status"
                    value={data.status}
                    onChange={(event) =>
                        onChange('status', event.target.value as CustomerStatus)
                    }
                    className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>
                {errors.status ? (
                    <p className="text-sm text-destructive">{errors.status}</p>
                ) : null}
            </div>

            <div className="flex justify-end sm:col-span-2">
                <Button type="submit" disabled={processing}>
                    {processing ? 'Saving...' : submitLabel}
                </Button>
            </div>
        </form>
    );
}
