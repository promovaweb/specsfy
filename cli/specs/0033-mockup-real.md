# 0033 Mockup real servido pelo Specsfy

Status: draft

## Goal

Antes de qualquer código de servidor, a pessoa navega na aplicação inteira:
páginas Inertia e componentes reais em React e Tailwind, com dados falsos,
servidos pelo Specsfy. Uma barra flutuante recolhe as sugestões dela, que
voltam para a especificação.

## Behavior

- As páginas e os componentes do mockup são os arquivos definitivos da
  aplicação, em `resources/js/pages/` e `resources/js/components/`. Quando o
  back-end chega, as mesmas páginas passam a receber as props do Laravel,
  sem reescrita.
- `specsfy mockup init` cria a pasta `mockup/` do projeto e o que falta em
  `resources/js/` para o Inertia com React e Tailwind. `specsfy serve` sobe
  o mockup na porta dele.
- Cada rota do mockup aponta uma página Inertia e um arquivo de dados
  falsos. Navegação, links, formulários e redirecionamentos funcionam: o
  servidor do mockup responde o protocolo do Inertia com as props do
  arquivo de dados. Formulário enviado devolve o redirecionamento e a
  mensagem declarados na rota, sem gravar nada.
- Os dados falsos são gerados com Faker e semente fixa, para a tela não
  mudar a cada recarga. Cada rota pode declarar variações (`vazio`,
  `carregando`, `erro`, `muitos itens`), trocadas pela barra.
- A barra flutuante aparece em toda página do mockup e some na aplicação
  real. Com ela a pessoa:
  - troca a resolução do frame: Full HD (1920), notebook (1366), tablet
    (820), dobrável aberto (717) e fechado (344), celular (390);
  - troca a variação dos dados e o tema claro ou escuro;
  - liga o modo de sugestão, passa o cursor pelos elementos, clica num
    deles e escreve o que mudar, com o tipo: cor, layout, componente,
    estilo, tipografia, espaçamento, texto ou outro;
  - vê as sugestões abertas da página e o estado de cada uma.
- A sugestão grava a rota, a resolução, a variação, o componente React mais
  próximo com o arquivo de origem, um seletor do elemento, a posição e o
  texto. O painel web lista todas e avisa em tempo real.
- As sugestões ficam no JSON de apoio da spec dona da rota
  (`specs/<estado>/<NNNN>-<slug>/feedback.json`) e acompanham a pasta nas
  transições de estado. Sugestão de rota sem spec fica em
  `.specsfy/feedback.json`.
- A skill `specsfy-mockup-review` lê as sugestões abertas, agrupa por spec e
  por componente, altera a spec na seção de interface, cria ou reabre a
  tarefa correspondente e marca a sugestão como `planned`. Aplicada a
  mudança, a sugestão vira `applied`, com a tarefa que resolveu.
  Sugestão recusada vira `dismissed`, com o motivo.
- `specsfy mockup approve` registra a aprovação do mockup. É recusado
  enquanto houver sugestão `open` ou `planned`, tarefa de interface aberta
  ou componente sem story aprovada (spec 0034).

## Design

### Pastas do projeto

```text
mockup/
  routes.json            rotas → página, dados, variações, respostas de formulário
  data/<rota>.ts         dados falsos com Faker e semente
  shared.ts              props compartilhadas (usuário, flash, menu)
specs/<estado>/<NNNN>-<slug>/feedback.json   sugestões das rotas da spec
.specsfy/feedback.json                       sugestões de rota sem spec
```

### `mockup/routes.json`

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
        { "method": "post", "path": "/customers", "redirect": "/customers", "flash": { "success": "Cliente criado." } }
      ]
    }
  ]
}
```

### Sugestão (item de `feedback.json`)

O arquivo é `{ "schema": "specsfy.feedback/1", "items": [] }`; cada item:

```json
{
  "id": "f-20261206-131500-k3",
  "createdAt": "2026-12-06T13:15:00Z",
  "source": "mockup",
  "route": "/customers",
  "variant": "default",
  "viewport": { "name": "phone", "width": 390, "height": 844 },
  "kind": "spacing",
  "text": "Os cartões estão colados na borda no celular.",
  "target": { "component": "CustomerCard", "file": "resources/js/components/customer-card.tsx", "selector": "main > ul > li:nth-child(1)", "rect": { "x": 0, "y": 212, "width": 390, "height": 96 } },
  "status": "open",
  "spec": "0004",
  "task": null,
  "resolution": null
}
```

`status`: `open`, `planned`, `applied`, `dismissed`.

### Servidor do mockup

- O binário gera em `.specsfy/run/mockup/` um projeto Vite que importa as
  páginas do projeto por `import.meta.glob`, monta o `createInertiaApp` e
  injeta a barra. Um middleware responde as rotas de `routes.json`: HTML na
  primeira visita e JSON do Inertia (`component`, `props`, `url`,
  `version`) nas visitas com o cabeçalho `X-Inertia`.
- O Vite roda com o `node_modules` do projeto (`vite`, `@vitejs/plugin-react`,
  `@inertiajs/react`, `@faker-js/faker`); o `mockup init` acrescenta o que
  faltar ao `package.json` do projeto e mostra o plano antes.
- A barra é um pacote React isolado em `web/packages/mockup-bar/`, com CSS
  próprio em Shadow DOM, para não receber nem vazar estilo. Ela fala com a
  API do painel (`/api/v1/feedback`).
- O componente de origem do elemento vem do `data-specsfy-source` que um
  plugin do Vite acrescenta em desenvolvimento a cada elemento JSX
  (arquivo e linha).
- O frame de resolução é do painel web (tela Mockup): o mockup abre num
  iframe com a largura escolhida. A barra dentro do mockup pede a troca ao
  painel por `postMessage`; aberta direto no navegador do celular, a barra
  mostra só sugestão, variação e tema.

## Surface

- Commands `mockup init`, `mockup routes`, `mockup check`, `mockup approve`,
  `feedback list`, `feedback show`, `feedback set`.
- Tools MCP `mockup_routes`, `mockup_check`, `feedback_list`,
  `feedback_set`, `mockup_approve`.
- Skill `specsfy-mockup-review`; skill `specsfy-06-implement` ganha o modo
  mockup (spec 0036).
- Gate `gate mockup <spec>`: toda tela da spec tem rota, dados e as
  variações `default`, `empty` e `error`.

## Tasks

- [ ] `mockup init`, `routes.json` e validação (`mockup check`).
- [ ] Servidor do mockup com o protocolo do Inertia e os dados com Faker.
- [ ] Plugin de origem do elemento e barra flutuante.
- [ ] Sugestões: arquivo, API, commands, tools e eventos.
- [ ] Skill de revisão das sugestões e gate do mockup.
- [ ] Aprovação do mockup com as condições.

## Tests

- [ ] Visita, navegação e envio de formulário respondidos pelo middleware.
- [ ] Mesma semente gera os mesmos dados.
- [ ] Sugestão criada pela API aparece no arquivo e no evento.
- [ ] `mockup approve` recusado com sugestão aberta.
- [ ] Projeto de exemplo (`example/`) com três rotas no mockup.

## Notes

- 2026-12-06: o Luiz pediu o front-end inteiro primeiro, com componentes
  reais e dados falsos, servido pelo Specsfy, com componente flutuante para
  as correções e frames por resolução.
