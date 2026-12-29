# Modo mockup: a interface com dados falsos

Leia esta referência quando o projeto estiver no fluxo `mockup-first`, na
fase `specification` ou `mockup`, e a tarefa pertencer à
`#### Fase de interface` da seção 14. O modo segue o ciclo do modo
`implement` ([implement.md](implement.md)), com as regras abaixo no passo
GREEN.

As páginas e os componentes do mockup são os arquivos definitivos da
aplicação. Quando o servidor chegar, as mesmas páginas recebem as props do
servidor da stack (Laravel, Rails, Next.js, Go e as demais), sem reescrita.

Os caminhos desta referência usam o padrão do Laravel (`resources/js/`).
Use as pastas de `stack.paths` que `specsfy project show --json` e
`specsfy context interface` devolvem: `app/frontend/pages/` no Rails com
Inertia, `app/` e `components/` no Next.js, `app/routes/` no React Router,
`src/routes/` no TanStack Start e `src/pages/` e `src/components/` no Vite
com React. Com `stack.frontend` diferente de `inertia-react`, a página
recebe os dados falsos como props e não importa `@inertiajs/react`.

## Antes de começar

1. `specsfy project show --project <raiz>` (tool `project_show`) confirma o
   fluxo e a fase.
2. Sem `mockup/routes.json`, rode `specsfy mockup init --dry-run`, mostre o
   plano à pessoa e, com o aceite, `specsfy mockup init`. O command
   acrescenta as dependências ao `package.json` e não instala nada; a
   instalação pelo gerenciador do projeto também pede o aceite. Com
   `mockup/routes.json` já criado por um binário anterior, o mesmo
   `specsfy mockup init` reescreve o kit em `.specsfy/run/mockup/` (servidor,
   barra flutuante e quadros) sem tocar nas rotas, nas páginas e nos dados.
3. Sem `.storybook/`, faça o mesmo com `specsfy storybook init`.
4. Siga o `Registro de trabalho` de `.specsfy/Spec.md`: `agents roles resolve`
   (as tarefas de interface resolvem para o papel `interface`) e
   `tasks status <spec> TNNN in_progress`.

## Por tipo de tarefa

| Tarefa | O que fazer | Conferência |
| --- | --- | --- |
| dados falsos | exporte de `mockup/data/<módulo>.ts` uma função por rota, chamada com `(variant, { params, query, seed, variant })`, que gera as props com `@faker-js/faker` e a semente recebida, e devolve cada variação da spec; props compartilhadas ficam em `mockup/shared.ts` | mesma semente, mesmos dados |
| rota | acrescente a rota em `mockup/routes.json` com `path`, `page`, `data`, `variants` (sempre com `default`, `empty` e `error`), `spec` e as `actions` dos formulários | `specsfy mockup check` (tool `mockup_check`) |
| componente | crie na pasta de componentes da stack (`resources/js/components/` no Laravel), a partir de shadcn, ReUI ou Kokonut UI, recebendo os dados por props tipadas | `specsfy storybook scan` (tool `storybook_scan`) |
| story | crie `<nome>.stories.tsx` ao lado do componente, com `Default` e uma story por estado que o componente mostra (`Empty`, `Loading`, `Error`); `specsfy storybook scaffold <componente>` gera a inicial | `specsfy storybook scan` |
| página | crie a página na pasta de páginas da stack (`resources/js/pages/` no Laravel), que só compõe componentes e recebe as props da rota | navegação no mockup |

- Nenhuma tarefa deste modo cria migration, model, controller, rota de
  servidor ou fila. Se a tela pedir dado que só o servidor tem, registre na
  spec, na parte de servidor, pela skill `specsfy-update-spec`.
- Toda tela parte das referências de interface citadas na tarefa (shadcn/ui,
  ReUI, Kokonut UI ou componente próprio), com a skill
  `specsfy-design-components`, e usa o `Tema do projeto` de `.specsfy/theme.json`
  (`specsfy theme show`, tool `theme_show`) e `DESIGNSYSTEM.MD`: papéis
  semânticos do tema no lugar de cor literal, os estados definidos no ViewSpec e
  as variações da rota iguais a esses estados. Cor, fonte ou raio que o tema
  não tem vira pergunta à pessoa ou exceção com alcance, nunca valor solto no
  componente.
- Use os especialistas `specsfy-specialist-inertia` (só com Inertia),
  `specsfy-specialist-mockup-data`, `specsfy-specialist-storybook` e
  `specsfy-specialist-ui-components`.
- **Inertia 3 (`flash`, erros e layout):**
  - **Mensagem de sucesso (`flash`):** vem de `flash` em `mockup/shared.ts`,
    preenchido pelo middleware do mockup após uma `action` (`POST` +
    redirecionamento). Para uma variação "salvo", a função de dados em
    `mockup/data/` devolve `flash`; o flash do redirecionamento vale por cima
    dele. Se o starter kit não compartilhar `flash` no
    servidor (como `HandleInertiaRequests::share` no Laravel), acrescente
    `flash` lá na fase de servidor.
  - **Erros de validação na variação `error`:** no Inertia 3, `<Form>` e
    `useForm` exibem apenas os `errors` do próprio envio (`onError`). Para a
    variação `error` aparecer no mockup, leia `usePage().props.errors` na
    página e combine com os erros do formulário.
  - **Layout padrão em `app.tsx`:** quando `createInertiaApp({ layout: ... })`
    já aplica `AppLayout` por padrão, não envolva a página em `<AppLayout>`
    de novo; passe props ao layout com `Page.layout = { breadcrumbs }` (ou
    `setLayoutProps(...)`) ou desative com `Page.layout = null`.

## Conferir na tela

Suba o mockup com `specsfy serve` (ou `specsfy servers start mockup`) e
percorra cada rota da tarefa nas variações declaradas e em pelo menos três
resoluções do menu da prévia, na tela Mockup do painel: Full HD, Tablet e
Celular. Revise cada tela com a skill `specsfy-design-review` contra o tema do
`DESIGNSYSTEM.MD` e `.specsfy/theme.json`, e registre no item `VISUAL` as rotas, as variações,
as resoluções vistas e o que foi ajustado contra o design system.

## Fechar a fase de interface

Antes de fechar a última tarefa da fase:

```bash
specsfy gate mockup <spec> --project <raiz>
specsfy gate storybook <spec> --project <raiz>
```

Pelo MCP, use `gate_mockup` e `gate_storybook`. Os dois precisam passar.
A aprovação de cada componente (`specsfy storybook approve <componente>
--spec <spec> --by <nome>`) é da pessoa, depois de ela ver a story. Com a
fase fechada, anuncie a transição automática para a skill
`specsfy-mockup-review`, que trata as sugestões e registra a aprovação do
mockup.
