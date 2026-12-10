import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import Heading from '@/components/heading';
import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    return (
        <>
            <Head title="Aparência" />

            <div className="space-y-4">
                <Heading
                    variant="small"
                    title="Aparência"
                    description="Escolha entre tema claro, escuro ou acompanhar a preferência do sistema."
                />
                <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
                    <AppearanceTabs />
                </div>
            </div>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Aparência',
            href: editAppearance(),
        },
    ],
};
