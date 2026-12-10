/**
 * Fake data of the Directory routes (`/directory/users`, `/directory/users/:user`,
 * `/directory/teams`, `/directory/teams/:team`) for Agenda Clara.
 */
import { createFaker, DEFAULT_MOCKUP_SEED } from '../shared';

export type DataVariant = 'default' | 'empty' | 'error' | 'loading';

export interface RouteContext {
  params?: Record<string, string>;
  query?: Record<string, string>;
  seed?: number;
}

interface DirectoryTeamRecord {
  id: number;
  name: string;
  slug: string;
  isPersonal: boolean;
  createdAt: string;
  members: Array<{
    id: number;
    name: string;
    role: 'owner' | 'admin' | 'member';
    roleLabel: string;
  }>;
}

interface DirectoryUserRecord {
  id: number;
  name: string;
  isVerified: boolean;
  joinedAt: string;
  teams: Array<{
    id: number;
    name: string;
    slug: string;
    isPersonal: boolean;
    role: 'owner' | 'admin' | 'member';
    roleLabel: string;
  }>;
}

const DIRECTORY_TEAMS: DirectoryTeamRecord[] = [
  {
    id: 1,
    name: 'Clínica Sorriso',
    slug: 'clinica-sorriso',
    isPersonal: false,
    createdAt: '2025-03-14',
    members: [
      { id: 1, name: 'Ana Silva', role: 'owner', roleLabel: 'Proprietária' },
      { id: 2, name: 'Carlos Mendes', role: 'admin', roleLabel: 'Administrador' },
      { id: 3, name: 'Marina Costa', role: 'member', roleLabel: 'Profissional' },
      { id: 4, name: 'Dra. Paula Nogueira', role: 'member', roleLabel: 'Dentista' },
    ],
  },
  {
    id: 2,
    name: 'Clínica Vida',
    slug: 'clinica-vida',
    isPersonal: false,
    createdAt: '2025-06-22',
    members: [
      { id: 5, name: 'Dr. Ricardo Vasconcelos', role: 'owner', roleLabel: 'Proprietário' },
      { id: 1, name: 'Ana Silva', role: 'admin', roleLabel: 'Administradora' },
      { id: 3, name: 'Marina Costa', role: 'member', roleLabel: 'Profissional' },
      { id: 6, name: 'Camila Ferreira', role: 'member', roleLabel: 'Recepção' },
    ],
  },
  {
    id: 3,
    name: 'Consultório Ana Silva',
    slug: 'consultorio-ana-silva',
    isPersonal: true,
    createdAt: '2025-01-10',
    members: [
      { id: 1, name: 'Ana Silva', role: 'owner', roleLabel: 'Proprietária' },
    ],
  },
  {
    id: 4,
    name: 'Salão Bela Forma',
    slug: 'salao-bela-forma',
    isPersonal: false,
    createdAt: '2025-09-05',
    members: [
      { id: 7, name: 'Juliana Rocha', role: 'owner', roleLabel: 'Proprietária' },
      { id: 8, name: 'Fernanda Ribeiro', role: 'member', roleLabel: 'Profissional' },
    ],
  },
  {
    id: 5,
    name: 'Estúdio Bem-Estar',
    slug: 'estudio-bem-estar',
    isPersonal: false,
    createdAt: '2026-01-18',
    members: [
      { id: 9, name: 'Patrícia Campos', role: 'owner', roleLabel: 'Proprietária' },
      { id: 2, name: 'Carlos Mendes', role: 'member', roleLabel: 'Consultor' },
    ],
  },
];

const DIRECTORY_USERS: DirectoryUserRecord[] = [
  {
    id: 1,
    name: 'Ana Silva',
    isVerified: true,
    joinedAt: '2025-01-10',
    teams: [
      { id: 1, name: 'Clínica Sorriso', slug: 'clinica-sorriso', isPersonal: false, role: 'owner', roleLabel: 'Proprietária' },
      { id: 2, name: 'Clínica Vida', slug: 'clinica-vida', isPersonal: false, role: 'admin', roleLabel: 'Administradora' },
      { id: 3, name: 'Consultório Ana Silva', slug: 'consultorio-ana-silva', isPersonal: true, role: 'owner', roleLabel: 'Proprietária' },
    ],
  },
  {
    id: 2,
    name: 'Carlos Mendes',
    isVerified: true,
    joinedAt: '2025-02-18',
    teams: [
      { id: 1, name: 'Clínica Sorriso', slug: 'clinica-sorriso', isPersonal: false, role: 'admin', roleLabel: 'Administrador' },
      { id: 5, name: 'Estúdio Bem-Estar', slug: 'estudio-bem-estar', isPersonal: false, role: 'member', roleLabel: 'Consultor' },
    ],
  },
  {
    id: 3,
    name: 'Marina Costa',
    isVerified: true,
    joinedAt: '2025-04-02',
    teams: [
      { id: 1, name: 'Clínica Sorriso', slug: 'clinica-sorriso', isPersonal: false, role: 'member', roleLabel: 'Profissional' },
      { id: 2, name: 'Clínica Vida', slug: 'clinica-vida', isPersonal: false, role: 'member', roleLabel: 'Profissional' },
    ],
  },
  {
    id: 4,
    name: 'Dra. Paula Nogueira',
    isVerified: true,
    joinedAt: '2025-04-15',
    teams: [
      { id: 1, name: 'Clínica Sorriso', slug: 'clinica-sorriso', isPersonal: false, role: 'member', roleLabel: 'Dentista' },
    ],
  },
  {
    id: 5,
    name: 'Dr. Ricardo Vasconcelos',
    isVerified: true,
    joinedAt: '2025-06-22',
    teams: [
      { id: 2, name: 'Clínica Vida', slug: 'clinica-vida', isPersonal: false, role: 'owner', roleLabel: 'Proprietário' },
    ],
  },
  {
    id: 6,
    name: 'Camila Ferreira',
    isVerified: true,
    joinedAt: '2025-07-11',
    teams: [
      { id: 2, name: 'Clínica Vida', slug: 'clinica-vida', isPersonal: false, role: 'member', roleLabel: 'Recepção' },
    ],
  },
  {
    id: 7,
    name: 'Juliana Rocha',
    isVerified: true,
    joinedAt: '2025-09-05',
    teams: [
      { id: 4, name: 'Salão Bela Forma', slug: 'salao-bela-forma', isPersonal: false, role: 'owner', roleLabel: 'Proprietária' },
    ],
  },
  {
    id: 8,
    name: 'Fernanda Ribeiro',
    isVerified: false,
    joinedAt: '2025-11-19',
    teams: [
      { id: 4, name: 'Salão Bela Forma', slug: 'salao-bela-forma', isPersonal: false, role: 'member', roleLabel: 'Profissional' },
    ],
  },
  {
    id: 9,
    name: 'Patrícia Campos',
    isVerified: true,
    joinedAt: '2026-01-18',
    teams: [
      { id: 5, name: 'Estúdio Bem-Estar', slug: 'estudio-bem-estar', isPersonal: false, role: 'owner', roleLabel: 'Proprietária' },
    ],
  },
];

