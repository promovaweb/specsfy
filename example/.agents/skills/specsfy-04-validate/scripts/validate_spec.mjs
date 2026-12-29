#!/usr/bin/env node
/** Valida o contrato estrutural Specsfy/2.0. */
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { missingVisualTopics, parseGateTasks, parseSpecIds } from "../../specsfy-05-tasks/scripts/parse_tasks.mjs";

const args = process.argv.slice(2);
const input = args.find((arg) => !arg.startsWith("--"));
const draft = args.includes("--allow-draft");
const asJson = args.includes("--json");
const sections = ["Problema e resultado", "Research e esclarecimentos", "Escopo e atores", "Princípios e restrições do projeto", "Histórias de usuário", "Cenários BDD de aceite", "Requisitos", "Plano técnico", "Modelo de dados", "Interfaces e contratos", "Estratégia TDD", "Plano de testes e rastreabilidade", "Validações", "Tarefas", "Ordem de execução", "Dependências, riscos e suposições", "Decisões", "Definition of Done"];
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const field = (body, key) => body.match(new RegExp(`^\\|\\s*${escape(key)}\\s*\\|\\s*(.+?)\\s*\\|\\s*$`, "im"))?.[1]?.trim();
function minimumBddErrors(body, declarations, ids) {
  const covered = new Map();
  for (const [index, id] of ids.AC.entries()) {
    const next = declarations.get(ids.AC[index + 1]);
    const chunk = body.slice(declarations.get(id).index, next?.index);
    const refs = chunk.match(/\*\*Cobre\*\*:\s*([^\n]+)/i)?.[1]?.match(/\b(?:US|FR|NFR)-\d{3,}\b/g) ?? [];
    for (const ref of refs) covered.set(ref, new Set([...(covered.get(ref) ?? []), id]));
  }
  const errors = [];
  for (const kind of ["US", "FR", "NFR"]) for (const id of ids[kind]) {
    const count = covered.get(id)?.size ?? 0;
    if (count < 3) errors.push(`${id} possui ${count} cenários BDD; mínimo exigido: 3. Como atender: liste ${id} em \`Cobre:\` de pelo menos 3 cenários AC distintos (caminho feliz, regra/variação e falha/limite) ou agrupe FRs pequenos e coesos sob um único requisito.`);
  }
  return errors;
}

const formOrAction = /\b(?:formulários?|aç(?:ão|ões)|bot(?:ão|ões))\b/i;
const crudOperations = new Map([
  ["listar", {
    control: /\bDataGrid\b/i,
    label: "DataGrid com coluna ID",
    terms: "`DataGrid` e `coluna ID`",
    example: "DataGrid com coluna ID visível",
  }],
  ["consultar", {
    control: /\b(?:link|tela|DetailLists|aç(?:ão|ões)|bot(?:ão|ões))\b/i,
    action: /\b(?:consultar|consulta|detalhar|detalhe|DetailLists)\b/i,
    label: "acesso ao detalhe",
    terms: "`link`/`tela`/`DetailLists`/`ação`/`botão` e `consultar`/`detalhar`/`detalhe`",
    example: "link para a tela de detalhe",
  }],
  ["criar", {
    control: formOrAction, action: /\b(?:criar|criação|cadastrar|cadastro|incluir|inclusão)\b/i,
    label: "formulário ou ação de criação",
    terms: "`formulário`/`ação`/`botão` e `criar`/`criação`/`cadastrar`/`cadastro`/`incluir`",
    example: "formulário para criar registro",
  }],
  ["editar", {
    control: formOrAction, action: /\b(?:editar|edição|alterar|alteração|atualizar|atualização)\b/i,
    label: "controle de edição",
    terms: "`formulário`/`ação`/`botão` e `editar`/`edição`/`alterar`/`atualizar`",
    example: "formulário ou ação de edição",
  }],
  ["apagar", {
    control: /\b(?:aç(?:ão|ões)|bot(?:ão|ões))\b/i,
    action: /\b(?:apagar|excluir|exclusão|remover|remoção)\b/i,
    label: "ação de exclusão",
    terms: "`ação`/`botão` e `apagar`/`excluir`/`exclusão`/`remover`",
    example: "botão de exclusão com confirmação",
  }],
]);

const nonComponentTerms = new Set([
  "datagrid", "pageheader", "detaillists", "crud", "contrato", "dec", "id",
  "react", "tailwind", "tailwindcss", "inertia", "laravel", "shadcn", "reui",
  "specsfy", "storybook", "viewspec", "typescript", "javascript", "php", "html", "css",
  "usar", "adotar", "substituir", "manter", "para", "quando", "como", "sem", "com",
  "em", "no", "na", "por", "pelo", "pela", "este", "esta", "esse", "essa", "sim", "não", "nao",
  "listar", "listagem", "consultar", "criar", "editar", "apagar", "coluna", "interface",
]);

