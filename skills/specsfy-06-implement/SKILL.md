---
name: specsfy-06-implement
description: "Entrega uma spec planejada em dois modos. Modo tests, usa o Gherkin da spec para escrever testes TDD executáveis, provar RED antes da implementação, conduzir RED-GREEN-REFACTOR e auditar a rastreabilidade entre spec.md e testes nas seções 11 a 13, sem executar Gherkin nem .feature e sem inventar comportamento. Modo implement, executa as tarefas da seção 14 de spec.md em ordem de dependência, escreve o código de produção a partir de testes em RED, registra a comprovação na spec e fecha o Delivery Gate. Use quando o usuário pedir TDD, BDD, testes derivados da especificação, rastreabilidade ou ciclo RED-GREEN-REFACTOR, quando pedir para implementar, executar, continuar a próxima tarefa pronta ou concluir uma feature planejada, e quando uma transição automática pedir materialização, RED ou verificação de testes, ou iniciar ou retomar a entrega. Não use para apenas decompor tarefas (use specsfy-05-tasks) ou mudar o comportamento acordado (use specsfy-update-spec)."
---

# Testar e implementar a especificação

Esta skill é a etapa 06 do ciclo e reúne os dois trabalhos da entrega: escrever
os testes TDD a partir do Gherkin da spec, com RED observado, e executar as
tarefas da seção 14 até GREEN, com as provas de entrega. Identifique o modo
pelo pedido, leia a referência do modo por inteiro e siga somente ela.

## Preparação obrigatória

Antes de executar esta skill, carregue obrigatoriamente a skill `specsfy-setup` na
raiz do projeto. Em handoff automático, carregue-o de novo antes desta etapa.
Reutilize a raiz confirmada na conversa e não prossiga se o setup apontar uma
pendência.

## Modo de interação

Modo de interação: `perguntas`.
Antes de formular qualquer pergunta, leia e aplique o
`Contrato de perguntas numeradas` de `.specsfy/Spec.md`. Pergunte somente o
que a spec e o projeto não respondem. A pergunta típica desta skill é qual
runner adotar em projeto Node sem PHP.

## Escolher o modo

| Modo | Quando o pedido indica | Leia e siga |
| --- | --- | --- |
| `tests` | TDD, BDD, testes derivados da spec, RED, ciclo RED-GREEN-REFACTOR, rastreabilidade ou auditoria de aceite; `specsfy-05-tasks` pediu o predecessor TDD de uma fatia | [references/tests.md](references/tests.md) |
| `implement` | implementar, executar, continuar a próxima tarefa pronta ou concluir uma feature com `Plan Gate: Passed` | [references/implement.md](references/implement.md) |
| `mockup` | fluxo `mockup-first`, fase `specification` ou `mockup`, tarefa da fase de interface: página Inertia, componente, story, dados com Faker e rota no `mockup/routes.json` | [references/implement.md](references/implement.md) e [references/mockup.md](references/mockup.md) |
| `servidor` | fluxo `mockup-first`, fase `backend`, depois da aprovação do mockup | [references/implement.md](references/implement.md) e [references/servidor.md](references/servidor.md) |

1. Leia o cabeçalho da spec quando o pedido não deixar o modo claro. Com
   `Status: Defined` e `Plan Gate: Pending`, o modo é `tests`, no passo
   `prepare`. Selecione a tarefa com `specsfy tasks next <spec> --phase red`
   quando o handoff não indicar um ID. Com `Status: Planned` ou `Implementing` e `Plan Gate: Passed`,
   o modo é `implement`.
2. No fluxo `mockup-first`, informado por `specsfy project show` (tool
   `project_show`), a execução usa o modo `mockup` antes da aprovação do
   mockup e o modo `servidor` na fase `backend`. No fluxo `classic`, ou sem
   `.specsfy/project.json`, os modos são só `tests` e `implement`.
3. Se ainda houver mais de uma leitura razoável, pergunte qual modo a pessoa
   quer, pelo `Contrato de perguntas numeradas`.
4. Um modo encaminha ao outro. O `implement` passa pelo `tests` em toda tarefa
   `[TEST]` e na verificação final de rastreabilidade e aceite. O `tests`
   devolve ao `implement` quando o RED da fatia está registrado e a tarefa de
   produção pode começar.

## Especialistas

Antes de cada tarefa, consulte a seção 8 da spec e os itens `Especialista:`
da tarefa. Carregue os especialistas aplicáveis no modo indicado e siga o
`Quando usar` de cada um. Use
[specialists-implement.md](references/specialists-implement.md) em
`implement` e [specialists-tests.md](references/specialists-tests.md) em
`tests`, inclusive ao trocar de modo durante a mesma tarefa.

## Trocar de modo

