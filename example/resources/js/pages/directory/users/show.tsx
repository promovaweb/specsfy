import { Head, Link } from '@inertiajs/react';
import { Building2, UsersRound } from 'lucide-react';
import Heading from '@/components/heading';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { show as teamShow } from '@/routes/directory/teams';
import {
    index as usersIndex,
    show as userShow,
} from '@/routes/directory/users';
import type { DirectoryUserProfile } from '@/types';

type Props = {
    user: DirectoryUserProfile;
};

function formatDate(date: string | null): string {
    return date
        ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(
              new Date(`${date}T00:00:00`),
          )
        : 'Não informado';
}

export default function UserDirectoryShow({ user }: Props) {
    return (
        <>
            <Head title={user.name} />

            <div className="flex max-w-4xl flex-col gap-8">
                <PageHeader
                    backHref={usersIndex().url}
                    backLabel="Voltar para profissionais"
                    title={user.name}
                    description="Perfil público no diretório da equipe."
                    badge={
                        <Badge
                            variant={user.isVerified ? 'success' : 'outline'}
                        >
                            {user.isVerified ? 'Verificado' : 'Pendente'}
                        </Badge>
                    }
                />

                <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
                    <dl className="grid gap-6 sm:grid-cols-3">
                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                ID do perfil
                            </dt>
                            <dd className="font-mono font-medium text-foreground tabular-nums">
                                #{user.id}
                            </dd>
                        </div>
                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                Membro desde
                            </dt>
                            <dd className="font-medium text-foreground tabular-nums">
                                {formatDate(user.joinedAt)}
                            </dd>
                        </div>
                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                Clínicas vinculadas
                            </dt>
                            <dd className="font-medium text-foreground tabular-nums">
                                {user.teams.length}
                            </dd>
                        </div>
                    </dl>
                </section>

                <section className="flex flex-col gap-4">
                    <Heading
                        variant="small"
                        title="Vínculos em clínicas"
                        description="Os papéis são definidos individualmente em cada clínica."
                    />

                    {user.teams.length === 0 ? (
                        <EmptyState
                            icon={<UsersRound className="size-5" />}
                            title="Nenhuma clínica vinculada"
                            description="Este profissional ainda não participa de nenhuma clínica ativa."
                        />
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {user.teams.map((team) => (
                                <Link
                                    key={team.id}
                                    href={teamShow(team.slug)}
                                    className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:border-border-strong hover:bg-surface-subtle/60"
                                    prefetch
                                >
                                    <div className="flex min-w-0 items-center gap-3.5">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-primary">
                                            <Building2
                                                className="size-5"
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate font-medium text-foreground">
                                                {team.name}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {team.isPersonal
                                                    ? 'Consultório individual'
                                                    : 'Clínica compartilhada'}
                                            </p>
                                        </div>
                                    </div>
                                    <Badge variant="secondary">
                                        {team.roleLabel}
                                    </Badge>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </>
    );
}

UserDirectoryShow.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: 'Profissionais',
            href: usersIndex(),
        },
        {
            title: props.user.name,
            href: userShow(props.user.id),
        },
    ],
});
