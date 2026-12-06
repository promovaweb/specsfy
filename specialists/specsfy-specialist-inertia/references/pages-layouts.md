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

Quando usar cada opção:
- Se o projeto já configura `layout: (name) => ...` em `app.tsx` (Inertia v3),
  siga a convenção global e use `Page.layout` apenas para exceções pontuais.
- Se o projeto está na v2 ou usa páginas compartilhadas com o mockup isolado,
  anexar `Page.layout` na própria página ou configurar um fallback padrão no
  `resolve` garante persistência nos dois ambientes.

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
