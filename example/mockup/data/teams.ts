/**
 * Fake data of the Teams settings routes (`/settings/teams` and `/settings/teams/:team`)
 * for Agenda Clara (Clínica Sorriso, Clínica Vida, Consultório Ana Silva).
 */
import { createFaker, createSharedTeams, DEFAULT_MOCKUP_SEED } from '../shared';

export type DataVariant = 'default' | 'empty' | 'error' | 'loading';

export interface RouteContext {
  params?: Record<string, string>;
  query?: Record<string, string>;
  seed?: number;
}

const AVAILABLE_ROLES = [
  { value: 'admin' as const, label: 'Administrador' },
  { value: 'member' as const, label: 'Profissional' },
];

const TEAM_DETAILS: Record<
  string,
  {
    members: Array<{
      id: number;
      name: string;
      email: string;
      avatar: string | null;
      role: 'owner' | 'admin' | 'member';
      role_label: string;
    }>;
    invitations: Array<{
      code: string;
      email: string;
      role: 'owner' | 'admin' | 'member';
      role_label: string;
      created_at: string;
    }>;
  }
> = {
  'clinica-sorriso': {
    members: [
      {
        id: 1,
        name: 'Ana Silva',
        email: 'ana@agendaclara.com.br',
        avatar: null,
        role: 'owner',
        role_label: 'Proprietária',
      },
      {
        id: 2,
        name: 'Carlos Mendes',
        email: 'carlos@agendaclara.com.br',
        avatar: null,
        role: 'admin',
        role_label: 'Administrador',
      },
      {
        id: 3,
        name: 'Marina Costa',
        email: 'marina@agendaclara.com.br',
        avatar: null,
        role: 'member',
        role_label: 'Profissional',
      },
      {
        id: 4,
        name: 'Dra. Paula Nogueira',
        email: 'paula@clinicasorriso.com.br',
        avatar: null,
        role: 'member',
        role_label: 'Profissional',
      },
    ],
    invitations: [
      {
        code: 'INV-SORRISO-01',
        email: 'recepcao@clinicasorriso.com.br',
        role: 'member',
        role_label: 'Profissional',
        created_at: '2026-12-08T14:30:00.000Z',
      },
    ],
  },
  'clinica-vida': {
    members: [
      {
        id: 5,
        name: 'Dr. Ricardo Vasconcelos',
        email: 'ricardo@clinicavida.com.br',
        avatar: null,
        role: 'owner',
        role_label: 'Proprietário',
      },
      {
        id: 1,
        name: 'Ana Silva',
        email: 'ana@agendaclara.com.br',
        avatar: null,
        role: 'admin',
        role_label: 'Administradora',
      },
      {
        id: 3,
        name: 'Marina Costa',
        email: 'marina@agendaclara.com.br',
        avatar: null,
        role: 'member',
        role_label: 'Profissional',
      },
    ],
    invitations: [
      {
        code: 'INV-VIDA-01',
        email: 'atendimento@clinicavida.com.br',
        role: 'member',
        role_label: 'Profissional',
        created_at: '2026-12-09T09:15:00.000Z',
      },
    ],
  },
  'consultorio-ana-silva': {
    members: [
      {
        id: 1,
        name: 'Ana Silva',
        email: 'ana@agendaclara.com.br',
        avatar: null,
        role: 'owner',
        role_label: 'Proprietária',
      },
    ],
    invitations: [],
  },
};

/** `GET /settings/teams` */
export function index(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 500);

  if (variant === 'error') {
    return {
      teams: [],
      flash: { error: 'Não foi possível carregar suas clínicas e equipes agora.' },
    };
  }

  if (variant === 'empty' || variant === 'loading') {
    return {
      teams: [],
    };
  }

  return {
    teams: createSharedTeams(),
  };
}

/** `GET /settings/teams/:team` */
export function edit(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 510);

  const slug = context.params?.team ?? 'clinica-sorriso';
  const teams = createSharedTeams(slug);
  const team = teams.find((item) => item.slug === slug) ?? teams[0]!;
  const details = TEAM_DETAILS[team.slug] ?? TEAM_DETAILS['clinica-sorriso']!;
  const isOwner = team.role === 'owner';
  const isAdmin = team.role === 'admin' || isOwner;

  const permissions = {
    canUpdateTeam: isAdmin,
    canDeleteTeam: isOwner && !team.isPersonal,
    canAddMember: isAdmin,
    canUpdateMember: isAdmin,
    canRemoveMember: isAdmin,
    canCreateInvitation: isAdmin,
    canCancelInvitation: isAdmin,
  };

  if (variant === 'error') {
    return {
      team,
      members: [],
      invitations: [],
      permissions,
      availableRoles: AVAILABLE_ROLES,
      flash: { error: 'Não foi possível carregar os membros desta clínica.' },
    };
  }

  if (variant === 'empty') {
    return {
      team,
      members: [details.members[0]!],
      invitations: [],
      permissions,
      availableRoles: AVAILABLE_ROLES,
    };
  }

  return {
    team,
    members: details.members,
    invitations: details.invitations,
    permissions,
    availableRoles: AVAILABLE_ROLES,
  };
}
