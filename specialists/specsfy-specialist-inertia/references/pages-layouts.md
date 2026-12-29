# Páginas, layouts persistentes e props compartilhadas

Cada rota da aplicação aponta para um componente React dentro de
`resources/js/pages/`. O servidor (ou o mockup do Specsfy) escolhe qual página
renderizar pelo nome da rota e entrega as props tipadas.

## 1. Convenção de nomes e resolução de páginas

Mantenha coerência total entre o nome declarado na rota e o caminho do arquivo
em `resources/js/pages/`:

| Estilo adotado no projeto | Nome na rota | Arquivo em `resources/js/pages/` |
| --- | --- | --- |
| PascalCase (comum em specs e Laravel tradicional) | `Customers/Index` | `resources/js/pages/Customers/Index.tsx` (ou mapeado por normalização no resolver) |
| kebab-case (comum em kits React modernos) | `customers/index` | `resources/js/pages/customers/index.tsx` |

Regra crítica: em Linux (produção e CI), o sistema de arquivos diferencia
maiúsculas de minúsculas. Confira o resolver em `resources/js/app.tsx` e o
`mockup/routes.json` para que o nome usado no servidor bata exatamente com o
arquivo ou com a função de normalização do resolver.

## 2. Layouts persistentes

Se uma página renderiza `<AppLayout>...</AppLayout>` diretamente no `return`,
o React desmonta e remonta `<AppLayout>` toda vez que o usuário troca de rota.
Isso reinicia a posição de rolagem do menu lateral, fecha grupos expandidos e
destrói o estado de filtros globais.

Para manter a mesma instância de layout entre páginas:

### Padrão por página (funciona em Inertia v2 e v3)

```tsx
import type { ReactNode } from 'react';
import AppLayout from '../../layouts/app-layout';

export default function CustomersIndex(props: CustomerIndexProps) {
  return <section>...</section>;
}

CustomersIndex.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;
```

### Padrão global no `createInertiaApp` (Inertia v3 com `@inertiajs/vite`)

```tsx
createInertiaApp({
  layout: (name) => {
    if (name === 'welcome') return null;
    if (name.startsWith('auth/')) return AuthLayout;
    if (name.startsWith('settings/')) return [AppLayout, SettingsLayout];
    return AppLayout;
  },
});
```

Nesse padrão (usado pelo starter kit atual do Laravel com Inertia v3), o
`app.tsx` já envolve todas as páginas autenticadas com `AppLayout` tanto na
aplicação quanto no mockup do Specsfy (que carrega o mesmo `resources/js/app.tsx`).
Nunca envolva o retorno JSX da página em `<AppLayout>...</AppLayout>`, porque
isso aplica o shell duas vezes e duplica a barra lateral. Para passar props ao
layout global (como `breadcrumbs`), atribua o objeto em `Page.layout`:

```tsx
import { Head } from '@inertiajs/react';

export default function CreateLoan() {
  return (
    <>
      <Head title="Cadastrar empréstimo" />
      <section>...</section>
    </>
  );
}

CreateLoan.layout = {
  breadcrumbs: [
    { title: 'Painel', href: '/dashboard' },
    { title: 'Cadastrar empréstimo', href: '/loans/create' },
  ],
};
```

Quando usar cada opção:
- Confira sempre `resources/js/app.tsx` antes de criar uma página. Se ele já
  configura `layout: (name) => ...` (Inertia v3), não importe nem renderize
  `<AppLayout>` no `return` da página; use `Page.layout = { ... }` para passar
  props ao layout global ou `Page.layout = null` para telas sem layout.
- Se o projeto está na v2 (sem `layout(name)` global em `app.tsx`), anexe
  `Page.layout = (page) => <AppLayout>{page}</AppLayout>` na própria página ou
  configure um fallback padrão no `resolve`.

## 3. Navegação com `<Link>` e `<Head>`

- Use `<Link href="/customers">` para toda navegação interna. Ele intercepta o
  clique, envia `X-Inertia: true` e preserva clique com botão do meio ou
  `Ctrl/Cmd+Click` para abrir em nova aba.
- Para ações destrutivas ou mutações diretas sem formulário completo, use
  `<Link href="/customers/1" method="delete" as="button">` com `as="button"`
  para respeitar semântica HTML e evitar links GET que mudam estado.
- Declare `<Head title="Customers" />` em toda página para atualizar
  `document.title` e metadados a cada navegação.

## 4. Props compartilhadas e `usePage`

Dados presentes na maioria das telas (usuário autenticado, equipe ativa, menu e
mensagens `flash`) chegam como props compartilhadas em toda resposta Inertia.

```tsx
import { usePage } from '@inertiajs/react';
import type { SharedProps } from '../types/customers';

export function TeamBadge() {
  const { team, auth } = usePage<SharedProps>().props;
  return (
    <span>
      {team.name} ({auth.user?.name ?? 'Guest'})
    </span>
  );
}
```

Diretrizes para props compartilhadas:
- Defina uma interface `SharedProps` única (com assinatura indexada
  `[key: string]: unknown` para satisfazer o tipo `PageProps` do Inertia) e
  reutilize-a em layouts, páginas e `mockup/shared.ts`.
- Mantenha apenas dados leves e frequentes nas props compartilhadas; listas de
  entidades e coleções grandes pertencem às props específicas de cada página.
- Trate `flash.success` e `flash.error` no layout persistente para que todo
  redirecionamento `303` após ação de formulário mostre feedback consistente
  sem repetir lógica em cada página.

## Fontes oficiais

- [Pages](https://inertiajs.com/pages)
- [Links](https://inertiajs.com/links)
- [Title & Meta (Head)](https://inertiajs.com/title-and-meta)
- [Shared Data](https://inertiajs.com/shared-data)
