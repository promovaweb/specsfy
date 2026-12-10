import { Head, Link, router } from '@inertiajs/react';
import { UsersRound } from 'lucide-react';
import Heading from '@/components/heading';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { DataGrid } from '@/components/ui/data-grid';
import type { DataGridColumn } from '@/components/ui/data-grid';
import {
    index as teamsIndex,
    show as teamShow,
} from '@/routes/directory/teams';
import { show as userShow } from '@/routes/directory/users';
import type { DirectoryMember, DirectoryTeamProfile } from '@/types';

type Props = {
    team: DirectoryTeamProfile;
};

function formatDate(date: string | null): string {
    return date
        ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(
              new Date(`${date}T00:00:00`),
          )
        : 'Não informado';
}

export default function TeamDirectoryShow({ team }: Props) {
    const columns: Array<DataGridColumn<DirectoryMember>> = [
        {
            id: 'id',
            header: 'ID',
            headerClassName: 'w-20',
            cellClassName: 'font-mono text-muted-foreground tabular-nums',
            render: (member) => `#${member.id}`,
        },
        {
            id: 'name',
            header: 'Membro',
            render: (member) => (
                <Link
                    href={userShow(member.id)}
                    onClick={(event) => event.stopPropagation()}
                    className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    prefetch
                >
                    {member.name}
                </Link>
            ),
        },
        {
            id: 'role',
            header: 'Papel nesta clínica',
            align: 'right',
            render: (member) => (
                <Badge variant="secondary">{member.roleLabel}</Badge>
            ),
        },
    ];

    return (
        <>
            <Head title={team.name} />

            <div className="flex max-w-4xl flex-col gap-8">
                <PageHeader
                    backHref={teamsIndex().url}
                    backLabel="Voltar para clínicas"
                    title={team.name}
                    description="Resumo público da clínica no diretório."
                    badge={
                        <Badge variant={team.isPersonal ? 'outline' : 'accent'}>
                            {team.isPersonal
                                ? 'Consultório individual'
                                : 'Clínica compartilhada'}
                        </Badge>
                    }
                />

                <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
                    <dl className="grid gap-6 sm:grid-cols-3">
                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                ID da clínica
                            </dt>
                            <dd className="font-mono font-medium text-foreground tabular-nums">
                                #{team.id}
                            </dd>
                        </div>
                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                Membros ativos
                            </dt>
                            <dd className="font-medium text-foreground tabular-nums">
                                {team.membersCount}
                            </dd>
                        </div>
                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                Criada em
                            </dt>
                            <dd className="font-medium text-foreground tabular-nums">
                                {formatDate(team.createdAt)}
                            </dd>
                        </div>
                    </dl>
                </section>

                <section className="flex flex-col gap-4">
                    <Heading
                        variant="small"
                        title="Equipe da clínica"
                        description="Clique em um profissional para consultar seu perfil no diretório."
                    />

                    <DataGrid
                        columns={columns}
                        rows={team.members}
                        getRowKey={(member) => member.id}
                        getRowLabel={(member) =>
                            `Abrir perfil de ${member.name}`
                        }
                        onRowActivate={(member) =>
                            router.visit(userShow(member.id).url)
                        }
                        emptyIcon={<UsersRound className="size-5" />}
                        emptyTitle="Nenhum membro nesta clínica"
                        emptyDescription="Esta clínica ainda não possui profissionais vinculados."
                    />
                </section>
            </div>
        </>
    );
}

TeamDirectoryShow.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: 'Clínicas',
            href: teamsIndex(),
        },
        {
            title: props.team.name,
            href: teamShow(props.team.slug),
        },
    ],
});