A troca entre `tests` e `implement` acontece dentro desta skill, sem carregar
outra. Anuncie `Troca de modo: <origem> → <destino> — motivo: <motivo> —
resultado esperado: <resultado>`, leia a referência do novo modo antes de
continuar e siga na mesma conversa, sem pedir confirmação. Ao voltar, anuncie
`Retomada do modo: <destino> → <origem> — pendência resolvida: <resultado>`.
A raiz confirmada na skill `specsfy-setup` continua valendo na troca.

## Orquestrar a conversa

Siga a seção `Orquestração conversacional` de `.specsfy/Spec.md`. Resumo:

- Pendência dentro do escopo: anuncie
  `Pendência detectada: <descrição> — ação: resolvendo nesta etapa` e resolva.
- Troca de responsabilidade: anuncie `Transição automática:
  specsfy-06-implement → <destino> — motivo: <motivo> — resultado esperado:
  <resultado>` e carregue imediatamente a skill de destino, sem pedir
  confirmação nem repetir o comando. Continue na mesma conversa.
- Correção concluída: anuncie `Retomada automática: <destino> →
  specsfy-06-implement — pendência resolvida: <resultado>` e retome.

Reavalie o estado depois de cada handoff para não entrar em ciclo. O handoff
dispensa confirmação; ações sensíveis continuam exigindo autorização
específica.

Destinos mais comuns: `specsfy-05-tasks` quando falta tarefa, predecessor TDD
ou RED em um plano antes aprovado, e depois do RED do passo `prepare`;
`specsfy-documentator` depois de cada tarefa `[CODE]`; `specsfy-04-validate`
para o aceite final. Quando a entrega exigir comportamento não descrito na
spec, carregue automaticamente a skill `specsfy-update-spec`.

## Sessão aberta pelo painel

O botão Implementar da spec, no painel (`specsfy serve`), abre um agente numa
aba nova do Herdr com a tarefa inicial `Você é o orquestrador do Specsfy neste
projeto. Implemente a spec NNNN ... até a entrega.` Nessa sessão:

- trate a tarefa inicial como o pedido do modo `implement`: carregue a
  `specsfy-setup`, siga esta skill e, sem plano de tarefas, comece pela
  `specsfy-05-tasks`. O registro de trabalho continua igual;
- a pessoa acompanha o terminal pelo painel e pode escrever nele a qualquer
  momento. Uma mensagem nova é pedido da pessoa, com a mesma autoridade de
  uma pergunta respondida;
- uma mensagem que começa por `Verifique as correções da spec NNNN` vem da
  barra do mockup: a pessoa marcou um elemento como Reprovado ou Revisar.
  Termine o passo em curso, rode `specsfy feedback list NNNN --status open` e
  `specsfy comments list NNNN --status open`, anuncie
  `Transição automática: specsfy-06-implement → specsfy-mockup-review` no modo
  `aplicar` para as tarefas `R` criadas e retome a entrega depois;
- quando precisar de resposta, pergunte no terminal pelo
  `Contrato de perguntas numeradas`: o painel mostra a pergunta à pessoa;
- o Parar do painel encerra o terminal. Antes de pausar por conta própria,
  grave a flag da tarefa aberta, porque a sessão pode terminar sem aviso.

## Proteção obrigatória do banco

Testes nunca rodam contra o banco de desenvolvimento. Nos dois modos, confira
o comando e o ambiente antes de executar qualquer teste, suíte, regressão ou
migration:

```bash
specsfy gate database --project <raiz> --command "<comando-pretendido>"
```

Pelo MCP, use a tool `gate_database`. Sem o binário instalado, rode o script
equivalente:

```bash
node .agents/skills/specsfy-setup/scripts/check_database_safety.mjs \
  --project <raiz> --command "<comando-pretendido>"
```

Execute somente depois de `SAFE`. Com `PENDING`, corrija o ambiente de testes
e confira de novo. Com `IGNORED`, descarte o comando. A lista de comandos
sempre ignorados e as regras de cada modo estão na referência do modo.

## Migration e spec

Toda migration traz a spec em comentário, no formato `SPEC-NNNN`, para o
cache ligar o arquivo à spec. Depois de aplicar a migration no banco de
teste, rode `specsfy database sync --project <raiz>` (tool `database_sync`) e
`specsfy database check --project <raiz>` (tool `database_check`). Confira
em `specsfy database show` (tool `database_show`) se as linhas do bloco
`#### Banco de dados` da seção 9 passaram a aplicadas. Aviso
`type-mismatch`, `nullable-mismatch` ou `pending-drop` é divergência entre
spec e migration: corrija a migration ou leve a mudança à skill
`specsfy-update-spec` antes de fechar a tarefa. Sem o binário instalado,
esses passos ficam de fora e a entrega avisa isso.

## Commands e scripts

