# Mockup e Storybook

No fluxo `mockup-first` da v2, a pessoa navega pela aplicação inteira antes de
existir código de servidor. As páginas Inertia e os componentes React e
Tailwind são os arquivos definitivos de `resources/js/`, alimentados por dados
falsos com Faker. Uma barra flutuante recolhe as sugestões, que voltam para a
spec como tarefas de revisão `R`. O Storybook documenta cada componente, e a
aprovação de cada um fica registrada com o hash do componente e da story
(specs 0033 e 0034).

Projeto sem `mockup/` nem `.specsfy/storybook.json` segue igual à v1: nenhum
gate novo reprova e nenhum arquivo é criado sem um comando explícito.

## Arquivos do projeto

| Caminho | Função |
| --- | --- |
| `mockup/routes.json` | rotas do mockup (`specsfy.mockup/1`): página, dados, variações, spec e ações de formulário |
| `mockup/shared.ts` | props compartilhadas (usuário, flash, menu), exportadas como `createSharedProps(overrides, seed)` |
| `mockup/data/<módulo>.ts` | uma função por rota, chamada com `(variant, { params, query, seed, variant })` |
| `.specsfy/run/mockup/` | servidor do mockup gerado pelo `mockup init`; reescrito a cada execução |
| `specs/<estado>/<NNNN>-<slug>/feedback.json` | sugestões das rotas da spec (`specsfy.feedback/1`) |
| `.specsfy/feedback.json` | sugestões de rotas sem spec |
| `.specsfy/storybook.json` | aprovações do Storybook (`specsfy.storybook/1`) |
| `.storybook/main.ts`, `.storybook/preview.tsx` | configuração do Storybook criada pelo `storybook init` |

### `mockup/routes.json`

```json
{
  "schema": "specsfy.mockup/1",
  "seed": 20261206,
  "routes": [
    {
      "path": "/customers",
      "page": "Customers/Index",
      "data": "customers.index",
      "variants": ["default", "empty", "many", "error"],
      "spec": "0004",
      "actions": [
        { "method": "post", "path": "/customers", "redirect": "/customers", "flash": { "success": "Cliente criado." } }
      ]
    }
  ]
}
```

| Campo | Regra conferida pelo `mockup check` |
| --- | --- |
| `schema` | `specsfy.mockup/1`; versão maior vira aviso |
| `seed` | inteiro, para os dados não mudarem a cada recarga |
| `path` | começa com `/`, aceita parâmetros (`/customers/:id`), sem repetição |
| `page` | página existente em `resources/js/pages/`, pelo nome exato, em minúsculas ou em kebab-case (`Customers/Index` → `customers/index.tsx`) |
| `data` | `<módulo>.<função>`; o arquivo `mockup/data/<módulo>.ts` precisa exportar a função |
| `variants` | inclui `default` |
| `spec` | número de uma spec existente; sem ele é aviso e as sugestões vão para `.specsfy/feedback.json` |
| `actions[]` | `method` em `post`, `put`, `patch` ou `delete`; `path` e `redirect` começam com `/` |

## Servidor do mockup

`specsfy mockup init` grava em `.specsfy/run/mockup/` um projeto Vite com raiz
no próprio projeto. O processo é filho do `specsfy serve` (spec 0030), que o
inicia na porta do mockup com:

```bash
npx vite --config .specsfy/run/mockup/vite.config.ts --host <host> --port <porta> --strictPort
```

O host é o `serve.host`. O kit aceita o nome da máquina e os de
`serve.allowedHosts`; com `0.0.0.0` aceita qualquer nome, para que a
tailnet e a rede local não recebam 403.

| Arquivo gerado | Papel |
| --- | --- |
| `vite.config.ts` | raiz no projeto, alias `@` para `resources/js`, plugins do React, do Tailwind e do `@inertiajs/vite` quando instalados |
| `protocol.ts` | protocolo Inertia sem dependência do Vite: HTML na primeira visita, JSON com `X-Inertia`, recarga parcial, `409` de versão e `303` nas ações |
| `plugin.ts` | middleware do Vite: rotas de `routes.json`, `/__specsfy/state`, `/__specsfy/feedback` e `/__specsfy/frame` |
| `source-plugin.ts` | acrescenta `data-specsfy-source="<arquivo>:<linha>"` e `data-specsfy-component` a cada elemento JSX de `resources/js/`, só no mockup |
| `bar.ts` | barra flutuante em Shadow DOM |
| `viewports.ts` | resoluções dos quadros |
| `entry.tsx` | entrada usada só quando o projeto não tem `resources/js/app.tsx` |
| `tsconfig.json` | confere os arquivos gerados e `mockup/` com `tsc --noEmit` |

