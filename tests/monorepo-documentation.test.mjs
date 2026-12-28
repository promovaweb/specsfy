/** Preserva rotas, exemplos e imagens da documentação oficial do monorepo. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,lstatSync,realpathSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {ROOT,linksTo,read,temporary,node} from './helpers.mjs';
const skill='.agents/skills/specsfy-monorepo-documentator';
const includes=(text,terms)=>{for(const term of terms)assert.ok(text.includes(term),term);};
const git=()=>execFileSync('git',['status','--short'],{cwd:ROOT,encoding:'utf8'});
test('skill local compartilha fonte entre Codex e Claude',()=>{
 assert.ok(existsSync(join(ROOT,skill,'SKILL.md')));const link=join(ROOT,'.claude/skills/specsfy-monorepo-documentator');assert.ok(lstatSync(link).isSymbolicLink());assert.equal(realpathSync(link),realpathSync(join(ROOT,skill)));
});
test('coletor reconhece checkout atual e não grava arquivos',()=>{
 const before=git(),result=node(join(ROOT,skill,'scripts/collect-monorepo-evidence.mjs'),['--workspace',ROOT]);assert.equal(result.status,0,result.stderr);
 const payload=JSON.parse(result.stdout);assert.equal(payload.workspace,'promovaweb/specsfy');assert.equal(payload.remote,'https://github.com/promovaweb/specsfy');assert.equal(payload.modules.length,8);assert.deepEqual(payload.changes,before.trimEnd().split('\n').filter(Boolean));assert.equal(git(),before);
});
test('coletor recusa diretório externo',t=>{
 const result=node(join(ROOT,skill,'scripts/collect-monorepo-evidence.mjs'),['--workspace',temporary(t)]);assert.notEqual(result.status,0);assert.match(result.stderr,/representa o monorepo Specsfy/);
});
test('documentador local não substitui documentador do consumidor',()=>{
 includes(read(skill+'/SKILL.md'),['documenta a metodologia','monorepo']);includes(read('skills/specsfy-documentator/SKILL.md'),['Keep `docs/` (technical code projection)']);
 const installer=(read('scripts/sync-example.mjs')+read('skills/inventory.json'));assert.ok(!installer.includes('specsfy-monorepo-documentator'));includes(installer,['"specsfy-documentator"']);assert.ok(!existsSync(join(ROOT,'skills/specsfy-monorepo-documentator')));
});
test('documentação publica rotas técnicas e de usuário',()=>{
 for(const path of [skill+'/references/documentation-standard.md','docs/develop/documentation.md'])includes(read(path),['docs/user/','docs/develop/']);includes(read('docs/README.md'),['develop/README.md']);
});
test('guia canônico de instalação cobre CLI e framework',()=>{
 for(const path of [skill+'/SKILL.md',skill+'/references/documentation-standard.md'])includes(read(path),['docs/user/installation.md']);
 const installation=read('docs/user/installation.md');includes(installation,['https://media.promovaweb.com/specsfy/install.sh','bash -s -- --beta','SHA-256','specsfy --version','specsfy install --project .','specsfy skills list','specsfy progress --project .','## Corrija falhas comuns','.agents/skills/specsfy-01-inbox','.specsfy/Spec.md']);
 // O Designfy externo e a autenticação no GitHub para baixá-lo saíram no 2.0: a família de design vem no framework.
 includes(installation,['já\nvêm integrados ao próprio binário e às skills do framework','specsfy agents kit install','specsfy update --check']);assert.ok(!installation.includes('promovaweb/designfy'));
 for(const term of ['## Papel','### Pré-requisitos','uv tool install','git+https://github.com/promovaweb/specsfy','## Atualize quando','## Não use para','## Fonte da verdade e precedência','.specsfy/templates/Inbox.md'])assert.ok(!installation.includes(term),term);
 includes(read('docs/user/README.md'),['[Instalação](installation.md)']);includes(read('docs/user/cli.md'),['[guia de instalação](installation.md)']);
});
test('entrada pública e guias cobrem a jornada na ordem do fluxo',()=>{
 const entry=read('specsfy/README.md'),router=read('docs/user/README.md');
 includes(entry,['https://media.promovaweb.com/specsfy/install.sh','specsfy --version','specsfy install --project .','specsfy upgrade','specsfy skills update --project .','specsfy-01-inbox','specsfy-02-backlog','Ato I — Definir','Ato II — Projetar e provar','Ato III — Entregar','specsfy progress --project .','## Dicas para usar o CLI','specsfy --help','specsfy progress --project . --json','specsfy progress --project . --watch','Nada é instalado ou removido antes da confirmação com `y`']);
 const flow=['specsfy-01-inbox','specsfy-02-backlog','specsfy-03-specify','specsfy-04-validate','specsfy-05-tasks','specsfy-06-implement','specsfy-update-spec','specsfy-interviewer'];
 for(const text of [entry,read('docs/user/getting-started.md')]){
 includes(text,['specs/inbox/2026-07-28-143205-pagina-boas-vindas.md','specs/backlog/0001-pagina-boas-vindas.md','specs/<estado>/0001-pagina-boas-vindas/spec.md','READY','Reviewing',...flow]);for(const term of ['<?php','Route::','test('])assert.ok(!text.includes(term));const positions=flow.map(term=>text.indexOf(term));assert.deepEqual(positions,[...positions].sort((a,b)=>a-b));
 }
 const guides={'getting-started.md':['specsfy-01-inbox','Definition Gate'],'update-spec.md':['specsfy-update-spec','esqueci','adicionar','remover','corrigir','mudar'],'advanced-usage.md':['--detected','--specialist'],'../develop/modules.md':['specsfy/','docs/','skills/','specialists/','hermes/','example/','brand/','promovaweb/specsfy','promovaweb/specsfy-cli'],'credits.md':['Promovaweb','Luiz Eduardo Oliveira Fonseca'],'laravel.md':['specsfy-specialist-laravel','artisan','composer.json'],'nextjs.md':['specsfy-specialist-nextjs','next.config','package.json']};
 for(const [file,terms] of Object.entries(guides)){assert.ok(linksTo(router,file),file);includes(read('docs/user/'+file),terms);}
});
// O código do binário é privado: a porta de entrada é o instalador público, nunca um link que pede login.
test('download público usa o instalador canônico e não leva ao repositório privado',()=>{
 for(const path of ['README.md','specsfy/README.md','skills/README.md','docs/user/installation.md']){const text=read(path);includes(text,['https://media.promovaweb.com/specsfy/install.sh']);assert.ok(!text.includes('github.com/promovaweb/specsfy-cli'),path);assert.ok(!text.includes('https://get.specsfy.dev'));}
});
test('guia CLI publica imagens PNG e sequência fornecida',()=>{
 const screenshots=[['cli-dash.png','Dashboard Home'],['cli-backlogs.png','Backlogs'],['cli-specs.png','Specs'],['cli-skills.png','Skills']];
 for(const [file,alt] of screenshots){const bytes=readFileSync(join(ROOT,'docs/user/assets/cli',file));assert.deepEqual(bytes.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]));includes(read('docs/user/cli.md'),[`![${alt}](assets/cli/${file})`]);}
 includes(read('specsfy/README.md'),['![Dashboard Home do Specsfy](../docs/user/assets/cli/cli-dash.png)']);
});
