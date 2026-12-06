/**
 * Sample project for the mock API: "Agenda Clara", a scheduling SaaS for
 * clinics and salons, built with Laravel, Inertia and React in the
 * `mockup-first` flow, currently in the `mockup` phase.
 *
 * Everything is deterministic for a given `now`: dates are computed back
 * from it, and the pseudo-random generator uses a fixed seed, so screens and
 * tests always see the same project.
 */
import type {
  AgentsFile,
  BacklogItem,
  ChangelogFile,
  Comment,
  Feedback,
  Finding,
  FindingRun,
  InboxCapture,
  MockupRoutes,
  ProjectFile,
  Review,
  RouteComparison,
  RouteContract,
  Shape,
  Role,
  ServerStatus,
  SpecGates,
  SpecState,
  Stage,
  StorybookComponent,
  TaskChecklistItem,
  TaskStatus,
  TimeEntry,
  TimeScope,
} from "../contract.ts";

/** Mulberry32 pseudo-random generator with a fixed seed. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HOUR = 3600_000;
const DAY = 24 * HOUR;

/** Mutable task record kept by the mock store. */
export interface MockTask {
  id: string;
  text: string;
  status: TaskStatus;
  flag: string | null;
  role: Role;
  updatedAt: string | null;
  items: TaskChecklistItem[];
  time: TimeEntry[];
}

/** Mutable review task (`R<n>`) linked to a comment or a suggestion. */
export interface MockReviewTask extends MockTask {
  source: { type: "comment"; id: string } | { type: "feedback"; id: string; route: string };
}

/** Mutable spec record kept by the mock store. */
export interface MockSpec {
  id: string;
  slug: string;
  title: string;
  state: SpecState;
  milestones: string[];
  gates: SpecGates;
  problem: string;
  result: string;
  stories: string[];
  scenarios: Array<{ id: string; title: string; given: string; when: string; then: string }>;
  rules: string[];
  interface: string[];
  tasks: MockTask[];
  reviewTasks: MockReviewTask[];
  stages: Record<Stage, TimeEntry[]>;
  reviews: Review[];
  history: Array<{ at: string; from: SpecState | null; to: SpecState; by: string; estimated?: boolean }>;
  release: string | null;
  mvp: string[];
  updatedAt: string;
}

/** Whole mock state. */
export interface MockState {
  now: number;
  project: ProjectFile;
  name: string;
  specs: MockSpec[];
  backlog: BacklogItem[];
  inbox: InboxCapture[];
  milestones: Array<{ id: string; title: string; due: string | null; specs: string[]; backlog: number }>;
  mvpItems: Array<{ id: string; title: string; spec: string | null }>;
  projectTime: Array<TimeEntry & { scope: TimeScope }>;
  agents: AgentsFile;
  agentsExists: boolean;
  feedback: Feedback[];
  comments: Comment[];
  storybook: StorybookComponent[];
  servers: ServerStatus[];
  changelog: ChangelogFile;
  routes: MockupRoutes;
  /** Hermes agents installed in the sample project and their findings (spec 0042). */
  hermes: { project: string; frameworkVersion: string; hermesVersion: string | null; installed: Record<string, string> };
  findings: { runs: FindingRun[]; items: Finding[] };
  /** `true` simulates a v1 project: `GET /migration` then reports what migrate v2 would write (spec 0043). */
  v1: boolean;
  /** `true` simulates a native v2 project with an MCP file to complete: `needed` without `v1`. */
  migrationPending?: boolean;
  /** Server contract of each mockup route (spec 0035). */
  contracts: RouteContract[];
  /** Props the sample application returns per route; `null` for a route behind a login. */
  appProps: Record<string, Shape | null>;
  /** Last comparison of each route (`.specsfy/compare.json`). */
  compare: Record<string, RouteComparison>;
  /** Extra editable files (path → content), besides each spec.md. */
  files: Record<string, { content: string; modifiedAt: string }>;
  counter: number;
}

const AGENT_MODELS: Record<string, string | null> = {
  "claude-code": "claude-opus-5-5",
  codex: "gpt-6-astra",
  "antigravity-cli": "gemini-4-neon-high",
  opencode: "glm-5",
  human: null,
};

const ITEMS = (status: TaskStatus, visual: string): TaskChecklistItem[] => {
  const labels = ["PREP: Confirmar fixture, IDs e baseline.", "EXECUTE: Implementar o comportamento descrito.", "VERIFY: Observar RED e GREEN.", `VISUAL: ${visual}`, "EVIDENCE: Registrar comando e resultado.", "IMPROVE: Revisar nomes e duplicações."];
  const done = status === "done" ? labels.length : status === "in_progress" ? 3 : status === "error" ? 2 : 0;
  return labels.map((text, index) => ({ text, checked: index < done }));
};

interface TaskSeed {
  text: string;
  status: TaskStatus;
  role: Role;
  flag?: string;
  /** Sessions: [days ago, start hour (local-ish UTC), duration hours, agent]. */
  sessions?: Array<[number, number, number, string]>;
  /** Running entry started N minutes ago. */
  runningMinutes?: number;
  runningAgent?: string;
  /** Open entry without end, started N hours ago (a gap). */
  gapHoursAgo?: number;
  gapAgent?: string;
}

interface SpecSeed {
  id: string;
  slug: string;
  title: string;
  state: SpecState;
  milestones: string[];
  gates: SpecGates;
  problem: string;
  result: string;
  stories: string[];
  scenarios: MockSpec["scenarios"];
  rules: string[];
  interface: string[];
  tasks: TaskSeed[];
  release: string | null;
  mvp: string[];
  /** Days ago of each state reached, in order from draft. */
  history: number[];
  estimated?: boolean;
}

const P = "Passed" as const;
const W = "Pending" as const;