A primeira visita devolve HTML com o objeto da página nas duas formas lidas
pelo Inertia (`<script data-page="app" type="application/json">` da v3 e o
atributo `data-page` da v2), carrega `resources/css/app.css`, a entrada da
aplicação e a barra. Formulário enviado recebe `303` para o `redirect` da ação,
com o `flash` entregue na visita seguinte por cookie; nada é gravado. Envio
sem ação declarada volta para a página de origem com um `flash.error`.

| Endpoint | Função |
| --- | --- |
| `GET /__specsfy/state?path=` | rota, página, spec, variações e variação ativa de um caminho |
| `GET /__specsfy/feedback?route=` | sugestões da rota, por `specsfy feedback list` |
| `POST /__specsfy/feedback` | grava a sugestão enviada pela barra, por `specsfy feedback add --payload` |
| `GET /__specsfy/frame?path=&viewport=` | a página dentro de um quadro na resolução escolhida |

O binário usado pelos endpoints de sugestão vem de `SPECSFY_BIN` (padrão:
`specsfy`). A variação ativa fica no cookie `specsfy_variant` ou na query
`__variant`; variação que a rota não declara cai em `default`.

### Barra flutuante

A barra aparece em toda página do mockup e não existe na aplicação real.

| Controle | Efeito |
| --- | --- |
| Resolução | Full HD (1920), notebook (1366), tablet (820), dobrável aberto (717) e fechado (344), celular (390); dentro do painel pede a troca por `postMessage` (`specsfy:viewport`), fora dele abre `/__specsfy/frame` |
| Variação | troca `default`, `empty`, `many`, `error` ou as declaradas na rota e recarrega |
| Tema | alterna a classe `dark` do documento |
| Sugerir | destaca o elemento sob o cursor; o clique abre o formulário com o tipo (`color`, `layout`, `component`, `style`, `typography`, `spacing`, `text`, `other`) e o texto |
| Lista | sugestões da página com o estado |

## Sugestões

Cada sugestão guarda rota, resolução, variação, o componente React mais próximo
com o arquivo de origem, um seletor CSS, a posição e o texto. Quando a rota
tem spec, a sugestão vai para o `feedback.json` da pasta da spec e nasce com a
tarefa `R<n>` na seção `Comentários e revisão` do `spec.md`:

```text
- [ ] R004 [sugestão f-20261206-131500-k3] Os cartões estão colados na borda no celular. — rota /customers, phone 390x844
```

| Estado | Marcador da tarefa `R` |
| --- | --- |
| `open` | `[ ]` |
| `planned` | `[~]` |
| `applied` | `[x]`, com `task` e `resolution` |
| `dismissed` | `[x]` com `(descartado: motivo)` |

Trocar o status da tarefa `R` pelo `tasks status` muda a sugestão, e o
`feedback set` muda a tarefa.

## Aprovação do mockup

`specsfy mockup approve` grava `mockup.approvedAt`, `approvedBy` e `note` em
`.specsfy/project.json`. A aprovação é recusada com exit code 10 enquanto:

| Condição | Identificador |
| --- | --- |
| houver sugestão `open` ou `planned` | `no-open-suggestions` |
| houver tarefa de interface aberta (`[UI]`, `[INTERFACE]`, `[FRONTEND]`, `[MOCKUP]`, `[STORY]`, `[STORYBOOK]` ou caminho em `resources/js/`) | `interface-tasks-done` |
| houver componente sem story, sem as stories mínimas ou sem aprovação válida | `stories-approved` |

A passagem da fase `mockup` para `backend` (`project phase backend`) exige a
aprovação e nenhuma sugestão `open` ou `planned`. Quando a aprovação acontece
na fase `mockup` do fluxo `mockup-first`, o próprio `mockup approve` move o
projeto para `backend` e grava a mudança no histórico com o motivo
`mockup approve`.

### Rodadas

`mockup approve --spec 0001,0002,0003` aprova uma rodada: só contam as
sugestões, as tarefas de interface e os componentes do Storybook dessas
specs, então outra rodada já planejada em specs seguintes não bloqueia esta.
A aprovação grava a rodada em `mockup.rounds` (`at`, `by`, `note`, `specs`) e
acumula as specs aprovadas em `mockup.specs`. Depois de uma rodada, a condição
`no-open-suggestions` da fase olha só as sugestões das specs aprovadas. Sem
`--spec`, o mockup inteiro é conferido, como antes, e a rodada fica com
`specs` vazio.

### Tarefas de servidor na fase mockup

Na fase `mockup`, o `gate tasks` reprova tarefa aberta que cria migration,
model, controller, rota de servidor ou fila quando ela está sob
`#### Fase de interface`. Sob `#### Fase de servidor` ela está planejada para
a fase `backend`, como o template pede, e passa. Numa spec sem o título da
fase de servidor, toda tarefa de servidor aberta continua reprovada.

## Storybook

