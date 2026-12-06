# Configuração com Vite e Tailwind CSS

O Storybook no fluxo do Specsfy reutiliza o pipeline Vite e o CSS real da
aplicação (incluindo Tailwind CSS v4 e os tokens de tema), para que o
componente no catálogo tenha aparência idêntica à do mockup e da produção.

## 1. `.storybook/main.ts`

Pontos obrigatórios na configuração:

- `framework: '@storybook/react-vite'` para reaproveitar o `vite.config.ts` do
  projeto (incluindo `@vitejs/plugin-react` e `@tailwindcss/vite`).
- `stories` cobrindo toda a árvore de `resources/js/components/**/*.stories.@(ts|tsx)`.
- `addons` contendo `@storybook/addon-a11y` (acessibilidade) e
  `@storybook/addon-docs` (documentação automática via `tags: ['autodocs']`).
- `viteFinal` preservando o alias `@` para `resources/js` quando o projeto não
  o resolve automaticamente pelo `vite.config.ts`.
- Atenção a plugins de servidor no `vite.config.ts`: se o `vite.config.ts`
  incluir `laravel-vite-plugin` ou `@inertiajs/vite` com restrições de entrada
  que conflitem com o Storybook, filtre esses plugins no `viteFinal` mantendo
  `@vitejs/plugin-react` e `@tailwindcss/vite`.

## 2. `.storybook/preview.tsx`

O `preview.tsx` define o ambiente visual em que toda story renderiza:

1. **Importar o CSS da aplicação**: importe `../resources/css/app.css` no topo
   do arquivo. Sem esse import, nenhuma classe Tailwind nem variável CSS de
   tema funciona nas stories.
2. **Temas claro e escuro**: declare `globalTypes.theme` com opções `light` e
   `dark` e aplique um decorator global que envolve a story com a classe
   `dark` (ou `data-theme`) e sincroniza `document.documentElement.classList`
   quando componentes usam portais (Dialog, Select, DropdownMenu do Radix ou
   Base UI renderizam fora do container da story, direto em `document.body`).
3. **Configuração de acessibilidade**: configure `parameters.a11y` para
   reportar violações do `axe-core` em toda story.

### Cuidado com portais e tema escuro

Componentes de overlay (Dialog, Popover, Tooltip, DropdownMenu) montam em
`document.body`. Se o decorator só adicionar `className="dark"` numa `<div>`
interna, o portal continua no tema claro. Sincronize a classe `dark` em
`document.documentElement` dentro do decorator (ou via `useEffect`) para cobrir
também os portais.

## 3. Inicialização e porta no Specsfy

- `specsfy storybook init` inspeciona `package.json`, apresenta o plano de
  instalação e cria `.storybook/main.ts` e `.storybook/preview.tsx` já
  conectados ao CSS e aos temas da aplicação.
- `specsfy serve` inicia o Storybook como processo filho na porta `4312` (ou na
  próxima livre) com o comando padrão:

```bash
npx storybook dev -p 4312 --no-open --ci
```

- O comando pode ser sobrescrito em `.specsfy/servers.json` caso o projeto use
  outro gerenciador (`pnpm`, `bun`) ou flags adicionais.
- O painel web do Specsfy embute o Storybook num frame ao lado do mockup para
  revisão e aprovação.

## Fontes oficiais

- [React & Vite framework](https://storybook.js.org/docs/get-started/frameworks/react-vite)
- [Configure Vite in Storybook](https://storybook.js.org/docs/builders/vite)
- [Styling and CSS](https://storybook.js.org/docs/configure/styling-and-css)
- [Toolbars & globals](https://storybook.js.org/docs/essentials/toolbars-and-globals)
