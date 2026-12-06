/** Preserva seleção de requisitos, drafts e pendências na importação do MVP. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT,temporary,put,node} from '../../tests/helpers.mjs';
const importer=join(ROOT,'skills/specsfy-milestones/scripts/importar_mvp.mjs');
const includes=(text,terms)=>{for(const term of terms)assert.ok(text.includes(term),term);};
function run(t,text){const root=temporary(t);put(root,'MVP.md',text);const result=node(importer,['--root',root]);assert.equal(result.status,0,result.stderr);const output=JSON.parse(result.stdout);return {root,output,read:path=>readFileSync(join(root,path),'utf8')};}
function counts(root,n){
 assert.equal(readdirSync(join(root,'specs/backlog')).filter(name=>name.endsWith('.md')).length,n);
 assert.equal(readdirSync(join(root,'specs/draft')).filter(name=>existsSync(join(root,'specs/draft',name,'spec.md'))).length,n);
 assert.ok(!existsSync(join(root,'specs/inbox')));
}
test('cada tema de desenvolvimento gera uma spec Draft',t=>{
 const {root,output}=run(t,'# MVP\n\n## Cadastro\n\nProblema: dados dispersos.\n\n## Consulta\n\nResultado: consultar registros.\n');
 assert.equal(output.items.length,2);counts(root,2);
 const actual=readdirSync(join(root,'specs/draft')).map(name=>join(root,'specs/draft',name,'spec.md')).sort();
 assert.deepEqual(output.items.map(item=>join(root,item.spec)).sort(),actual);
});
test('tema completo gera backlog promovido e draft válido sem implementar',t=>{
 const {root,output,read}=run(t,'# MVP\n\n## Cadastro de clientes\n\nProblema: a equipe perde tempo procurando dados espalhados.\n\nPúblico: pessoas responsáveis pelo atendimento.\n\nResultado: o sistema deve permitir consultar os dados em um único lugar.\n\nContexto: durante o atendimento de cada cliente.\n\nMenus: menu principal com Clientes para /clientes.\n');
 assert.equal(output.items.length,1);counts(root,1);
 const item=output.items[0],backlog=read(item.backlog),spec=read(item.spec);
 includes(backlog,['## Defaults aplicados automaticamente','| Status | Promoted |',`| Spec promovida | \`${item.spec}\` |`,'menu principal com Clientes para /clientes']);
 includes(spec,['a equipe perde tempo procurando dados espalhados','pessoas responsáveis pelo atendimento','#### Menus e navegação principal','menu principal com Clientes para /clientes','| Status | Draft |','| Definition Gate | Pending |','Pendente:']);
 const milestone=read(output.milestone);includes(milestone,['## Triagem da importação']);assert.ok(!milestone.includes('a equipe perde tempo procurando dados espalhados'));assert.ok(!existsSync(join(root,'src')));
 const validation=node(join(ROOT,'skills/specsfy-04-validate/scripts/validate_spec.mjs'),[join(root,item.spec),'--allow-draft']);assert.equal(validation.status,0,validation.stdout+validation.stderr);
});
test('campos não respondidos ficam pendentes',t=>{
 const {output,read}=run(t,'## Consulta de registros\n\nA aplicação deve consultar registros.\n');
 includes(read(output.items[0].spec),['Pendente: o MVP não declara o problema percebido','Pendente: o MVP não identifica a pessoa afetada','Pendente: o MVP não declara o resultado ou valor esperado','Pendente: o MVP não declara os menus ou a navegação principal','| Definition Gate | Pending |']);
});
test('temas de contexto ficam fora do backlog e das specs',t=>{
 const {root,output,read}=run(t,'# MVP\n\n## Visão do produto\n\nUma solução simples para organizar o trabalho.\n\n## Público-alvo\n\nEquipes pequenas.\n\n## Cadastro de clientes\n\nO sistema deve permitir cadastrar clientes.\n');
 assert.equal(output.items.length,1);assert.equal(output.items[0].title,'Cadastro de clientes');counts(root,1);
 const milestone=read('specs/milestones/M01.md');for(const term of ['Uma solução simples para organizar o trabalho.','Equipes pequenas.'])assert.ok(!milestone.includes(term));
});
test('importa somente requisito de desenvolvimento do MVP misto',t=>{
 const {root,output,read}=run(t,'# MVP\n\n## Modelo de negócio\n\nAssinatura mensal para equipes comerciais.\n\n## Cadastro de clientes\n\nO sistema deve permitir criar, consultar e editar clientes.\n');
 counts(root,1);assert.equal(output.items.length,1);assert.equal(output.items[0].title,'Cadastro de clientes');includes(read(output.items[0].backlog),['Cadastro de clientes']);
 for(const term of ['Modelo de negócio','Assinatura mensal'])assert.ok(!read(output.milestone).includes(term));
});
test('MVP exclusivamente comercial não cria backlog ou specs',t=>{
 const {root,output,read}=run(t,'# MVP\n\n## Público-alvo\n\nAgências de marketing de pequeno porte.\n\n## Modelo de negócio\n\nCobrança por assinatura mensal.\n\n## Métricas de sucesso\n\nCriar uma carteira com 100 clientes ativos.\n');
 assert.deepEqual(output.items,[]);for(const path of ['specs/inbox','specs/backlog','specs/draft'])assert.ok(!existsSync(join(root,path)));
 assert.ok(!read(output.milestone).includes('Agências de marketing'));
});
test('o tema livre preserva checkbox e tags das linhas de tarefa do modelo',t=>{
 const {output,read}=run(t,'# MVP\n\n## Cadastro de clientes\n\nO sistema deve permitir cadastrar clientes.\n');
 const spec=read(output.items[0].spec);
 assert.ok(!/Pendente:\s+T\d{3}/u.test(spec),'linha de tarefa trocada por Pendente');
 assert.ok(!spec.includes('Pendente: TEST'),'tag [TEST] trocada');
 const tasks=spec.split('\n').filter(line=>/^\s*- \[[ xX~!]\] T\d{3}/u.test(line));
 assert.ok(tasks.length>0,'o modelo perdeu as linhas de tarefa');
 for(const line of tasks)assert.ok(!line.includes('Pendente:'),line);
});
const structured=readFileSync(join(ROOT,'skills/specsfy-00-mvp/examples/MVP.md'),'utf8');
function runStructured(t,text,flow){
 const root=temporary(t);put(root,'MVP.md',text);
 if(flow)put(root,'.specsfy/project.json',JSON.stringify({schema:'specsfy.project/1',flow,phase:'mvp',stack:{backend:'laravel-php'},history:[]}));
 const result=node(importer,['--root',root]);assert.equal(result.status,0,result.stderr);
 return {root,output:JSON.parse(result.stdout),read:path=>readFileSync(join(root,path),'utf8')};
}
test('MVP estruturado: uma spec por funcionalidade, [negócio] só no MVP.md e MVP no backlog',t=>{
 const {root,output,read}=runStructured(t,structured);
 assert.equal(output.flow,'classic');assert.equal(output.phases,false);
 assert.deepEqual(output.items.map(item=>item.mvp),['MVP-001','MVP-002','MVP-003','MVP-004','MVP-005','MVP-006','MVP-007','MVP-008','MVP-009','MVP-010']);
 assert.deepEqual(output.business,['Definir o preço do plano pago.']);
 assert.deepEqual(output.counts,{features:11,screens:10,entities:5,patterns:7});
 counts(root,10);
 assert.ok(!existsSync(join(root,'specs/backlog')) || readdirSync(join(root,'specs/backlog')).every(name=>!read(`specs/backlog/${name}`).includes('preço do plano')));
 const customers=output.items.find(item=>item.mvp==='MVP-003');
 assert.deepEqual(customers.screens,['/customers','/customers/create']);assert.deepEqual(customers.entities,['Cliente']);
 assert.equal(customers.title,'Cadastro de clientes');
 assert.match(customers.spec,/specs\/draft\/0003-cadastro-de-clientes\/spec\.md$/u);assert.match(customers.backlog,/specs\/backlog\/0003-cadastro-de-clientes\.md$/u);
 assert.ok(output.items.every(item=>!/mvp-\d/u.test(item.spec)&&!/mvp-\d/u.test(item.backlog)),'slug sem o prefixo mvp-NNN');
 includes(read(customers.backlog),['| MVP | MVP-003 |','| Milestones | M01 |','| Status | Promoted |','## Registros confirmados no MVP']);
 const spec=read(customers.spec);
 includes(spec,['**Lista de clientes** — rota `/customers`','**Cliente** (Mapa de entidades do `MVP.md`)','Padrões adotados no `MVP.md`','MVP-003: A recepção cadastra um cliente','| Milestones | M01 |']);
 assert.ok(!spec.includes('Fases do fluxo mockup-first'));
 assert.ok(!spec.includes('Pendente:   T'),'linhas de tarefa preservadas');
 const json=JSON.parse(read(customers.spec.replace(/spec\.md$/u,'spec.json')));
 assert.equal(json.schema,'specsfy.spec/1');assert.deepEqual(json.mvp,['MVP-003']);assert.deepEqual(json.entities,['Cliente']);
 assert.deepEqual(json.screens.map(screen=>screen.route),['/customers','/customers/create']);assert.equal(json.phases,undefined);
 includes(read(output.milestone),['Funcionalidades importadas: 10','Itens de negócio, mantidos só no `MVP.md`: 1.','Fluxo `classic`']);
});
test('MVP estruturado: existente não gera backlog nem spec; parcial registra o contexto; mockup-first separa as fases',t=>{
 const text=structured
  .replace('- MVP-001 **Conta','- MVP-001 `existente` **Conta')
  .replace('- MVP-003 **Cadastro','- MVP-003 `parcial` **Cadastro')
  .replace('encontra depois pela busca.','encontra depois pela busca. Fonte: `routes/web.php:41`.');
 const {root,output,read}=runStructured(t,text,'mockup-first');
 assert.equal(output.flow,'mockup-first');assert.equal(output.phases,true);
 assert.ok(!output.items.some(item=>item.mvp==='MVP-001'));
 assert.deepEqual(output.skipped.map(item=>item.mvp),['MVP-001']);
 counts(root,9);
 includes(read(output.milestone),['sem backlog nem spec de construção: MVP-001','Fluxo `mockup-first`']);
 const customers=output.items.find(item=>item.mvp==='MVP-003');
 assert.equal(customers.situation,'parcial');
 const spec=read(customers.spec);
 includes(spec,['#### Fases do fluxo mockup-first','**Fase de interface (`mockup`)**','das telas `/customers`, `/customers/create`','**Fase de servidor (`backend`)**','`specsfy backend contract`','está `parcial` no `MVP.md`','`routes/web.php:41`']);
 assert.ok(spec.indexOf('#### Fases do fluxo mockup-first')>spec.indexOf('### 14. Tarefas'));
 const json=JSON.parse(read(customers.spec.replace(/spec\.md$/u,'spec.json')));
 assert.deepEqual(json.phases,{interface:{phase:'mockup',routes:['/customers','/customers/create']},backend:{phase:'backend',requires:'mockup.approvedAt'}});
 const routine=output.items.find(item=>item.mvp==='MVP-009');
 assert.deepEqual(routine.screens,[]);includes(read(routine.backlog),['Telas: nenhuma no Mapa de telas']);
});
test('MVP estruturado sem título curto: slug com no máximo cinco palavras, sem artigo nem preposição nas pontas',t=>{
 const text=structured.replace(/- MVP-003 \*\*Cadastro de clientes\*\*: a recepção/u,'- MVP-003 A recepção');
 const {output}=runStructured(t,text);
 const customers=output.items.find(item=>item.mvp==='MVP-003');
 assert.equal(customers.title,'A recepção cadastra um cliente com nome, telefone e e-mail');
 assert.match(customers.spec,/0003-recepcao-cadastra-um-cliente\/spec\.md$/u);
});
