/**
 * Garante que skills e guia do usuário tratam `spec.md` como fonte das seções
 * da spec e `spec.json` como arquivo operacional gravado apenas pelo binário.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from '../../tests/helpers.mjs';

const TARGET_SKILLS = [
  'specsfy-03-specify',
  'specsfy-04-validate',
  'specsfy-05-tasks',
  'specsfy-06-implement',
  'specsfy-system',
  'specsfy-docs',
];

const TARGET_USER_DOCS = [
  'docs/user/getting-started.md',
  'docs/user/method.md',
  'docs/user/method-reference.md',
  'docs/user/migration-v2.md',
  'docs/user/languages.md',
];

function collectTargetFiles() {
  const files = [];
  for (const skill of TARGET_SKILLS) {
    files.push(`skills/${skill}/SKILL.md`);
    const refsDir = join(ROOT, 'skills', skill, 'references');
    if (existsSync(refsDir)) {
      for (const entry of readdirSync(refsDir).filter((f) => f.endsWith('.md')).sort()) {
        files.push(`skills/${skill}/references/${entry}`);
      }
    }
  }
  for (const doc of TARGET_USER_DOCS) {
    files.push(doc);
  }
  return files;
}

const FORBIDDEN_PATTERNS = [
  { label: 'referência a spec.json#contract', re: /spec\.json#contract/i },
  { label: 'comando inexistente specsfy specs ...', re: /specsfy specs \.\.\./i },
  { label: 'promessa de spec.md gerado de spec.json (en)', re: /spec\.md`?\s+is\s+\*{0,2}(?:generated|rendered)\*{0,2}\s+from\s+`?spec\.json/i },
  { label: 'referência a generated/rendered spec.md (en)', re: /(?:its\s+)?(?:generated|rendered)\s+`spec\.md`/i },
  { label: 'tarefas renderizadas de spec.json em spec.md (en)', re: /lives?\s+in\s+`spec\.json`\s+and\s+renders?\s+into\s+`spec\.md`/i },
  { label: 'spec.json como fonte canônica do contrato (en)', re: /`spec\.json`\s+is\s+the\s+(?:canonical\s+)?(?:structured\s+)?source\s+of\s+the\s+\*{0,2}contract/i },
  { label: 'blocos estruturados gerados/renderizados de spec.json (pt)', re: /blocos\s+estruturados\s+são\s+(?:gerados|renderizados)\s+a\s+partir\s+do\s+`spec\.json`/i },
  { label: 'spec.json como fonte dos blocos do contrato (pt)', re: /`spec\.json`:?\*{0,2}\s+(?:guarda\s+os\s+blocos\s+estruturados\s+do\s+contrato|fonte\s+dos\s+\d+\s+blocos\s+estruturados)/i },
  { label: 'contrato estruturado em spec.json (pt)', re: /(?:contrato\s+(?:da\s+entrega\s+é\s+)?estruturado\s+em|blocos\s+(?:aplicáveis|estruturados)\s+do\s+contrato\s+em)\s+`spec\.json`/i },
  { label: 'parser lê marcadores em vez de títulos (en/pt)', re: /(?:parser\s+reads\s+markers|parser\s+lê\s+sempre\s+os\s+marcadores|Specsfy\s+lê\s+os?\s+marcador(?:es)?\s+e\s+nunca)/i },
];

test('nenhuma skill ou página do guia promete spec.md gerado de spec.json nem gravação de blocos no spec.json', () => {
  const violations = [];
  for (const rel of collectTargetFiles()) {
    const content = read(rel);
    const lines = content.split(/\r?\n/);
    lines.forEach((line, index) => {
      for (const { label, re } of FORBIDDEN_PATTERNS) {
        if (re.test(line)) {
          violations.push(`${rel}:${index + 1} [${label}] -> ${line.trim()}`);
        }
      }
    });
  }
  assert.deepEqual(
    violations,
    [],
    `Encontradas ${violations.length} promessas incompatíveis com spec.md como fonte:\n${violations.join('\n')}`,
  );
});

test('skills do ciclo (03 a 06) declaram spec.md como fonte das seções e spec.json gravado só pelo binário', () => {
  for (const skill of ['specsfy-03-specify', 'specsfy-04-validate', 'specsfy-05-tasks', 'specsfy-06-implement']) {
    const content = read(`skills/${skill}/SKILL.md`);
    assert.match(content, /`spec\.md`/i, `${skill} deve referenciar spec.md`);
    assert.match(content, /never\s+hand-edit(?:ing|s)?\s+`spec\.json`|never\s+edit(?:ing|s)?\s+`spec\.json`\s+by\s+hand/i, `${skill} deve proibir editar spec.json à mão`);
  }
  assert.match(read('skills/specsfy-03-specify/SKILL.md'), /18\s+numbered\s+`###`/i, 'specsfy-03-specify deve citar os 18 títulos ### numerados');
  assert.match(read('skills/specsfy-05-tasks/SKILL.md'), /section\s+14\s+of\s+`spec\.md`/i, 'specsfy-05-tasks deve indicar seção 14 do spec.md para tarefas');
});

test('guia do usuário descreve spec.md como fonte, spec.json operacional e classic apenas como leitura legada', () => {
  const method = read('docs/user/method.md');
  const methodRef = read('docs/user/method-reference.md');
  const migration = read('docs/user/migration-v2.md');

  assert.match(method, /`spec\.md`[\s\S]{0,160}fonte/i, 'method.md deve indicar spec.md como fonte');
  assert.match(method, /18\s+títulos\s+`###`/i, 'method.md deve mencionar os 18 títulos ### numerados');
  assert.match(method, /`spec\.json`[\s\S]{0,200}binário/i, 'method.md deve explicar que só o binário grava spec.json');

  assert.match(methodRef, /`spec\.md`[\s\S]{0,160}fonte/i, 'method-reference.md deve indicar spec.md como fonte');
  assert.match(methodRef, /18\s+títulos\s+`###`/i, 'method-reference.md deve mencionar os 18 títulos ### numerados');
  assert.match(methodRef, /`spec\.json`[\s\S]{0,200}binário/i, 'method-reference.md deve explicar que só o binário grava spec.json');

  assert.match(migration, /`classic`[\s\S]{0,160}sem\s+`\.specsfy\/project\.json`/i, 'migration-v2.md deve explicar classic apenas como leitura de projeto antigo sem .specsfy/project.json');
});
