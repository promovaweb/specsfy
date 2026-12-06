# MVPfy, importação do MVP e fase de servidor

Esta página cobre duas partes da v2: o MVPfy que vem junto com o framework e
a importação do `MVP.md` estruturado (spec 0032), e a fase `backend` do
fluxo `mockup-first`, com o contrato deduzido do mockup e a comparação entre
o mockup e a aplicação (spec 0035).

## MVPfy junto com o framework

O [MVPfy](https://github.com/promovaweb/mvpfy) conduz a conversa de negócio
da etapa de MVP: problema, público, produto, modelo SaaS, preço e
tecnologia. O `install` e o `update` instalam as skills `mvpfy-*` na tag
fixada, como já fazem com o Designfy, nas pastas dos quatro agentes
(`.agents/skills/` e `.claude/skills/`). O MVPfy não tem binário
obrigatório: só as skills entram. O lock interno
(`.specsfy/skills-lock.json`) registra a origem `mvpfy@<tag>` de cada skill.
Se a instalação falhar no meio, a reversão também desfaz as skills do MVPfy.

| Option | Commands | O que faz |
| --- | --- | --- |
| `--no-mvpfy` | `install`, `update` | Não instala nem atualiza as skills do MVPfy. |

O `doctor --project` ganha a linha `mvpfy`: `ok` com todas as skills na tag
fixada, `warn` quando faltam skills, quando estão em outra tag ou quando o
projeto foi instalado com `--no-mvpfy`.

## `MVP.md` estruturado no `milestones import-mvp`

A skill `specsfy-00-mvp` escreve o `MVP.md` com as funcionalidades
numeradas na seção `Funcionalidades` e com três tabelas: `Mapa de telas`,
`Mapa de entidades` e `Padrões adotados`. Quando o `MVP.md` tem esse
formato, o `milestones import-mvp` faz a importação pelo próprio binário:

| Situação da funcionalidade | Resultado |
| --- | --- |
| `existente` | Nenhum backlog nem spec de construção; aparece na `M01` como já existente. |
| `parcial` | Backlog e spec Draft; a spec registra o que já existe e as fontes citadas em `Fonte:`. |
| `planejada` (ou sem situação) | Backlog e spec Draft. |
| item `[negócio]` | Fica só no `MVP.md`. |

Cada funcionalidade pode ter um título curto em negrito logo depois do
número e da situação (`- MVP-003 **Cadastro de clientes**: a recepção
cadastra...`; o separador pode ser `:`, `—` ou `-`). Com ele, o título do
backlog e da spec é o título curto, e o slug da pasta sai dele inteiro
(`specs/draft/0003-cadastro-de-clientes/`). Sem título curto, o título é a
primeira oração da frase, até 60 caracteres, cortada numa palavra e sem
artigo nem preposição no fim; o slug fica com no máximo cinco palavras
desse título, sem artigo nem preposição nas pontas
(`0001-recepcao-cadastra-um-paciente`). O número `MVP-NNN` não entra no
título nem no slug: o vínculo com o MVP fica no backlog e no `spec.json`. O
script `importar_mvp.mjs` da skill `specsfy-milestones` aplica a mesma
regra, então o binário e o script criam os mesmos arquivos.

Specs importadas antes, com slug longo (`0001-mvp-001-a-recepcao-...`),
mudam de nome com `specs rename <spec> <slug>`: o command move a pasta e o
item de backlog e troca o nome antigo nos arquivos que o citam (veja
[`cli.md`](cli.md)).

Cada spec criada recebe as telas do mapa que atendem a funcionalidade (rota,
papel e variações), as entidades citadas no texto e os padrões adotados. No
fluxo `mockup-first`, a seção de tarefas ganha a separação entre a fase de
interface (`mockup`) e a fase de servidor (`backend`), e o `spec.json`
grava `screens`, `entities` e `phases`. O número `MVP-NNN` vai para o
backlog (`| MVP | MVP-003 |`) e para o `spec.json` (`mvp`), e o retorno traz
`mvp_links` e `mvp_import` (funcionalidades puladas, itens de negócio,
contagens e se as fases foram separadas).

Um `MVP.md` sem esse formato segue pelo script da v1, sem mudança.

## Fase `backend`

A fase `backend` só começa com o mockup aprovado: `project phase backend`
recusa a passagem sem `mockup.approvedAt` ou com sugestão aberta. Nessa fase
o gate de tarefas deixa de recusar tarefas de servidor (migrations, models,
controllers, rotas, filas), que na fase `mockup` ficam bloqueadas.

### Contrato do servidor

O `backend contract` mostra o contrato que o mockup já fixou para cada rota
de `mockup/routes.json`:

- as props da página, deduzidas rodando a função de dados da rota
  (`mockup/data/<módulo>.ts`) com a semente de `routes.json`, em todas as
  variações, a partir da pasta do projeto;
- as props declaradas pela própria página (`interface …Props` ou
  `type …Props`), usadas quando o módulo de dados não roda;
- as rotas de escrita: cada ação de formulário vira uma rota que valida os
  campos listados em `errors`.

As props aparecem como um mapa plano de caminhos (`customers[].id`) para os
tipos JSON vistos (`string`, `number`, `boolean`, `null`, `array`,
`object`). O mesmo formato é usado na comparação.

### Servidor da aplicação

O `serve` acompanha a aplicação nas fases `backend` e `delivered`: sobe o
comando de `servers.app.command` ou o comando padrão da stack, a não ser
que `servers.app.url` diga que ela roda em outro lugar. A stack vem de
`stack.backend` no `.specsfy/project.json` ou, sem ele, de `artisan`
(`laravel-php`), de `go.mod` com `go.laravel.com` (`laravel-go`) ou de
`Cargo.toml` com `laravel-rust` (`laravel-rust`). O binário conhece o comando, a pasta das páginas, o
adaptador do Inertia e o comando de teste de cada stack (`laravel-php`,
`laravel-go`, `laravel-rust`); o campo `v2` de uma entrada do catálogo de
especialistas (`backend`, `server`, `pages`, `adapter`, `test`) substitui
esses valores. O catálogo publica esse campo para `laravel`
(`php artisan serve --host={host} --port={port}`), `laravel-go` (`go run .`)
e `laravel-rust` (`cargo run`). O campo `adapterProps` do mesmo `v2` lista
as props que o adaptador do Inertia acrescenta em toda resposta e que o
`compare` deixa de fora: `head` em `laravel-go` e `laravel-rust`, nenhuma em
`laravel` (lista vazia). Sem o campo, valem esses padrões.

### Comparação com a aplicação

O `compare` pede cada rota à aplicação como visita Inertia
(`X-Inertia: true`). Com o build do Vite em `public/build`, a aplicação
responde `409` à visita sem `X-Inertia-Version`: o `compare` pede então a
página como visita comum (no endereço de `X-Inertia-Location`, quando vem),
lê a versão no objeto da página do HTML e repete a visita Inertia com
`X-Inertia-Version`. Se a repetição falhar, vale o objeto da página do HTML.
No HTML, o objeto é lido no `<script data-page="app" type="application/json">`
do Inertia v3 ou no atributo `data-page` do elemento raiz, do protocolo
anterior e confere, sem
navegador, se o componente é a página do mockup e se as props têm as mesmas
chaves e tipos do contrato. Diferença de chave (faltando ou sobrando) ou de
tipo é listada por rota.

Ficam fora da comparação, e aparecem na linha `ignored` de cada rota (campo
`ignored` no `--json`, com `key` e `reason`):

- as props compartilhadas (`mockup/shared.ts`), motivo `shared`;
- `errors`, sempre, mesmo quando uma variação do mockup (como `invalid`)
  põe `errors.<campo>` no contrato: o GET não traz erros de validação,
  motivo `errors`;
- as props do adaptador da stack (`adapterProps`), como o `head` que o
  Laravel for Go acrescenta em toda resposta, motivo `adapter`.

Os tipos que a página declara também valem. O contrato guarda em
`declared` as props do tipo `…Props` da página em profundidade: campos
aninhados e itens de lista, com os tipos que ela importa de arquivos do
projeto (`@/types/…` vira `resources/js/types/…`; caminhos relativos partem
do arquivo que importa), interfaces com `extends`, aliases, uniões e
interseções. Na comparação, um tipo declarado é aceito além dos tipos que
os dados de exemplo mostraram: `history[].notes` declarado `string | null`
aceita texto mesmo quando o mockup só gerou `null`. Uma prop opcional ou
anulável pode faltar, uma chave declarada não conta como sobrando, e
`Record<…>`, assinatura de índice ou tipo desconhecido marcam o caminho como
aberto (`<caminho>.*` em `declared`), sem cobrar as chaves de baixo. Sem
tipo declarado, a comparação segue só os dados de exemplo.

Rota protegida precisa de sessão: `servers.app.login` aponta uma rota de
login de desenvolvimento visitada antes, ou o arquivo
`.specsfy/run/app-cookie` (não versionado) guarda um cabeçalho `Cookie`.
Sem isso, o redirecionamento para o login, ou uma resposta `401` ou `419`,
deixa a rota como `skipped`, com o motivo. O Laravel for Go responde `401`
em vez de redirecionar quando a aplicação não tem rota chamada `login`.

O último resultado de cada rota fica em `.specsfy/compare.json`
(`specsfy.compare/1`). No fluxo `mockup-first`, nas fases `backend` e
`delivered`, o gate de entrega (`gate evidence --delivery` e
`tasks delivery`) exige todas as rotas da spec comparadas sem diferença.

## Commands

| Command | O que faz |
| --- | --- |
| `backend contract [spec]` | Mostra o contrato de servidor das rotas da spec (ou de todas): rota, página, formato das props e ações de escrita. Roda os módulos de dados do projeto. |
| `compare [--route <rota>] [--spec <spec>] [--url <base>]` | Compara o mockup com a aplicação rodando, por dado. Grava `.specsfy/compare.json`. |

| Option | Command | O que faz |
| --- | --- | --- |
| `--route <rota>` | `compare` | Só esta rota de `mockup/routes.json` (padrão ou caminho concreto). |
| `--spec <spec>` | `compare` | Só as rotas desta spec. |
| `--url <base>` | `compare` | Endereço base da aplicação, como `http://127.0.0.1:8000`. Sem ele, usa `servers.app`. |

## Tools MCP

| Tool | Command equivalente | Efeito |
| --- | --- | --- |
| `backend_contract` | `backend contract` | Executa código do projeto (os módulos de dados); não grava. |
| `compare_routes` | `compare` | Executa requisições à aplicação; grava `.specsfy/compare.json`. |

A tool `milestones_import_mvp` mantém o nome e o formato de retorno; com o
`MVP.md` estruturado, o campo `script` vale `native:mvp-import`.

## Arquivos e chaves

| Arquivo ou chave | Versionado | O que guarda |
| --- | --- | --- |
| `.specsfy/compare.json` | sim | Último resultado do `compare` por rota (`specsfy.compare/1`). |
| `.specsfy/run/app-cookie` | não | Cabeçalho `Cookie` de uma sessão de desenvolvimento para rotas protegidas. |
| `.specsfy/run/contract-runner.mjs` | não | Executor gerado que roda os módulos de dados do mockup. |
| `servers.app.login` em `.specsfy/servers.json` | sim | Rota de login de desenvolvimento visitada antes da comparação. |
| `v2.adapterProps` no catálogo de especialistas | sim | Props do adaptador Inertia da stack que o `compare` ignora. |
| `spec.json`: `screens`, `entities`, `phases` | sim | Telas, entidades e fases gravadas pela importação do MVP. |

## API do painel

| Rota | Resposta |
| --- | --- |
| `GET /backend/contract?spec=` | `BackendContractView`: as rotas com página, formato das props e ações de escrita. |
| `GET /compare` | `CompareLastView`: o último resultado de cada rota e as contagens por estado. |
| `POST /compare` | `{ route?, spec?, url? }`; devolve `CompareResultView`. Sem endereço da aplicação, `503` com `server_unavailable`; rota inexistente, `404`. |

O modo Comparar da tela Mockup do painel usa essas rotas: lista as rotas
com igual ou diferente, as chaves que divergem e o botão "Comparar agora",
ao lado dos frames do mockup e da aplicação. O evento `files.changed`
invalida as queries `compare` e `backend-contract`.

## Exit codes

| Code | Quando |
| --- | --- |
| `10` (`GATE_FAILED`) | `compare` encontrou rota diferente ou com erro. |
| `11` (`SERVER_UNAVAILABLE`) | `compare` sem endereço da aplicação (`servers.app.url`, `servers.app.command` ou `--url`). |
| `6` (`NOT_FOUND`) | Sem `mockup/routes.json`, rota inexistente ou `MVP.md` ausente. |
| `2` (`USAGE`) | `M01.md` já existe na importação estruturada, ou `MVP.md` vazio ou com dado sensível aparente. |
