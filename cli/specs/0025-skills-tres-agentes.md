# 0025 Skills compatíveis com Claude Code, Codex e Antigravity

Status: done

## Goal

As skills do framework, os especialistas, a TUI e a documentação passam a
funcionar igual no Claude Code, no Codex, no Antigravity CLI (`agy`) e no
OpenCode. A instalação feita pelo binário entrega as skills aos quatro.

## Behavior

- Uma skill chama outra pelo nome entre crases, com a palavra skill:
  "use a skill `specsfy-03-specify`". A menção `$specsfy-*` é sintaxe do
  Codex e sai das skills, dos especialistas, dos templates, do `Spec.md`,
  do bloco gerenciado do `AGENTS.md`, das mensagens da TUI e da
  documentação. O `default_prompt` de `agents/openai.yaml` continua com
  `$<nome>`, porque esse arquivo é lido só pelo Codex.
- Os registros que as skills gravam na spec usam o nome puro:
  `Especialista: specsfy-specialist-<nome> (<modo>)` e
  `Transição automática: specsfy-<origem> → specsfy-<destino>`. Os leitores
  (`readSpecSpecialists`, `parse_tasks.mjs`, `validate_interface_tasks.mjs`)
  aceitam também a forma antiga com `$` e com crases, para não reprovar
  specs já escritas.
- O padrão de `skills.agents` passa a ser
  `claude-code,codex,antigravity-cli,opencode`. O `universal` continua
  sempre incluído, porque o binário confere as skills em `.agents/skills/`.
  Com `claude-code`, o `npx skills add` grava também a cópia em
  `.claude/skills/`; a reversão de uma instalação que falhou restaura as
  duas pastas.
- Todo comando `npx skills add` documentado leva
  `--agent claude-code --agent codex --agent antigravity-cli --agent opencode`.

## Design

Troca mecânica revisada à mão nas fontes de `skills/`, `specialists/`,
`docs/`, `specsfy/`, `README.md` e `example/`, com o artigo e a contração
corretos em português ("da skill", "pela skill", "na skill"). Listas de nomes
ficam só com o nome entre crases. O `skills.gen.ts` sai de `bun run embed`.
O padrão de agentes fica no registry de settings e no fallback de
`framework.ts`; `normalizeAgents` segue pondo `universal` à frente.

## Surface

- Setting `skills.agents` com padrão novo.
- Mensagens da Overview, do Backlog, do Context, das Milestones e das Specs
  na TUI, com os quadros do showcase regenerados.
- Formato canônico das anotações `Especialista:` e `Transição automática:`.

## Tasks

- [x] Trocar as chamadas `$specsfy-*` nas skills, especialistas, templates,
  example e documentação.
- [x] Aceitar as duas formas de anotação nos leitores do CLI e dos scripts.
- [x] Trocar o padrão de `skills.agents` e incluir `.claude/skills/` na
  reversão da instalação.
- [x] Atualizar as mensagens da TUI e regenerar showcase e quadros.
- [x] Atualizar `docs/`, guia e ebook com os quatro agentes.

## Tests

- [x] Contratos de `tests/` e `skills/tests/` com a forma neutra e um teste
  que proíbe `$specsfy-` fora de `agents/openai.yaml`.
- [x] Leitura de anotação antiga e nova em `cli/tests/specialists.test.ts`
  e no validador de interface.
- [x] Padrão de agentes em `cli/tests`.
- [x] Executar `npm test`, `npm run validate:skills`, `make verify-version`
  e `bun run validate`.

## Notes

- 2026-12-05: pedido do Luiz para que todo framework com skills funcione
  nos três harness (Claude Code, Codex e Antigravity), sem centralizar no
  Hub. A raiz do monorepo continua fora dos projetos consumidores.
