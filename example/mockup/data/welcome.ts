/**
 * Fake data of the route `/` (`welcome.index` in mockup/routes.json).
 * One function per route; it receives the variant chosen in the bar
 * and the route context.
 */
import { createFaker, DEFAULT_MOCKUP_SEED } from '../shared';

/** Variants declared for the route. */
export type DataVariant = 'default' | 'empty' | 'error';

/** Context of the request: route parameters, query string and seed. */
export interface RouteContext {
  params?: Record<string, string>;
  query?: Record<string, string>;
  seed?: number;
}

const CLINIC_HIGHLIGHTS = [
  'Clínica Sorriso — Odontologia Integrada',
  'Clínica Vida — Saúde e Bem-Estar',
  'Salão Bela Forma — Estética e Cabelo',
  'Consultório Ana Silva — Atendimento Particular',
  'Agenda online 24h com confirmação por WhatsApp',
  'Lembretes automáticos para reduzir faltas',
];

/** Props of the welcome page. */
export function index(variant: DataVariant = 'default', context: RouteContext = {}) {
  const faker = createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 100);

  if (variant === 'error') {
    return {
      title: 'Agenda Clara',
      items: [],
      error: 'Não foi possível carregar os destaques da Agenda Clara agora.',
    };
  }

  if (variant === 'empty') {
    return {
      title: 'Agenda Clara',
      items: [],
      error: null,
    };
  }

  const items = CLINIC_HIGHLIGHTS.map((name, index) => ({
    id: `destaque_${String(index + 1).padStart(2, '0')}`,
    name,
    city: faker.location.city(),
  }));

  return {
    title: 'Agenda Clara',
    items,
    error: null,
  };
}
