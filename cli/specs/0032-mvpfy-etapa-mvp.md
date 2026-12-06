# 0032 MVPfy como dependência e etapa de MVP

Status: draft

## Goal

O MVPfy passa a vir junto com o Specsfy. O projeto novo começa por uma
conversa sobre o MVP, que termina num `MVP.md` detalhado e nas specs do MVP
inteiro. Projeto que já tem código recebe o `MVP.md` preenchido pela leitura
do código.

## Behavior

- `specsfy install` e `specsfy update` instalam as skills do MVPfy na tag
  fixada, como já fazem com o Designfy. `--no-mvpfy` dispensa. O MVPfy não
  tem binário obrigatório: só as skills entram.
- A skill nova `specsfy-00-mvp` conduz a etapa. Ela pergunta primeiro se o
  sistema começa do zero ou já tem código, e se a pessoa quer fazer a
  conversa do MVP. A etapa é opcional: recusada, grava `mvp.mode: "skipped"`
  e o projeto segue para a especificação.
- Do zero: a skill usa as skills do MVPfy para a conversa (problema,
  público, produto, modelo SaaS, preço, tecnologia). Ela pergunta só o que
  direciona a aplicação e escolhe sozinha os padrões comuns, registrando
  cada escolha na seção `Padrões adotados` do `MVP.md` com o motivo, para a
  pessoa trocar depois. Exemplos de padrão adotado sem pergunta:
  autenticação por e-mail e senha com recuperação, papéis de administrador
  e membro, multi-inquilino por conta quando o produto é SaaS, listagens
  com busca, filtro e paginação, estados vazio, carregando e erro em toda
  tela.
- Com código: a skill lê rotas, modelos, migrations, páginas e testes pelo
  `specsfy context inspect` e preenche o `MVP.md` com o que o sistema já
  faz, marcando cada parte como `existente`, e pergunta só o que falta
  decidir.
- Com o `MVP.md` pronto, a skill mapeia o MVP inteiro: mapa de telas, mapa
  de entidades e lista de funcionalidades, e chama
  `specsfy milestones import-mvp`, que cria os itens de backlog, as specs em
  rascunho e a milestone M01. No fluxo `mockup-first`, cada spec nasce com a
  fase de interface separada da fase de servidor.
- A etapa termina com `specsfy project phase specification`.

## Design

- `src/domain/mvpfy.ts`, no molde de `designfy.ts`: `MVPFY_REPOSITORY`,
  `MVPFY_TAG`, `MVPFY_SKILLS`. O instalador ganha o MVPfy na lista de
  dependências; a reversão de instalação que falhou cobre as skills dele.
- `skills/specsfy-00-mvp/`: `SKILL.md`, `references/` (roteiro de
  perguntas, padrões adotados por tipo de produto, leitura de código
  existente, mapa de telas e entidades), `examples/` com um `MVP.md`
  completo e o mapa gerado.
- `skills/inventory.json` registra `specsfy-00-mvp` como `base`.
- `milestones import-mvp` passa a ler as seções `Mapa de telas`, `Mapa de
  entidades` e `Padrões adotados`, e a separar as fases quando o fluxo é
  `mockup-first`.
- O tempo da conversa é registrado em `.specsfy/time.json` com
  `scope: "mvp"` (spec 0028).

## Surface

- Options `--no-mvpfy` em `install` e `update`.
- Skill `specsfy-00-mvp`.
- `doctor --project` informa a presença das skills do MVPfy.

## Tasks

- [x] Dependência do MVPfy no instalador, no update e no doctor.
- [x] Skill `specsfy-00-mvp` com referências e exemplos.
- [x] `import-mvp` com os mapas e as fases.
- [x] `specsfy-setup` encaminha para a etapa de MVP em projeto novo.

## Tests

- [x] Smoke do `install` com Specsfy, Designfy e MVPfy.
- [x] `import-mvp` a partir de um `MVP.md` de exemplo com mapas.
- [x] Contrato da skill nos testes de `skills/tests/`.

## Adendo: lote R (2026-12-06)

As specs importadas saíam com a pasta
`0001-mvp-001-a-recepcao-cadastra-um-paciente-com-nome-data-de`.

- O `MVP.md` aceita um título curto por funcionalidade, em negrito logo
  depois do número e da situação: `- MVP-001 **Cadastro de pacientes**: a
  recepção cadastra...` (separador `:`, `—` ou `-`).
- Com título curto, título e slug saem dele (`0001-cadastro-de-pacientes`).
  Sem título curto, o título é a primeira oração até 60 caracteres, sem
  artigo nem preposição no fim, e o slug tem no máximo cinco palavras desse
  título, sem artigo nem preposição nas pontas. O prefixo `mvp-NNN` sai do
  título e do slug; o vínculo fica no backlog e no `spec.json`.
- O binário (`featureTitle`, `featureSlug`) e o script
  `importar_mvp.mjs` aplicam a mesma regra e criam os mesmos arquivos.
- A skill `specsfy-00-mvp` pede o título curto, e o exemplo de `MVP.md`
  traz um em cada funcionalidade.
- Command `specs rename <spec> <slug>` e tool `spec_rename` renomeiam
  specs já importadas: movem a pasta e o backlog e trocam o nome antigo nos
  arquivos que o citam.

### Tasks do adendo

- [x] Título curto e slug no binário e no script.
- [x] Skill, exemplo e documentação.
- [x] `specs rename` com `--dry-run`.

### Tests do adendo

- [x] `tests/v2/mvp-import.test.ts`: título curto, slug curto sem título e
  nomes das pastas criadas.
- [x] `skills/tests/mvp-import.test.mjs`: o mesmo pelo script.
- [x] `tests/v2/spec-rename.test.ts`: pasta, backlog, citações, `--dry-run`
  e recusas.

## Notes

- 2026-12-06: o Luiz pediu o MVPfy embutido como dependência, conversa
  opcional, leitura do código quando o sistema já existe e poucas perguntas,
  com os padrões bons já escolhidos.
