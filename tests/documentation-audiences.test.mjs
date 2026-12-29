/** Preserva os percursos de usuário e desenvolvimento e sua cobertura pública. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {ROOT,linksTo,read} from './helpers.mjs';
const includes=(text,terms)=>{for(const term of terms)assert.ok(text.includes(term),term);};
const user=path=>read('docs/user/'+path),develop=path=>read('docs/develop/'+path);
const base=['specsfy-00-mvp','specsfy-01-inbox','specsfy-02-backlog','specsfy-03-specify','specsfy-04-validate','specsfy-05-tasks','specsfy-06-implement','specsfy-update-spec','specsfy-interviewer','specsfy-milestones','specsfy-mockup-review','specsfy-changelog','specsfy-bug-report','specsfy-bug-fix'];
test('docs contém somente as árvores user e develop',()=>{
 assert.deepEqual(readdirSync(join(ROOT,'docs'),{withFileTypes:true}).filter(entry=>entry.isDirectory()).map(entry=>entry.name).sort(),['develop','user']);assert.ok(existsSync(join(ROOT,'docs/README.md')));
});
test('portal do usuário cobre a jornada completa',()=>{
 const portal=user('README.md');
 const routes={'Instalação':'installation.md','Primeiro projeto':'getting-started.md','Metodologia':'method.md','Inbox':'inbox.md','CLI e TUI':'cli.md','Informações permanentes do projeto':'project-context.md','Especialistas':'specialists.md','Documentação do sistema':'system-documentation.md','Mudanças posteriores':'update-spec.md','Laravel':'laravel.md','Next.js':'nextjs.md','Skills base':'skills/README.md','Milestones':'milestones.md'};
 for(const [label,target] of Object.entries(routes)){includes(portal,[label]);assert.ok(linksTo(portal,target),target);assert.ok(existsSync(join(ROOT,'docs/user',target)));}
 includes(portal.toLowerCase(),['ideia','especificação','teste','implementação','progresso','exemplo']);
});
test('referência do método explica os contratos transversais',()=>{
 includes(user('method-reference.md'),['## A spec como registro único (`spec.md` e `spec.json`)','## Conteúdo do Ato I no `spec.md`','## Effort','| Effort | Perfil exibido |','Para recalibrar depois de uma nova descoberta','O número não representa horas, custo nem prazo prometido','## Estados e transições','### Retornos permitidos','## Os quatro atos e seus gates','### Ato I e Definition Gate','### Ato II e Mockup Gate','### Ato III e Plan Gate','### Ato IV e Delivery Gate','## Fases da milestone','## Identificadores e rastreabilidade','## Tarefas, perguntas e progresso','## Dúvidas frequentes']);
});
test('guia de documentação explica geração e manutenção',()=>{
 includes(user('system-documentation.md'),['## O que esta documentação explica','## O que é gerado e o que é preservado','## Como ler cada documento','## Procedimento depois de uma mudança','## Situações que impedem a conclusão','docs/architecture.md','docs/database.md','docs/flows.md','docs/testing.md','docs/integrations.md','.specsfy/PACKAGES.md']);
});
const routes={install:'installation.md',skills:'cli.md','specs transition':'cli.md','specs migrate':'cli.md','specs effort':'method-reference.md',progress:'cli.md',milestones:'milestones.md',test:'cli.md',tui:'cli.md',config:'cli.md',gate:'cli.md',verify:'cli.md',mcp:'cli.md'};
test('cada comando público do CLI tem rota documental',()=>{
 for(const [command,route] of Object.entries(routes))includes(user(route),['specsfy '+command]);
});
// O registry do binário é a fonte: com o specsfy-cli ao lado (SPECSFY_CLI_DIR, padrão ../specsfy-cli),
// a descrição OpenCLI confirma que cada command documentado existe. Sem a pasta, a conferência é pulada.
const cliDir=resolve(ROOT,process.env.SPECSFY_CLI_DIR?.trim()||'../specsfy-cli');
const launcher=[join(cliDir,'bin/specsfy')].find(path=>existsSync(path));
test('commands documentados existem no registry do binário',{skip:launcher?false:'specsfy-cli ausente; defina SPECSFY_CLI_DIR'},()=>{
 const tree=JSON.parse(execFileSync(process.execPath,[launcher,'--opencli'],{encoding:'utf8',maxBuffer:16*1024*1024}));
 const paths=new Set();const walk=(node,prefix)=>{for(const child of node.commands??[]){const path=[...prefix,child.name].join(' ');paths.add(path);walk(child,[...prefix,child.name]);}};walk(tree.command,[]);
 for(const command of Object.keys(routes))assert.ok(paths.has(command),command);
});
test('glossário define o vocabulário transversal',()=>{
 includes(develop('context/glossary.md'),['Estado operacional','Status','Transição','Effort','Definition Gate','Plan Gate','Delivery Gate','Rastreabilidade','Projeção de progresso','Contexto persistente','Documentação reconstruída'].map(term=>`| ${term} |`));
});
test('cada skill base tem página aprofundada e acessível',()=>{
 const index=user('skills/README.md');
 for(const name of base){includes(index,[`](${name}.md)`]);includes(user('skills/'+name+'.md'),['`'+name+'`','## Quando usar','## Como descrever a tarefa','## Exemplo passo a passo','## O que esperar','## Erros comuns','## Próximo passo','```text']);}
});
test('percurso develop explica como modificar o framework',()=>{
 const required={'README.md':['agentes','humanos','contribuir'],'methodology.md':['Specsfy/2.0','Ato I','Ato II','Ato III','Definition Gate','Plan Gate','Delivery Gate'],'contributing.md':['RED','GREEN','owner','regressão','documentação'],'skills.md':['SKILL.md','description','agents/openai.yaml','handoff'],'cli.md':['promovaweb/specsfy-cli','framework.json','TypeScript','catálogo','GitHub','fingerprint']};
 for(const [path,terms] of Object.entries(required))includes(develop(path),terms);
 for(const path of ['context/README.md','context/documentation.md','context/architecture/modules.md','context/architecture/dependencies.md','context/engineering/testing.md','context/data/privacy.md','context/flows/README.md','decisions/README.md'])assert.ok(existsSync(join(ROOT,'docs/develop',path)),path);
});
test('AGENTS e contextos governam os dois públicos',()=>{
 includes(read('AGENTS.md'),['docs/README.md','apenas o roteador','conteúdo temático','docs/user/','linguagem simples','docs/develop/','agentes e humanos','atualize os dois percursos']);
 includes(develop('context/README.md'),['documentation.md']);includes(develop('context/documentation.md'),['docs/README.md','docs/user/','docs/develop/','uma página por skill base','linguagem simples','agentes e humanos','ambos os percursos']);
});
