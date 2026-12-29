#!/usr/bin/env node
/** Valida a fase de interface exigida para specs com tela usada por pessoas. */
import { existsSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { readFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { parseGateTasks } from "./parse_tasks.mjs";

const components = "specsfy-specialist-ui-components (components)";

/**
 * A tarefa cria ou altera componente: cita arquivo `.tsx`/`.jsx` ou, na fase
 * de interface de uma stack React, fala de tela, página, componente,
 * formulário, navegação, menu ou layout na linha ou no passo EXECUTE. Tarefa de dados da fase de interface
 * (`mockup/data/*.ts`, fábricas do Faker) não cria componente e não exige a
 * anotação de `ui-components`.
 */
function materializesReact(task, reactStack, inInterfacePhase) {
  if (!(task.tags.has("CODE") || task.tags.has("DESIGN")) || task.tags.has("TEST") || task.tags.has("MIGRATION")) return false;
  const execute = task.checklist.find(({ key }) => key === "EXECUTE")?.text ?? "";
  const work = `${task.description} ${execute}`;
  if (/\.(?:jsx|tsx)\b|\b(?:telas?|páginas?|componentes?|formulários?) React\b/iu.test(work)) return true;
  return reactStack && (inInterfacePhase || /^Fase de interface$/iu.test(task.subsection)) &&
    /(?<![\p{L}])(?:telas?|páginas?|componentes?|formulários?|navegação|menus?|layouts?)(?![\p{L}])/iu.test(work);
}

/**
 * A stack declara React quando ao menos um trecho o cita sem negação antes do
 * nome. "Sem React" ou "não usa React" descrevem um projeto de outra stack.
 */
function declaresReact(stack) {
  return stack.split(/[.;,|()\r\n]|(?<![\p{L}])(?:mas|e sim|porém|but)(?![\p{L}])/iu).some((part) => {
    const at = part.search(/\bReact\b/iu);
    return at >= 0 && !/(?<![\p{L}])(?:sem|não|nem|nenhum|nenhuma|without|not?|never)(?![\p{L}])/iu.test(part.slice(0, at));
  });
}

const args = process.argv.slice(2);
const projectFlag = args.indexOf("--project");
const project = projectFlag < 0 ? undefined : args[projectFlag + 1];
const input = args.find((argument, index) => !argument.startsWith("--") && (projectFlag < 0 || index !== projectFlag + 1));

function projectRoot(path) {
  if (project) return resolve(project);
  for (let directory = dirname(path); ; directory = dirname(directory)) {
    // ~/.specsfy guarda os dados do CLI; a pasta pessoal nunca é a raiz de um projeto.
    if (directory !== resolve(homedir()) && statSync(resolve(directory, ".specsfy"), { throwIfNoEntry: false })?.isDirectory()) return directory;
    if (statSync(resolve(directory, ".agents"), { throwIfNoEntry: false })?.isDirectory()) return directory;
    if (basename(directory) === "specs" && basename(dirname(directory)) !== "specs") return dirname(directory);
    if (dirname(directory) === directory) return dirname(path);
  }
}

if (!input || !existsSync(input)) {
  console.error(`ERRO: Arquivo não encontrado: ${input ?? ""}`);
  process.exitCode = 1;
} else {
  const path = resolve(input);
  const root = projectRoot(path);
  const text = await readFile(path, "utf8");
  const hasInterface = /^\|\s*Interface para pessoas\s*\|\s*Sim\b/im.test(text);
  const errors = [];
  const warnings = [];

  if (hasInterface) {
    const taskStart = text.search(/^###\s+14\.\s+Tarefas[ \t]*$/im);
    const taskTail = taskStart < 0 ? "" : text.slice(taskStart);
    const taskEnd = taskTail.search(/^###\s+15\.\s+/im);
    const tasks = taskTail.slice(0, taskEnd < 0 ? undefined : taskEnd);
    const NEXT_SECTION = /^####\s+(?:Interface para pessoas|Stack e convenções de interface|Fluxo de informação e navegação|Menus e navegação principal|Formulários e ações|Composição e disposição|Blocos React e componentes selecionados|Componentes e referências de interface|Estados e acessibilidade|Contrato CRUD|Revisão visual durante o desenvolvimento|APIs expostas)\s*$|^###\s+/im;
    const screensMatch = text.match(/^####\s+Telas e responsabilidades[ \t]*$/im);
    let screens = "";
    if (screensMatch && screensMatch.index !== undefined) {
      const tail = text.slice(screensMatch.index + screensMatch[0].length);
      const next = tail.search(NEXT_SECTION);
      screens = next < 0 ? tail : tail.slice(0, next);
    }
    const blocks = text.match(/^####\s+Blocos React e componentes selecionados[ \t]*$([\s\S]*?)(?=^####\s|^###\s|(?![\s\S]))/im)?.[1] ?? "";
    const screenHeadings = [...screens.matchAll(/^\s*#{4,5}\s+.+$/gm)];
    const tableRows = [...screens.matchAll(/^\s*\|(?!\s*[-:]+\s*\|).+\|\s*$/gm)].filter((m, idx) => idx > 0);
    const screenFieldBullet = /^\s*-\s+\*\*(?:Rota|Página|Pagina|Dados|Variações|Variacoes|Componentes|Ações|Acoes|Estados|Permissões|Permissoes)\b/i;
    const screenBullets = [...screens.matchAll(/^\s*-\s+.+$/gm)].filter((m) => !screenFieldBullet.test(m[0]));
    const screenCount = screenHeadings.length > 0
      ? screenHeadings.length
      : tableRows.length > 0
        ? tableRows.length
        : screenBullets.length;
    const phase = tasks.match(/^####\s+Fase de interface[ \t]*$([\s\S]*?)(?=^####\s|^###\s|(?![\s\S]))/im)?.[1];
    const phaseTaskMatches = phase ? [...phase.matchAll(/^\s*-\s+\[[ xX~!]\]\s+(T\d{3,})\b/gm)] : [];
    const phaseTaskIds = new Set(phaseTaskMatches.map((match) => match[1]));
    const taskCount = phaseTaskMatches.length;

    if (!phase) errors.push("Interface para pessoas exige a subseção 'Fase de interface' na seção 14.");
    if (!taskCount) errors.push("Fase de interface exige ao menos uma tarefa de tela, formulário ou interação.");
    if (!blocks.trim()) errors.push("Interface para pessoas exige a lista de blocos React e componentes selecionados na seção 10.");
    if (phase && !phase.includes("INTERFACE.md")) errors.push("Fase de interface deve atualizar INTERFACE.md com os blocos e componentes usados.");
    if (screenCount && taskCount < screenCount) {
      errors.push(`Fase de interface possui ${taskCount} tarefa(s) para ${screenCount} tela(s) registrada(s).`);
    }
    const source = tasks.replace(/<!--[\s\S]*?-->/gu, (comment) => comment.replace(/[^\r\n]/gu, " "));
    const stack = text.match(/^####\s+Stack e convenções de interface[ \t]*$([\s\S]*?)(?=^#{1,6}\s|(?![\s\S]))/im)?.[1] ?? "";
    const reactStack = declaresReact(stack);
    const missingSkills = new Set();
    for (const task of parseGateTasks(source)) {
      // Older specs prefixed the name with the Codex mention sign or wrapped it in backticks.
      const annotations = task.annotations.map((annotation) => annotation.replace(/^[`$]+|`/gu, ""));
      if (materializesReact(task, reactStack, phaseTaskIds.has(task.id)) && !annotations.includes(components)) {
        errors.push(`${task.id} exige 'Especialista: ${components}' no próprio bloco da tarefa: toda tela React passa pela escolha entre reaproveitar e criar componente. Exemplo: adicione logo abaixo da linha de ${task.id}: "  - Especialista: ${components}".`);
      }
      for (const annotation of annotations) {
        const skillName = annotation.match(/^([a-z0-9][a-z0-9-]*)/i)?.[1];
        if (!skillName || missingSkills.has(skillName)) continue;
        if (!statSync(resolve(root, ".agents", "skills", skillName), { throwIfNoEntry: false })?.isDirectory()) {
          missingSkills.add(skillName);
          warnings.push(
            `${skillName} declarado e não instalado em .agents/skills/${skillName}. Instale com: npx skills add https://github.com/promovaweb/specsfy --skill ${skillName} --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth`,
          );
        }
      }
    }
  }

  warnings.forEach((warning) => console.log(`AVISO: ${warning}`));
  errors.forEach((error) => console.error(`ERRO: ${error}`));
  if (!errors.length) console.log("Interface nas tarefas: OK");
  process.exitCode = errors.length ? 1 : 0;
}