/** Extrai nomes de componentes de listagem autorizados por uma DEC que cita o Contrato CRUD. */
function crudListingAlternatives(body) {
  const blocks = [];
  const lines = body.split(/\r?\n/u);
  let active = null;
  for (const line of lines) {
    if (/^\s*[-*+]\s+(?:\*\*)?DEC-\d{3,}(?:\*\*)?\s*[:—–-]/u.test(line) || /^#{3,6}\s+DEC-\d{3,}\b/u.test(line)) {
      if (active) blocks.push(active.join("\n"));
      active = [line];
      continue;
    }
    if (active) {
      if (/^#{1,6}\s/u.test(line) || /^\s*[-*+]\s+/u.test(line) || !line.trim()) {
        blocks.push(active.join("\n"));
        active = null;
      } else {
        active.push(line);
      }
    }
  }
  if (active) blocks.push(active.join("\n"));

  const found = [];
  const seen = new Set();
  const add = (candidate) => {
    const clean = candidate.trim().replace(/[.,;:!?]+$/u, "");
    const key = clean.toLowerCase();
    if (!clean || seen.has(key) || nonComponentTerms.has(key)) return;
    if (/^(?:DEC|US|FR|NFR|AC|T)\d+$/i.test(clean)) return;
    seen.add(key);
    found.push(clean);
  };

  for (const block of blocks) {
    if (!/\bContrato\s+CRUD\b/iu.test(block)) continue;
    for (const match of block.matchAll(/`([A-Za-z][A-Za-z0-9_./-]*)`/gu)) add(match[1]);
    for (const match of block.matchAll(/\b([A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*)\b/gu)) add(match[1]);
  }
  return found;
}

/** Extrai o componente de cabeçalho de página declarado na spec (ex.: `PageHeader: Heading`). */
function declaredHeaderComponents(body) {
  const found = [];
  const seen = new Set();
  const add = (candidate) => {
    const clean = (candidate ?? "").trim().replace(/^[`*]+|[`*,.;:!?]+$/gu, "");
    const key = clean.toLowerCase();
    if (!clean || seen.has(key) || nonComponentTerms.has(key)) return;
    // "PageHeader: Nenhum" or "PageHeader: Não" denies the header; it does not name a component.
    if (!/^[A-Z][A-Za-z0-9_.-]+$/u.test(clean) || /^(?:nenhum|nenhuma|sem|nada|ausente|pendente|none)$/u.test(key)) return;
    seen.add(key);
    found.push(clean);
  };
  const patterns = [
    /(?:\*\*PageHeader\*\*|`?PageHeader`?)[ \t]*[:=][ \t]*`?([A-Z][A-Za-z0-9_.-]*)(?![\p{L}\p{N}_])`?/gu,
    /(?:\*\*PageHeader\*\*|`?PageHeader`?)[ \t]+(?:do\s+projeto\s+)?(?:é|usa|equivale\s+a|corresponde\s+a|mapeado\s+para)[ \t]+(?:o\s+|a\s+)?`?([A-Z][A-Za-z0-9_.-]*)(?![\p{L}\p{N}_])`?/giu,
    /(?:\*\*(?:Cabe[çc]alho(?:\s+d[ae]\s+p[áa]gina)?)\*\*|Cabe[çc]alho(?:\s+d[ae]\s+p[áa]gina)?)[ \t]*[:=][ \t]*`?([A-Z][A-Za-z0-9_.-]*)(?![\p{L}\p{N}_])`?/giu,
  ];
  for (const pattern of patterns) {
    for (const match of body.matchAll(pattern)) add(match[1]);
  }
  return found;
}

function affirmativeControl(text, pattern, extra = /.*/) {
  return text.split(/[.!?;\r\n]+/).some((clause) =>
    pattern.test(clause) && extra.test(clause) && !/\b(?:n(?:ã|a)o|nem|sem)\b/i.test(clause));
}

function headingBlock(body, levelRegex, title) {
  const match = body.match(new RegExp(`^${levelRegex}\\s+${title}\\s*$`, "imu"));
  if (!match) return "";
  const rest = body.slice(match.index + match[0].length);
  const level = match[0].match(/^#+/u)[0].length;
  const end = rest.search(new RegExp(`^#{1,${level}}\\s+`, "mu"));
  return end < 0 ? rest : rest.slice(0, end);
}

/** Detecta declaração de `Contrato CRUD: Não aplicável` e extrai o motivo informado. */
function parseCrudNotApplicable(content) {
  // Bloco que declara operações reais segue o contrato completo, mesmo citando "Não aplicável".
  const declared = content.match(/^\s*[-*]\s+(?:\*\*Operações\*\*\s*:|\*\*Operações:\*\*|Operações\s*:)([^\n]*)/imu)?.[1] ?? "";
  if ([...crudOperations.keys()].some((operation) => new RegExp(`(?<![\\p{L}])${operation}(?![\\p{L}])`, "iu").test(declared.replace(/\[[^\]]*\]?/gu, "")))) return null;
  const match = content.match(
    /(?:^|\n)[ \t]*(?:[-*][ \t]+)?(?:\*\*(?:Contrato\s+CRUD|Operações)\*\*[ \t]*:[ \t]*|\*\*(?:Contrato\s+CRUD|Operações):\*\*[ \t]*|(?:Contrato\s+CRUD|Operações)[ \t]*:[ \t]*)?n[ãa]o\s+aplic[áa]vel\b([^\n]*)/iu,
  );
  if (!match) return null;
  const tail = match[1].replace(/^[ \t—–:;,(-]+/u, "").replace(/[)\s.]+$/u, "").trim();
  const hasPlaceholder = /^\[.*\]$/u.test(tail);
  const words = tail.split(/\s+/u).filter(Boolean);
  return { reason: hasPlaceholder ? "" : tail, hasReason: !hasPlaceholder && tail.length >= 8 && words.length >= 2 };
}

/** Extrai nomes de entidades reais da tabela `#### Entidades` (seção 9). */
function declaredEntities(body) {
  const block = headingBlock(body, "####", "Entidades");
  if (!block) return [];
  const names = [];
  for (const table of blockTables(block)) {
    if (!table.header.startsWith("entidade|")) continue;
    for (const row of table.rows) {
      const name = (row[0] ?? "").trim();
      if (!name || /^(?:n[ãa]o\s+aplic[áa]vel|nenhuma?|—|–|-)$/iu.test(name)) continue;
      names.push(name);
    }
  }
  return names;
}

const MUTATING_CRUD_VERBS = /\b(?:criar|cria[çc][ãa]o|cadastrar|cadastro|incluir|inclus[ãa]o|editar|edi[çc][ãa]o|alterar|altera[çc][ãa]o|atualizar|atualiza[çc][ãa]o|apagar|excluir|exclus[ãa]o|remover|remo[çc][ãa]o)\b/iu;
const RECORD_CRUD_VERBS = /\b(?:cadastrar|cadastro|editar|edi[çc][ãa]o|apagar|excluir|exclus[ãa]o)\b/iu;
/** Verbos de gravação que também descrevem trabalho técnico; só valem quando o objeto não é parte do código. */
const STORING_VERBS = /(?<![\p{L}])(?:registrar|salvar|gravar|adicionar|inserir|deletar|persistir)(?![\p{L}])(?!\s+(?:(?:a|o|as|os|um|uma|novo|nova|novos|novas)\s+)*(?:rotas?|p[áa]ginas?|telas?|componentes?|links?|menus?|itens\s+de\s+menu|item\s+de\s+menu|testes?|evid[êe]ncias?|resultados?|decis(?:ão|ões)|logs?|providers?|middlewares?|tokens?|estilos?|fontes?|imports?|depend[êe]ncias?|tradu[çc](?:ão|ões)|textos?|t[íi]tulos?|props?|tipos?|classes?|controllers?|arquivos?|documenta[çc][ãa]o)(?![\p{L}]))/iu;
/** Registro em documento do projeto, como `registrar em INTERFACE.md`, não grava dado de pessoa. */
const DOCUMENT_NOISE = /(?<![\p{L}])(?:registrar|salvar|gravar|adicionar|inserir)\s+(?:em|no|na)\s+`?(?:docs\/\S*|\S+\.md)(?![\p{L}\p{N}])/giu;
const CODE_ARTIFACT_NOISE = /\b(?:atualizar|alterar)\s+(?:INTERFACE\.md|DESIGNSYSTEM\.MD|PROJECT\.md|docs\/|se[çc][ãa]o)\b/giu;

/** Verifica se a spec declara entidade com criar/editar/apagar ou tarefa [CODE] que implementa isso. */
function detectCrudManagementConflict(body, tasks) {
  const entities = declaredEntities(body);
  const functionalScope = [
    headingBlock(body, "###", "(?:5\\.\\s+)?Histórias de usuário"),
    headingBlock(body, "####", "Funcionais"),
    headingBlock(body, "####", "Telas e responsabilidades"),
    headingBlock(body, "####", "Formulários e ações"),
  ].join("\n");

  const migration = tasks.find((task) => task.tags.has("MIGRATION"));
  if (entities.length && migration) {
    return `entidade declarada (${entities.join(", ")}) e a tarefa de migration ${migration.id}`;
  }
  if (entities.length && (affirmativeControl(functionalScope, MUTATING_CRUD_VERBS) || affirmativeControl(functionalScope, STORING_VERBS))) {
    return `entidade declarada (${entities.join(", ")}) com operação de criar, editar ou apagar`;
  }

  const uiForms = [
    headingBlock(body, "####", "Telas e responsabilidades"),
    headingBlock(body, "####", "Formulários e ações"),
  ].join("\n");
  for (const op of ["criar", "editar", "apagar"]) {
    const specOp = crudOperations.get(op);
    if (affirmativeControl(uiForms, specOp.control, specOp.action)) {
      return `tela ou formulário com ação de ${op} na seção 10`;
    }
  }

  const entityPattern = entities.length
    ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${entities.map(escape).join("|")})s?(?![\\p{L}\\p{N}_])`, "iu")
    : null;
  for (const task of tasks) {
    if (!task.tags.has("CODE")) continue;
    const cleaned = task.description.replace(CODE_ARTIFACT_NOISE, "").replace(DOCUMENT_NOISE, "");
    for (const op of ["criar", "editar", "apagar"]) {
      const specOp = crudOperations.get(op);
      if (affirmativeControl(cleaned, specOp.control, specOp.action)) {
        return `a tarefa ${task.id} implementa ${specOp.label} (${op})`;
      }
    }
    if (affirmativeControl(cleaned, RECORD_CRUD_VERBS) || affirmativeControl(cleaned, STORING_VERBS)) {
      return `a tarefa ${task.id} implementa operação de cadastro, edição ou exclusão`;
    }
    if (entityPattern && affirmativeControl(cleaned, MUTATING_CRUD_VERBS, entityPattern)) {
      return `a tarefa ${task.id} cria, edita ou apaga a entidade declarada`;
    }
  }
  return null;
}

