/**
 * Campos do formulário de cliente. Componente controlado: a
 * página `customers/form` liga `data`, `errors` e `processing` ao `useForm`
 * do Inertia; o Storybook exercita os estados sem servidor.
 */
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import type { CustomerFormData } from '@/types/customers';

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
    placeholder: string;
}> = [
    {
        name: 'name',
        label: 'Nome completo',
        type: 'text',
        placeholder: 'Ex.: Camila Ferreira',
    },
    {
        name: 'email',
        label: 'E-mail',
        type: 'email',
        placeholder: 'camila@clinica.com.br',
    },
    {
        name: 'company',
        label: 'Clínica ou empresa',
        type: 'text',
        placeholder: 'Ex.: Clínica Sorriso',
    },
];

/** Formulário de cliente com duas colunas largas, Switch de situação e erros por campo. */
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

    const isActive = data.status === 'active';

    return (
        <form
            noValidate
            onSubmit={handleSubmit}
            aria-busy={processing}
            className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6 shadow-xs sm:p-8"
        >
            <div className="space-y-1 border-b border-border pb-4">
                <h2 className="font-heading text-base font-semibold text-foreground">
                    Dados cadastrais
                </h2>
                <p className="text-sm text-muted-foreground">
                    Preencha as informações principais para identificar e
                    contatar o cliente.
                </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
                {fields.map((field) => (
                    <div key={field.name} className="grid gap-2">
                        <Label htmlFor={`customer-${field.name}`}>
                            {field.label}
                        </Label>
                        <Input
                            id={`customer-${field.name}`}
                            name={field.name}
                            type={field.type}
                            placeholder={field.placeholder}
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

                <div className="flex flex-col justify-end gap-2">
                    <Label htmlFor="customer-status">
                        Situação do cadastro
                    </Label>
                    <div className="flex min-h-9 items-center justify-between gap-4 rounded-lg border border-border bg-surface-subtle/50 px-3.5 py-2">
                        <div className="space-y-0.5">
                            <span className="text-sm font-medium text-foreground">
                                {isActive ? 'Cliente ativo' : 'Cliente inativo'}
                            </span>
                            <p className="text-xs text-muted-foreground">
                                {isActive
                                    ? 'Disponível para novos agendamentos.'
                                    : 'Oculto na seleção rápida de horários.'}
                            </p>
                        </div>
                        <Switch
                            id="customer-status"
                            checked={isActive}
                            onCheckedChange={(checked) =>
                                onChange(
                                    'status',
                                    checked ? 'active' : 'inactive',
                                )
                            }
                            aria-label="Situação ativa do cliente"
                        />
                    </div>
                    {errors.status ? (
                        <p className="text-sm text-destructive">
                            {errors.status}
                        </p>
                    ) : null}
                </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-border pt-5">
                <Button type="submit" disabled={processing}>
                    {processing ? <Spinner /> : null}
                    {processing ? 'Salvando...' : submitLabel}
                </Button>
            </div>
        </form>
    );
}
