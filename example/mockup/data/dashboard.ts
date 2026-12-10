/**
 * Fake data of the Dashboard routes (`/dashboard` and `/:current_team/dashboard`),
 * showing the daily clinic overview of Agenda Clara (Clínica Sorriso and Clínica Vida).
 */
import { createFaker, createSharedTeams, DEFAULT_MOCKUP_SEED } from '../shared';

export type DataVariant = 'default' | 'empty' | 'error' | 'loading';

export interface RouteContext {
  params?: Record<string, string>;
  query?: Record<string, string>;
  seed?: number;
}

export type AppointmentStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

export interface DailyAppointment {
  id: number;
  time: string;
  patientName: string;
  service: string;
  professional: string;
  room: string;
  status: AppointmentStatus;
  price: string;
}

export interface DashboardMetrics {
  appointmentsToday: number;
  confirmedCount: number;
  pendingCount: number;
  occupancyRate: string;
  expectedRevenue: string;
}

export interface DashboardSummary {
  clinicName: string;
  dateLabel: string;
  metrics: DashboardMetrics;
  appointments: DailyAppointment[];
}

const CLINIC_SUMMARIES: Record<string, { clinicName: string; appointments: DailyAppointment[]; occupancyRate: string; expectedRevenue: string }> = {
  'clinica-sorriso': {
    clinicName: 'Clínica Sorriso',
    occupancyRate: '88%',
    expectedRevenue: 'R$ 2.840,00',
    appointments: [
      {
        id: 101,
        time: '08:30',
        patientName: 'Camila Ferreira',
        service: 'Avaliação odontológica',
        professional: 'Dra. Paula Nogueira',
        room: 'Consultório 1',
        status: 'completed',
        price: 'R$ 220,00',
      },
      {
        id: 102,
        time: '09:30',
        patientName: 'Lucas Mendonça',
        service: 'Limpeza e profilaxia',
        professional: 'Dra. Paula Nogueira',
        room: 'Consultório 1',
        status: 'confirmed',
        price: 'R$ 280,00',
      },
      {
        id: 103,
        time: '10:30',
        patientName: 'Renata Oliveira',
        service: 'Clareamento a laser',
        professional: 'Marina Costa',
        room: 'Consultório 2',
        status: 'confirmed',
        price: 'R$ 690,00',
      },
      {
        id: 104,
        time: '14:00',
        patientName: 'Eduardo Azevedo',
        service: 'Manutenção ortodôntica',
        professional: 'Dra. Paula Nogueira',
        room: 'Consultório 1',
        status: 'pending',
        price: 'R$ 350,00',
      },
      {
        id: 105,
        time: '15:30',
        patientName: 'Larissa Almeida',
        service: 'Restauração estética',
        professional: 'Carlos Mendes',
        room: 'Consultório 2',
        status: 'confirmed',
        price: 'R$ 480,00',
      },
      {
        id: 106,
        time: '17:00',
        patientName: 'Thiago Ribeiro',
        service: 'Retorno pós-procedimento',
        professional: 'Dra. Paula Nogueira',
        room: 'Consultório 1',
        status: 'pending',
        price: 'R$ 180,00',
      },
    ],
  },
  'clinica-vida': {
    clinicName: 'Clínica Vida',
    occupancyRate: '82%',
    expectedRevenue: 'R$ 2.190,00',
    appointments: [
      {
        id: 201,
        time: '09:00',
        patientName: 'Juliana Rocha',
        service: 'Consulta de rotina',
        professional: 'Dr. Ricardo Vasconcelos',
        room: 'Sala 3',
        status: 'completed',
        price: 'R$ 320,00',
      },
      {
        id: 202,
        time: '10:30',
        patientName: 'Patrícia Campos',
        service: 'Sessão de fisioterapia',
        professional: 'Marina Costa',
        room: 'Sala 2',
        status: 'confirmed',
        price: 'R$ 210,00',
      },
      {
        id: 203,
        time: '13:30',
        patientName: 'Felipe Nogueira',
        service: 'Avaliação nutricional',
        professional: 'Ana Silva',
        room: 'Sala 1',
        status: 'confirmed',
        price: 'R$ 290,00',
      },
      {
        id: 204,
        time: '15:00',
        patientName: 'Fernanda Ribeiro',
        service: 'Retorno de exames',
        professional: 'Dr. Ricardo Vasconcelos',
        room: 'Sala 3',
        status: 'pending',
        price: 'R$ 190,00',
      },
    ],
  },
};

/** `GET /dashboard` and `GET /:current_team/dashboard`. */
export function index(variant: DataVariant = 'default', context: RouteContext = {}) {
  createFaker(context.seed ?? DEFAULT_MOCKUP_SEED, 300);

  const requestedSlug = context.params?.current_team ?? 'clinica-sorriso';
  const userTeams = createSharedTeams(requestedSlug);
  const currentTeam = userTeams.find((team) => team.isCurrent) ?? userTeams[0]!;
  const clinic = CLINIC_SUMMARIES[currentTeam.slug] ?? CLINIC_SUMMARIES['clinica-sorriso']!;

  if (variant === 'error') {
    return {
      currentTeam,
      userTeams,
      pendingInvitations: [],
      summary: null,
      error: 'Não foi possível carregar o resumo do dia da clínica.',
    };
  }

  if (variant === 'loading') {
    return {
      currentTeam,
      userTeams,
      pendingInvitations: [],
      loading: true,
      error: null,
    };
  }

  if (variant === 'empty') {
    return {
      currentTeam,
      userTeams,
      pendingInvitations: [],
      summary: {
        clinicName: clinic.clinicName,
        dateLabel: 'Quinta-feira, 10 de dezembro',
        metrics: {
          appointmentsToday: 0,
          confirmedCount: 0,
          pendingCount: 0,
          occupancyRate: '0%',
          expectedRevenue: 'R$ 0,00',
        },
        appointments: [],
      } satisfies DashboardSummary,
      error: null,
    };
  }

  const confirmedCount = clinic.appointments.filter((item) => item.status === 'confirmed' || item.status === 'completed').length;
  const pendingCount = clinic.appointments.filter((item) => item.status === 'pending').length;

  return {
    currentTeam,
    userTeams,
    pendingInvitations: [],
    summary: {
      clinicName: clinic.clinicName,
      dateLabel: 'Quinta-feira, 10 de dezembro',
      metrics: {
        appointmentsToday: clinic.appointments.length,
        confirmedCount,
        pendingCount,
        occupancyRate: clinic.occupancyRate,
        expectedRevenue: clinic.expectedRevenue,
      },
      appointments: clinic.appointments,
    } satisfies DashboardSummary,
    error: null,
  };
}