const LISTING_FAMILIES = [
  { key: "datagrid", pattern: /\bDataGrid\b/i, requireId: true, label: "DataGrid com coluna ID", terms: "`DataGrid` e `coluna ID`", example: "DataGrid com coluna ID visível" },
  { key: "tabela", pattern: /(?<![\p{L}\p{N}_])(?:tabelas?|tables?)(?![\p{L}\p{N}_])/iu, requireId: false, label: "tabela", terms: "`tabela`/`Table`", example: "Tabela de registros" },
  { key: "cartoes", pattern: /(?<![\p{L}\p{N}_])(?:cart(?:ão|ões|ao|oes)|cards?)(?![\p{L}\p{N}_])/iu, requireId: false, label: "cartões", terms: "`cartões`/`cards`", example: "Cartões de registros" },
  { key: "lista", pattern: /(?<![\p{L}\p{N}_])(?:listas?|listagem|listagens)(?![\p{L}\p{N}_])/iu, requireId: false, label: "lista", terms: "`lista`/`list`", example: "Lista de registros" },
  { key: "quadro", pattern: /(?<![\p{L}\p{N}_])(?:quadros?|boards?|kanban)(?![\p{L}\p{N}_])/iu, requireId: false, label: "quadro", terms: "`quadro`/`board`", example: "Quadro de registros" },
];

