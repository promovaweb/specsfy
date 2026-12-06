# shadcn/ui, ReUI e Kokonut UI no mesmo projeto

Os três kits entram pelo mesmo caminho: a CLI do shadcn copia o código do
componente para o projeto e registra as dependências. O código passa a ser
do projeto, sem pacote de runtime do kit. Por isso os três convivem com um
único tema Tailwind, desde que o `components.json` e o CSS de tema sejam os
mesmos.

## Quando escolher cada um

| Kit | Escolha quando | Evite quando |
| --- | --- | --- |
| shadcn/ui | primitives acessíveis (Button, Input, Dialog, Select, Table, Sidebar) que todo o resto compõe | a tela pede uma composição pronta de CRUD que o ReUI já entrega |
| ReUI | CRUD e dashboard: Data Grid, filtros, formulários e estados, com os itens gratuitos `@reui/c-*` | o item desejado é premium e o projeto não tem licença; Blade ou Livewire sem React |
| Kokonut UI | peças de destaque e movimento (botões, cartões e seções de marketing animadas com `motion`) em páginas públicas ou vitrines | telas de operação densas, onde movimento atrapalha a leitura; projeto sem `motion` aprovado |

Em Laravel com React a dupla shadcn/ui e ReUI é obrigatória. Kokonut UI é
opcional e entra só com a escolha registrada na spec ou no `INTERFACE.md`.

## Instalação pela CLI do shadcn

Comandos conferidos nas páginas oficiais em 06/12/2026 (fontes no fim).

### shadcn/ui

```bash
npx shadcn@latest init
npx shadcn@latest add button
```

Em projeto Laravel, a página de instalação manda criar a aplicação com
`laravel new` e depois rodar `npx shadcn@latest init`. Registries extras
são declarados em `components.json`, na chave `registries`, com o
marcador `{name}` substituído pelo nome do item:

```json
{
  "registries": {
    "@reui": "https://reui.io/r/{style}/{name}.json",
    "@kokonutui": "https://kokonutui.com/r/{name}.json"
  }
}
```

Depois disso, `npx shadcn@latest add @<namespace>/<item>` instala o item do
registry nomeado.

### ReUI

1. Siga a instalação do shadcn/ui (React 19 e Tailwind CSS v4).
2. Acrescente `"@reui": "https://reui.io/r/{style}/{name}.json"` em
   `registries`; `{style}` vem do campo `style` do mesmo arquivo.
3. Instale o item: `npx shadcn@latest add @reui/<item>`. Itens premium pedem
   a forma autenticada do registry com `Authorization: Bearer
   ${REUI_LICENSE_KEY}`; o Specsfy usa só os gratuitos.

### Kokonut UI

1. `npx shadcn@latest init`.
2. Acrescente `"@kokonutui": "https://kokonutui.com/r/{name}.json"` em
   `registries`.
3. Instale os utilitários: `npx shadcn@latest add https://kokonutui.com/r/utils.json`
   (o helper `cn`, que a maioria dos componentes usa).
4. Instale o componente: `npx shadcn@latest add @kokonutui/particle-button`.
   Em monorepo, acrescente `-c ./apps/www` com a pasta da aplicação.

A CLI instala também `lucide-react`, as primitives do shadcn/ui que o
componente usa e `motion`. Os componentes usam Tailwind CSS v4.

## Um único tema Tailwind

- Um só `components.json` por aplicação, com `tailwind.css`, `aliases` e
  `style` fixos. Os três kits leem dele.
- Um só arquivo CSS de tema (`resources/css/app.css` em Laravel) com as
  variáveis `--background`, `--foreground`, `--primary` e as demais do
  shadcn/ui, nos temas claro e escuro. Componentes ReUI e Kokonut UI que
  trazem cor fixa (`bg-zinc-900`, `text-white`) são ajustados para os papéis
  do tema (`bg-primary`, `text-primary-foreground`) na revisão linha a linha.
- Nada de segundo `@theme` ou de CSS do kit importado à parte.
- O `cn` do Kokonut e o do shadcn/ui são o mesmo helper em
  `@/lib/utils`; mantenha um arquivo só e recuse a sobrescrita com `--diff`.
- Registre cada componente instalado em `INTERFACE.md` com a origem
  (`shadcn/ui`, `ReUI` ou `Kokonut UI`) e os consumidores.

## Componente e story de exemplo

`examples/three-kits/` traz um cartão de destaque que compõe uma
primitive shadcn/ui (`Button`) com os papéis do tema, como faria uma peça
Kokonut UI adaptada, e a story com os estados `Default`, `Empty`, `Loading`
e `Error` que o `specsfy gate storybook` cobra:

| Arquivo | Papel |
| --- | --- |
| `examples/three-kits/highlight-card.tsx` | componente |
| `examples/three-kits/highlight-card.stories.tsx` | story |

## Fontes

- [shadcn/ui, instalação](https://ui.shadcn.com/docs/installation)
- [shadcn/ui, CLI](https://ui.shadcn.com/docs/cli)
- [shadcn/ui, `components.json` e registries nomeados](https://ui.shadcn.com/docs/components-json)
- [shadcn/ui, namespaces](https://ui.shadcn.com/docs/registry/namespace)
- [ReUI, primeiros passos](https://reui.io/docs/get-started)
- [Kokonut UI, instalação](https://kokonutui.com/docs/installation)
