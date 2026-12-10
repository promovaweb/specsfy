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
import Heading from '@/components/heading';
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
    { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
    confirmed: { label: 'Confirmado', variant: 'default' },
    pending: { label: 'Aguardando', variant: 'outline' },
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
            <Head title="Dashboard" />
            <PendingInvitationsModal
                invitations={pendingInvitations}
                open={pendingInvitations.length > 0 && showInvitations}
                onOpenChange={setShowInvitations}
            />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        title={
                            summary?.clinicName
                                ? `Resumo do dia · ${summary.clinicName}`
                                : 'Resumo do dia'
                        }
                        description={
                            summary?.dateLabel
                                ? `${summary.dateLabel} — acompanhe atendimentos, confirmações e receita prevista.`
                                : 'Acompanhe os atendimentos e confirmações da clínica.'
                        }
                    />
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" asChild>
                            <Link href="/customers">
                                <Users className="size-4" />
                                Clientes
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href="/customers/create">
                                <Plus className="size-4" />
                                Novo cliente
                            </Link>
                        </Button>
                    </div>
                </div>

                {error ? (
                    <Alert variant="destructive">
                        <AlertCircle className="size-4" />
                        <AlertTitle>Erro ao carregar o resumo</AlertTitle>
                        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                            <span>{error}</span>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => router.reload()}
                            >
                                <RefreshCw className="size-3.5" />
                                Tentar novamente
                            </Button>
                        </AlertDescription>
                    </Alert>
                ) : loading ? (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {Array.from({ length: 4 }, (_, index) => (
                                <Card key={index}>
                                    <CardHeader className="pb-2">
                                        <Skeleton className="h-4 w-28" />
                                    </CardHeader>
                                    <CardContent>
                                        <Skeleton className="h-8 w-20" />
                                        <Skeleton className="mt-2 h-3 w-32" />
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
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardDescription>
                                        Agendamentos hoje
                                    </CardDescription>
                                    <Calendar className="size-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <p className="text-2xl font-semibold">
                                        {summary?.metrics.appointmentsToday ?? 0}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Ocupação:{' '}
                                        {summary?.metrics.occupancyRate ?? '0%'}
                                    </p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardDescription>
                                        Confirmados
                                    </CardDescription>
                                    <CalendarCheck2 className="size-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <p className="text-2xl font-semibold">
                                        {summary?.metrics.confirmedCount ?? 0}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Confirmados via WhatsApp e recepção
                                    </p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardDescription>
                                        Aguardando confirmação
                                    </CardDescription>
                                    <Clock className="size-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <p className="text-2xl font-semibold">
                                        {summary?.metrics.pendingCount ?? 0}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Lembrete automático programado
                                    </p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardDescription>
                                        Receita prevista
                                    </CardDescription>
                                    <TrendingUp className="size-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <p className="text-2xl font-semibold">
                                        {summary?.metrics.expectedRevenue ??
                                            'R$ 0,00'}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Soma dos atendimentos do dia
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        <Card>
                            <CardHeader>
                                <CardTitle>Agenda do dia</CardTitle>
                                <CardDescription>
                                    Horários marcados para a equipe hoje.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {appointments.length === 0 ? (
                                    <div className="flex flex-col items-center gap-2 py-12 text-center">
                                        <Calendar className="size-8 text-muted-foreground" />
                                        <p className="font-medium">
                                            Nenhum agendamento para hoje
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            Cadastre um cliente ou compartilhe o
                                            link público da clínica para receber
                                            horários.
                                        </p>
                                    </div>
                                ) : (
                                    <ul className="divide-y">
                                        {appointments.map((item) => {
                                            const badge =
                                                STATUS_META[item.status];

                                            return (
                                                <li
                                                    key={item.id}
                                                    className="flex flex-wrap items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <span className="w-14 font-mono text-sm font-medium text-foreground">
                                                            {item.time}
                                                        </span>
                                                        <div>
                                                            <p className="font-medium">
                                                                {
                                                                    item.patientName
                                                                }
                                                            </p>
                                                            <p className="text-sm text-muted-foreground">
                                                                {item.service} ·{' '}
                                                                {
                                                                    item.professional
                                                                }{' '}
                                                                · {item.room}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-sm font-medium text-muted-foreground">
                                                            {item.price}
                                                        </span>
                                                        <Badge
                                                            variant={
                                                                badge.variant
                                                            }
                                                        >
                                                            {badge.label}
                                                        </Badge>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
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
            title: 'Dashboard',
            href: props.currentTeam ? dashboard(props.currentTeam.slug) : '/',
        },
    ],
});
