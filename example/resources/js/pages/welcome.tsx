import { Head, Link, usePage } from '@inertiajs/react';
import { CalendarCheck2, Clock, Users } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { dashboard, login, register } from '@/routes';

const SAMPLE_SLOTS = [
    {
        time: '08:30',
        patient: 'Camila Ferreira',
        service: 'Avaliação odontológica',
        status: 'Concluído',
        variant: 'secondary' as const,
    },
    {
        time: '09:30',
        patient: 'Lucas Mendonça',
        service: 'Limpeza e profilaxia',
        status: 'Confirmado',
        variant: 'success' as const,
    },
    {
        time: '10:30',
        patient: 'Renata Oliveira',
        service: 'Clareamento a laser',
        status: 'Confirmado',
        variant: 'success' as const,
    },
    {
        time: '14:00',
        patient: 'Eduardo Azevedo',
        service: 'Manutenção ortodôntica',
        status: 'Aguardando',
        variant: 'warning' as const,
    },
];

export default function Welcome() {
    const { auth, currentTeam } = usePage().props;
    const dashboardUrl = currentTeam
        ? dashboard(currentTeam.slug)
        : '/dashboard';

    return (
        <>
            <Head title="Agenda Clara" />
            <div className="flex min-h-svh flex-col bg-background text-foreground">
                <header className="border-b border-border bg-card/80">
                    <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2.5 font-heading text-base font-semibold text-foreground"
                        >
                            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                <AppLogoIcon className="size-5" />
                            </span>
                            <span>Agenda Clara</span>
                        </Link>

                        <nav
                            aria-label="Acesso"
                            className="flex items-center gap-2.5"
                        >
                            {auth.user ? (
                                <Button asChild>
                                    <Link href={dashboardUrl}>
                                        Abrir painel
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button variant="ghost" asChild>
                                        <Link href={login()}>Entrar</Link>
                                    </Button>
                                    <Button asChild>
                                        <Link href={register()}>
                                            Criar conta
                                        </Link>
                                    </Button>
                                </>
                            )}
                        </nav>
                    </div>
                </header>

                <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                    <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-12">
                        <div className="space-y-6 lg:col-span-6">
                            <h1 className="font-heading text-4xl leading-tight font-semibold tracking-tight text-foreground sm:text-5xl">
                                Agenda simples para clínicas e salões
                            </h1>

                            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                                Organize horários, confirmações e clientes em um
                                só lugar, com leitura imediata para a recepção e
                                a equipe.
                            </p>

                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                {auth.user ? (
                                    <Button size="lg" asChild>
                                        <Link href={dashboardUrl}>
                                            Ir para a agenda do dia
                                        </Link>
                                    </Button>
                                ) : (
                                    <>
                                        <Button size="lg" asChild>
                                            <Link href={register()}>
                                                Começar agora
                                            </Link>
                                        </Button>
                                        <Button
                                            size="lg"
                                            variant="outline"
                                            asChild
                                        >
                                            <Link href={login()}>
                                                Já tenho conta
                                            </Link>
                                        </Button>
                                    </>
                                )}
                            </div>

                            <ul className="grid gap-3 pt-4 text-sm text-muted-foreground sm:grid-cols-3">
                                <li className="flex items-center gap-2">
                                    <CalendarCheck2
                                        className="size-4 shrink-0 text-primary"
                                        aria-hidden="true"
                                    />
                                    <span>Confirmação clara</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Users
                                        className="size-4 shrink-0 text-primary"
                                        aria-hidden="true"
                                    />
                                    <span>Base de clientes</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <Clock
                                        className="size-4 shrink-0 text-accent-foreground"
                                        aria-hidden="true"
                                    />
                                    <span>Sem sobreposição</span>
                                </li>
                            </ul>
                        </div>

                        <section
                            aria-label="Prévia da agenda do dia"
                            className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs lg:col-span-6"
                        >
                            <div className="flex items-center justify-between gap-4 border-b border-border bg-surface-subtle/60 px-6 py-4">
                                <div>
                                    <p className="font-heading text-sm font-semibold text-foreground">
                                        Clínica Sorriso
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Agenda do dia
                                    </p>
                                </div>
                                <Badge variant="accent">4 horários</Badge>
                            </div>

                            <ul className="divide-y divide-border px-6">
                                {SAMPLE_SLOTS.map((slot) => (
                                    <li
                                        key={slot.time}
                                        className="flex items-center justify-between gap-4 py-4"
                                    >
                                        <div className="flex min-w-0 items-center gap-4">
                                            <span className="w-12 shrink-0 font-mono text-sm font-medium text-foreground tabular-nums">
                                                {slot.time}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-foreground">
                                                    {slot.patient}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {slot.service}
                                                </p>
                                            </div>
                                        </div>
                                        <Badge variant={slot.variant}>
                                            {slot.status}
                                        </Badge>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    </div>
                </main>

                <footer className="border-t border-border bg-card/60">
                    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
                        <span>Agenda Clara</span>
                        <span>Gestão de horários, clientes e equipe</span>
                    </div>
                </footer>
            </div>
        </>
    );
}
