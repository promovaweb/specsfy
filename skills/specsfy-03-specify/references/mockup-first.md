# Spec no fluxo mockup-first

Leia esta referência para projetos no fluxo único (`flow: mockup-first` em
`.specsfy/project.json`). O modo `classic` existe apenas como leitura de
projeto antigo sem `.specsfy/project.json`.

No `mockup-first`, a interface é construída e aprovada antes do servidor.
Por isso a spec separa as duas partes e descreve cada tela com detalhe
bastante para o mockup ser montado sem perguntar de novo.

## Interface e servidor separados

Use sempre as pastas de `stack.paths` devolvidas por `specsfy project show --json`
e `specsfy context interface`: `src/pages/` e `src/components/` no Vite com React
(Workers, Go, Rust, Bun), `app/` e `components/` no Next.js, `app/routes/` no
React Router, `src/routes/` no TanStack Start, `app/javascript/pages/` ou
`app/frontend/pages/` no Rails com Inertia e `resources/js/` no Laravel com
Inertia. Com `stack.frontend` diferente de `inertia-react`, a página recebe os
dados falsos como props e não importa `@inertiajs/react`.

- Na seção 8, `Arquitetura e módulos` abre com duas subpartes: `Interface
  (fase mockup)` e `Servidor (fase backend)`.
- A interface lista as páginas na pasta `pages` da stack (`src/pages/`, `app/`,
  `resources/js/pages/`...), os componentes na pasta `components`, stories e os
  dados falsos em `mockup/data/`. Nada de migration, model, controller, rota de
  servidor ou fila nessa parte.
- O servidor lista migrations, models, controllers ou handlers, validação,
  rotas e filas, com os nomes da stack (Form Requests no Laravel, strong
  parameters no Rails, schemas no FastAPI). Ele entrega às páginas as mesmas props que os dados falsos
  entregam: o contrato do servidor são as props de cada tela.
- `Migrations`, `Models`, `Controllers e casos de uso`, `Queries e
  repositórios` e `Jobs e processamento assíncrono` ficam marcados como
  fase `backend`.

## Cada tela

Em `Telas e responsabilidades`, na seção 10, cada tela recebe um bloco com
estes campos:

| Campo | O que escrever |
| --- | --- |
| Tela | nome e tarefa principal que a pessoa conclui nela |
| Rota | caminho e método, como `/customers` (`GET`) |
| Página | componente da página, como `Customers/Index` em `resources/js/pages/customers/index.tsx` no Laravel ou `app/frontend/pages/customers/index.tsx` no Rails |
| Dados | props com nome e tipo, e a função de dados falsos, como `customers.index`, exportada por `mockup/data/customers.ts` |
| Variações | sempre `default`, `empty` e `error`; acrescente `many`, `loading` ou outra que a tela pedir |
| Componentes | um por linha, com arquivo, origem (shadcn, ReUI ou Kokonut UI) e story |
| Ações | formulários e botões com método, rota, redirecionamento e mensagem |

Exemplo (Laravel com Inertia):

```markdown
#### Lista de clientes

- **Rota:** `/customers` (`GET`)
- **Página:** `Customers/Index` em `resources/js/pages/customers/index.tsx`
- **Dados:** `customers: Customer[]`, `filters: { search: string }`,
  `pagination: Pagination`; dados falsos em `customers.index` (`mockup/data/customers.ts`)
- **Variações:** `default`, `empty`, `many`, `error`
- **Componentes:** `CustomerTable` (`resources/js/components/customer-table.tsx`,
  ReUI DataGrid, story `customer-table.stories.tsx`); `PageHeader` (shadcn,
  reaproveitado)
- **Ações:** `POST /customers` redireciona para `/customers` com a mensagem
  "Cliente criado."
```

Exemplo (SPA Vite com React e API JSON, como Cloudflare Workers, Go, Rust ou Bun):

```markdown
#### Links curtos

- **Rota:** `/links` (`GET`)
- **Página:** `Links` em `src/pages/links.tsx` (recebe props sem `@inertiajs/react`)
- **Dados:** `links: LinkItem[]`; dados falsos em `links.index` (`mockup/data/links.ts`)
- **Variações:** `default`, `empty`, `error`
- **Componentes:** `LinkList` (`src/components/link-list.tsx`,
  story `link-list.stories.tsx`); `PageHeader` (`src/components/page-header.tsx`)
- **Ações:** `POST /api/links` responde `201` JSON com o link criado e atualiza a lista
```

- As variações listadas são as que o `specsfy gate mockup <spec>` confere
  em `mockup/routes.json` depois do planejamento.
- Os componentes listados são os que o `specsfy gate storybook <spec>`
  confere.
- Cada tela cita as funcionalidades `MVP-NNN` que atende, quando a spec
  veio da importação do MVP.

## Contrato de `flash`, erros e layout (Inertia 3)

Quando `stack.frontend` é `inertia-react`, descreva na seção 10 o contrato
real do protocolo para evitar retrabalho entre mockup e servidor:

- **Mensagem de sucesso (`flash`):** `mockup/shared.ts` compartilha `flash`
  e as `actions` de `mockup/routes.json` gravam a mensagem de sucesso nele
  (não crie uma prop avulsa como `status`). Se o starter kit do projeto não
  compartilhar `flash` por padrão (por exemplo, `HandleInertiaRequests::share`
  no Laravel), declare na fase de servidor a inclusão de `flash` nas props
  compartilhadas (ou o uso de `Inertia::flash(...)` / `usePage().flash`).
- **Erros na variação `error`:** no Inertia 3, `<Form>` e `useForm` mantêm
  estado local de `errors` preenchido apenas após um envio (`onError`). Para
  renderizar a variação `error` no GET do mockup, a página lê
  `usePage().props.errors` (combinando com os erros do próprio envio).
- **Layout padrão no `app.tsx`:** quando `createInertiaApp({ layout: ... })`
  em `app.tsx` já define o layout padrão da rota (como `AppLayout`), a página
  não envolve o JSX novamente em `<AppLayout>` (isso duplica o cabeçalho e o
  menu). Para passar props como `breadcrumbs` ao layout padrão, declare
  `Page.layout = { breadcrumbs }` (ou `setLayoutProps(...)`); para remover o
  layout padrão, use `Page.layout = null`.

## Especialistas

Carregue `specsfy-specialist-inertia` para páginas e props quando a stack
usa Inertia (nas demais, o especialista do framework),
`specsfy-specialist-mockup-data` para os dados falsos e as variações,
`specsfy-specialist-storybook` para as stories e
`specsfy-specialist-ui-components` para a escolha entre shadcn, ReUI e
Kokonut UI. Quando algum não estiver instalado, siga o protocolo de
instalação de especialista do contrato central.

## Comentários

Spec com comentário `open` ou `planned` não passa do `gate spec` no fluxo
`mockup-first`. Antes do handoff para a `specsfy-04-validate`, rode
`specsfy comments list <spec> --status open` (tool `comments_list`) e trate
cada comentário com a skill `specsfy-update-spec`.
