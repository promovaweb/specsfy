/**
 * Props shared by every page of the mockup, created by `specsfy mockup init`
 * and completed with what `HandleInertiaRequests::share` sends in the real
 * application (`name`, `auth.user`, `sidebarOpen`, `currentTeam`,
 * `userTeams`), so `AppLayout` renders the same shell. Deterministic: a
 * seeded Faker instance and a fixed reference date.
 */
import { Faker, en, pt_BR } from '@faker-js/faker';

export const DEFAULT_MOCKUP_SEED = 20261206;
export const DEFAULT_REF_DATE = '2026-12-06T12:00:00.000Z';

/** Team as `User::toUserTeam` serializes it. */
export interface SharedTeam {
  id: number;
  name: string;
  slug: string;
  isPersonal: boolean;
  role: 'owner' | 'admin' | 'member';
  roleLabel: string;
  isCurrent: boolean;
}

/** Props every page receives. */
export interface SharedProps {
  [key: string]: unknown;
  name: string;
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
      email_verified_at: string | null;
      created_at: string;
      updated_at: string;
    } | null;
  };
  sidebarOpen: boolean;
  currentTeam: SharedTeam | null;
  userTeams: SharedTeam[];
  flash: { success?: string; error?: string };
}

/** Seeded Faker instance; `offset` separates the sequence of each module. */
export function createFaker(seed: number = DEFAULT_MOCKUP_SEED, offset = 0): Faker {
  const faker = new Faker({ locale: [pt_BR, en] });
  faker.seed(seed + offset);
  faker.setDefaultRefDate(DEFAULT_REF_DATE);

  return faker;
}

/** Canonical clinics/teams of the Agenda Clara example. */
export function createSharedTeams(currentSlug = 'clinica-sorriso'): SharedTeam[] {
  const teams: Array<Omit<SharedTeam, 'isCurrent'>> = [
    {
      id: 1,
      name: 'Clínica Sorriso',
      slug: 'clinica-sorriso',
      isPersonal: false,
      role: 'owner',
      roleLabel: 'Proprietária',
    },
    {
      id: 2,
      name: 'Clínica Vida',
      slug: 'clinica-vida',
      isPersonal: false,
      role: 'admin',
      roleLabel: 'Administradora',
    },
    {
      id: 3,
      name: 'Consultório Ana Silva',
      slug: 'consultorio-ana-silva',
      isPersonal: true,
      role: 'owner',
      roleLabel: 'Proprietária',
    },
  ];

  const resolvedSlug = teams.some((team) => team.slug === currentSlug) ? currentSlug : 'clinica-sorriso';

  return teams.map((team) => ({
    ...team,
    isCurrent: team.slug === resolvedSlug,
  }));
}

/** Shared props of the mockup. */
export function createSharedProps(overrides: Partial<SharedProps> = {}, seed: number = DEFAULT_MOCKUP_SEED): SharedProps {
  void seed;
  const userTeams = createSharedTeams();
  const currentTeam = userTeams[0]!;

  return {
    name: 'Agenda Clara',
    auth: {
      user: {
        id: 1,
        name: 'Ana Silva',
        email: 'ana@agendaclara.com.br',
        email_verified_at: DEFAULT_REF_DATE,
        created_at: DEFAULT_REF_DATE,
        updated_at: DEFAULT_REF_DATE,
      },
    },
    sidebarOpen: true,
    currentTeam,
    userTeams,
    flash: {},
    ...overrides,
  };
}
