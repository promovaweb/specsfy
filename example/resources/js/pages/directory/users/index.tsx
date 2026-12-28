import { Head, Link, router } from '@inertiajs/react';
import { Search, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataGrid } from '@/components/ui/data-grid';
import type { DataGridColumn } from '@/components/ui/data-grid';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    index as usersIndex,
    show as userShow,
} from '@/routes/directory/users';
import type { DirectoryPagination, DirectoryUser } from '@/types';

type Props = {
    users: DirectoryPagination<DirectoryUser>;
    filters: {
        q: string;
    };
};

function formatDate(date: string | null): string {
    return date
        ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(
              new Date(`${date}T00:00:00`),
          )
        : 'Não informado';
}

export default function UserDirectoryIndex({ users, filters }: Props) {
    const [query, setQuery] = useState(filters.q);

    const search = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(usersIndex().url, query.trim() === '' ? {} : { q: query }, {
            preserveState: true,
            replace: true,
        });
    };

    const clearSearch = () => {
        setQuery('');
        router.get(
            usersIndex().url,
            {},
            { preserveState: true, replace: true },
        );
    };

    const columns: Array<DataGridColumn<DirectoryUser>> = [
        {
            id: 'id',
            header: 'ID',
            headerClassName: 'w-20',
            cellClassName: 'font-mono text-muted-foreground tabular-nums',
            render: (user) => `#${user.id}`,
        },
        {
            id: 'name',
            header: 'Profissional',
            render: (user) => (
                <Link
                    href={userShow(user.id)}
                    onClick={(event) => event.stopPropagation()}
                    className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    prefetch
                >
                    {user.name}
                </Link>
            ),
        },
        {
            id: 'status',
            header: 'Verificação',
            render: (user) => (
                <Badge variant={user.isVerified ? 'success' : 'outline'}>
                    {user.isVerified ? 'Verificado' : 'Pendente'}
                </Badge>
            ),
        },
        {
            id: 'teams',
            header: 'Clínicas',
            align: 'right',
            cellClassName: 'tabular-nums',
            render: (user) => user.teamsCount,
        },
        {
            id: 'joined',
            header: 'Desde',
            align: 'right',
            cellClassName:
                'whitespace-nowrap text-muted-foreground tabular-nums',
            render: (user) => formatDate(user.joinedAt),
        },
    ];

    return (
        <>
            <Head title="Profissionais" />

            <div className="flex flex-col gap-6">
                <PageHeader
                    title="Diretório de profissionais"
                    description="Consulte quem atua nas clínicas cadastradas sem expor dados privados de contato ou segurança."
                />

                <form
                    className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-end"
                    onSubmit={search}
                >
                    <div className="grid flex-1 gap-2">
                        <Label htmlFor="user-search">Buscar por nome</Label>
                        <Input
                            id="user-search"
                            value={query}
                            maxLength={100}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Ex.: Ana Silva"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Button type="submit">
                            <Search className="size-4" aria-hidden="true" />
                            Buscar
                        </Button>
                        {filters.q ? (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={clearSearch}
                            >
                                <X className="size-4" aria-hidden="true" />
                                Limpar
                            </Button>
                        ) : null}
                    </div>
                </form>

                <DataGrid
                    columns={columns}
                    rows={users.data}
                    getRowKey={(user) => user.id}
                    getRowLabel={(user) => `Abrir perfil de ${user.name}`}
                    onRowActivate={(user) =>
                        router.visit(userShow(user.id).url)
                    }
                    headerStart={
                        <span className="tabular-nums">
                            {users.meta.total}{' '}
                            {users.meta.total === 1
                                ? 'profissional'
                                : 'profissionais'}
                        </span>
                    }
                    headerEnd={
                        <span className="tabular-nums">
                            Página {users.meta.currentPage} de{' '}
                            {users.meta.lastPage}
                        </span>
                    }
                    emptyIcon={<UserRound className="size-5" />}
                    emptyTitle="Nenhum profissional encontrado"
                    emptyDescription={
                        filters.q
                            ? 'Nenhum perfil corresponde ao nome buscado. Tente outro termo ou limpe a busca.'
                            : 'Ainda não há profissionais cadastrados para exibir.'
                    }
                    emptyAction={
                        filters.q ? (
                            <Button variant="outline" onClick={clearSearch}>
                                Limpar busca
                            </Button>
                        ) : undefined
                    }
                    footer={
                        <>
                            {users.links.previous ? (
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={users.links.previous}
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
                            {users.links.next ? (
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={users.links.next}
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

UserDirectoryIndex.layout = {
    breadcrumbs: [
        {
            title: 'Profissionais',
            href: usersIndex(),
        },
    ],
};
