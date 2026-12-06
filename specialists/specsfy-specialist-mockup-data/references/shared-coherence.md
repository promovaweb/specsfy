# Props compartilhadas e coerência entre telas

Um mockup convincente se comporta como uma aplicação coesa: o menu lateral, a
equipe ativa e o usuário logado são iguais em todas as rotas, e navegar da
listagem para o detalhe e a edição preserva o mesmo registro.

## 1. `mockup/shared.ts` como fonte única

Todo dado compartilhado entre rotas vive em `mockup/shared.ts`:

- `auth.user`: usuário autenticado (com `id`, `name`, `email`, `role`).
- `team`: equipe ativa (`id`, `name`, `slug`), visível no cabeçalho conforme o
  padrão de interface do Specsfy.
- `flash`: mensagens temporárias (`success`, `error`), vazias por padrão e
  preenchidas pelo middleware após redirecionamentos de `actions`.
- `navigation`: itens de navegação principal com `label` e `href` coerentes com
  `mockup/routes.json`.

Exponha uma função `createSharedProps(overrides?)` (ou exporte o objeto padrão
junto com a função de sobrescrita) para que o servidor de mockup mescle
`flash` ou variações de papel (`owner` vs `member`) sem mutar um objeto global.

## 2. Coerência entre telas do mesmo recurso

O erro mais comum em dados falsos é gerar objetos separados em cada função de
rota. Para evitar divergência:

1. **Catálogo base único**: crie uma função pura `buildCustomersDataset(seed, count)`
   que gera a lista ordenada de registros a partir de uma única instância
   semeada de `Faker`.
2. **Listagem (`customers.index`)**: devolve fatias do catálogo base (por
   exemplo, 12 itens em `default`, 64 paginados em `many`, 0 em `empty`) e
   aplica filtros de `search` e `status` recebidos na query string.
3. **Detalhe (`customers.show`) e Edição (`customers.edit`)**: consultam o
   mesmo catálogo base usando `params.id` (`dataset.find((c) => c.id === id)`),
   usando o primeiro item como fallback controlado quando nenhum `id` é passado
   no preview genérico.
4. **Recursos relacionados**: quando um segundo recurso (por exemplo, `invoices`)
   pertence a um cliente, importe `buildCustomersDataset(seed)` em
   `mockup/data/invoices.ts` e associe cada fatura a um `customer.id` e
   `customer.name` reais daquele catálogo.

## 3. Verificação de coerência

Antes de concluir um módulo em `mockup/data/`, confirme três invariantes:

| Invariante | Como checar |
| --- | --- |
| Identidade preservada | `index('default').customers[0]` tem exatamente o mesmo `id`, `name`, `email`, `company`, `plan`, `status` e `monthlyValueCents` que `show('default', { id: firstId }).customer` |
| Totais consistentes | `meta.total` bate com o total do conjunto filtrado e `meta.lastPage === Math.max(1, Math.ceil(meta.total / meta.perPage))` |
| Equipe e menu uniformes | Todas as rotas recebem `SharedProps` de `mockup/shared.ts`, nunca cópias locais |

## Fontes oficiais

- [Inertia.js Shared Data](https://inertiajs.com/shared-data)
- [Faker.js Reproducible Results](https://fakerjs.dev/guide/usage.html#reproducible-results)
- Spec interna do Specsfy: `docs/legacy/specs/0033-mockup-real.md`, no repositório `promovaweb/specsfy-cli`
