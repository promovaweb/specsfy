/**
 * Compatibilidade com Claude Code, Codex, Antigravity CLI e OpenCode (spec 0025 do CLI).
 *
 * A menção `$specsfy-*` é sintaxe exclusiva do Codex. Fora de `agents/openai.yaml`,
 * lido só pelo Codex, as fontes citam a skill pelo nome entre crases. Todo
 * `npx skills add` documentado instala para os quatro agentes.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {join,relative,extname,basename} from 'node:path';
import {ROOT,read} from './helpers.mjs';

const roots=['skills','specialists','docs','specsfy','README.md','cli/src','cli/docs','cli/README.md','.agents'];
const ignored=new Set(['node_modules','tests','assets','dist']);
const suffixes=new Set(['.md','.mjs','.ts','.json','.yaml']);
const AGENTS='--agent claude-code --agent codex --agent antigravity-cli --agent opencode';

function walk(path){
  const absolute=join(ROOT,path);
  let entries;
  try{entries=readdirSync(absolute,{withFileTypes:true});}catch{return suffixes.has(extname(path))?[path]:[];}
  return entries.flatMap(entry=>ignored.has(entry.name)?[]:entry.isDirectory()?walk(join(path,entry.name)):suffixes.has(extname(entry.name))?[join(path,entry.name)]:[]);
}
const sources=roots.flatMap(walk).filter(path=>basename(path)!=='openai.yaml'&&!path.endsWith('skills.gen.ts')).map(path=>relative(ROOT,join(ROOT,path)));

test('as fontes citam skills sem a menção exclusiva do Codex', () => {
  const offenders=sources.flatMap(path=>read(path).split('\n').map((line,index)=>[path,index+1,line]).filter(([, ,line])=>/(?<![\w$\\])\$specsfy-/u.test(line)).map(([file,line])=>`${file}:${line}`));
  assert.deepEqual(offenders,[]);
});

test('o Spec.md explica a citação neutra para os agentes suportados', () => {
  const spec=read('skills/Spec.md');
  for(const fragment of ['Claude Code','Codex','Antigravity CLI','OpenCode','use a skill']) assert.ok(spec.includes(fragment),fragment);
});

test('todo npx skills add documentado instala para os quatro agentes', () => {
  const offenders=sources.flatMap(path=>{
    const text=read(path).replace(/\\\n\s*/gu,' ');
    return [...text.matchAll(/npx skills add [^\n`]*?--full-depth/gu)].filter(match=>!match[0].includes(AGENTS)).map(match=>`${path}: ${match[0].slice(0,80)}`);
  });
  assert.deepEqual(offenders,[]);
});