function crudErrors(content, body, status, tasks, allowDraft = false) {
  const prefix = "Interface para pessoas: Contrato CRUD";
  const notApplicable = parseCrudNotApplicable(content);
  if (notApplicable) {
    if (!notApplicable.hasReason) {
      return [`${prefix} marcado como Não aplicável exige o motivo concreto. Exemplo: "- **Contrato CRUD**: Não aplicável — página pública somente leitura, sem gerenciamento de registros."`];
    }
    const conflict = detectCrudManagementConflict(body, tasks);
    if (conflict) {
      return [`${prefix} não pode ser "Não aplicável" porque a spec possui ${conflict}. Declare "- **Operações**: ..." com as operações reais e suas tarefas [CODE]. Exemplo: "- **Operações**: listar, criar" seguido de "- **listar**: DataGrid com coluna ID — Tarefa: T005".`];
    }
    return [];
  }

  const alternatives = crudListingAlternatives(body);
  const listingFamilies = [
    ...LISTING_FAMILIES,
    ...alternatives.map((name) => ({
      key: name.toLowerCase(),
      pattern: new RegExp(`(?<![\\p{L}\\p{N}_])${escape(name)}(?![\\p{L}\\p{N}_])`, "iu"),
      requireId: false,
      label: name,
      terms: `\`${name}\``,
      example: `${name} de registros`,
    })),
  ];
  const listingControl = new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:${["DataGrid", ...alternatives].map(escape).join("|")})(?![\\p{L}\\p{N}_])`,
    "iu",
  );
  const allListingTerms = [
    "`DataGrid` (com `coluna ID`)",
    "`tabela`",
    "`cartões`",
    "`lista`",
    "`quadro`",
    ...alternatives.map((name) => `\`${name}\``),
  ].join(", ");

  const headerAliases = declaredHeaderComponents(body);
  const headerControl = new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:${["PageHeader", ...headerAliases].map(escape).join("|")})(?![\\p{L}\\p{N}_])`,
    "iu",
  );

  const declaration = /^[ \t]*(?:[-*][ \t]+)?(?:\*\*Operações\*\*:|\*\*Operações:\*\*|Operações:)[ \t]*(.*)$/gim;
  const declarations = [...content.matchAll(declaration)];
  if (!declarations.length) {
    return [headerControl, listingControl, /\bID\b/, /editar/i, /apagar/i].every(pattern => pattern.test(content))
      ? []
      : [`${prefix} precisa declarar PageHeader, DataGrid, ID, editar e apagar. Para CRUD parcial, declare "- **Operações**: ..."; para tela sem cadastro, declare "- **Contrato CRUD**: Não aplicável — <motivo>". Exemplo: "- **Contrato CRUD**: Não aplicável — página pública somente leitura, sem gerenciamento de registros."`];
  }

  const operations = declarations[0][1].toLowerCase().split(",").map(operation => operation.trim());
  if (declarations.length !== 1 || new Set(operations).size !== operations.length ||
      operations.some(operation => !crudOperations.has(operation))) {
    return [`${prefix} exige uma linha Operações com itens distintos: listar, consultar, criar, editar, apagar (ou "- **Contrato CRUD**: Não aplicável — <motivo>" em tela sem cadastro). Exemplo: "- **Operações**: listar, consultar, criar".`];
  }

  const controls = content.replace(declaration, "");
  const errors = [];
  const isPublicEntryScreen = /\b(?:tela\s+p[úu]blica|p[áa]gina\s+p[úu]blica|tela\s+de\s+entrada|criar\s+conta|login|sign[- ]?in|sign[- ]?up|autentica[çc][ãa]o|recupera[çc][ãa]o\s+de\s+senha)\b/iu.test(
    `${controls}\n${headingBlock(body, "####", "Telas e responsabilidades")}\n${headingBlock(body, "####", "Interface para pessoas")}`,
  );
  if (!isPublicEntryScreen && !affirmativeControl(controls, headerControl)) {
    errors.push(`${prefix} precisa declarar PageHeader (ou o componente de cabeçalho do projeto declarado na spec, como "PageHeader: Heading"). Exemplo: "As telas compartilham o PageHeader reutilizável."`);
  }

  const entries = new Map();
  for (const line of controls.split(/\r?\n/)) {
    const entry = line.match(/^[ \t]*[-*][ \t]+(?:\*\*([\p{L}]+)\*\*|([\p{L}]+)):[ \t]*(.*)$/iu);
    if (!entry) continue;
    const operation = (entry[1] ?? entry[2]).toLowerCase();
    if (!crudOperations.has(operation) && !/\bTarefa:/i.test(entry[3])) continue;
    if (!operations.includes(operation)) {
      errors.push(`${prefix}: entrada para operação não declarada: ${operation}. Inclua "${operation}" na linha "- **Operações**: ..." ou remova a entrada. Exemplo: "- **Operações**: ${[...operations, operation].join(", ")}".`);
      continue;
    }
    if (!entries.has(operation)) entries.set(operation, []);
    entries.get(operation).push(entry[3]);
  }

  const isActOneDraft = allowDraft && status === "Draft" && field(body, "Plan Gate") !== "Passed";
  const hasCodeTasks = tasks.some((task) => task.tags.has("CODE"));
  const beforeServerPlan = (status === "Draft" || status === "Defined") && field(body, "Plan Gate") !== "Passed" && !hasCodeTasks;
  const resolveTasks = !isActOneDraft && (hasCodeTasks || !["Draft", "Defined"].includes(status) ||
    field(body, "Plan Gate") === "Passed");

  for (const operation of operations) {
    const base = crudOperations.get(operation);
    const rows = entries.get(operation) ?? [];
    if (rows.length !== 1) {
      const expectedTerms = operation === "listar" ? allListingTerms : base.terms;
      const expectedLabel = operation === "listar" ? "a listagem declarada (DataGrid com coluna ID, tabela, cartões, lista ou quadro)" : base.label;
      errors.push(`${prefix}: ${operation} exige uma entrada com ${expectedLabel} e a tarefa da seção 14 (termos esperados: ${expectedTerms}). Exemplo: "- **${operation}**: ${base.example} — Tarefa: T005".`);
      continue;
    }
    const entry = rows[0].match(/^(.+?)[ \t]+[—-][ \t]+Tarefa:[ \t]+(`?)(T\d{3,})\2\.?[ \t]*$/i);
    const description = entry?.[1] ?? rows[0];
    const id = entry?.[3].toUpperCase();

    let control = base.control;
    let action = base.action;
    let label = base.label;
    let terms = base.terms;
    let example = base.example;

    if (operation === "listar") {
      const matchedFamily = listingFamilies.find((family) => affirmativeControl(description, family.pattern));
      if (!matchedFamily) {
        errors.push(`${prefix}: listar exige uma listagem declarada (${allListingTerms}; padrão administrativo: DataGrid com coluna ID). Exemplo: "- **listar**: ${base.example} — Tarefa: ${id ?? "T005"}".`);
      } else {
        control = matchedFamily.pattern;
        action = undefined;
        label = matchedFamily.label;
        terms = matchedFamily.terms;
        example = matchedFamily.example;
        if (matchedFamily.requireId && !affirmativeControl(description, matchedFamily.pattern, /\bID\b/)) {
          errors.push(`${prefix}: listar com DataGrid exige coluna ID (termos esperados: ${matchedFamily.terms}). Exemplo: "- **listar**: ${matchedFamily.example} — Tarefa: ${id ?? "T005"}".`);
        }
      }
    } else if (!affirmativeControl(description, control, undefined)) {
      errors.push(`${prefix}: ${operation} exige ${label} (termos esperados: ${terms}). Exemplo: "- **${operation}**: ${example} — Tarefa: ${id ?? "T005"}".`);
    }

    if (!id) {
      if (!isActOneDraft && !beforeServerPlan) {
        errors.push(`${prefix}: ${operation} exige a referência Tarefa: TNNN. Exemplo: "- **${operation}**: ${example} — Tarefa: T005".`);
      }
    } else if (resolveTasks) {
      const matching = tasks.filter(task => task.id === id);
      const task = matching[0];
      const matchesTask = Boolean(task) && (affirmativeControl(task.description, control, action)
        || (operation === "criar" && affirmativeControl(task.description, /\b(?:cadastrar|cadastro)\b/i)));
      if (matching.length !== 1 || !task.tags.has("CODE") || !task.refs.size || !matchesTask) {
        errors.push(`${prefix}: ${operation} exige que ${id} seja uma tarefa [CODE] da seção 14 que implemente ${label} (termos esperados: ${terms}). Exemplo: "- [ ] ${id} [CODE] Implementar ${example} em src/pages/Recurso.tsx — Refs: FR-001 — Depends: T001".`);
      }
    }
  }
  return errors;
}