const SPEC_SEEDS: SpecSeed[] = [
  {
    id: "0001", slug: "0001-autenticacao-equipes", title: "Autenticação e equipes", state: "completed", milestones: ["M01"],
    gates: { definition: P, plan: P, delivery: P },
    problem: "Cada clínica precisa entrar com segurança e separar a agenda de cada profissional da equipe.",
    result: "Donos convidam profissionais, que entram por e-mail e senha e só veem a própria agenda.",
    stories: ["US-001 — Convidar profissional (P1)", "US-002 — Entrar com e-mail e senha (P1)"],
    scenarios: [{ id: "AC-001", title: "Convite aceito", given: "um convite válido enviado pela dona da clínica", when: "a profissional define a senha", then: "ela entra e vê só a própria agenda" }],
    rules: ["RN-01: Convite expira em 72 horas.", "RN-02: Uma conta pertence a uma clínica por vez."],
    interface: ["Tela de login", "Convite por e-mail", "Lista de equipe"],
    tasks: [
      { text: "[TEST] [TDD] [US-001] Materializar o convite expirado em tests/Feature/InviteTest.php", status: "done", role: "tests", sessions: [[19, 13, 1.2, "claude-code"]] },
      { text: "[CODE] [US-001] Implementar convites e equipes em app/Actions/Teams", status: "done", role: "code", sessions: [[19, 15, 2.5, "claude-code"], [18, 12, 1.5, "claude-code"]] },
      { text: "[UI] [US-002] Tela de login em resources/js/pages/Auth/Login.tsx", status: "done", role: "interface", sessions: [[18, 16, 1.4, "antigravity-cli"]] },
    ],
    release: "0.1.0", mvp: ["MVP-001"], history: [26, 25, 24, 22, 20, 18], estimated: true,
  },
  {
    id: "0002", slug: "0002-agenda-semanal", title: "Agenda semanal do profissional", state: "completed", milestones: ["M01"],
    gates: { definition: P, plan: P, delivery: P },
    problem: "A profissional não enxerga a semana inteira e marca horários sobrepostos.",
    result: "Uma grade semanal com os atendimentos, os intervalos e os bloqueios, sem sobreposição.",
    stories: ["US-003 — Ver a semana (P1)", "US-004 — Bloquear horário (P2)"],
    scenarios: [{ id: "AC-002", title: "Horário sobreposto recusado", given: "um atendimento das 10h às 11h", when: "alguém marca às 10h30", then: "o sistema recusa e sugere 11h" }],
    rules: ["RN-03: Atendimento não sobrepõe outro da mesma profissional.", "RN-04: Bloqueio vence atendimento novo."],
    interface: ["Grade semanal", "Gaveta de atendimento", "Bloqueio de horário"],
    tasks: [
      { text: "[TEST] [TDD] [US-003] Materializar a recusa de sobreposição em tests/Feature/ScheduleTest.php", status: "done", role: "tests", sessions: [[14, 13, 1.1, "claude-code"]] },
      { text: "[CODE] [US-003] Regra de sobreposição em app/Domain/Schedule", status: "done", role: "code", sessions: [[14, 15, 2.2, "claude-code"]] },
      { text: "[UI] [US-003] Grade semanal em resources/js/components/week-grid.tsx", status: "done", role: "interface", sessions: [[13, 12, 3.1, "antigravity-cli"], [12, 14, 1.3, "antigravity-cli"]] },
      { text: "[UI] [US-004] Gaveta de bloqueio em resources/js/components/block-drawer.tsx", status: "done", role: "interface", sessions: [[12, 17, 1.2, "claude-code"]] },
    ],
    release: "0.2.0", mvp: ["MVP-002"], history: [20, 18, 17, 15, 12, 10],
  },
  {
    id: "0003", slug: "0003-cadastro-clientes", title: "Cadastro de clientes", state: "review", milestones: ["M01"],
    gates: { definition: P, plan: P, delivery: W },
    problem: "Os dados dos clientes estão espalhados em planilhas e conversas de WhatsApp.",
    result: "Um cadastro com busca, filtro por situação e histórico de atendimentos de cada cliente.",
    stories: ["US-005 — Buscar cliente (P1)", "US-006 — Ver histórico (P2)"],
    scenarios: [
      { id: "AC-003", title: "Busca por telefone", given: "um cliente com telefone (11) 98888-0000", when: "a recepção digita 98888", then: "o cliente aparece no primeiro resultado" },
      { id: "AC-004", title: "Lista vazia", given: "uma clínica sem clientes", when: "a recepção abre a lista", then: "o estado vazio oferece importar uma planilha" },
    ],
    rules: ["RN-05: Telefone é único por clínica.", "RN-06: Cliente inativo some da agenda, mas mantém o histórico."],
    interface: ["Lista de clientes com busca", "Ficha do cliente", "Importação de planilha"],
    tasks: [
      { text: "[TEST] [TDD] [US-005] Materializar a busca por telefone em tests/Feature/CustomerSearchTest.php", status: "done", role: "tests", sessions: [[6, 13, 0.9, "claude-code"]] },
      { text: "[UI] [US-005] Lista de clientes em resources/js/pages/Customers/Index.tsx", status: "done", role: "interface", sessions: [[5, 12, 2.4, "antigravity-cli"], [4, 13, 1.1, "antigravity-cli"]] },
      { text: "[UI] [US-006] Ficha do cliente em resources/js/pages/Customers/Show.tsx", status: "done", role: "interface", sessions: [[4, 15, 1.8, "claude-code"]] },
      { text: "[DOC] [US-005] Guia de importação em docs/clientes.md", status: "done", role: "documentation", sessions: [[3, 11, 0.8, "codex"]], gapHoursAgo: 52, gapAgent: "codex" },
    ],
    release: null, mvp: ["MVP-003"], history: [12, 10, 9, 7, 2],
  },
  {
    id: "0004", slug: "0004-agendamento-online", title: "Agendamento online pelo cliente", state: "in-progress", milestones: ["M01", "M02"],
    gates: { definition: P, plan: P, delivery: W },
    problem: "Metade das ligações da recepção é para marcar horário, inclusive fora do expediente.",
    result: "O cliente escolhe serviço, profissional e horário numa página pública e recebe a confirmação.",
    stories: ["US-007 — Escolher horário livre (P1)", "US-008 — Cancelar pelo link (P1)"],
    scenarios: [
      { id: "AC-005", title: "Horário livre", given: "a agenda com 14h livre", when: "o cliente escolhe 14h", then: "o horário fica reservado por 10 minutos até a confirmação" },
      { id: "AC-006", title: "Cancelamento no prazo", given: "um agendamento para amanhã às 9h", when: "o cliente cancela hoje às 8h", then: "o cancelamento é aceito sem custo" },
    ],
    rules: ["RN-07: No plano básico, o cliente pode cancelar até 24 horas antes, sem custo.", "RN-08: Reserva provisória expira em 10 minutos."],
    interface: ["Página pública da clínica", "Seletor de horário", "Confirmação", "Cancelamento pelo link"],
    tasks: [
      { text: "[UI] [US-007] Página pública em resources/js/pages/Booking/Show.tsx", status: "done", role: "interface", sessions: [[3, 14, 2.1, "antigravity-cli"], [2, 12, 1.6, "antigravity-cli"]] },
      { text: "[UI] [US-007] Seletor de horário em resources/js/components/slot-picker.tsx", status: "in_progress", role: "interface", flag: "Ajustando o seletor para 344 px (dobrável fechado)", sessions: [[1, 13, 1.9, "claude-code"]], runningMinutes: 47, runningAgent: "claude-code" },
      { text: "[UI] [US-008] Cancelamento pelo link em resources/js/pages/Booking/Cancel.tsx", status: "open", role: "interface" },
      { text: "[STORY] [US-007] Stories do SlotPicker em resources/js/components/slot-picker.stories.tsx", status: "open", role: "interface", flag: "Aguardando a variação Carregando do SlotPicker" },
      { text: "[DATA] [US-007] Dados falsos em mockup/data/booking.show.ts", status: "done", role: "code", sessions: [[2, 16, 0.7, "codex"]] },
    ],
    release: null, mvp: ["MVP-004", "MVP-005"], history: [9, 8, 7, 5, 3],
  },
  {
    id: "0005", slug: "0005-lembretes-whatsapp", title: "Lembretes por WhatsApp e e-mail", state: "in-progress", milestones: ["M02"],
    gates: { definition: P, plan: P, delivery: W },
    problem: "Faltas sem aviso custam cerca de 15% da agenda das clínicas pequenas.",
    result: "Lembretes automáticos 24 horas e 2 horas antes, com confirmação por um toque.",
    stories: ["US-009 — Receber lembrete (P1)", "US-010 — Confirmar presença (P1)"],
    scenarios: [{ id: "AC-007", title: "Lembrete de véspera", given: "um atendimento amanhã às 15h", when: "o relógio passa das 15h de hoje", then: "o cliente recebe o lembrete com o botão Confirmar" }],
    rules: ["RN-09: Cliente que respondeu PARAR não recebe lembrete.", "RN-10: Lembrete fora das 8h às 21h espera a próxima janela."],
    interface: ["Configuração de lembretes", "Prévia da mensagem", "Painel de confirmações"],
    tasks: [
      { text: "[UI] [US-009] Configuração de lembretes em resources/js/pages/Settings/Reminders.tsx", status: "done", role: "interface", sessions: [[2, 9, 1.5, "antigravity-cli"]] },
      { text: "[UI] [US-009] Prévia da mensagem em resources/js/components/message-preview.tsx", status: "error", role: "interface", flag: "Story Error falha: o mock do WhatsApp não carrega o avatar", sessions: [[1, 10, 1.2, "codex"]], gapHoursAgo: 20, gapAgent: "codex" },
      { text: "[UI] [US-010] Painel de confirmações em resources/js/pages/Reminders/Index.tsx", status: "open", role: "interface" },
      { text: "[DOC] [US-009] Texto padrão dos lembretes em docs/lembretes.md", status: "in_progress", role: "documentation", flag: "Revisando o tom com a persona Recepção", sessions: [], runningMinutes: 18, runningAgent: "codex" },
    ],
    release: null, mvp: ["MVP-006"], history: [8, 6, 5, 2],
  },
  {
    id: "0006", slug: "0006-planos-cobranca", title: "Planos e cobrança", state: "planned", milestones: ["M03"],
    gates: { definition: P, plan: P, delivery: W },
    problem: "A cobrança é manual, por Pix, e atrasa a liberação das contas novas.",
    result: "Planos Básico, Clínica e Rede com teste grátis de 14 dias e cobrança recorrente.",
    stories: ["US-011 — Escolher plano (P1)", "US-012 — Trocar de plano (P2)"],
    scenarios: [{ id: "AC-008", title: "Fim do teste", given: "uma conta no 14º dia de teste", when: "o dia vira", then: "a conta pede o cartão e mantém a agenda em modo leitura" }],
    rules: ["RN-11: Teste grátis só uma vez por CNPJ."],
    interface: ["Tabela de planos", "Checkout", "Fatura"],
    tasks: [
      { text: "[UI] [US-011] Tabela de planos em resources/js/pages/Billing/Plans.tsx", status: "open", role: "interface" },
      { text: "[UI] [US-011] Checkout em resources/js/pages/Billing/Checkout.tsx", status: "open", role: "interface" },
      { text: "[UI] [US-012] Troca de plano em resources/js/components/plan-switch.tsx", status: "open", role: "interface" },
    ],
    release: null, mvp: ["MVP-008"], history: [7, 4, 1],
  },
  {
    id: "0007", slug: "0007-relatorios-ocupacao", title: "Relatórios de ocupação", state: "defined", milestones: ["M03"],
    gates: { definition: P, plan: W, delivery: W },
    problem: "Os donos não sabem quais horários e profissionais ficam ociosos.",
    result: "Mapa de ocupação por dia e hora, faltas por profissional e receita prevista do mês.",
    stories: ["US-013 — Ver ocupação (P1)"],
    scenarios: [{ id: "AC-009", title: "Ocupação semanal", given: "uma semana com 40 de 50 horários ocupados", when: "a dona abre o relatório", then: "a ocupação mostra 80%" }],
    rules: ["RN-12: Bloqueios não contam como horário disponível."],
    interface: ["Mapa de ocupação", "Ranking de faltas"],
    tasks: [],
    release: null, mvp: ["MVP-009"], history: [5, 2],
  },
  {
    id: "0008", slug: "0008-lista-espera", title: "Lista de espera", state: "draft", milestones: ["M02"],
    gates: { definition: W, plan: W, delivery: W },
    problem: "Quando um horário vaga, ninguém fica sabendo a tempo.",
    result: "Clientes entram na lista de espera e recebem o horário vago por ordem de chegada.",
    stories: ["US-014 — Entrar na lista (P2)"],
    scenarios: [],
    rules: [],
    interface: ["Botão Entrar na lista", "Fila da profissional"],
    tasks: [],
    release: null, mvp: ["MVP-007"], history: [1],
  },
];

