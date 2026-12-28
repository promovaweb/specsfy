import { Head, Link, router } from '@inertiajs/react';
import {
    AlertCircle,
    Calendar,
    CalendarCheck2,
    Clock,
    Plus,
    RefreshCw,
    TrendingUp,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import PendingInvitationsModal from '@/components/pending-invitations-modal';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { dashboard } from '@/routes';
import type { DashboardInvitation } from '@/types';

type AppointmentStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

type DailyAppointment = {
    id: number;
    time: string;
    patientName: string;
    service: string;
    professional: string;
    room: string;
    status: AppointmentStatus;
    price: string;
};

type DashboardSummary = {
    clinicName: string;
    dateLabel: string;
    metrics: {
        appointmentsToday: number;
        confirmedCount: number;
        pendingCount: number;
        occupancyRate: string;
        expectedRevenue: string;
    };
    appointments: DailyAppointment[];
};

type Props = {
    pendingInvitations?: DashboardInvitation[];
    summary?: DashboardSummary | null;
    loading?: boolean;
    error?: string | null;
};

const STATUS_META: Record<
    AppointmentStatus,
    {
        label: string;
        variant: 'success' | 'warning' | 'secondary' | 'destructive';
    }
> = {
    confirmed: { label: 'Confirmado', variant: 'success' },
    pending: { label: 'Aguardando', variant: 'warning' },
    completed: { label: 'Concluído', variant: 'secondary' },
    cancelled: { label: 'Cancelado', variant: 'destructive' },
};

export default function Dashboard({
    pendingInvitations = [],
    summary,
    loading = false,
    error = null,
}: Props) {
    const [showInvitations, setShowInvitations] = useState(
        pendingInvitations.length > 0,
    );

    const appointments = summary?.appointments ?? [];

    return (
        <>
            <Head title="Agenda do dia" />
            <PendingInvitationsModal
                invitations={pendingInvitations}
                open={pendingInvitations.length > 0 && showInvitations}
                onOpenChange={setShowInvitations}
            />
            <div className="flex flex-col gap-8">
                <PageHeader
                    title={
                        summary?.clinicName
                            ? `Agenda de hoje em ${summary.clinicName}`
                            : 'Agenda de hoje'
                    }
                    description={
                        summary?.dateLabel
                            ? `${summary.dateLabel}, com atendimentos, confirmações e receita prevista.`
                            : 'Acompanhe os atendimentos e confirmações da clínica.'
                    }
                    actions={
                        <>
                            <Button variant="outline" asChild>
                                <Link href="/customers">
                                    <Users
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Clientes
                                </Link>
                            </Button>
                            <Button asChild>
                                <Link href="/customers/create">
                                    <Plus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Novo cliente
                                </Link>
                            </Button>
                        </>
                    }
                />

                {error ? (
                    <Alert variant="destructive">
                        <AlertCircle className="size-4" aria-hidden="true" />
                        <AlertTitle>Erro ao carregar o resumo</AlertTitle>
                        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                            <span>{error}</span>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => router.reload()}
                            >
                                <RefreshCw
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                                Tentar novamente
                            </Button>
                        </AlertDescription>
                    </Alert>
                ) : loading ? (
                    <>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {Array.from({ length: 4 }, (_, index) => (
                                <Card key={index}>
                                    <CardHeader className="pb-2">
                                        <Skeleton className="h-4 w-28" />
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        <Skeleton className="h-8 w-20" />
                                        <Skeleton className="h-3.5 w-32" />
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                        <Card>
                            <CardHeader>
                                <Skeleton className="h-5 w-44" />
                                <Skeleton className="h-4 w-64" />
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {Array.from({ length: 4 }, (_, index) => (
                                    <Skeleton
                                        key={index}
                                        className="h-14 w-full"
                                    />
                                ))}
                            </CardContent>
                        </Card>
                    </>
                ) : (
                    <>
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            <Card className="gap-3 py-5 shadow-xs">
                                <CardHeader className="flex flex-row items-center justify-between pb-0">
                                    <CardDescription className="font-medium text-muted-foreground">
                                        Agendamentos hoje
                                    </CardDescription>
                                    <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                                        <Calendar
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                </CardHeader>
                                <CardContent className="space-y-1">
                                    <p className="font-heading text-2xl font-semibold text-foreground tabular-nums">
                                        {summary?.metrics.appointmentsToday ??
                                            0}
                                    </p>
                                    <p className="text-xs text-muted-foreground tabular-nums">
                                        Ocupação de{' '}
                                        {summary?.metrics.occupancyRate ?? '0%'}
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="gap-3 py-5 shadow-xs">
                                <CardHeader className="flex flex-row items-center justify-between pb-0">
                                    <CardDescription className="font-medium text-muted-foreground">
                                        Confirmados
                                    </CardDescription>
                                    <span className="flex size-8 items-center justify-center rounded-lg bg-success-soft text-success">
                                        <CalendarCheck2
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                </CardHeader>
                                <CardContent className="space-y-1">
                                    <p className="font-heading text-2xl font-semibold text-foreground tabular-nums">
                                        {summary?.metrics.confirmedCount ?? 0}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Confirmados via WhatsApp e recepção
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="gap-3 py-5 shadow-xs">
                                <CardHeader className="flex flex-row items-center justify-between pb-0">
                                    <CardDescription className="font-medium text-muted-foreground">
                                        Aguardando confirmação
                                    </CardDescription>
                                    <span className="flex size-8 items-center justify-center rounded-lg bg-warning-soft text-warning">
                                        <Clock
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                </CardHeader>
                                <CardContent className="space-y-1">
                                    <p className="font-heading text-2xl font-semibold text-foreground tabular-nums">
                                        {summary?.metrics.pendingCount ?? 0}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Lembrete automático programado
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="gap-3 py-5 shadow-xs">
                                <CardHeader className="flex flex-row items-center justify-between pb-0">
                                    <CardDescription className="font-medium text-muted-foreground">
                                        Receita prevista
                                    </CardDescription>
                                    <span className="flex size-8 items-center justify-center rounded-lg bg-surface-subtle text-primary">
                                        <TrendingUp
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </span>
                                </CardHeader>
                                <CardContent className="space-y-1">
                                    <p className="font-heading text-2xl font-semibold text-foreground tabular-nums">
                                        {summary?.metrics.expectedRevenue ??
                                            'R$ 0,00'}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Soma dos atendimentos do dia
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        <Card className="gap-0 overflow-hidden py-0 shadow-xs">
                            <CardHeader className="border-b border-border bg-surface-subtle/50 py-5">
                                <CardTitle className="font-heading text-lg">
                                    Horários marcados
                                </CardTitle>
                                <CardDescription>
                                    Ordem cronológica dos atendimentos da equipe
                                    hoje.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                {appointments.length === 0 ? (
                                    <div className="p-6">
                                        <EmptyState
                                            icon={
                                                <Calendar className="size-5" />
                                            }
                                            title="Nenhum agendamento para hoje"
                                            description="Cadastre um cliente ou compartilhe o link público da clínica para receber os primeiros horários."
                                            action={
                                                <Button asChild>
                                                    <Link href="/customers/create">
                                                        <Plus
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                        Cadastrar cliente
                                                    </Link>
                                                </Button>
                                            }
                                        />
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full border-collapse text-left text-sm">
                                            <thead className="border-b border-border bg-surface-subtle/70 text-muted-foreground">
                                                <tr>
                                                    <th
                                                        scope="col"
                                                        className="px-3.5 py-3 font-medium whitespace-nowrap sm:px-6"
                                                    >
                                                        Horário
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-3.5 py-3 font-medium sm:px-6"
                                                    >
                                                        Paciente e serviço
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="hidden px-6 py-3 font-medium md:table-cell"
                                                    >
                                                        Profissional
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="hidden px-6 py-3 font-medium lg:table-cell"
                                                    >
                                                        Sala
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="hidden px-6 py-3 text-right font-medium whitespace-nowrap sm:table-cell"
                                                    >
                                                        Valor
                                                    </th>
                                                    <th
                                                        scope="col"
                                                        className="px-3.5 py-3 text-right font-medium whitespace-nowrap sm:px-6"
                                                    >
                                                        Situação
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {appointments.map((item) => {
                                                    const badge =
                                                        STATUS_META[
                                                            item.status
                                                        ];

                                                    return (
                                                        <tr
                                                            key={item.id}
                                                            className="transition-colors hover:bg-surface-subtle/50"
                                                        >
                                                            <td className="px-3.5 py-3.5 font-mono text-sm font-medium whitespace-nowrap text-foreground tabular-nums sm:px-6 sm:py-4">
                                                                {item.time}
                                                            </td>
                                                            <td className="px-3.5 py-3.5 sm:px-6 sm:py-4">
                                                                <p className="font-medium text-foreground">
                                                                    {
                                                                        item.patientName
                                                                    }
                                                                </p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {
                                                                        item.service
                                                                    }
                                                                </p>
                                                            </td>
                                                            <td className="hidden px-6 py-4 text-muted-foreground md:table-cell">
                                                                {
                                                                    item.professional
                                                                }
                                                            </td>
                                                            <td className="hidden px-6 py-4 text-muted-foreground lg:table-cell">
                                                                {item.room}
                                                            </td>
                                                            <td className="hidden px-6 py-4 text-right font-medium whitespace-nowrap text-foreground tabular-nums sm:table-cell">
                                                                {item.price}
                                                            </td>
                                                            <td className="px-3.5 py-3.5 text-right whitespace-nowrap sm:px-6 sm:py-4">
                                                                <Badge
                                                                    variant={
                                                                        badge.variant
                                                                    }
                                                                >
                                                                    {
                                                                        badge.label
                                                                    }
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </>
                )}
            </div>
        </>
    );
}

Dashboard.layout = (props: { currentTeam?: { slug: string } | null }) => ({
    breadcrumbs: [
        {
            title: 'Agenda do dia',
            href: props.currentTeam
                ? dashboard(props.currentTeam.slug)
                : '/dashboard',
        },
    ],
});
