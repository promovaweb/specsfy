/**
 * Termos dos contratos das skills usados pelos testes comuns e pelos steps BDD.
 * No 2.0 parte das skills passou para o inglês (`Skill language: English`); as
 * demais seguem em português. Os dois idiomas declaram as mesmas regras.
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from './helpers.mjs';

export const flat = text => text.split(/\s+/).join(' ');
export const skillNames = readdirSync(join(ROOT, 'skills')).filter(name => existsSync(join(ROOT, 'skills', name, 'SKILL.md'))).sort();
export const skillSource = name => read(`skills/${name}/SKILL.md`);
export const isEnglishSkill = text => text.includes('**Skill language:** English.');
/** Skills do ciclo da spec: rodam o setup de novo a cada handoff. As de área conferem a raiz uma vez por sessão. */
export const isCycleSkill = name => /^specsfy-(?:0\d-[a-z]+|update-spec|interviewer|milestones|mockup-review|changelog|bug-report|bug-fix|documentator)$/.test(name);

function includesAll(name, text, terms) {
  for (const term of terms) assert.ok(text.includes(term), `${name}: ${term}`);
}

/** Lê o modo declarado e cobra o protocolo de perguntas de quem pergunta. */
export function interactionMode(name) {
  const text = flat(skillSource(name)), english = isEnglishSkill(text);
  const declared = [...text.matchAll(english ? /\*\*Interaction mode:\*\* `(questions|no-questions)`/g : /Modo de interação: `(perguntas|sem perguntas)`\./g)].map(match => match[1]);
  assert.equal(declared.length, 1, `${name}: declare um único modo de interação`);
  const asks = ['questions', 'perguntas'].includes(declared[0]);
  if (asks && english) {
    assert.ok(text.includes('questions_ask'), `${name}: questions_ask`);
    assert.match(text, /numbered questions? contract/i, `${name}: reserva sem MCP`);
  } else if (asks) includesAll(name, text, ['Contrato de perguntas numeradas']);
  return asks ? 'perguntas' : 'sem perguntas';
}

/** Compara o modo de cada skill com a tabela de docs/develop/skills.md. */
export function assertInteractionModes() {
  assert.deepEqual(skillNames, Object.keys(JSON.parse(read('skills/inventory.json')).skills).sort());
  const documented = {};
  for (const [, mode, list] of read('docs/develop/skills.md').matchAll(/^\| (perguntas|sem perguntas) \| (.+) \|$/gm)) {
    for (const [, name] of list.matchAll(/`([^`]+)`/g)) documented[name] = mode;
  }
  assert.deepEqual(Object.fromEntries(skillNames.map(name => [name, interactionMode(name)])), Object.fromEntries(Object.entries(documented).sort()));
  for (const name of ['specsfy-01-inbox', 'specsfy-documentator']) assert.equal(interactionMode(name), 'sem perguntas', name);
  for (const name of skillNames.filter(name => isCycleSkill(name) && !['specsfy-01-inbox', 'specsfy-documentator'].includes(name))) assert.equal(interactionMode(name), 'perguntas', name);
}

/** Cobra o carregamento do setup: a cada handoff no ciclo, uma vez por sessão nas skills de área. */
export function assertPreparation(name) {
  const text = flat(skillSource(name));
  if (isEnglishSkill(text)) {
    includesAll(name, text, ['## Mandatory Preparation']);
    if (isCycleSkill(name)) includesAll(name, text, ['Before running this skill, load `specsfy-setup` at the project root.', 'On automatic handoff, run it again before this step.']);
    else assert.match(text, /load `specsfy-setup` at the project root if project context has not been verified in this session|Verify the project root via `specsfy-setup` when not already confirmed in the session/, `${name}: setup`);
    return;
  }
  includesAll(name, text, ['## Preparação obrigatória']);
  if (isCycleSkill(name)) {
    includesAll(name, text, ['Antes de executar esta skill, carregue obrigatoriamente a skill `specsfy-setup`']);
    assert.match(text, /Em handoff automático, carregue-[oa] de novo antes desta etapa/, `${name}: setup no handoff`);
  } else includesAll(name, text, ['Confirme a raiz do projeto pela skill `specsfy-setup` quando ainda não estiver confirmada na sessão']);
}

/** Cobra transição, retomada e continuidade da conversa no idioma da skill. */
export function assertOrchestration(name) {
  const text = flat(skillSource(name));
  includesAll(name, text, isEnglishSkill(text)
    ? ['## Conversation Orchestration', `Automatic transition: ${name} → <target>`, 'announce the detected gap and resolve it in place', `Automatic resume: <source> → ${name}`, 'load the target skill immediately without asking for confirmation', 'continue in the same conversation']
    : ['## Orquestrar a conversa', 'Transição automática:', 'Pendência detectada:', 'Retomada automática:', 'carregue imediatamente a skill de destino', 'sem pedir confirmação', 'mesma conversa']);
}

/** Regras do backlog (skill em inglês desde o 2.0). */
export const BACKLOG = {
  minimumHeading: '## Guarantee Minimum Capture',
  oneQuestion: ['ask one high-impact question per round via `questions_ask`'],
  reassess: ['Reassess the gaps after each answer'],
  essentials: ['perceived problem', 'affected/benefited person', 'expected outcome/value', 'enough context to distinguish it from similar requests', 'Do not create or update the backlog file while an essential element remains missing'],
  searchHeading: '## Search Duplicates and References',
  searchSources: ['Extract domain terms and obvious equivalents from the request', '`specs/backlog/*.md`', '`specs/<state>/*/spec.md`', '`docs/**/*.md`'],
  duplicate: ['possible duplicate', 'ask via `questions_ask` whether to update the existing item or record a distinct scope'],
  references: ['Related references'],
  mvp: ['## Reuse Confirmed MVP and Brand Context', 'specs/milestones/M01.md', 'Confirmed MVP records', 'Normalize explicit MVP statements into the corresponding backlog fields', 'do not ask for reconfirmation', 'Ask only for real gaps'],
  cycle: ['Run up to 8 questions per area', 're-read the entry, confirmed decisions, MVP/Brand records, and recent answers', 'stop as soon as every applicable gap is decided'],
  advance: ['Support `Advance` from round 1', 'close the area permanently, defer it, or keep answering'],
  advanceRecord: ['Área encerrada pelo usuário', 'Área adiada pelo usuário', '`Status: Draft`', '`Definition Gate: Pending`'],
  dataDiscovery: ['transition automatically to `specsfy-setup` (`data-discovery` mode) and resume once confirmed'],
  keepInbox: ['Never edit, move, or delete `specs/inbox/` captures'],
};
export const INBOX = {
  silent: ['Never ask questions or request confirmation', 'original text'],
  keep: ['Do not edit, move, or delete existing captures', 'Never move a capture to `specs/inbox/processed/`'],
};
export const VALIDATE_INBOX = {
  transition: '`specsfy specs transition <id> defined`',
  process: '`specsfy inbox process <capture> --spec <id>`',
  coverage: ['cover the entire original request', 'If any part of the original request remains uncovered, leave the capture in `specs/inbox/`'],
};
export const IMPLEMENT = {
  updateSpec: ['`specsfy-update-spec`: load it automatically whenever delivery discovers behavior not described in the spec'],
  modeSwitch: ['happen inside this skill without loading another skill', 'Announce the switch', 'without asking for confirmation'],
};