/** Builds the mock state for a given clock (milliseconds). */
export function createState(now: number = Date.now()): MockState {
  const random = seeded(20261206);
  const iso = (ms: number) => new Date(ms).toISOString();
  const dayStart = (daysAgo: number) => {
    const date = new Date(now - daysAgo * DAY);
    date.setUTCHours(0, 0, 0, 0);
    return date.getTime();
  };
  let entryCounter = 0;
  const entryId = (start: number) => {
    entryCounter += 1;
    const date = new Date(start).toISOString().replace(/[-:]/g, "").slice(0, 15).replace("T", "-");
    return `t-${date}-${entryCounter.toString(36).padStart(2, "a")}`;
  };
  const entry = (start: number, end: number | null, agent: string, role: Role | null, source: TimeEntry["source"] = "recorded", note: string | null = null): TimeEntry => ({
    id: entryId(start),
    start: iso(start),
    end: end === null ? null : iso(end),
    agent,
    model: AGENT_MODELS[agent] ?? null,
    role,
    source,
    note,
  });

  const specs: MockSpec[] = SPEC_SEEDS.map((seed) => {
    const tasks: MockTask[] = seed.tasks.map((task, index) => {
      const time: TimeEntry[] = [];
      for (const [daysAgo, hour, hours, agent] of task.sessions ?? []) {
        const start = dayStart(daysAgo) + hour * HOUR + Math.round(random() * 40) * 60_000;
        time.push(entry(start, start + hours * HOUR, agent, task.role));
      }
      if (task.gapHoursAgo) time.push(entry(now - task.gapHoursAgo * HOUR, null, task.gapAgent ?? "codex", task.role));
      if (task.runningMinutes) time.push(entry(now - task.runningMinutes * 60_000, null, task.runningAgent ?? "claude-code", task.role));
      const last = time.at(-1);
      return {
        id: `T${String(index + 1).padStart(3, "0")}`,
        text: task.text,
        status: task.status,
        flag: task.flag ?? null,
        role: task.role,
        updatedAt: last ? (last.end ?? last.start) : null,
        items: ITEMS(task.status, task.role === "interface" ? "Conferir bordas, espaçamentos e tipografia em 390, 820 e 1366." : "Não aplicável: tarefa sem interface."),
        time,
      };
    });
    const firstDay = seed.history[0] ?? 1;
    const stages: Record<Stage, TimeEntry[]> = {
      specify: [entry(dayStart(firstDay) + 10 * HOUR, dayStart(firstDay) + 11.4 * HOUR, "claude-code", "specification")],
      validate: seed.gates.definition === "Passed" ? [entry(dayStart(Math.max(firstDay - 1, 0)) + 9 * HOUR, dayStart(Math.max(firstDay - 1, 0)) + 9.6 * HOUR, "codex", "review")] : [],
      tasks: seed.gates.plan === "Passed" ? [entry(dayStart(Math.max(firstDay - 2, 0)) + 11 * HOUR, dayStart(Math.max(firstDay - 2, 0)) + 11.8 * HOUR, "claude-code", "specification")] : [],
    };
    const states: SpecState[] = ["draft", "defined", "planned", "in-progress", "review", "completed"];
    const history = seed.history.map((daysAgo, index) => ({
      at: iso(dayStart(daysAgo) + 17 * HOUR),
      from: index === 0 ? null : states[index - 1]!,
      to: states[index]!,
      by: index % 2 ? "codex" : "claude-code",
      ...(seed.estimated ? { estimated: true } : {}),
    }));
    const reviews: Review[] = [];
    if (seed.gates.definition === "Passed") reviews.push({ at: iso(dayStart(firstDay - 1) + 9.6 * HOUR), by: "codex", kind: "spec", result: "approved", summary: "Cenários cobrem os fluxos principais e os erros.", task: null });
    if (seed.id === "0003") reviews.push({ at: iso(dayStart(3) + 18 * HOUR), by: "codex", kind: "interface", result: "changes", summary: "Faltou o estado vazio com a importação de planilha.", task: "T002" }, { at: iso(dayStart(2) + 11 * HOUR), by: "codex", kind: "interface", result: "approved", summary: "Estado vazio entregue; contraste conferido no tema escuro.", task: "T002" });
    if (seed.id === "0004") reviews.push({ at: iso(dayStart(1) + 16 * HOUR), by: "codex", kind: "mockup", result: "changes", summary: "O seletor de horário quebra a linha em 344 px.", task: "T002" });
    if (seed.id === "0002") reviews.push({ at: iso(dayStart(11) + 15 * HOUR), by: "claude-code", kind: "code", result: "approved", summary: "Regra de sobreposição coberta por teste e sem consulta N+1.", task: "T002" });
    const updated = Math.max(...tasks.map((task) => (task.updatedAt ? Date.parse(task.updatedAt) : 0)), Date.parse(history.at(-1)!.at));
    return {
      id: seed.id, slug: seed.slug, title: seed.title, state: seed.state, milestones: seed.milestones, gates: seed.gates,
      problem: seed.problem, result: seed.result, stories: seed.stories, scenarios: seed.scenarios, rules: seed.rules, interface: seed.interface,
      tasks, reviewTasks: [], stages, reviews, history, release: seed.release, mvp: seed.mvp, updatedAt: iso(updated),
    };
  });

  const project: ProjectFile = {
    schema: "specsfy.project/1",
    name: "Agenda Clara",
    flow: "mockup-first",
    phase: "mockup",
    origin: "new",
    stack: { backend: "laravel-php", frontend: "inertia-react", styling: "tailwind", kits: ["shadcn", "reui", "kokonut-ui"] },
    mvp: { mode: "interview", file: "MVP.md", completedAt: iso(dayStart(27) + 15 * HOUR) },
    mockup: { approvedAt: null, approvedBy: null, note: null },
    history: [
      { at: iso(dayStart(27) + 15 * HOUR), from: "mvp", to: "specification", by: "claude-code", forced: false, reason: null },
      { at: iso(dayStart(8) + 10 * HOUR), from: "specification", to: "mockup", by: "luiz", forced: false, reason: null },
    ],
  };

  const feedback: Feedback[] = [
    {
      id: "f-" + stamp(now - 5 * HOUR) + "-k3", createdAt: iso(now - 5 * HOUR), source: "mockup", route: "/customers", variant: "default",
      viewport: { name: "phone", width: 390, height: 844 }, kind: "spacing", text: "Os cartões estão colados na borda no celular.",
      target: { component: "CustomerCard", file: "resources/js/components/customer-card.tsx", selector: "main > ul > li:nth-child(1)", rect: { x: 0, y: 212, width: 390, height: 96 } },
      status: "open", spec: "0003", task: null, resolution: null,
    },
    {
      id: "f-" + stamp(now - 26 * HOUR) + "-p2", createdAt: iso(now - 26 * HOUR), source: "mockup", route: "/booking/clinica-sorriso", variant: "default",
      viewport: { name: "foldable-closed", width: 344, height: 882 }, kind: "layout", text: "Os horários quebram em três colunas tortas no dobrável fechado; use duas.",
      target: { component: "SlotPicker", file: "resources/js/components/slot-picker.tsx", selector: "section.slots > div", rect: { x: 8, y: 420, width: 328, height: 210 } },
      status: "planned", spec: "0004", task: "T002", resolution: null,
    },
    {
      id: "f-" + stamp(now - 50 * HOUR) + "-a7", createdAt: iso(now - 50 * HOUR), source: "mockup", route: "/booking/clinica-sorriso", variant: "default",
      viewport: { name: "notebook", width: 1366, height: 768 }, kind: "color", text: "O botão Confirmar some no tema escuro: contraste baixo.",
      target: { component: "Button", file: "resources/js/components/ui/button.tsx", selector: "form > button[type=submit]", rect: { x: 820, y: 612, width: 180, height: 44 } },
      status: "applied", spec: "0004", task: "T001", resolution: "T001: botão usa o token primary-foreground",
    },
    {
      id: "f-" + stamp(now - 30 * HOUR) + "-m1", createdAt: iso(now - 30 * HOUR), source: "mockup", route: "/settings/reminders", variant: "empty",
      viewport: { name: "tablet", width: 820, height: 1180 }, kind: "text", text: "\"Nenhum lembrete\" deveria explicar como criar o primeiro.",
      target: { component: "EmptyState", file: "resources/js/components/empty-state.tsx", selector: "main .empty", rect: { x: 120, y: 300, width: 580, height: 180 } },
      status: "open", spec: "0005", task: null, resolution: null,
    },
    {
      id: "f-" + stamp(now - 70 * HOUR) + "-z9", createdAt: iso(now - 70 * HOUR), source: "mockup", route: "/schedule", variant: "many",
      viewport: { name: "full-hd", width: 1920, height: 1080 }, kind: "typography", text: "Nome do cliente na grade poderia ser semibold.",
      target: { component: "WeekGrid", file: "resources/js/components/week-grid.tsx", selector: ".grid .event > strong", rect: { x: 400, y: 260, width: 160, height: 18 } },
      status: "dismissed", spec: "0002", task: null, resolution: "Mantido regular: o peso maior pesa demais com 40 eventos na semana.",
    },
  ];

  const comments: Comment[] = [
    {
      id: "c-" + stamp(now - 3 * HOUR) + "-p9", createdAt: iso(now - 3 * HOUR), author: "luiz",
      anchor: { type: "selection", heading: "5. Regras de negócio", task: null, quote: "o cliente pode cancelar até 24 horas antes", prefix: "No plano básico, ", suffix: ", sem custo." },
      text: "No plano básico o prazo é de 48 horas.", status: "planned", detached: false,
      replies: [{ at: iso(now - 2.5 * HOUR), author: "claude-code", text: "Vou ajustar a RN-07 e o cenário AC-006 para 48 horas e reabrir o gate de definição." }],
      resolution: null, spec: "0004", file: null, reviewTask: null,
    },
    {
      id: "c-" + stamp(now - 7 * HOUR) + "-q2", createdAt: iso(now - 7 * HOUR), author: "luiz",
      anchor: { type: "task", heading: "14. Tarefas", task: "T003", quote: null, prefix: null, suffix: null },
      text: "O cancelamento precisa pedir o motivo, com opções curtas.", status: "open", detached: false, replies: [],
      resolution: null, spec: "0004", file: null, reviewTask: null,
    },
    {
      id: "c-" + stamp(now - 40 * HOUR) + "-r4", createdAt: iso(now - 40 * HOUR), author: "luiz",
      anchor: { type: "section", heading: "4. Cenários BDD de aceite", task: null, quote: null, prefix: null, suffix: null },
      text: "Falta o cenário de horário que acabou de ser ocupado por outra pessoa.", status: "applied", detached: false,
      replies: [{ at: iso(now - 38 * HOUR), author: "claude-code", text: "Acrescentei a regra RN-08 da reserva provisória de 10 minutos." }],
      resolution: "RN-08 e AC-005 cobrem a corrida pelo mesmo horário.", spec: "0004", file: null, reviewTask: null,
    },
    {
      id: "c-" + stamp(now - 60 * HOUR) + "-s1", createdAt: iso(now - 60 * HOUR), author: "luiz",
      anchor: { type: "selection", heading: "2. Escopo e atores", task: null, quote: "importação de planilha do Excel", prefix: "Inclui a ", suffix: "." },
      text: "Aceitar também CSV exportado do Google Agenda.", status: "open", detached: true, replies: [],
      resolution: null, spec: "0003", file: null, reviewTask: null,
    },
    {
      id: "c-" + stamp(now - 20 * HOUR) + "-t5", createdAt: iso(now - 20 * HOUR), author: "luiz",
      anchor: { type: "document", heading: null, task: null, quote: null, prefix: null, suffix: null },
      text: "Os lembretes precisam respeitar o fuso da clínica, não o do servidor.", status: "dismissed", detached: false,
      replies: [{ at: iso(now - 19 * HOUR), author: "codex", text: "Já está na RN-10: a janela usa o fuso cadastrado da clínica." }],
      resolution: "Coberto pela RN-10.", spec: "0005", file: null, reviewTask: null,
    },
    {
      id: "c-" + stamp(now - 9 * HOUR) + "-u7", createdAt: iso(now - 9 * HOUR), author: "luiz",
      anchor: { type: "selection", heading: "Funcionalidades", task: null, quote: "lista de espera", prefix: "MVP-007: ", suffix: "" },
      text: "Lista de espera pode ficar para depois do 1.0.", status: "open", detached: false, replies: [],
      resolution: null, spec: null, file: "MVP.md", reviewTask: null,
    },
  ];

  // Review tasks: every spec comment and every interface suggestion becomes R<n>.
  const reviewStatus = (status: Comment["status"]): TaskStatus => (status === "open" ? "open" : status === "planned" ? "in_progress" : "done");
  for (const spec of specs) {
    let n = 0;
    const sources: Array<{ at: string; make: (id: string) => MockReviewTask }> = [];
    for (const comment of comments.filter((item) => item.spec === spec.id)) {
      sources.push({
        at: comment.createdAt,
        make: (id) => {
          comment.reviewTask = id;
          const running = comment.status === "planned";
          return {
            id, text: `[comentário ${comment.id}] ${comment.text}`, status: reviewStatus(comment.status),
            flag: comment.detached ? "Trecho ancorado mudou: conferir a citação original" : running ? "Ajustando a regra e o cenário na spec" : null,
            role: "specification", updatedAt: comment.replies.at(-1)?.at ?? comment.createdAt, items: [],
            time: running ? [entry(now - 2.4 * HOUR, null, "claude-code", "specification")] : comment.status === "applied" ? [entry(Date.parse(comment.createdAt) + HOUR, Date.parse(comment.createdAt) + 1.6 * HOUR, "claude-code", "specification")] : [],
            source: { type: "comment", id: comment.id },
          };
        },
      });
    }
    for (const item of feedback.filter((entry) => entry.spec === spec.id)) {
      sources.push({
        at: item.createdAt,
        make: (id) => ({
          id, text: `[sugestão ${item.id}] ${item.route} · ${item.text}`, status: reviewStatus(item.status),
          flag: item.status === "planned" ? `Tarefa ${item.task} resolve` : null, role: "interface", updatedAt: item.createdAt, items: [],
          time: item.status === "applied" ? [entry(Date.parse(item.createdAt) + 2 * HOUR, Date.parse(item.createdAt) + 2.5 * HOUR, "antigravity-cli", "interface")] : [],
          source: { type: "feedback", id: item.id, route: item.route },
        }),
      });
    }
    sources.sort((a, b) => a.at.localeCompare(b.at));
    spec.reviewTasks = sources.map((source) => {
      n += 1;
      return source.make(`R${String(n).padStart(3, "0")}`);
    });
  }

  const projectTime: MockState["projectTime"] = [
    { ...entry(dayStart(28) + 13 * HOUR, dayStart(28) + 15.5 * HOUR, "claude-code", "orchestrator", "recorded", "Entrevista do MVP"), scope: "mvp" },
    { ...entry(dayStart(27) + 10 * HOUR, dayStart(27) + 11 * HOUR, "claude-code", "orchestrator", "manual", "Setup do projeto"), scope: "setup" },
    { ...entry(dayStart(6) + 15 * HOUR, dayStart(6) + 16.3 * HOUR, "human", null, "manual", "Revisão do mockup com a sócia"), scope: "mockup" },
    { ...entry(dayStart(0) + 9 * HOUR, dayStart(0) + 9.7 * HOUR, "human", null, "manual", "Rodada de sugestões no celular"), scope: "mockup" },
  ];

  const storybook: StorybookComponent[] = [
    sb("customer-card", "CustomerCard", ["Default", "Empty", "Loading", "Error"], "approved", "0003", now - 2 * DAY),
    sb("week-grid", "WeekGrid", ["Default", "Empty", "Loading", "Error", "ManyEvents"], "approved", "0002", now - 10 * DAY),
    sb("slot-picker", "SlotPicker", ["Default", "Empty", "Error"], "pending", "0004", null),
    sb("message-preview", "MessagePreview", ["Default", "Loading", "Error"], "stale", "0005", now - 3 * DAY),
    sb("block-drawer", "BlockDrawer", ["Default", "Empty", "Loading", "Error"], "approved", "0002", now - 11 * DAY),
    sb("plan-switch", "PlanSwitch", [], "missing-story", "0006", null),
    sb("empty-state", "EmptyState", ["Default"], "pending", null, null),
    sb("schedule-summary", "ScheduleSummary", ["Default", "Empty", "Loading", "Error"], "revoked", "0004", null),
    { ...sb("ui/button", "Button", ["Default"], "approved", null, now - 15 * DAY), missing: [] },
  ];

  const servers: ServerStatus[] = [
    { name: "panel", preferredPort: 4310, port: 4310, pid: 48211, state: "running", startedAt: iso(now - 3.2 * HOUR), urls: ["http://localhost:4310", "http://192.168.0.42:4310", "http://estudio.tail3c9f.ts.net:4310"], command: "specsfy serve", managed: true, message: null },
    { name: "mockup", preferredPort: 4311, port: 4313, pid: 48230, state: "running", startedAt: iso(now - 3.2 * HOUR), urls: ["/__mock/mockup", "http://192.168.0.42:4313"], command: "vite (.specsfy/run/mockup)", managed: true, message: "Porta 4311 ocupada por outro processo: usando 4313." },
    { name: "storybook", preferredPort: 4312, port: 4312, pid: 48244, state: "running", startedAt: iso(now - 3.1 * HOUR), urls: ["/__mock/storybook", "http://192.168.0.42:4312"], command: "npx storybook dev -p 4312 --no-open --ci", managed: true, message: null },
    { name: "app", preferredPort: 8000, port: null, pid: null, state: "stopped", startedAt: null, urls: ["/__mock/app"], command: "php artisan serve --port 8000", managed: true, message: "A aplicação entra na fase backend." },
  ];

  const milestones: MockState["milestones"] = [
    { id: "M01", title: "Agenda funcionando", due: null, specs: ["0001", "0002", "0003", "0004"], backlog: 0 },
    { id: "M02", title: "Cliente agenda sozinho", due: "2027-02-15", specs: ["0004", "0005", "0008"], backlog: 1 },
    { id: "M03", title: "Cobrança e relatórios", due: null, specs: ["0006", "0007"], backlog: 2 },
  ];

  const mvpItems: MockState["mvpItems"] = [
    { id: "MVP-001", title: "Equipe com login", spec: "0001" },
    { id: "MVP-002", title: "Agenda semanal", spec: "0002" },
    { id: "MVP-003", title: "Cadastro de clientes", spec: "0003" },
    { id: "MVP-004", title: "Agendamento online", spec: "0004" },
    { id: "MVP-005", title: "Cancelamento pelo link", spec: "0004" },
    { id: "MVP-006", title: "Lembretes automáticos", spec: "0005" },
    { id: "MVP-007", title: "Lista de espera", spec: "0008" },
    { id: "MVP-008", title: "Planos e cobrança", spec: "0006" },
    { id: "MVP-009", title: "Relatório de ocupação", spec: "0007" },
    { id: "MVP-010", title: "Avaliação depois do atendimento", spec: null },
  ];

  const backlog: BacklogItem[] = [
    { identifier: "0009", slug: "0009-avaliacao-pos-atendimento", title: "Avaliação depois do atendimento", status: "Refining", path: "specs/backlog/0009-avaliacao-pos-atendimento.md", milestone: "M02", content: "# Avaliação depois do atendimento\n\n| Campo | Valor |\n| --- | --- |\n| Status | Refining |\n| MVP | MVP-010 |\n\nDuas horas depois do atendimento o cliente recebe um pedido de nota de 1 a 5 e um campo livre.\n\n## Dúvidas\n\n- A nota aparece para a profissional ou só para a dona?\n- Nota baixa abre um alerta?" },
    { identifier: "0010", slug: "0010-multiplas-unidades", title: "Rede com várias unidades", status: "Proposed", path: "specs/backlog/0010-multiplas-unidades.md", milestone: "M03", content: "# Rede com várias unidades\n\n| Campo | Valor |\n| --- | --- |\n| Status | Proposed |\n\nO plano Rede junta várias clínicas sob uma conta, com relatório consolidado." },
    { identifier: "0011", slug: "0011-pagamento-antecipado", title: "Pagamento antecipado do sinal", status: "Proposed", path: "specs/backlog/0011-pagamento-antecipado.md", milestone: "M03", content: "# Pagamento antecipado do sinal\n\n| Campo | Valor |\n| --- | --- |\n| Status | Proposed |\n\nServiços longos cobram 30% no agendamento, por Pix." },
  ];

  const inbox: InboxCapture[] = [
    { name: "2026-12-06-091200-confirmacao-por-audio.md", path: "specs/inbox/2026-12-06-091200-confirmacao-por-audio.md", status: "Capturada", processed: false, capturedAt: iso(now - 4 * HOUR), content: "Clientes idosos pediram para confirmar por áudio no WhatsApp em vez de tocar no botão." },
    { name: "2026-12-05-174500-feriados.md", path: "specs/inbox/2026-12-05-174500-feriados.md", status: "Capturada", processed: false, capturedAt: iso(now - 20 * HOUR), content: "A agenda deveria bloquear os feriados municipais sozinha, por cidade da clínica." },
    { name: "2026-11-30-110000-importar-planilha.md", path: "specs/inbox/processed/2026-11-30-110000-importar-planilha.md", status: "Processada", processed: true, capturedAt: iso(now - 6 * DAY), content: "Importar a planilha de clientes que a recepção usa hoje. Coberta pela spec 0003." },
  ];

  const agents: AgentsFile = {
    schema: "specsfy.agents/1",
    roles: {
      orchestrator: { agent: "claude-code", model: "claude-fable-5-2", effort: "medium" },
      specification: { agent: "claude-code", model: "claude-opus-5-5", effort: "medium" },
      code: { agent: "claude-code", model: "claude-opus-5-5", effort: "medium" },
      interface: { agent: "antigravity-cli", model: "gemini-4-neon-high", effort: "high" },
      documentation: { agent: "codex", model: "gpt-6-sol", effort: "medium" },
      tests: { agent: "claude-code", model: "claude-opus-5-5", effort: "medium" },
      review: { agent: "codex", model: "gpt-6-astra", effort: "high" },
    },
    overrides: [
      { spec: "0004", task: "T002", role: "interface", agent: "claude-code", model: "claude-fable-5-2" },
      { spec: "0005", task: null, role: "documentation", agent: "codex", model: "gpt-6-astra" },
    ],
  };

  const changelog: ChangelogFile = {
    schema: "specsfy.changelog/1",
    versionFile: "composer.json",
    releases: [
      {
        version: null, status: "unreleased", date: null, target: null, summary: null, milestones: ["M01"],
        items: [
          { id: "i-0003-01", type: "added", text: "Cadastro de clientes com busca por nome ou telefone e filtro por situação.", spec: "0003", milestone: "M01", mvp: ["MVP-003"], at: iso(dayStart(2) + 16 * HOUR) },
          { id: "i-0003-02", type: "added", text: "Ficha do cliente com o histórico de atendimentos.", spec: "0003", milestone: "M01", mvp: ["MVP-003"], at: iso(dayStart(2) + 16 * HOUR) },
          { id: "i-0003-03", type: "changed", text: "Lista vazia agora oferece importar a planilha que a recepção já usa.", spec: "0003", milestone: "M01", mvp: ["MVP-003"], at: iso(dayStart(2) + 16 * HOUR) },
        ],
      },
      { version: "0.3.0", status: "planned", date: null, target: null, summary: "Agenda funcionando de ponta a ponta.", milestones: ["M01"], items: [] },
      { version: "1.0.0", status: "planned", date: null, target: "2027-02-15", summary: "O cliente agenda, cancela e recebe lembretes sozinho.", milestones: ["M02"], items: [] },
      {
        version: "0.2.0", status: "released", date: dateOnly(dayStart(10)), target: null, tag: "v0.2.0", summary: "Agenda semanal com bloqueios.", milestones: [],
        items: [
          { id: "i-0002-01", type: "added", text: "Grade semanal da profissional com atendimentos, intervalos e bloqueios.", spec: "0002", milestone: "M01", mvp: ["MVP-002"], at: iso(dayStart(10) + 12 * HOUR) },
          { id: "i-0002-02", type: "added", text: "Bloqueio de horário pela gaveta lateral.", spec: "0002", milestone: "M01", mvp: ["MVP-002"], at: iso(dayStart(10) + 12 * HOUR) },
          { id: "i-0002-03", type: "fixed", text: "Atendimento sobreposto agora é recusado com a sugestão do próximo horário livre.", spec: "0002", milestone: "M01", mvp: ["MVP-002"], at: iso(dayStart(10) + 12 * HOUR) },
        ],
      },
      {
        version: "0.1.0", status: "released", date: dateOnly(dayStart(18)), target: null, tag: "v0.1.0", summary: "Primeira versão navegável.", milestones: [],
        items: [
          { id: "i-0001-01", type: "added", text: "Login por e-mail e senha.", spec: "0001", milestone: "M01", mvp: ["MVP-001"], at: iso(dayStart(18) + 12 * HOUR) },
          { id: "i-0001-02", type: "added", text: "Convite de profissionais para a equipe da clínica.", spec: "0001", milestone: "M01", mvp: ["MVP-001"], at: iso(dayStart(18) + 12 * HOUR) },
          { id: "i-0001-03", type: "security", text: "Convites expiram em 72 horas.", spec: "0001", milestone: "M01", mvp: ["MVP-001"], at: iso(dayStart(18) + 12 * HOUR) },
        ],
      },
    ],
  };

  const routes: MockupRoutes = {
    seed: 20261206,
    routes: [
      { path: "/schedule", page: "Schedule/Week", data: "schedule.week", variants: ["default", "empty", "many", "error"], spec: "0002" },
      { path: "/customers", page: "Customers/Index", data: "customers.index", variants: ["default", "empty", "many", "error"], spec: "0003" },
      { path: "/booking/clinica-sorriso", page: "Booking/Show", data: "booking.show", variants: ["default", "empty", "error"], spec: "0004" },
      { path: "/settings/reminders", page: "Settings/Reminders", data: "settings.reminders", variants: ["default", "empty", "error"], spec: "0005" },
    ],
  };

  const files: MockState["files"] = {
    "PROJECT.md": { content: PROJECT_MD, modifiedAt: iso(dayStart(8) + 10 * HOUR) },
    "MVP.md": { content: MVP_MD, modifiedAt: iso(dayStart(27) + 15 * HOUR) },
    "INTERFACE.md": { content: INTERFACE_MD, modifiedAt: iso(dayStart(6) + 12 * HOUR) },
    "docs/clientes.md": { content: "# Importar clientes\n\n1. Exporte a planilha como CSV.\n2. Abra **Clientes → Importar**.\n3. Confira a prévia e confirme.\n\n> Telefones repetidos são mesclados no cliente que já existe.\n", modifiedAt: iso(dayStart(3) + 11 * HOUR) },
    ".specsfy/project.json": { content: JSON.stringify(project, null, 2) + "\n", modifiedAt: project.history.at(-1)!.at },
    ".specsfy/agents.json": { content: JSON.stringify(agents, null, 2) + "\n", modifiedAt: iso(dayStart(8) + 10 * HOUR) },
    ".specsfy/servers.json": { content: JSON.stringify({ schema: "specsfy.servers/1", host: "0.0.0.0", servers: { panel: { port: 4310 }, mockup: { port: 4311 }, storybook: { port: 4312, command: null }, app: { port: 8000, url: null, command: null } } }, null, 2) + "\n", modifiedAt: iso(dayStart(8) + 10 * HOUR) },
  };
  for (const item of backlog) files[item.path] = { content: item.content, modifiedAt: iso(dayStart(4)) };
  for (const capture of inbox) files[capture.path] = { content: `# ${capture.name.replace(/\.md$/, "")}\n\n| Campo | Valor |\n| --- | --- |\n| Status | ${capture.status} |\n\n${capture.content}\n`, modifiedAt: capture.capturedAt };

  const at = (daysAgo: number, hour: number) => iso(dayStart(daysAgo) + hour * HOUR);
  const findingRuns: FindingRun[] = [
    { id: "r-seguranca-1", agent: "seguranca", checklist: "daily", at: at(0, 12), checked: 4, findings: 2, summary: null },
    { id: "r-seguranca-0", agent: "seguranca", checklist: "daily", at: at(1, 12), checked: 4, findings: 0, summary: "Nada encontrado: tudo em ordem." },
    { id: "r-specs-1", agent: "specs", checklist: "daily", at: at(0, 12), checked: 4, findings: 1, summary: null },
    { id: "r-dados-1", agent: "dados", checklist: "weekly", at: at(3, 12), checked: 3, findings: 1, summary: null },
    { id: "r-interface-1", agent: "interface", checklist: "weekly", at: at(3, 12), checked: 3, findings: 0, summary: "Nada encontrado: tudo em ordem." },
  ];
  const finding = (id: string, run: string, agent: string, area: string, severity: Finding["severity"], title: string, detail: string, evidence: string[], spec: string | null, createdAt: string, status: Finding["status"] = "open"): Finding => ({ id, run, agent, area, severity, title, detail, evidence, status, spec, resolution: status === "dismissed" ? "Falso positivo: a rota é pública por desenho." : null, createdAt, outcome: null });
  const findingItems: Finding[] = [
    finding("a-0003", "r-seguranca-1", "seguranca", "security", "high", "Rota /admin/exports sem policy", "A rota de exportação responde sem conferir o papel do usuário.", ["routes/web.php:88"], "0004", at(0, 12)),
    finding("a-0002", "r-seguranca-1", "seguranca", "security", "medium", "Cookie de sessão sem secure no exemplo de produção", "SESSION_SECURE_COOKIE=false no .env.example.", [".env.example:31"], null, at(0, 12)),
    finding("a-0001", "r-specs-1", "specs", "specification", "low", "Item MVP-007 sem backlog", "O item de lembretes por WhatsApp não tem backlog nem spec.", ["MVP.md#MVP-007"], null, at(0, 12)),
    finding("a-0000", "r-dados-1", "dados", "database", "medium", "Migration de agendamentos sem down", "A migration cria a tabela sem rollback declarado.", ["database/migrations/2026_11_02_create_appointments_table.php"], "0002", at(3, 12), "dismissed"),
  ];

  const contract = (path: string, page: string, data: string, spec: string, props: Shape, actions: RouteContract["actions"] = []): RouteContract => ({
    path, page, pageFile: `resources/js/pages/${page}.tsx`, data, spec,
    variants: routes.routes.find((item) => item.path === path)?.variants ?? ["default"],
    props, declared: props, source: "data", errors: [], actions,
  });
  const customers: Shape = { customers: ["array"], "customers[]": ["object"], "customers[].id": ["number"], "customers[].name": ["string"], "customers[].phone": ["string"], "customers[].email": ["string"], "customers[].active": ["boolean"], total: ["number"], filters: ["object"], "filters.search": ["string"], error: ["null", "string"] };
  const contracts: RouteContract[] = [
    contract("/schedule", "Schedule/Week", "schedule.week", "0002", { week: ["string"], appointments: ["array"], "appointments[]": ["object"], "appointments[].id": ["number"], "appointments[].customer": ["string"], "appointments[].startsAt": ["string"], error: ["null", "string"] }),
    contract("/customers", "Customers/Index", "customers.index", "0003", customers, [{ method: "post", path: "/customers", redirect: "/customers", validates: ["name", "phone"] }]),
    contract("/booking/clinica-sorriso", "Booking/Show", "booking.show", "0004", { clinic: ["object"], "clinic.name": ["string"], slots: ["array"], "slots[]": ["string"], error: ["null", "string"] }),
    contract("/settings/reminders", "Settings/Reminders", "settings.reminders", "0005", { reminders: ["object"], "reminders.whatsapp": ["boolean"], "reminders.hoursBefore": ["number"], error: ["null", "string"] }),
  ];
  const appProps: Record<string, Shape | null> = {
    "/schedule": contracts[0]!.props,
    "/customers": { ...Object.fromEntries(Object.entries(customers).filter(([key]) => !key.startsWith("filters"))), total: ["string"] },
    "/booking/clinica-sorriso": null,
    "/settings/reminders": contracts[3]!.props,
  };
  const compared = at(0, 11);
  const compare: Record<string, RouteComparison> = {
    "/schedule": { path: "/schedule", url: "http://localhost:8000/schedule", spec: "0002", status: "match", page: { expected: "Schedule/Week", actual: "Schedule/Week" }, differences: [], reason: null, at: compared },
    "/customers": {
      path: "/customers", url: "http://localhost:8000/customers", spec: "0003", status: "different", page: { expected: "Customers/Index", actual: "Customers/Index" },
      differences: [{ key: "filters", kind: "missing", expected: ["object"], actual: [] }, { key: "total", kind: "type", expected: ["number"], actual: ["string"] }],
      reason: null, at: compared,
    },
  };

  return {
    now, project, name: "Agenda Clara", contracts, appProps, compare, specs, backlog, inbox, milestones, mvpItems, projectTime, agents, agentsExists: true,
    feedback, comments, storybook, servers, changelog, routes, files, counter: 0,
    hermes: { project: "agenda-clara", frameworkVersion: "0.42.2", hermesVersion: "0.23.6", installed: { coder: "0.42.2", specs: "0.42.2", dados: "0.41.0", interface: "0.42.2", seguranca: "0.42.2" } },
    findings: { runs: findingRuns, items: findingItems },
    v1: false,
  };

  function sb(file: string, name: string, stories: string[], state: StorybookComponent["state"], spec: string | null, approvedAt: number | null): StorybookComponent {
    const minimum = ["Default", "Empty", "Loading", "Error"];
    return {
      file: `resources/js/components/${file}.tsx`,
      name,
      story: stories.length ? `resources/js/components/${file}.stories.tsx` : null,
      stories,
      missing: stories.length ? minimum.filter((item) => !stories.includes(item)) : minimum,
      hash: stories.length ? `sha256:${Math.floor(random() * 1e12).toString(16)}` : null,
      approvedAt: approvedAt ? iso(approvedAt) : null,
      approvedBy: approvedAt ? "luiz" : null,
      revokedAt: state === "revoked" ? iso(now - DAY) : null,
      revokedBy: state === "revoked" ? "luiz" : null,
      spec,
      state,
      storyId: stories.length ? `components-${name.toLowerCase()}--${stories[0]!.toLowerCase()}` : null,
    };
  }
}