`specsfy storybook init` cria `.storybook/main.ts` e `.storybook/preview.tsx`
(CSS da aplicação, temas claro e escuro) e acrescenta ao `package.json` os
pacotes `storybook`, `@storybook/react-vite`, `@storybook/addon-a11y` e
`@storybook/addon-docs` e o script `storybook`. O `specsfy serve` sobe o
Storybook com:

```bash
npx storybook dev -p <porta> --host <host> --no-open --ci
```

O `storybook scan` lê `resources/js/components/` e, por análise de texto, as
exportações `export const X: Story` de `<nome>.stories.tsx`, sem executar o
Storybook.

| Tipo de componente | Stories mínimas |
| --- | --- |
| domínio, em `resources/js/components/` | `Default`, mais `Empty`, `Loading` e `Error` quando o código mostra esses estados |
| copiado em `resources/js/components/ui/` (shadcn, ReUI, Kokonut UI) | uma story |

| Estado da aprovação | Significado |
| --- | --- |
| `approved` | o hash atual do componente e da story é o aprovado |
| `stale` | o componente ou a story mudou depois da aprovação |
| `pending` | tem story e não tem aprovação |
| `no-story` | falta `<nome>.stories.tsx` |

O `gate storybook <spec>` confere os componentes da spec: caminhos ou nomes de
arquivo citados no `spec.md`, nomes entre crases (`` `CustomerCard` ``) ou em
JSX (`<CustomerCard`) e as aprovações registradas para a spec. No fluxo
`mockup-first` o gate sempre roda e a mesma regra entra no gate de entrega
(`tasks delivery`, `gate evidence --delivery`) e no `verify`; no fluxo
`classic` o gate só roda quando o projeto tem `.storybook/` ou
`.specsfy/storybook.json`, e a entrega e o `verify` não mudam.

## Commands

| Command | Função | Exit codes |
| --- | --- | --- |
| `mockup init [--dry-run]` | grava o kit em `.specsfy/run/mockup/`, cria `mockup/` e o que falta em `resources/js/` e acrescenta as dependências ao `package.json` | 0, 2, 6 |
| `mockup routes [<spec>]` | lista as rotas com página, dados, variações, spec e ações | 0, 6 |
| `mockup check` | valida `mockup/routes.json` | 0, 6, 10 |
| `mockup approve [--spec <specs>] [--by <nome>] [--note <texto>]` | registra a aprovação do mockup ou de uma rodada | 0, 2, 10 |
| `feedback list [<spec>] [--status <estado>] [--route <caminho>]` | lista as sugestões | 0, 2, 6 |
| `feedback show <id>` | mostra uma sugestão | 0, 6 |
| `feedback add --route <caminho> --text <texto> [--kind] [--spec] [--variant] [--viewport] [--payload <json>] [--author]` | grava uma sugestão; a barra usa este command | 0, 2, 6 |
| `feedback set <id> [--status] [--resolution] [--task]` | muda o estado; a tarefa `R` acompanha | 0, 2, 6 |
| `storybook init [--dry-run]` | configura o Storybook | 0, 2 |
| `storybook scan` | lista componentes, stories, faltas e aprovação | 0 |
| `storybook scaffold <componente>` | cria a story inicial ao lado do componente | 0, 2, 6 |
| `storybook approve <componente> [--spec] [--by]` | aprova com o hash atual | 0, 2, 6 |
| `storybook revoke <componente> [--by]` | revoga a aprovação: estado `revoked`, com `revokedAt` e `revokedBy` no `storybook.json` até nova aprovação; API, painel e TUI mostram, e o `gate storybook` reprova | 0, 2, 6 |
| `gate mockup <spec>` | rota, dados e variações `default`, `empty` e `error` para cada tela da spec | 0, 6, 10 |
| `gate storybook <spec>` | story, stories mínimas e aprovação válida para cada componente da spec | 0, 6, 10 |

`<componente>` aceita o caminho, o nome do arquivo (`customer-card`) ou o nome
do componente (`CustomerCard`).

## Tools MCP

| Tool | Command equivalente | Efeito |
| --- | --- | --- |
| `mockup_routes` | `mockup routes` | leitura |
| `mockup_check` | `mockup check` | leitura |
| `mockup_approve` | `mockup approve` | escrita |
| `gate_mockup` | `gate mockup` | leitura |
| `feedback_list` | `feedback list` | leitura |
| `feedback_set` | `feedback set` | escrita |
| `storybook_scan` | `storybook scan` | leitura |
| `storybook_scaffold` | `storybook scaffold` | escrita |
| `storybook_approve` | `storybook approve` | escrita |
| `gate_storybook` | `gate storybook` | leitura |

Cada tool nasce da mesma definição do command, com os mesmos parâmetros.

## Exit codes

Nenhum exit code novo. Os commands usam 2 (`USAGE`) para entrada inválida, 6
(`NOT_FOUND`) para arquivo, spec, componente ou sugestão inexistente e 10
(`GATE_FAILED`) para validação reprovada, gate reprovado ou aprovação recusada.
