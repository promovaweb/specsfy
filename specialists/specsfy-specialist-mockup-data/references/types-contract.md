# Contrato de tipos com a página

O principal valor do fluxo `mockup-first` é construir o front-end definitivo
uma única vez. Para que o back-end substitua o mockup sem quebrar nenhuma tela,
os tipos TypeScript precisam ser o contrato único entre página, mockup e
servidor.

## 1. Direção das importações

```text
resources/js/types/customers.ts
   ^                        ^
   | (import type)          | (import type)
   |                        |
resources/js/pages/     mockup/data/customers.ts
customers/index.tsx     mockup/shared.ts
```

Regras obrigatórias:
- `resources/js/types/` contém apenas definições de tipos (`interface`, `type`),
  sem código de Faker nem dependências de `mockup/`.
- `mockup/data/*.ts` e `mockup/shared.ts` importam os tipos de
  `resources/js/types/` usando `import type { ... }`.
- `resources/js/pages/` e `resources/js/components/` nunca importam nada de
  `mockup/`.

## 2. Checagem estática com `satisfies`

Anote explicitamente o tipo de retorno de cada gerador de rota (ou use
`satisfies CustomerIndexProps`) para que o compilador TypeScript falhe
imediatamente sempre que:

- Uma prop for renomeada na página e esquecida no módulo `mockup/data/`.
- Um novo campo obrigatório for adicionado ao tipo `Customer` na spec.
- Uma variação (`empty`, `error`) devolver um formato incompatível com o tipo
  esperado pela página (por exemplo, omitindo `filters` ou `meta`).

```ts
export function index(
  variant: DataVariant = 'default',
  query: Partial<CustomerListFilters> = {},
  seed = DEFAULT_SEED,
): CustomerIndexProps {
  // Retorno tipado garante conformidade com a pagina Inertia.
}
```

## 3. Alinhamento com o back-end (Laravel PHP, Go e Rust)

Ao desenhar os tipos na fase de interface:
- Use `camelCase` ou `snake_case` conforme a convenção declarada em
  `.specsfy/STACK.md` e nas páginas vizinhas do projeto. Não misture os dois
  estilos no mesmo recurso.
- Represente datas como strings ISO 8601 (`2026-12-06T12:00:00.000Z`) e
  valores monetários como inteiros em centavos (`monthlyValueCents: number`).
- Modele enums de domínio como unions literais (`'active' | 'inactive' | 'pending'`)
  alinhadas aos enums do model no servidor.
- Represente ausência de valor explicitamente com `| null` (como `customer: Customer | null`
  no formulário de criação), espelhando o JSON serializado pelo back-end.

## Fontes oficiais

- [TypeScript Handbook - Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)
- [TypeScript `satisfies` Operator](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html#the-satisfies-operator)
- [TypeScript Type-Only Imports](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-8.html#type-only-imports-and-export)
- Spec interna do Specsfy: `docs/legacy/specs/0036-skills-especialistas-v2.md`, no repositório `promovaweb/specsfy-cli`
