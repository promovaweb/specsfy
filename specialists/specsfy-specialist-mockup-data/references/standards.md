# Padrões e referências Mockup Data

Revisado em 2026-12-06 contra a documentação oficial do `@faker-js/faker` (v9 e
v10) e as especificações 0033 e 0036 do Specsfy.

## Descoberta da versão e estrutura no projeto

Antes de criar módulos de dados, inspecione `package.json`, `mockup/routes.json`
e `resources/js/types/`:

| Arquivo a conferir | O que descobrir |
| --- | --- |
| `package.json` | Versão de `@faker-js/faker` (v9+ exporta `Faker`, `pt_BR`, `en`; sem `@faker-js/faker/locale/*` antigo quando usa construtor `new Faker({ locale: [...] })`) |
| `mockup/routes.json` | Campo `"schema": "specsfy.mockup/1"`, semente global `"seed"` e lista de rotas já registradas |
| `mockup/shared.ts` | Formato de `auth`, `team`, `flash` e `navigation` esperado pelo `AppLayout` |
| `resources/js/types/` | Interfaces TypeScript reais consumidas pelas páginas em `resources/js/pages/` |

## Índice das referências por assunto

| Arquivo | O que resolve |
| --- | --- |
| [faker-determinism.md](faker-determinism.md) | Instância local de `Faker`, `seed`, subsementes por recurso, `setDefaultRefDate`, escolha de locale e proibição de fontes não deterministas |
| [variants-routes.md](variants-routes.md) | Esquema de `mockup/routes.json`, variações `default`, `empty`, `many`, `error`, `actions` de formulário e regras de `specsfy gate mockup` |
| [shared-coherence.md](shared-coherence.md) | `mockup/shared.ts` e padrão de catálogo determinista único para garantir coerência entre lista, detalhe, edição e entidades relacionadas |
| [types-contract.md](types-contract.md) | Compartilhamento de tipos entre `resources/js/types/` e `mockup/data/`, validação com `satisfies` e migração sem reescrita para o back-end |

## Estrutura padrão da pasta `mockup/`

```text
mockup/
  routes.json                 rotas, semente raiz, variações e respostas de ações
  shared.ts                   props compartilhadas (auth, team, flash, navigation)
  data/
    customers.ts              catálogo determinista e funções index/show/create/edit
    invoices.ts               recurso relacionado referenciando IDs de customers
```

## Regras comuns do domínio

1. **Mesma semente, mesmos bytes**: recarregar a página ou reiniciar `specsfy serve`
   não pode alterar nomes, e-mails, valores nem datas exibidas na tela.
2. **Coerência relacional**: se a lista de clientes mostra `cus_01` ("Marina Silva"),
   a rota `/customers/cus_01` e `/customers/cus_01/edit` devem retornar exatamente
   esse mesmo objeto, e uma fatura vinculada a `cus_01` deve exibir o mesmo nome.
3. **Variações completas**: toda tela exercita `default`, `empty` e `error`;
   listagens exercitam também `many` para revelar problemas de layout, paginação
   e truncamento.
4. **Direção única de dependência**: `mockup/` pode importar tipos de
   `resources/js/types/`, nunca o contrário.

## Exemplos completos do recurso `Customers`

Os arquivos em `examples/mockup/` demonstram um conjunto completo e compilável:

- `examples/mockup/routes.json`: rotas `/customers`, `/customers/create`,
  `/customers/:id` e `/customers/:id/edit`, com variações e `actions` de
  criação, atualização e remoção.
- `examples/mockup/shared.ts`: fábrica determinista de `SharedProps` (`auth`,
  `team`, `flash`, `navigation`) com suporte a sobrescrita de `flash`.
- `examples/mockup/data/customers.ts`: gerador determinista com `Faker`,
  `seed` e `setDefaultRefDate`, catálogo compartilhado entre `index`, `show`,
  `create` e `edit`, e todas as variações (`default`, `empty`, `many`, `error`).

## Fontes oficiais

- [Documentação oficial do Faker.js](https://fakerjs.dev/guide/)
- [Uso e instâncias customizadas com Locale](https://fakerjs.dev/guide/localization.html)
- [Reprodutibilidade e `seed`](https://fakerjs.dev/guide/usage.html#reproducible-results)
- [API `setDefaultRefDate`](https://fakerjs.dev/api/faker.html#setdefaultrefdate)
- Spec interna do Specsfy: `docs/legacy/specs/0033-mockup-real.md`, no repositório `promovaweb/specsfy-cli`
- Spec interna do Specsfy: `docs/legacy/specs/0036-skills-especialistas-v2.md`, no repositório `promovaweb/specsfy-cli`