function stamp(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]/g, "").slice(0, 15).replace("T", "-");
}

function dateOnly(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

const PROJECT_MD = `# Agenda Clara

Agenda online para clínicas e salões pequenos: a equipe organiza a semana, o
cliente marca e cancela sozinho, e os lembretes reduzem as faltas.

## Stack

| Camada | Escolha |
| --- | --- |
| Back-end | Laravel (PHP) |
| Front-end | Inertia + React |
| Estilo | Tailwind, shadcn, ReUI, Kokonut UI |

## Personas

- **Dona da clínica**: quer a agenda cheia e o caixa previsível.
- **Recepção**: atende telefone e WhatsApp o dia inteiro.
- **Profissional**: quer saber quem vem e quando.
- **Cliente**: quer marcar em dois toques, a qualquer hora.
`;

const MVP_MD = `# MVP da Agenda Clara

## Funcionalidades

- MVP-001: equipe com login
- MVP-002: agenda semanal
- MVP-003: cadastro de clientes
- MVP-004: agendamento online
- MVP-005: cancelamento pelo link
- MVP-006: lembretes automáticos
- MVP-007: lista de espera
- MVP-008: planos e cobrança
- MVP-009: relatório de ocupação
- MVP-010: avaliação depois do atendimento

## Fora do MVP

- Aplicativo nativo
- Integração com convênios
`;

const INTERFACE_MD = `# Interface

- Densidade média, cartões com borda e sombra leve.
- Cor primária teal; destaque violeta só para ações de agenda.
- Todo estado vazio diz o próximo passo.
- Resoluções conferidas: 1920, 1366, 820, 717, 344 e 390.
`;
