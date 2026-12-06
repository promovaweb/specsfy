/**
 * Props shared by every page of the mockup, created by `specsfy mockup init`
 * and completed with what `HandleInertiaRequests::share` sends in the real
 * application (`name`, `auth.user`, `sidebarOpen`, `currentTeam`,
 * `userTeams`), so `AppLayout` renders the same shell. Deterministic: a
 * seeded Faker instance and a fixed reference date.
 */
import { Faker, en } from '@faker-js/faker';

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
  const faker = new Faker({ locale: [en] });
  faker.seed(seed + offset);
  faker.setDefaultRefDate(DEFAULT_REF_DATE);

  return faker;
}

/** Shared props of the mockup. */
export function createSharedProps(overrides: Partial<SharedProps> = {}, seed: number = DEFAULT_MOCKUP_SEED): SharedProps {
  const faker = createFaker(seed, 10);
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const team: SharedTeam = {
    id: 1,
    name: `${firstName}'s Team`,
    slug: `${firstName.toLowerCase()}-team`,
    isPersonal: true,
    role: 'owner',
    roleLabel: 'Owner',
    isCurrent: true,
  };

  return {
    name: 'Laravel',
    auth: {
      user: {
        id: 1,
        name: `${firstName} ${lastName}`,
        email: faker.internet.email({ firstName, lastName, provider: 'example.com' }).toLowerCase(),
        email_verified_at: DEFAULT_REF_DATE,
        created_at: DEFAULT_REF_DATE,
        updated_at: DEFAULT_REF_DATE,
      },
    },
    sidebarOpen: true,
    currentTeam: team,
    userTeams: [team],
    flash: {},
    ...overrides,
  };
}