| Ação | Command | Tool MCP | Script alternativo |
| --- | --- | --- | --- |
| auditar rastreabilidade | `specsfy gate trace <spec>` | `gate_trace` | `node .agents/skills/specsfy-06-implement/scripts/check_traceability.mjs <spec.md> .` |
| auditar aceite | `specsfy gate acceptance <spec>` | `gate_acceptance` | `node .agents/skills/specsfy-06-implement/scripts/verify_acceptance.mjs <spec.md> .` |
| próximo predecessor no passo `tests` → `prepare` | `specsfy tasks next <spec> --phase red` | `task_next` com `phase: red` | seleção pela seção 14 conforme [tests.md](references/tests.md) |
| próxima tarefa pronta após o Plan Gate | `specsfy tasks next <spec>` | `task_next` | `node .agents/skills/specsfy-06-implement/scripts/next_task.mjs <spec.md>` |
| conferir a comprovação de uma tarefa | `specsfy gate evidence <spec> --task TNNN` | `gate_evidence` | `node .agents/skills/specsfy-06-implement/scripts/verify_evidence.mjs <spec.md> . --task TNNN` |
| resumo de entrega | `specsfy tasks delivery <spec> --format markdown` | `delivery_render` | `node .agents/skills/specsfy-06-implement/scripts/render_delivery.mjs <spec.md> --format markdown` |
| progresso geral | `specsfy progress --project <raiz>` | `project_status` | `node .agents/skills/specsfy-05-tasks/scripts/progress.mjs <raiz> --json` |
| quem executa a tarefa | `specsfy agents resolve <spec> TNNN` | `agents_resolve` | nenhum |
| abrir, fechar ou marcar erro na tarefa | `specsfy tasks status <spec> TNNN in_progress\|done\|error` | `tasks_status` | nenhum |
| gravar onde parou | `specsfy tasks flag <spec> TNNN --text "<texto>"` | `tasks_flag` | nenhum |
| conferir o mockup e as stories | `specsfy gate mockup <spec>`, `specsfy gate storybook <spec>` | `gate_mockup`, `gate_storybook` | nenhum |

Use o script somente quando o binário `specsfy` não estiver instalado.

## Registro de trabalho e changelog

Com o binário instalado, toda tarefa segue o `Registro de trabalho` de
`.specsfy/Spec.md`, nos dois fluxos: `agents resolve` antes de executar,
`tasks status ... in_progress` ao abrir, `tasks status ... done` ao fechar e
a flag quando parar sem terminar. A entrada de tempo acompanha o status. No
fim da entrega, depois da transição para `review`, a skill chama a
`specsfy-changelog` no modo `registrar` no fluxo `mockup-first`, e no
`classic` quando `.specsfy/changelog.json` existir. Nunca edite `spec.json`
nem outro JSON de `.specsfy/` à mão.

A sessão pode ter sido aberta pelo agendador (`.specsfy/schedule.json`); o
binário fecha a entrada quando o run termina. Não edite a linha
`Agendamento` da spec. Para mudar a data ou cancelar, use `specsfy schedule
update <id>` (tool `schedule_update`) ou `specsfy schedule cancel <id>` (tool
`schedule_cancel`); para um novo agendamento, `specsfy schedule add <spec>`
(tool `schedule_add`).

## Rodada de bugs

Ao chegar a uma tarefa `RNNN [bug BUG-NNNN]`, carregue a skill
`specsfy-bug-fix`, que lê o bug e os anexos, escreve o teste de regressão a
partir do critério de correção e fecha a tarefa com
`specsfy tasks status <spec> RNNN done` (tool `tasks_status`) ou com
`--dismiss "<motivo>"`. Retome a próxima tarefa quando ela fechar. Nunca mude
o status do bug direto: ele segue a tarefa. Tarefa `R` aberta reprova o
Delivery Gate.

## Limites

- Não execute Gherkin nem arquivos `.feature` e não invente comportamento.
- Não altere código de produção sem o predecessor TDD da mesma fatia concluído
  e com RED registrado na spec.
- Não crie `tasks.md`, `plan.md`, `research.md` ou `data-model.md`; a spec é a
  fonte única.
- Toda tarefa de tela parte do exemplo do Designfy citado na tarefa
  (`designfy components show <nome>`, tool `components_show`), usa o `Tema do
  projeto` do `DESIGNSYSTEM.MD` e é implementada com a skill do Designfy
  citada. Antes de `EVIDENCE`, revise a tela com a skill `designfy-review`.
  Sem o Designfy instalado, siga o `DESIGNSYSTEM.MD` e avise na entrega.
- Para uma tarefa de tela com ViewSpec, carregue a skill `designfy` e execute os
  itens vinculados com as especialistas do ViewSpec durante GREEN e REFACTOR.
  Antes de fechar a entrega visual, rode as capturas de celular e desktop,
  passe pela skill `designfy-review` e siga o fechamento da skill `designfy-viewspec`.
  Registre na spec os resultados dos testes e o caminho das capturas.
- Não declare `Delivery Gate: Passed` com tarefa aberta, lacuna de
  rastreabilidade ou comprovação ausente.
- Os limites completos de cada modo estão na referência correspondente.
