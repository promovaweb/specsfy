# Rotas e variações do mockup

O arquivo `mockup/routes.json` declara o mapa completo de navegação do mockup
servido pelo Specsfy (spec 0033). Cada rota aponta para a página real em
`resources/js/pages/`, para a função geradora em `mockup/data/`, para as
variações disponíveis na barra flutuante e para as ações de formulário.

## 1. Esquema de `mockup/routes.json`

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
        {
          "method": "post",
          "path": "/customers",
          "redirect": "/customers",
          "flash": { "success": "Customer created." }
        }
      ]
    }
  ]
}
```

### Campos de cada rota

| Campo | Obrigatório | Papel |
| --- | --- | --- |
| `path` | Sim | Caminho HTTP da rota (aceita parâmetros como `/customers/:id`) |
| `page` | Sim | Nome da página Inertia em `resources/js/pages/` |
| `data` | Sim | Chave `<modulo>.<funcao>` resolvida em `mockup/data/<modulo>.ts` |
| `variants` | Sim | Lista de variações selecionáveis na barra flutuante |
| `spec` | Sim | Número da spec dona da tela (ex.: `"0004"`), usado ao registrar feedback |
| `actions` | Opcional | Lista de respostas simuladas para `post`, `put`, `patch` e `delete` com `redirect` e `flash` |

## 2. Semântica de cada variação

| Variação | Quando declarar | O que os dados devem conter |
| --- | --- | --- |
| `default` | Toda rota (obrigatória) | Cenário nominal realista: 8 a 15 registros em listas, mistura equilibrada de status e planos, valores em centavos variados |
| `empty` | Toda rota (obrigatória no gate) | Coleção vazia (`customers: []`, `meta.total: 0`) ou estado sem seleção/sem registro para validar o empty state e o CTA principal |
| `many` | Toda tela de listagem ou grade | Volume elevado (ex.: 64 registros, múltiplas páginas, ao menos um nome de pessoa e empresa longo) para estressar tabela, paginação e quebra de texto em 390px e 344px |
| `error` | Toda rota (obrigatória no gate) | Mensagem de erro controlada (ex.: `error: "Could not load customers right now."`, `customers: []`) para validar banner de alerta e botão de tentar novamente |

## 3. Ações de formulário (`actions`)

No mockup, formulários não gravam em banco, mas o fluxo completo funciona:

1. A página envia `POST /customers` ou `PUT /customers/:id` via `useForm` ou `<Form>`.
2. O middleware encontra a ação correspondente em `actions` na rota.
3. O servidor responde `303 See Other` para `redirect` com a mensagem `flash`
   injetada em `SharedProps.flash`.
4. O layout exibe o alerta de sucesso na tela de destino.

### Limites do protocolo no Inertia 3 (`flash`, `errors` e `layout`)

- **Mensagem de sucesso (`flash`):** `props.flash` junta o valor de
  `mockup/shared.ts`, o `flash` devolvido pela função de dados e o da `action`
  (`POST` + redirecionamento), nessa ordem; o último vale. Uma variação
  "salvo" devolve `flash` na função de dados. Se o starter kit do
  servidor não compartilhar `flash` por padrão (por exemplo,
  `HandleInertiaRequests::share` no Laravel), adicione o compartilhamento de
  `flash` na fase de servidor para manter o mesmo contrato.
- **Erros de validação na variação `error`:** no Inertia 3, `<Form>` e
  `useForm` mantêm estado local de `errors` alimentado apenas no `onError` do
  próprio envio. Para que a variação `error` renderize os erros devolvidos
  pelo mockup no `GET`, a página deve ler `usePage().props.errors` e
  combiná-los com os erros do formulário.
- **Layout padrão em `app.tsx`:** quando `createInertiaApp({ layout: ... })`
  já aplica o layout padrão (como `AppLayout`), a página não deve se envolver
  em `<AppLayout>` novamente; passe props como `breadcrumbs` por
  `Page.layout = { breadcrumbs }` (ou `setLayoutProps(...)`) ou use
  `Page.layout = null` para dispensar o layout.

## 4. Validação pelo CLI do Specsfy

- `specsfy mockup routes`: lista todas as rotas, páginas e variações declaradas.
- `specsfy mockup check`: valida o JSON contra o schema `specsfy.mockup/1`,
  verifica se cada `page` existe em `resources/js/pages/` e se cada chave
  `data` existe em `mockup/data/`.
- `specsfy gate mockup <spec>`: exige que toda tela da spec tenha rota,
  gerador de dados e pelo menos as variações `default`, `empty` e `error`.

## Fontes oficiais

- Spec interna do Specsfy: `docs/legacy/specs/0033-mockup-real.md`, no repositório `promovaweb/specsfy-cli`
- [Inertia.js Protocol](https://inertiajs.com/the-protocol)
- [JSON Schema / Estrutura de dados](https://json-schema.org/)
