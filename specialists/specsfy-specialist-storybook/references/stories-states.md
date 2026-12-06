# Stories por variação e por estado

Uma story serve como especificação executável do componente: ela precisa
mostrar como o componente se comporta em cada variação visual e em cada estado
de dados que a tela real pode encontrar.

## 1. Formato CSF 3 tipado

Use sempre CSF 3 com `satisfies Meta<typeof Component>` e
`type Story = StoryObj<typeof meta>`:

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CustomerCard } from './customer-card';

const meta = {
  title: 'Components/Customers/CustomerCard',
  component: CustomerCard,
  tags: ['autodocs'],
} satisfies Meta<typeof CustomerCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { /* ... */ },
};
```

Benefícios práticos:
- TypeScript acusa erro se uma prop obrigatória mudar no componente e não for
  atualizada na story.
- O `specsfy storybook scan` analisa estaticamente o padrão
  `export const <Nome>: Story` para listar as variações cobertas sem precisar
  subir o servidor do Storybook.

## 2. Matriz mínima de stories

| Tipo de componente | Stories obrigatórias | Observação |
| --- | --- | --- |
| Componente de domínio em `resources/js/components/` | `Default`, uma story por variação de prop (ex.: `Compact`, `Disabled`), e `Empty`, `Loading`, `Error` quando o componente tem esses estados | Todas as exportações aparecem em `.specsfy/storybook.json` e são conferidas por `specsfy gate storybook` |
| Componente de terceiro copiado em `resources/js/components/ui/` (shadcn, ReUI, Kokonut UI) | Ao menos uma story (`Default`) demonstrando o uso real com tokens do projeto | Regra da spec 0034: evita burocracia em primitives copiáveis sem deixar componentes sem cobertura |
| Componente com interação crítica (formulário, modal, filtro, card clicável) | Story com `args` usando `fn()` e função `play` validando o fluxo principal e a recuperação de erro | Ver [interaction-a11y.md](interaction-a11y.md) |

## 3. Como modelar estados sem acoplar à rede

- Passe o estado como prop explícita (`state: 'ready' | 'empty' | 'loading' | 'error'`
  ou props discriminadas como `customer: Customer | null`, `isLoading`, `error`),
  em vez de disparar `fetch` dentro do componente.
- Para componentes que usam `<Link>` do Inertia internamente, prefira receber
  um `href` opcional ou um callback `onSelect` no componente puro, ou forneça
  um decorator leve de contexto apenas nas stories que precisam renderizar o
  link. Manter o componente desacoplado de rede torna a story instantânea e
  reutilizável.
- Use dados fixos e realistas (mesma estrutura dos tipos de
  `resources/js/types/`), incluindo um caso com textos longos quando houver
  risco de quebra de layout em telas estreitas (celular `390px` e dobrável
  fechado `344px`).

## 4. `argTypes` e documentação

- Defina `argTypes` para props com unions finitas (`variant`, `status`,
  `state`) usando `control: 'inline-radio'` ou `'select'`, permitindo testar
  combinações direto no painel Controls.
- Inclua `tags: ['autodocs']` no `meta` para gerar a página Docs com tabela de
  props automaticamente.

## Fontes oficiais

- [Component Story Format (CSF)](https://storybook.js.org/docs/api/csf)
- [Args](https://storybook.js.org/docs/writing-stories/args)
- [ArgTypes](https://storybook.js.org/docs/api/arg-types)
- [Autodocs](https://storybook.js.org/docs/writing-docs/autodocs)