function emptyPagination() {
  return {
    data: [],
    links: { previous: null, next: null },
    meta: { currentPage: 1, lastPage: 1, perPage: 10, total: 0 },
  };
}

/** `GET /directory/users` */
export function usersIndex(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 400);
  const q = (context.query?.q ?? '').trim().slice(0, 100);

  if (variant === 'error') {
    return {
      users: emptyPagination(),
      filters: { q },
      flash: { error: 'Não foi possível carregar o diretório de pessoas.' },
    };
  }

  if (variant === 'empty' || variant === 'loading') {
    return {
      users: emptyPagination(),
      filters: { q },
    };
  }

  const needle = q.toLowerCase();
  const filtered = DIRECTORY_USERS.filter((user) => !needle || user.name.toLowerCase().includes(needle)).map((user) => ({
    id: user.id,
    name: user.name,
    isVerified: user.isVerified,
    joinedAt: user.joinedAt,
    teamsCount: user.teams.length,
  }));

  return {
    users: {
      data: filtered,
      links: { previous: null, next: null },
      meta: {
        currentPage: 1,
        lastPage: 1,
        perPage: 10,
        total: filtered.length,
      },
    },
    filters: { q },
  };
}

/** `GET /directory/users/:user` */
export function usersShow(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 410);
  const id = Number(context.params?.user ?? 1);
  const base = DIRECTORY_USERS.find((user) => user.id === id) ?? DIRECTORY_USERS[0]!;

  if (variant === 'error') {
    return {
      user: { ...base, teams: [] },
      flash: { error: 'Não foi possível carregar o perfil desta pessoa.' },
    };
  }

  if (variant === 'empty') {
    return {
      user: { ...base, teams: [] },
    };
  }

  return { user: base };
}

/** `GET /directory/teams` */
export function teamsIndex(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 420);

  if (variant === 'error') {
    return {
      teams: emptyPagination(),
      flash: { error: 'Não foi possível carregar o diretório de clínicas.' },
    };
  }

  if (variant === 'empty' || variant === 'loading') {
    return {
      teams: emptyPagination(),
    };
  }

  const data = DIRECTORY_TEAMS.map((team) => ({
    id: team.id,
    name: team.name,
    slug: team.slug,
    isPersonal: team.isPersonal,
    createdAt: team.createdAt,
    membersCount: team.members.length,
  }));

  return {
    teams: {
      data,
      links: { previous: null, next: null },
      meta: {
        currentPage: 1,
        lastPage: 1,
        perPage: 10,
        total: data.length,
      },
    },
  };
}

/** `GET /directory/teams/:team` */
export function teamsShow(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 430);
  const slug = context.params?.team ?? 'clinica-sorriso';
  const base = DIRECTORY_TEAMS.find((team) => team.slug === slug) ?? DIRECTORY_TEAMS[0]!;

  if (variant === 'error') {
    return {
      team: {
        id: base.id,
        name: base.name,
        slug: base.slug,
        isPersonal: base.isPersonal,
        createdAt: base.createdAt,
        membersCount: 0,
        members: [],
      },
      flash: { error: 'Não foi possível carregar os detalhes desta clínica.' },
    };
  }

  if (variant === 'empty') {
    return {
      team: {
        id: base.id,
        name: base.name,
        slug: base.slug,
        isPersonal: base.isPersonal,
        createdAt: base.createdAt,
        membersCount: 0,
        members: [],
      },
    };
  }

  return {
    team: {
      id: base.id,
      name: base.name,
      slug: base.slug,
      isPersonal: base.isPersonal,
      createdAt: base.createdAt,
      membersCount: base.members.length,
      members: base.members,
    },
  };
}
