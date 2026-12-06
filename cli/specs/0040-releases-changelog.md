# 0040 Releases e changelog do projeto

Status: draft

## Goal

O Specsfy controla as versões do sistema que a pessoa constrói: mantém o
`CHANGELOG.md` da raiz do projeto, uma versão em JSON sincronizada para o
painel exibir, e o corte de cada release ligado às specs e às milestones
que entraram nela.

## Behavior

- A skill nova `specsfy-changelog` alimenta o changelog. Quando uma spec é
  entregue (passa do gate de entrega), a skill escreve os itens dela em
  `Não lançado`, em linguagem de quem usa o sistema, a partir dos critérios
  de aceite entregues, e não do nome das tarefas. A skill
  `specsfy-06-implement` a chama no fim da entrega.
- Cada item tem tipo (`added`, `changed`, `fixed`, `removed`, `security`),
  texto, a spec de origem e, quando existir, a milestone e o item do MVP.
- `.specsfy/changelog.json` é a fonte estruturada. O `CHANGELOG.md` da raiz
  é escrito a partir dele, no formato Keep a Changelog, em português, com a
  versão mais nova no topo. Os dois mudam na mesma operação.
- `specsfy changelog check` acusa divergência entre os dois arquivos.
  `specsfy changelog import` lê um `CHANGELOG.md` que já existia e monta o
  JSON, preservando o texto; o que não der para classificar entra como
  `changed`.
- Texto escrito à mão no `CHANGELOG.md` fora das seções de versão (título,
  introdução, rodapé) é preservado.
- `specsfy release plan` mostra o que está em `Não lançado`, as specs e as
  milestones envolvidas e a versão sugerida pelo SemVer: `removed` ou
  mudança incompatível declarada na spec pede major, `added` pede minor, o
  resto pede patch.
- `specsfy release cut [<versão>]` fecha a versão: move os itens de
  `Não lançado` para a versão com a data, grava a versão no arquivo de
  versão do projeto (`composer.json`, `package.json`, `Cargo.toml`,
  `VERSION` ou o que `release.versionFile` apontar) e registra a release nas
  specs que entraram nela. Com `--tag` cria a tag Git local `v<versão>`.
  O Specsfy não faz push, não publica e não faz deploy.
- `specsfy release list` e `release show <versão>` devolvem as versões com
  data, itens, specs, milestones e o tempo gasto nas specs daquela versão.
- Uma versão pode ter alvo antes de existir: `specsfy release target
  <versão> --milestone <M>` liga uma milestone a uma versão futura, e a
  linha do tempo (spec 0041) usa esse alvo.

## Design

### `.specsfy/changelog.json`

```json
{
  "schema": "specsfy.changelog/1",
  "versionFile": "composer.json",
  "releases": [
    {
      "version": null,
      "status": "unreleased",
      "date": null,
      "target": null,
      "summary": null,
      "milestones": ["M01"],
      "items": [
        { "id": "i-0004-01", "type": "added", "text": "Cadastro de clientes com busca e filtro por situação.", "spec": "0004", "milestone": "M01", "mvp": ["MVP-012"], "at": "2026-12-06T16:00:00Z" }
      ]
    },
    {
      "version": "0.1.0",
      "status": "released",
      "date": "2026-12-01",
      "tag": "v0.1.0",
      "summary": "Primeira versão navegável.",
      "milestones": [],
      "items": []
    }
  ]
}
```

- `status`: `unreleased`, `planned` (versão com alvo, ainda sem corte) ou
  `released`.
- O `spec.json` ganha `release` (versão em que a spec saiu) e `mvp` (itens
  do MVP que a spec atende).
- `src/domain/v2/changelog.ts` (leitura, gravação, renderização do
  Markdown, importação, conferência) e `src/domain/v2/releases.ts`
  (sugestão de versão, corte, arquivo de versão, tag).
- A renderização é determinística: mesma entrada, mesmo Markdown.

## Surface

- Commands `changelog show|add|remove|check|import|build` e
  `release plan|cut|list|show|target`.
- Tools MCP `changelog_show`, `changelog_add`, `changelog_check`,
  `release_plan`, `release_cut`, `release_list`.
- API: `GET /changelog`, `GET /releases`, `GET /releases/:version`,
  `POST /releases/cut`; evento `release.changed`.
- Skill `specsfy-changelog`.
- Settings `release.versionFile`, `release.tagPrefix` (padrão `v`).
- Painel: tela Versões.

## Tasks

- [x] `changelog.json`, renderização, importação e conferência.
- [x] Sugestão de versão, corte, arquivo de versão e tag local.
- [x] Commands, tools, rotas e evento.
- [x] Skill `specsfy-changelog` e chamada no fim da entrega.
- [x] Tela Versões no painel.

## Tests

- [x] JSON e Markdown gerados batem; edição manual do Markdown é acusada.
- [x] Importação de um `CHANGELOG.md` existente.
- [x] Versão sugerida para cada combinação de tipos.
- [x] Corte grava data, versão no arquivo certo e `release` nas specs.

## Notes

- 2026-12-06: pedido do Luiz: o Specsfy controla as releases e o changelog,
  com skill própria, `CHANGELOG.md` na raiz e JSON sincronizado para o
  sistema exibir.
