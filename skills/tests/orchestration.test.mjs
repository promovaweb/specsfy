/** Preserva destinos de handoff, retomada e autorizações do contrato central. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT,read} from '../../tests/helpers.mjs';
import {assertOrchestration,IMPLEMENT} from '../../tests/skill-contracts.mjs';
const base=['specsfy-01-inbox','specsfy-02-backlog','specsfy-03-specify','specsfy-04-validate','specsfy-05-tasks','specsfy-06-implement','specsfy-update-spec'];
const normalize=text=>text.split(/\s+/).join(' ');
const source=path=>read('skills/'+path);
const skill=name=>source(name+'/SKILL.md');
const includes=(text,terms)=>{for(const term of terms)assert.ok(text.includes(term),term);};
test('framework define handoffs bidirecionais automáticos',()=>{
 const text=source('Spec.md');includes(text,['## Orquestração conversacional','Transição automática:','Retomada automática:','Pendência detectada:']);
 includes(normalize(text),['sem pedir confirmação','mesma conversa','não peça que a pessoa repita o comando','retorno']);
});
test('skills base aceitam carregamento por handoff',()=>{
 for(const name of base.slice(1)){
  const text=skill(name),metadata=source(name+'/agents/openai.yaml');
  // Nas skills em inglês o handoff fica na descrição; o prompt do metadado só chama a skill.
  assert.match(text.split('---')[1],/transição automática|on automatic handoff/,name);
  assertOrchestration(name);
  includes(metadata,['$'+name]);
 }
});
test('handoff automático mantém autorização de ações sensíveis',()=>{
 const text=normalize(source('Spec.md'));includes(text.toLowerCase(),['não peça confirmação para o handoff']);includes(text,['autorização específica','ações destrutivas','instalação de especialista']);
});
test('referências de especialistas distinguem carregamento e instalação',()=>{
 const references=readdirSync(join(ROOT,'skills')).filter(name=>existsSync(join(ROOT,'skills',name,'references'))).flatMap(name=>readdirSync(join(ROOT,'skills',name,'references')).filter(file=>/^specialists(-[a-z]+)?\.md$/.test(file)).map(file=>name+'/references/'+file));
 assert.equal(references.length,7);
 for(const path of references)includes(normalize(source(path)),['transição automática','mesma conversa','instal','npx skills add']);
});
test('especialista ausente exige autorização e instalação por npx',()=>{
 includes(normalize(source('Spec.md')),['autorização específica','npx skills add https://github.com/promovaweb/specsfy']);
});
test('ausência de RED reabre plano antes de TDD automático',()=>{
 includes(normalize(source('Spec.md')),['Plan Gate já estiver `Passed`']);
 includes(normalize(source('specsfy-06-implement/references/implement.md')),['retorne automaticamente para a skill `specsfy-05-tasks`']);
 includes(normalize(skill('specsfy-05-tasks')),['`Status: Defined`, or `Planned`/`Implementing` only when automatically replanning','Reopen Act III before editing an already-planned spec','Transition automatically to `specsfy-06-implement` in `tests` mode']);
});
test('cadeia principal e retornos críticos nomeiam seus destinos',()=>{
 const routes={'specsfy-01-inbox':'specsfy-02-backlog','specsfy-02-backlog':'specsfy-03-specify','specsfy-03-specify':'specsfy-04-validate','specsfy-04-validate':'specsfy-05-tasks','specsfy-05-tasks':'specsfy-06-implement','specsfy-06-implement':'specsfy-05-tasks','specsfy-update-spec':'specsfy-04-validate'};
 for(const [name,destination] of Object.entries(routes))includes(skill(name),['`'+destination+'`']);
 includes(normalize(skill('specsfy-06-implement')),IMPLEMENT.updateSpec);
 for(const name of ['specsfy-02-backlog','specsfy-04-validate','specsfy-05-tasks'])includes(skill(name),['specsfy-update-spec']);
});
test('update-spec é a entrada de mudanças tardias',()=>{
 const text=skill('specsfy-update-spec');
 includes(text.split('---')[1],['esqueceu','adicionar','remover','corrigir','mudar','spec existente']);
 includes(normalize(text),['não cria uma spec nova','não implementa','specsfy-02-backlog','specsfy-04-validate','specsfy-05-tasks']);
 includes(text,['analyze_change.mjs']);
});
