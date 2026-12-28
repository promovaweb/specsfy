import { Head, Link, router } from '@inertiajs/react';
import { Building2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataGrid } from '@/components/ui/data-grid';
import type { DataGridColumn } from '@/components/ui/data-grid';
import {
    index as teamsIndex,
    show as teamShow,
} from '@/routes/directory/teams';
import type { DirectoryPagination, DirectoryTeam } from '@/types';

type Props = {
    teams: DirectoryPagination<DirectoryTeam>;
};

function formatDate(date: string | null): string {
    return date
        ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(
              new Date(`${date}T00:00:00`),
          )
        : 'Não informado';
}

export default function TeamDirectoryIndex({ teams }: Props) {
    const columns: Array<DataGridColumn<DirectoryTeam>> = [
        {
            id: 'id',
            header: 'ID',
            headerClassName: 'w-20',
            cellClassName: 'font-mono text-muted-foreground tabular-nums',
            render: (team) => `#${team.id}`,
        },
        {
            id: 'name',
            header: 'Clínica',
            render: (team) => (
                <Link
                    href={teamShow(team.slug)}
                    onClick={(event) => event.stopPropagation()}
                    className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    prefetch
                >
                    {team.name}
                </Link>
            ),
        },
        {
            id: 'type',
            header: 'Tipo',
            render: (team) => (
                <Badge variant={team.isPersonal ? 'outline' : 'accent'}>
                    {team.isPersonal ? 'Individual' : 'Compartilhada'}
                </Badge>
            ),
        },
        {
            id: 'members',
            header: 'Membros',
            align: 'right',
            cellClassName: 'tabular-nums',
            render: (team) => team.membersCount,
        },
        {
            id: 'created',
            header: 'Criada em',
            align: 'right',
            cellClassName:
                'whitespace-nowrap text-muted-foreground tabular-nums',
            render: (team) => formatDate(team.createdAt),
        },
    ];

    return (
        <>
            <Head title="Clínicas" />

            <div className="flex flex-col gap-6">
                <PageHeader
                    title="Diretório de clínicas"
                    description="Consulte as clínicas compartilhadas e consultórios individuais ativos na plataforma."
                />

                <DataGrid
                    columns={columns}
                    rows={teams.data}
                    getRowKey={(team) => team.id}
                    getRowLabel={(team) => `Abrir detalhes de ${team.name}`}
                    onRowActivate={(team) =>
                        router.visit(teamShow(team.slug).url)
                    }
                    headerStart={
                        <span className="tabular-nums">
                            {teams.meta.total}{' '}
                            {teams.meta.total === 1 ? 'clínica' : 'clínicas'}
                        </span>
                    }
                    headerEnd={
                        <span className="tabular-nums">
                            Página {teams.meta.currentPage} de{' '}
                            {teams.meta.lastPage}
                        </span>
                    }
                    emptyIcon={<Building2 className="size-5" />}
                    emptyTitle="Nenhuma clínica encontrada"
                    emptyDescription="Ainda não há clínicas ativas para exibir neste diretório."
                    footer={
                        <>
                            {teams.links.previous ? (
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={teams.links.previous}
                                        preserveScroll
                                    >
                                        Anterior
                                    </Link>
                                </Button>
                            ) : (
                                <Button variant="outline" size="sm" disabled>
                                    Anterior
                                </Button>
                            )}
                            {teams.links.next ? (
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={teams.links.next}
                                        preserveScroll
                                    >
                                        Próxima
                                    </Link>
                                </Button>
                            ) : (
                                <Button variant="outline" size="sm" disabled>
                                    Próxima
                                </Button>
                            )}
                        </>
                    }
                />
            </div>
        </>
    );
}

TeamDirectoryIndex.layout = {
    breadcrumbs: [
        {
            title: 'Clínicas',
            href: teamsIndex(),
        },
    ],
};
