# Padrões e referências Inertia

Revisado em 2026-12-06 contra a documentação oficial do Inertia.js (v2 e v3) e
as especificações 0033 e 0036 do Specsfy.

## Descoberta da versão no projeto

Antes de escrever código, inspecione `package.json`, `package-lock.json` (ou
`pnpm-lock.yaml` / `bun.lock`) e `resources/js/app.tsx`:

| Indicador | Significado | Impacto prático |
| --- | --- | --- |
| `"@inertiajs/react": "^3."` e `"@inertiajs/vite"` | Inertia v3 | `createInertiaApp` aceita callback global `layout(name)`, `withApp(app)` e `strictMode: true`; resolução de páginas integrada ao plugin Vite |
| `"@inertiajs/react": "^2."` | Inertia v2 | `createInertiaApp` usa `resolve` com `import.meta.glob` e `setup({ el, App, props })`; layouts persistentes em `Page.layout` |
| `mockup/routes.json` presente | Fluxo `mockup-first` do Specsfy | As páginas em `resources/js/pages/` já existem antes do back-end e recebem props do servidor de mockup |
| `routes/web.php`, `routes/web.go` ou `src/routes/` | Back-end Laravel PHP, Go ou Rust | Conferir o nome exato do componente passado em `Inertia::render` / `inertia.Render` para casar caixa de letras (`Customers/Index` vs `customers/index`) |

## Índice das referências por assunto

| Arquivo | O que resolve |
| --- | --- |
| [protocol.md](protocol.md) | Primeira visita HTML com `data-page`, cabeçalhos `X-Inertia`, `X-Inertia-Version`, `409 Conflict`, redirecionamentos `303 See Other` e contrato JSON |
| [pages-layouts.md](pages-layouts.md) | Estrutura de `resources/js/pages/`, `createInertiaApp`, layouts persistentes (por página e global v3), `<Head>`, `<Link>` e `usePage<SharedProps>()` |
| [forms-partial.md](forms-partial.md) | Formulários com `useForm`, erros de validação, `processing`, upload de arquivos, recarga parcial (`only`, `except`, `router.reload`), `preserveState` e `preserveScroll` |
| [mockup-server.md](mockup-server.md) | Como o Specsfy serve o protocolo Inertia a partir de `mockup/routes.json`, variações, `actions` de formulário, `data-specsfy-source` e migração para o servidor real |

## Estrutura recomendada de `resources/js/`

```text
resources/js/
  app.tsx                     ponto de entrada do createInertiaApp
  layouts/
    app-layout.tsx            layout persistente principal (menu, equipe ativa, flash)
    auth-layout.tsx           layout para telas sem sessão
  pages/
    customers/
      index.tsx               listagem do recurso
      form.tsx                criação e edição do recurso
      show.tsx                detalhe do recurso
  components/
    customer-card.tsx         blocos reutilizáveis documentados no Storybook
    ui/                       primitives de UI (shadcn, ReUI, Kokonut UI)
  types/
    customers.ts              tipos das props compartilhados com mockup/ e back-end
```

## Regras comuns do domínio

1. **Uma fonte de verdade para dados da rota**: a página recebe dados pelas
   props do Inertia, seja do mockup do Specsfy ou do servidor Laravel. Não crie
   endpoints REST paralelos apenas para hidratar uma página Inertia.
2. **Contratos de tipo compartilhados**: os tipos de `resources/js/types/`
   definem a fronteira entre página, mockup e back-end. Qualquer campo novo
   entra primeiro no tipo e na spec.
3. **Sem vazamento de segredos nas props**: tudo que vai em `props` aparece no
   HTML inicial (`data-page`) e no JSON das visitas XHR. Campos secretos nunca
   entram na serialização.
4. **Estados visíveis obrigatórios**: toda página lida explicitamente com
   `default`, `empty` e `error`, além de `processing` nos formulários.

## Exemplos completos do recurso `Customers`

Os arquivos em `examples/` demonstram o recurso `Customers` compilável em
TypeScript estrito:

- `examples/types/customers.ts`: tipos de domínio, filtros, formulários e `SharedProps`.
- `examples/layouts/app-layout.tsx`: layout persistente com navegação `<Link>`,
  identificação da equipe ativa e exibição de mensagens `flash`.
- `examples/pages/customers/index.tsx`: listagem com filtro via recarga parcial
  (`only`, `preserveState`, `preserveScroll`), layout persistente e estados
  `error`, `empty` e nominal.
- `examples/pages/customers/form.tsx`: formulário de criação e edição com
  `useForm`, validação acessível por campo e prevenção de envio duplicado.

## Fontes oficiais

- [Documentação oficial do Inertia.js](https://inertiajs.com/)
- [Protocolo do Inertia](https://inertiajs.com/the-protocol)
- [Páginas e layouts persistentes](https://inertiajs.com/pages)
- [Links e navegação](https://inertiajs.com/links)
- [Visitas manuais e router](https://inertiajs.com/manual-visits)
- [Formulários e useForm](https://inertiajs.com/forms)
- [Props compartilhadas](https://inertiajs.com/shared-data)
- [Recargas parciais](https://inertiajs.com/partial-reloads)
- [Versionamento de assets](https://inertiajs.com/asset-versioning)
- [Redirecionamentos](https://inertiajs.com/redirects)
- [Documentação Inertia v3](https://inertiajs.com/docs/v3)
