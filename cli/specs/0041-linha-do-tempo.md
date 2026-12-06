# 0041 Linha do tempo do sistema

Status: draft

## Goal

O painel mostra uma linha do tempo do sistema inteiro: o que já foi feito,
o que está sendo feito e o que vem pela frente, com MVP, milestones, specs,
tarefas e versões ligados entre si.

## Behavior

- Tudo fica casado por uma cadeia de vínculos: item do MVP → item de
  backlog → spec → tarefas → versão, com a milestone agrupando specs. Cada
  elo guarda a referência do vizinho, e `specsfy trace map` mostra a cadeia
  e acusa elo solto: item do MVP sem spec, spec sem milestone, spec
  entregue sem versão, versão sem spec.
- O `MVP.md` passa a numerar cada funcionalidade (`MVP-001`…). O
  `milestones import-mvp` grava esse número no backlog e na spec criados.
- A linha do tempo tem três trechos:
  - **Feito:** versões lançadas, milestones concluídas, specs entregues,
    tarefas fechadas, aprovação do mockup, mudanças de fase do projeto,
    com data e tempo gasto.
  - **Agora:** a fase atual, as specs em andamento, as tarefas em
    desenvolvimento com o relógio, as revisões abertas.
  - **Pela frente:** specs em rascunho e validadas, itens de backlog,
    milestones não iniciadas, itens do MVP ainda sem spec e versões com
    alvo, na ordem das milestones.
- O que vem pela frente não tem data inventada. Milestone ou versão só
  mostra data quando a pessoa definiu um alvo. Sem alvo, aparece em ordem,
  com a quantidade de specs e de tarefas que faltam.
- O marcador "você está aqui" fica entre o Feito e o Agora, com o resumo:
  porcentagem do MVP entregue, milestone atual, próxima versão e o que
  falta para ela.
- A tela Linha do tempo do painel tem duas visões: a faixa por milestone e
  versão, com as specs dentro, e a lista cronológica de eventos. Filtros
  por milestone, versão, spec e tipo de evento. Clicar num item abre a
  spec, a versão ou o trecho do `MVP.md`.
- A tela Versões mostra cada versão com os itens do changelog, as specs e o
  tempo, e o que está em `Não lançado`.
- `specsfy timeline` devolve os mesmos dados no terminal e em `--json`; a
  TUI mostra a versão resumida na Overview.

## Design

- A linha do tempo é calculada a cada leitura, a partir dos arquivos; não
  existe arquivo próprio para ela, para não divergir das fontes.
- Fontes do passado: `changelog.json` (versões), `project.json`
  (`history` de fases), `spec.json` (`history` de estados, entradas de
  tempo, revisões, `release`), `specs/milestones/`.
- O `spec.json` ganha `history`: um registro a cada transição de estado
  (`{ at, from, to, by }`). Spec antiga sem `history` usa as datas do Git
  do arquivo (`git log --follow`) como aproximação, marcada como
  `estimated`.
- Evento da linha do tempo:

  ```json
  { "at": "2026-12-06T16:00:00Z", "zone": "done", "type": "spec.delivered", "title": "Cadastro de clientes", "spec": "0004", "milestone": "M01", "release": "0.2.0", "mvp": ["MVP-012"], "seconds": 15120, "estimated": false }
  ```

  `zone`: `done`, `now` ou `next`. `type`: `release`, `milestone.done`,
  `spec.delivered`, `spec.state`, `task.done`, `phase`, `mockup.approved`,
  `spec.active`, `task.active`, `review.open`, `spec.planned`, `backlog`,
  `milestone.planned`, `mvp.pending`, `release.planned`.
- `src/domain/v2/timeline.ts` e `src/domain/v2/trace-map.ts`; CLI, MCP,
  API e painel usam os mesmos módulos.

## Surface

- Commands `timeline [--zone <z>] [--milestone <M>] [--release <v>]` e
  `trace map [--check]`.
- Tools MCP `timeline`, `trace_map`.
- API: `GET /timeline`, `GET /trace`; a linha do tempo é recalculada nos
  eventos que mudam as fontes.
- Painel: telas Linha do tempo e Versões, e o bloco "você está aqui" na
  Visão geral.

## Tasks

- [ ] `history` no `spec.json` e aproximação pelo Git para spec antiga.
- [ ] Numeração `MVP-NNN` e vínculos no backlog, na spec e no changelog.
- [ ] Cálculo da linha do tempo e do mapa de vínculos.
- [ ] Commands, tools e rotas.
- [ ] Telas Linha do tempo e Versões no painel; resumo na TUI.

## Tests

- [ ] Projeto de exemplo com versão lançada, spec em andamento e backlog
  devolve os três trechos na ordem certa.
- [ ] Nenhuma data no trecho Pela frente sem alvo definido.
- [ ] `trace map --check` acusa cada tipo de elo solto.
- [ ] Spec sem `history` aparece como `estimated`.

## Notes

- 2026-12-06: pedido do Luiz: linha do tempo de tudo que foi feito, está
  sendo feito e vai ser feito, pelas specs e pelo MVP, com tudo casado.
