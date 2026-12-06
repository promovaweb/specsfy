# Mockup do Specsfy com Inertia

No fluxo `mockup-first` do Specsfy (spec 0033), a aplicação inteira roda antes
de existir qualquer código de servidor. O binário do Specsfy sobe um servidor
Vite com um middleware que fala o protocolo Inertia usando `mockup/routes.json`,
`mockup/shared.ts` e `mockup/data/`.

## 1. Como o servidor do mockup imita o back-end

| Etapa da requisição | Comportamento do middleware de mockup |
| --- | --- |
| Primeira visita (`GET /customers`, sem `X-Inertia`) | Resolve a rota em `mockup/routes.json`, carrega `mockup/shared.ts` e a função de dados indicada em `data` para a variação ativa, monta o objeto `{ component, props, url, version }` e devolve HTML `200` com `data-page` e a barra flutuante |
| Visita Inertia (`GET /customers`, com `X-Inertia: true`) | Devolve JSON `200` com `X-Inertia: true` e `Vary: X-Inertia`. Se houver `X-Inertia-Partial-Data`, filtra as chaves de `props` mantendo o contrato de recarga parcial |
| Envio de formulário (`POST`, `PUT`, `PATCH`, `DELETE`) | Procura entrada correspondente em `actions` da rota, anexa o `flash` configurado e responde `303 See Other` para `redirect`, sem gravar em banco |
| Troca de variação na barra flutuante | Recarrega a rota com a variação selecionada (`default`, `empty`, `many`, `error`) devolvendo as props daquela variação |

## 2. Contrato de `mockup/routes.json`

Cada rota mapeia um caminho HTTP para a página Inertia real em
`resources/js/pages/` e para o módulo de dados em `mockup/data/`:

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

Regras de validação do gate (`specsfy mockup check` e `specsfy gate mockup <spec>`):
- Toda tela declarada na spec precisa ter rota em `mockup/routes.json`, função
  de dados em `mockup/data/` e as variações mínimas `default`, `empty` e `error`.
- O campo `page` deve apontar para uma página real existente em
  `resources/js/pages/`.
- O campo `spec` liga a rota à especificação para rastreamento de feedback da
  barra flutuante (`.specsfy/feedback/<id>.json`).

## 3. Rastreabilidade de componentes (`data-specsfy-source`)

Em desenvolvimento dentro do mockup, um plugin Vite injeta o atributo
`data-specsfy-source` nos elementos JSX com arquivo e linha. Quando a pessoa
clica num elemento pelo modo de sugestão da barra flutuante, o feedback registra
o componente React mais próximo, o arquivo de origem, o seletor e a resolução.

A barra flutuante roda isolada em Shadow DOM e só existe no ambiente de mockup:
não adicione imports da barra nem lógica condicional de mockup nas páginas de
`resources/js/pages/`.

## 4. Transição do mockup para o servidor real

Quando o mockup é aprovado (`specsfy mockup approve`) e a fase de back-end
começa:

1. Os controllers/handlers do Laravel (PHP, Go ou Rust) passam a retornar
   `Inertia::render` / `inertia.Render` com o mesmo nome de `page` e o mesmo
   formato de `props` definidos nos tipos de `resources/js/types/`.
2. As páginas em `resources/js/pages/` e os componentes em
   `resources/js/components/` continuam intactos, sem reescrita.
3. Os formulários com `useForm` já apontam para as URLs e métodos reais
   (`/customers`, `/customers/:id`), exigindo apenas o contrato de validação
   (`props.errors`) e redirecionamento `303` no servidor.

## Comandos do Specsfy

- `specsfy mockup init`: cria `mockup/` e prepara `resources/js/` para Inertia,
  React e Tailwind.
- `specsfy serve`: sobe o servidor do mockup, o painel web e o Storybook.
- `specsfy mockup routes`: lista as rotas e variações configuradas.
- `specsfy mockup check`: valida `mockup/routes.json`, arquivos de página e
  módulos de dados.
- `specsfy gate mockup <spec>`: exige rota, dados e variações `default`,
  `empty` e `error` para cada tela da spec.
- `specsfy mockup approve`: registra aprovação após zero sugestões abertas ou
  planejadas e stories aprovadas no Storybook.

## Fontes oficiais

- [Inertia.js Protocol](https://inertiajs.com/the-protocol)
- [Inertia.js Client-Side Setup](https://inertiajs.com/client-side-setup)
- Spec interna do Specsfy: `docs/legacy/specs/0033-mockup-real.md`, no repositório `promovaweb/specsfy-cli`
