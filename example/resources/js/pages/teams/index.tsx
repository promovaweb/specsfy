import { Head, Link } from '@inertiajs/react';
import { Building2, Eye, LogOut, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import CreateTeamModal from '@/components/create-team-modal';
import Heading from '@/components/heading';
import LeaveTeamModal from '@/components/leave-team-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { edit, index } from '@/routes/teams';
import type { Team } from '@/types';

type Props = {
    teams: Team[];
};

export default function TeamsIndex({ teams }: Props) {
    const [leaveTeamDialogOpen, setLeaveTeamDialogOpen] = useState(false);
    const [teamLeaving, setTeamLeaving] = useState<Team | null>(null);

    const openLeaveTeamDialog = (team: Team) => {
        setTeamLeaving(team);
        setLeaveTeamDialogOpen(true);
    };

    return (
        <>
            <Head title="Clínicas" />

            <div className="flex flex-col gap-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <Heading
                        variant="small"
                        title="Clínicas e equipes"
                        description="Gerencie as clínicas em que você atua e seus papéis em cada unidade."
                    />

                    <CreateTeamModal>
                        <Button data-test="teams-new-team-button">
                            <Plus className="size-4" aria-hidden="true" />
                            Nova clínica
                        </Button>
                    </CreateTeamModal>
                </div>

                {teams.length === 0 ? (
                    <EmptyState
                        icon={<Building2 className="size-5" />}
                        title="Você ainda não participa de nenhuma clínica"
                        description="Crie sua primeira clínica para organizar agenda, clientes e equipe."
                        action={
                            <CreateTeamModal>
                                <Button>
                                    <Plus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Criar clínica
                                </Button>
                            </CreateTeamModal>
                        }
                    />
                ) : (
                    <div className="space-y-3">
                        {teams.map((team) => {
                            const canLeaveTeam =
                                !team.isPersonal && team.role !== 'owner';

                            return (
                                <div
                                    key={team.id}
                                    data-test="team-row"
                                    className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:border-border-strong/60"
                                >
                                    <div className="flex min-w-0 items-center gap-3.5">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-primary">
                                            <Building2
                                                className="size-5"
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <div className="min-w-0 space-y-0.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="truncate font-medium text-foreground">
                                                    {team.name}
                                                </span>
                                                {team.isPersonal ? (
                                                    <Badge variant="outline">
                                                        Individual
                                                    </Badge>
                                                ) : null}
                                            </div>
                                            <span className="block text-sm text-muted-foreground">
                                                {team.roleLabel}
                                            </span>
                                        </div>
                                    </div>

                                    <TooltipProvider>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                            {canLeaveTeam ? (
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            aria-label={`Sair de ${team.name}`}
                                                            data-test="team-leave-button"
                                                            onClick={() =>
                                                                openLeaveTeamDialog(
                                                                    team,
                                                                )
                                                            }
                                                        >
                                                            <LogOut className="size-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>Sair da clínica</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            ) : null}

                                            {team.role === 'member' ? (
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            aria-label={`Ver ${team.name}`}
                                                            data-test="team-view-button"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={edit(
                                                                    team.slug,
                                                                )}
                                                            >
                                                                <Eye className="size-4" />
                                                            </Link>
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>Ver clínica</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            ) : (
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            aria-label={`Gerenciar ${team.name}`}
                                                            data-test="team-edit-button"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={edit(
                                                                    team.slug,
                                                                )}
                                                            >
                                                                <Pencil className="size-4" />
                                                            </Link>
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>Gerenciar clínica</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            )}
                                        </div>
                                    </TooltipProvider>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <LeaveTeamModal
                team={teamLeaving}
                open={leaveTeamDialogOpen}
                onOpenChange={setLeaveTeamDialogOpen}
            />
        </>
    );
}

TeamsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Clínicas',
            href: index(),
        },
    ],
};