function hasMenuMapping(content) {
  const text = content.replaceAll("**", "").replaceAll("`", "");
  if (/\b(?:não há|não haverá|sem)\s+menus?\b/i.test(text)) {
    return /\b(?:rota|link|tela|acesso|navegação|diretamente)\b/i.test(text);
  }
  const menu = /\b(?:menus?|\w*sidebar)\b/i;
  const label = /\b(?:rótulo|item|itens)\b/i;
  const destination = /\b(?:destino|rota)[ \t]*:?[ \t]+[^\s—–;|]|(?:^|[\s(])\/[\w{]|(?:→|\bpara)\s+(?:\/|a\s+tela\b|o\s+painel\b)/i;
  return menu.test(text) && destination.test(text) &&
    (label.test(text) || /\bmenus?\s+(?:(?:principal|secundário)\s+)?com\s+\S/i.test(text));
}

/** Exige o contrato de interface e, quando aplicável, o contrato CRUD. */
function interfaceErrors(body, status, tasks, allowDraft = false) {
  const value = field(body, "Interface para pessoas");
  if (!value) return status === "Draft" ? [] : ["O cabeçalho deve informar se há Interface para pessoas."];
  if (status === "Draft" && /^(?:A definir|Pendente)\b/i.test(value)) return [];
  if (!/^(Sim|Não|Nao)\b/i.test(value)) {
    return ["Interface para pessoas deve começar com Sim, Não ou Nao."];
  }
  if (!/^Sim\b/i.test(value)) return [];

  const required = [
    "Interface para pessoas",
    "Stack e convenções de interface",
    "Telas e responsabilidades",
    "Fluxo de informação e navegação",
    "Menus e navegação principal",
    "Formulários e ações",
    "Composição e disposição",
    "Blocos React e componentes selecionados",
    "Estados e acessibilidade",
    "Revisão visual durante o desenvolvimento",
  ];
  if (/\b(?:CRUD|DataGrid|DetailLists|PageHeader)\b/i.test(body)) required.push("Contrato CRUD");
  const requiredHeadingPattern = new RegExp(`^####\\s+(?:${required.map(escape).join("|")})\\s*$|^###\\s+`, "im");
  const errors = [];
  for (const title of required) {
    const match = body.match(new RegExp(`^####\\s+${escape(title)}\\s*$`, "im"));
    if (!match) {
      errors.push(`Interface para pessoas: heading obrigatório ausente: ${title}.`);
      continue;
    }
    const tail = body.slice(match.index + match[0].length);
    const next = title === "Telas e responsabilidades"
      ? tail.search(requiredHeadingPattern)
      : tail.search(/^####\s+|^###\s+/m);
    const content = body.slice(match.index + match[0].length, next < 0 ? undefined : match.index + match[0].length + next);
    if (/\[(?:Tela|Como|Menu|Campos|Hierarquia|Loading|Sim ou Não)/i.test(content) || !content.trim()) {
      errors.push(`Interface para pessoas: ${title} precisa descrever o comportamento real.`);
    }
    if (title === "Menus e navegação principal" && !hasMenuMapping(content)) {
      errors.push("Interface para pessoas: Menus e navegação principal precisa mapear menus, itens e destinos, ou declarar por que não há menu.");
    }
    if (title === "Revisão visual durante o desenvolvimento") {
      const missingVisual = missingVisualTopics(content);
      if (missingVisual.length) {
        errors.push(`Interface para pessoas: Revisão visual durante o desenvolvimento precisa conferir bordas, espaçamentos, margens, padding e tipografia. Faltam: ${missingVisual.join(", ")}. Exemplo: "A revisão visual confere bordas, espaçamentos, margens, padding e tipografia nos estados e viewports relevantes."`);
      }
    }
    if (title === "Contrato CRUD") errors.push(...crudErrors(content, body, status, tasks, allowDraft));
  }
  return errors;
}

const DB_TYPES = new Set([
  // Logical / Laravel / ORM
  "id", "bigincrements", "increments", "foreignid", "biginteger", "unsignedbiginteger", "bigint", "int", "integer", "unsignedinteger",
  "varchar", "string", "char", "character", "character varying", "text", "tinytext", "mediumtext", "longtext",
  "bool", "boolean", "datetime", "timestamp", "timestamptz", "timestamp with time zone", "timestamp without time zone",
  "date", "time", "timetz", "time with time zone", "time without time zone", "interval", "year",
  "json", "jsonb", "uuid", "foreignuuid", "ulid", "decimal", "numeric", "float", "float4", "float8", "double", "double precision", "real", "money",
  "enum", "set", "bit",
  // SQLite, PostgreSQL and MySQL native types
  "smallint", "tinyint", "mediumint", "int2", "int4", "int8", "serial", "bigserial", "smallserial",
  "blob", "tinyblob", "mediumblob", "longblob", "bytea", "binary", "varbinary",
  "inet", "cidr", "macaddr", "citext", "tsvector", "xml", "point",
]);
const DB_ACTIONS = ["Criar", "Adicionar", "Alterar", "Remover", "Renomear", "Manter"];
const DB_EMPTY = /^(—|–|-|)$/u;
/** Chaves aceitas pelo binário: forma curta e forma longa equivalente. */
const DB_KEYS = new Set(["pk", "primary", "uq", "unique", "ix", "index"]);
const DB_INDEX_KINDS = new Set(["indice", "unico", "primaria", "index", "unique", "primary", "ix", "uq", "pk"]);
const DB_NAME = /^[a-z_][a-z0-9_]*$/u;
/** `antigo → novo` (ou `antigo -> novo`) no Campo ou no Índice de uma linha `Renomear`. */
const renameParts = (value) => {
  const match = /^(\S+)\s*(?:→|->)\s*(\S+)$/u.exec(value ?? "");
  return match ? { from: match[1], to: match[2] } : null;
};
/** Item do cache com o nome antigo, ou já renomeado a partir dele. */
const findRenamed = (items, { from, to }) => (items ?? []).find((item) => item.name === from || (item.name === to && item.renamedFrom === from));
const plain = (value) => (value ?? "").normalize("NFD").replace(/[̀-ͯ]/gu, "").replace(/`/gu, "").trim().toLowerCase();
const rowCells = (line) => line.trim().replace(/^\|/u, "").replace(/\|$/u, "").split("|").map((cell) => cell.replace(/`/gu, "").trim());

/** Tabelas Markdown de um trecho: cabeçalho normalizado e linhas, sem as linhas de modelo (`[...]` ou `Pendente: ...`). */
function blockTables(text) {
  const lines = text.split("\n");
  const tables = [];
  for (let i = 0; i + 1 < lines.length; i += 1) {
    if (!lines[i].trim().startsWith("|") || !/^\s*\|?\s*:?-{3,}/u.test(lines[i + 1])) continue;
    const rows = [];
    let pending = 0;
    let j = i + 2;
    for (; j < lines.length && lines[j].trim().startsWith("|"); j += 1) {
      const row = rowCells(lines[j]);
      if (/^\[.*\]$/u.test(row[0] ?? "")) continue;
      if (/^Pendente\b/iu.test(row[0] ?? "")) { pending += 1; continue; }
      rows.push(row);
    }
    tables.push({ header: rowCells(lines[i]).map(plain).join("|"), rows, pending });
    i = j - 1;
  }
  return tables;
}

/** Raiz do projeto: o primeiro ancestral da spec com `.specsfy/`. */
function projectRoot(path) {
  let dir = dirname(path);
  while (dir !== dirname(dir)) {
    // ~/.specsfy guarda os dados do CLI; a pasta pessoal nunca é a raiz de um projeto.
    if (dir !== homedir() && existsSync(join(dir, ".specsfy"))) return dir;
    dir = dirname(dir);
  }
  return null;
}

/** Cache `.specsfy/database.json` gravado pelo binário, ou null. */
function readDatabaseCache(root) {
  if (!root || !existsSync(join(root, ".specsfy/database.json"))) return null;
  try { return JSON.parse(readFileSync(join(root, ".specsfy/database.json"), "utf8")); } catch { return null; }
}

/** Confere o bloco `#### Banco de dados` da seção 9 contra o contrato lido pelo binário e o cache. */
function databaseBlockErrors(body, { cache = null, root = null, spec = null, allowPending = false, warnings = [] } = {}) {
  const section = /^###\s+(?:9\.\s+)?Modelo de dados\s*$/imu.exec(body);
  if (!section) return [];
  const rest = body.slice(section.index + section[0].length);
  const sectionText = rest.slice(0, /^#{1,3}\s/mu.exec(rest)?.index ?? rest.length);
  const block = /^####\s+Banco de dados\s*$/imu.exec(sectionText);
  if (!block) return [];
  const after = sectionText.slice(block.index + block[0].length);
  const text = after.slice(0, /^#{1,4}\s/mu.exec(after)?.index ?? after.length);
  const tables = blockTables(text);
  const prefix = "Banco de dados (seção 9)";
  if (!tables.length) return /n[ãa]o aplic[áa]vel/iu.test(text) ? [] : [`${prefix}: preencha a tabela de campos e a de índices ou declare “Não aplicável”.`];
  const errors = [];
  if (!allowPending && tables.some((table) => table.pending)) errors.push(`${prefix}: linhas \`Pendente\` ainda sem preenchimento; complete o bloco ou declare “Não aplicável”.`);
  const fields = tables.find((table) => table.header === "tabela|campo|tipo|nulo|padrao|chave|acao");
  const indexes = tables.find((table) => table.header === "tabela|indice|colunas|tipo|acao");
  for (const table of tables) if (table !== fields && table !== indexes) errors.push(`${prefix}: cabeçalho fora do contrato: ${table.header}. Use Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação ou Tabela | Índice | Colunas | Tipo | Ação.`);
  const cacheTables = new Map((cache?.tables ?? []).map((table) => [table.name, table]));
  const migrationCites = new Map();
  const citesSpec = (path) => {
    if (!migrationCites.has(path)) migrationCites.set(path, Boolean(spec && root && existsSync(join(root, path)) && readFileSync(join(root, path), "utf8").includes(`SPEC-${spec}`)));
    return migrationCites.get(path);
  };
  /** Item aplicado por migration que não nasceu desta spec. */
  const preexisting = (item) => {
    const migrations = (item?.origins ?? []).filter((origin) => origin.kind === "migration");
    return migrations.length > 0 && !migrations.some((origin) => citesSpec(origin.path));
  };
  const declared = new Set([...(fields?.rows ?? []).map((row) => row[0]), ...[...body.matchAll(/`([a-z_][a-z0-9_]*)\.[a-z_][a-z0-9_]*`/gu)].map((match) => match[1])]);
  for (const row of fields?.rows ?? []) {
    const [table, columnCell, type, nullable, , key, action] = row;
    const where = `${prefix}: ${table}.${columnCell}`;
    if (!DB_ACTIONS.includes(action)) { errors.push(`${where}: Ação "${action ?? ""}" inválida; use ${DB_ACTIONS.join(", ")}.`); continue; }
    const rename = renameParts(columnCell);
    if (rename && action !== "Renomear") errors.push(`${where}: a seta antigo → novo só cabe na Ação Renomear.`);
    if (!rename && action === "Renomear") warnings.push(`${where}: Renomear sem o nome antigo; escreva o Campo como antigo → novo.`);
    if (rename && ![rename.from, rename.to].every((name) => DB_NAME.test(name))) errors.push(`${where}: antigo → novo deve trazer dois nomes de campo.`);
    const column = rename?.to ?? columnCell;
    const typed = !["Remover", "Renomear"].includes(action) || !DB_EMPTY.test(type ?? "");
    const typeName = /^([A-Za-z_][\w ]*?)\s*(?:\([^)]*\))?(?:\s+unsigned)?$/u.exec((type ?? "").trim())?.[1]?.replace(/\s+/gu, " ").toLowerCase();
    if (typed && !DB_TYPES.has(typeName)) errors.push(`${where}: Tipo "${type ?? ""}" fora do vocabulário (SQLite, PostgreSQL, MySQL ou lógico: integer, text, real, blob, serial, bytea, tinyint, varchar, decimal(8,2), timestamp, jsonb, uuid, enum...).`);
    if (!(["sim", "nao"].includes(plain(nullable)) || (!typed && DB_EMPTY.test(nullable ?? "")))) errors.push(`${where}: Nulo deve ser sim ou não.`);
    const keys = DB_EMPTY.test(key ?? "") ? [] : (key ?? "").toLowerCase().split(/\s*,\s*/u);
    for (const keyValue of keys) {
      const foreign = /^fk:([a-z_][a-z0-9_]*)\.([a-z_][a-z0-9_]*)$/u.exec(keyValue);
      if (!DB_KEYS.has(keyValue) && !foreign) errors.push(`${where}: Chave "${keyValue}" inválida; use pk, uq, ix, fk:tabela.coluna ou — (primary, unique e index são equivalentes).`);
      if (foreign && !declared.has(foreign[1]) && !cacheTables.has(foreign[1])) errors.push(`${where}: fk aponta para ${foreign[1]}, que não existe no bloco nem no cache.`);
    }
    if (!cache) continue;
    const cached = cacheTables.get(table);
    if (action === "Renomear" && rename) {
      if (!cached) errors.push(`${where}: Ação Renomear, mas a tabela ${table} não existe no cache; rode \`specsfy database sync\`.`);
      else if (!findRenamed(cached.columns, rename)) errors.push(`${where}: Ação Renomear, mas o campo ${rename.from} não existe no cache.`);
      continue;
    }
    const cachedColumn = cached?.columns?.find((item) => item.name === column);
    const specComment = spec ? `SPEC-${spec}` : "SPEC-NNNN";
    if (action === "Criar" && preexisting(cached)) errors.push(`${where}: Ação Criar, mas a tabela ${table} já está aplicada no cache; se a migration nasceu desta spec, inclua o comentário ${specComment} na migration e rode \`specsfy database sync\`; caso contrário, use Adicionar, Alterar ou Manter.`);
    if (action === "Adicionar" && preexisting(cachedColumn)) errors.push(`${where}: Ação Adicionar, mas o campo já está aplicado no cache; se a migration nasceu desta spec, inclua o comentário ${specComment} na migration e rode \`specsfy database sync\`; caso contrário, use Alterar ou Manter.`);
    if (["Adicionar", "Alterar", "Remover", "Manter"].includes(action) && !cached) errors.push(`${where}: Ação ${action}, mas a tabela ${table} não existe no cache; use Criar ou rode \`specsfy database sync\`.`);
    if (["Alterar", "Remover", "Manter"].includes(action) && cached && !cachedColumn) errors.push(`${where}: Ação ${action}, mas o campo não existe no cache; use Adicionar.`);
  }
  for (const row of indexes?.rows ?? []) {
    const [table, name, columns, kind, action] = row;
    const where = `${prefix}: índice ${table}.${name}`;
    if (!DB_INDEX_KINDS.has(plain(kind))) errors.push(`${where}: Tipo "${kind ?? ""}" inválido; use índice, único ou primária.`);
    if (!DB_ACTIONS.includes(action)) errors.push(`${where}: Ação "${action ?? ""}" inválida; use ${DB_ACTIONS.join(", ")}.`);
    if (!(columns ?? "").split(/,\s*/u).every((value) => DB_NAME.test(value.trim()))) errors.push(`${where}: Colunas devem ser nomes separados por vírgula.`);
    const rename = renameParts(name);
    if (rename && action !== "Renomear") errors.push(`${where}: a seta antigo → novo só cabe na Ação Renomear.`);
    if (!rename && action === "Renomear") warnings.push(`${where}: Renomear sem o nome antigo; escreva o Índice como antigo → novo.`);
    if (!rename || action !== "Renomear" || !cache) continue;
    const cached = cacheTables.get(table);
    if (!cached) errors.push(`${where}: Ação Renomear, mas a tabela ${table} não existe no cache; rode \`specsfy database sync\`.`);
    else if (!findRenamed(cached.indexes, rename)) errors.push(`${where}: Ação Renomear, mas o índice ${rename.from} não existe no cache.`);
  }
  return errors;
}

/**
 * Confere a linha opcional `Agendamento`, escrita pelo binário a partir de
 * `.specsfy/schedule.json`. Spec sem a linha é válida; formato fora do
 * contrato gera aviso, porque `specsfy schedule sync` lê edições à mão.
 */
const SCHEDULE_ROW = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(?: [+-]\d{2}:\d{2})? · (?:Especificar|Validar|Planejar tarefas|Implementar|Tirar dúvidas)(?: · (?:Agendado|Rodando|Concluído|Falhou|Perdido|Cancelado))?$/u;
function scheduleWarnings(body) {
  const value = field(body, "Agendamento");
  if (!value || value === "Sem agendamento" || SCHEDULE_ROW.test(value)) return [];
  return ["Agendamento fora do formato `AAAA-MM-DD HH:MM ±HH:MM · <ação> · <status>`; agende, mude ou cancele com `specsfy schedule add|update|cancel` (tools `schedule_add|schedule_update|schedule_cancel`)."];
}

if (!input || !existsSync(input)) {
  console.error(`ERRO: Arquivo não encontrado: ${input ?? ""}`);
  process.exitCode = 1;
} else {
  const path = resolve(input);
  const body = await readFile(path, "utf8");
  const errors = [];
  const warnings = [];
  const status = field(body, "Status");
  const slug = field(body, "Slug");
  const gates = { definition: field(body, "Definition Gate"), plan: field(body, "Plan Gate"), delivery: field(body, "Delivery Gate") };
  if (field(body, "Formato") !== "Specsfy/2.0") errors.push("O cabeçalho tabular deve declarar Formato como Specsfy/2.0.");
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.push("Slug deve ser kebab-case na linha Slug do cabeçalho.");
  if (!['Draft', 'Defined', 'Planned', 'Implementing', 'Reviewing', 'Complete'].includes(status)) errors.push("Status deve ser Draft, Defined, Planned, Implementing, Reviewing ou Complete.");
  if (!draft && gates.definition !== "Passed") errors.push("Definition Gate precisa estar Passed para validação estrita.");
  else if (!draft && status === "Draft") errors.push("Status Draft: com o Definition Gate em Passed, a spec precisa sair de Draft para a validação estrita. Rode `specsfy specs transition <spec> defined` (ou a tool `spec_transition`).");
  for (const name of ["definition", "plan"]) if (!['Pending', 'Failed', 'Passed'].includes(gates[name])) errors.push(`${name} Gate inválido.`);
  if (!['Pending', 'In Progress', 'Failed', 'Passed'].includes(gates.delivery)) errors.push("Delivery Gate inválido.");
  for (const title of sections) if (!new RegExp(`^###\\s+(?:\\d+\\.\\s+)?${escape(title)}\\s*$`, "im").test(body) && !(title === "Dependências, riscos e suposições" && /^###\s+(?:16\.\s+)?Dependências, falhas possíveis e suposições\s*$/imu.test(body))) errors.push(`Heading obrigatório ausente: ${title}.`);
  const tasks = parseGateTasks(body);
  const declarations = parseSpecIds(body, tasks);
  const ids = Object.fromEntries(["US", "FR", "NFR", "AC", "DEC"].map((kind) =>
    [kind, [...declarations.keys()].filter(id => id.startsWith(`${kind}-`))]));
  for (const kind of ["US", "FR", "NFR", "AC"]) if (!ids[kind].length) errors.push(`Nenhuma definição ${kind}-NNN encontrada.`);
  errors.push(...minimumBddErrors(body, declarations, ids));
  if (status === "Complete" && tasks.some(task => !task.complete)) errors.push("Status Complete não permite tarefas abertas na seção 14.");
  if ((/(?<![\p{L}\p{N}_])(?:TODO|TBD|FIXME)(?![\p{L}\p{N}_])/u.test(body) || /\[NEEDS CLARIFICATION/i.test(body)) && !(status === "Draft" && draft)) errors.push("Marcadores não resolvidos.");
  errors.push(...interfaceErrors(body, status, tasks, draft));
  warnings.push(...scheduleWarnings(body));
  const root = projectRoot(path);
  errors.push(...databaseBlockErrors(body, { cache: readDatabaseCache(root), root, spec: slug?.match(/^\d{4}/u)?.[0] ?? null, allowPending: status === "Draft" && draft, warnings }));
  const result = { path, format: field(body, "Formato"), slug, status, gates, counts: Object.fromEntries(Object.entries(ids).map(([key, value]) => [key, value.length])), errors, warnings };
  if (asJson) console.log(JSON.stringify(result, null, 2));
  else { console.log(`Spec: ${path}`); errors.forEach((error) => console.log(`ERRO: ${error}`)); warnings.forEach((warning) => console.log(`AVISO: ${warning}`)); console.log(errors.length ? "RESULTADO: NOT READY" : status === "Draft" ? "RESULTADO: VALID DRAFT" : "RESULTADO: READY"); }
  process.exitCode = errors.length ? 1 : 0;
}
