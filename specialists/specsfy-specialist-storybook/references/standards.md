# Padrões e referências Storybook

Revisado em 2026-12-06 contra a documentação oficial do Storybook (v8, v9 e
v10 com `@storybook/react-vite`) e as especificações 0034 e 0036 do Specsfy.

## Descoberta da versão no projeto

Inspecione `package.json` e `.storybook/main.ts` antes de escrever imports:

| Indicador no `package.json` | Versão | Diferença principal de importação |
| --- | --- | --- |
| `"storybook": "^9."` ou `"^10."` | Storybook 9 / 10 | `Meta`, `StoryObj`, `Preview`, `StorybookConfig` vêm de `@storybook/react-vite`; utilitários de teste (`expect`, `fn`, `userEvent`, `within`) vêm de `storybook/test` |
| `"storybook": "^8."` | Storybook 8 | `Meta`, `StoryObj`, `Preview` vêm de `@storybook/react`; utilitários de teste vêm de `@storybook/test` |
| `"@tailwindcss/vite": "^4."` | Tailwind CSS v4 | `.storybook/preview.tsx` importa diretamente o CSS com `@import "tailwindcss";` e o plugin Vite compila sem `tailwind.config.js` |

## Índice das referências por assunto

| Arquivo | O que resolve |
| --- | --- |
| [setup-vite-tailwind.md](setup-vite-tailwind.md) | `.storybook/main.ts` com `@storybook/react-vite`, alias `@/`, `.storybook/preview.tsx` com CSS da aplicação e alternância de temas claro e escuro |
| [stories-states.md](stories-states.md) | Formato CSF 3, `Meta` e `StoryObj`, stories por variação de prop e estados (`Default`, `Empty`, `Loading`, `Error`), regra para `components/ui/` |
| [interaction-a11y.md](interaction-a11y.md) | Funções `play` com `within`, `userEvent` e `expect`, espiões com `fn()`, auditoria `@storybook/addon-a11y` e validação de teclado |
| [specsfy-approval.md](specsfy-approval.md) | Comandos `specsfy storybook init|scan|scaffold|approve|revoke`, `specsfy gate storybook`, formato de `.specsfy/storybook.json` e reabertura por hash |

## Convenção de nome e pasta

```text
.storybook/
  main.ts                                     configuração do builder Vite e globs
  preview.tsx                                 CSS global da aplicação, temas e parâmetros
resources/js/components/
  customer-card.tsx                           componente de domínio
  customer-card.stories.tsx                   story irmã obrigatória (mesmo prefixo)
  ui/
    button.tsx                                componente de terceiro copiado
    button.stories.tsx                        story irmã (uma story basta em ui/)
```

Regras de nomenclatura:
- Arquivo do componente em `kebab-case`: `<nome>.tsx`.
- Arquivo de story irmão no mesmo diretório: `<nome>.stories.tsx`.
- `title` em `meta` espelha a hierarquia funcional: `Components/Customers/CustomerCard`
  para componentes de domínio e `UI/Button` para primitives em `components/ui/`.
- Nomes de exportação das stories em PascalCase descritivo: `Default`, `Compact`,
  `Empty`, `Loading`, `Error`.

## Exemplos completos do recurso `Customers`

Os arquivos em `examples/` demonstram a configuração e um componente completo:

- `examples/.storybook/main.ts`: configuração `@storybook/react-vite` com
  addons de documentação e acessibilidade e alias `@/`.
- `examples/.storybook/preview.tsx`: importação do CSS da aplicação, seletor
  global de tema claro/escuro com decorator e configuração de acessibilidade.
- `examples/customer-card.tsx`: componente `CustomerCard` com variações
  `default` e `compact` e estados `ready`, `empty`, `loading` e `error`.
- `examples/customer-card.stories.tsx`: stories CSF 3 (`Default`, `Compact`,
  `Empty`, `Loading`, `Error`) com funções `play` testando interação e retry.

## Fontes oficiais

- [Documentação oficial do Storybook](https://storybook.js.org/docs)
- [Storybook para React com Vite](https://storybook.js.org/docs/get-started/frameworks/react-vite)
- [Component Story Format (CSF 3)](https://storybook.js.org/docs/api/csf)
- [Como escrever stories](https://storybook.js.org/docs/writing-stories)
- [Funções play e testes de interação](https://storybook.js.org/docs/writing-tests/interaction-testing)
- [Testes de acessibilidade no Storybook](https://storybook.js.org/docs/writing-tests/accessibility-testing)
- [Decorators, Parameters e GlobalTypes (Temas)](https://storybook.js.org/docs/writing-stories/decorators)
- Spec interna do Specsfy: `docs/legacy/specs/0034-storybook.md`, no repositório `promovaweb/specsfy-cli`
