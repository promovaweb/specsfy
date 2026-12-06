# Formulários e recarga parcial

O Inertia trata envio de formulários e atualização seletiva de dados sem exigir
uma API REST paralela nem gerenciamento manual de estado de requisição.

## 1. Formulários com `useForm`

`useForm` gerencia valores, estado de envio (`processing`), progresso de upload
(`progress`), flag de alteração (`isDirty`), erros de validação (`errors`) e
limpeza (`reset`, `clearErrors`).

```tsx
const { data, setData, post, put, processing, errors, isDirty } =
  useForm<CustomerFormData>({
    name: customer?.name ?? '',
    email: customer?.email ?? '',
    company: customer?.company ?? '',
    status: customer?.status ?? 'active',
    plan: customer?.plan ?? 'starter',
  });
```

### Regras práticas de formulário

- **Envio único**: sempre passe `disabled={processing}` no botão de envio para
  impedir duplo clique e submissões concorrentes.
- **Erros acessíveis**: vincule cada `errors.<campo>` ao input com
  `aria-invalid={Boolean(errors.email)}` e `aria-describedby="email-error"`.
- **Diferença entre criar e editar**: use `post('/customers')` na criação e
  `put('/customers/' + customer.id)` (ou `patch`) na edição. Em formulários com
  upload de arquivo em `PUT`/`PATCH` contra PHP, verifique a regra do back-end
  (`POST` com `_method: 'put'` via `router.post`, pois PHP não popula `$_FILES`
  em `multipart/form-data` com `PUT`).
- **`transform`**: use `transform((values) => ...)` quando precisar normalizar
  campos (por exemplo, remover espaços ou converter valores para centavos) logo
  antes do envio sem mutar o estado exibido nos inputs.
- **Preservação de rolagem**: passe `preserveScroll: true` em formulários
  embutidos ou longos para manter o foco próximo ao campo com erro após o
  retorno de validação.

## 2. Recarga parcial (`only`, `except` e `router.reload`)

Quando o usuário filtra, ordena ou muda de página numa tabela, não é necessário
recomputar ou trafegar props que não mudaram (como listas de filtros estáticos
ou estatísticas gerais).

```tsx
router.get(
  '/customers',
  { search: query, status },
  {
    only: ['customers', 'filters'],
    preserveState: true,
    preserveScroll: true,
    replace: true,
  },
);
```

### O que acontece na rede

1. O cliente envia `X-Inertia-Partial-Component: Customers/Index` e
   `X-Inertia-Partial-Data: customers,filters` (ou `X-Inertia-Partial-Except`
   quando usa `except`).
2. O servidor avalia e serializa apenas as props pedidas (combinado no servidor
   com lazy/optional props, evita queries desnecessárias).
3. O cliente mescla as props novas no estado atual da página, preservando o
   restante das props e os componentes montados (`preserveState: true`).
4. `replace: true` atualiza a query string no histórico sem empilhar uma
   entrada por caractere digitado.

### Quando usar `router.reload` vs `router.get`

| Situação | Chamada recomendada |
| --- | --- |
| Atualizar dados da mesma URL sem mudar query string (ex.: botão "Tentar novamente" ou atualização pontual) | `router.reload({ only: ['customers'] })` |
| Aplicar filtro, busca, ordenação ou paginação refletidos na URL | `router.get('/customers', params, { only: ['customers', 'filters'], preserveState: true, preserveScroll: true, replace: true })` |
| Navegar para outro recurso ou outra página | `<Link href="...">` ou `router.visit(...)` |

## 3. Deferred props e prefetch (Inertia v2 e v3)

- **Deferred props** (`<Deferred data="metrics" fallback={<Skeleton />}>`):
  use para blocos secundários caros (métricas, relatórios auxiliares) que não
  devem bloquear o primeiro paint da página. Confira se o back-end suporta
  `Inertia::defer(...)` na versão instalada.
- **Prefetch** (`<Link href="/customers/1" prefetch>`): antecipa o carregamento
  em `hover` ou `mount` para telas frequentes; evite em links que disparam
  efeitos caros no servidor ou que mudam muito rápido.

## Fontes oficiais

- [Forms](https://inertiajs.com/forms)
- [Manual Visits](https://inertiajs.com/manual-visits)
- [Partial Reloads](https://inertiajs.com/partial-reloads)
- [Deferred Props](https://inertiajs.com/deferred-props)
- [Prefetching](https://inertiajs.com/prefetching)
- [File Uploads](https://inertiajs.com/file-uploads)
