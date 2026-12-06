# Interação com `play` e acessibilidade

Stories estáticas mostram a aparência, mas não provam que um botão dispara o
callback, que um diálogo abre com teclado ou que o contraste cumpre WCAG nos
dois temas. Use funções `play` e `@storybook/addon-a11y` para produzir prova
executável.

## 1. Funções `play`

A função `play` roda automaticamente no navegador após a story montar e simula
o comportamento real de uma pessoa usando `within`, `userEvent` e `expect`:

```tsx
import { expect, fn, userEvent, within } from 'storybook/test';

export const Default: Story = {
  args: {
    customer: sampleCustomer,
    onSelect: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: /view customer/i });
    await userEvent.click(button);
    await expect(args.onSelect).toHaveBeenCalledWith(sampleCustomer.id);
  },
};
```

Nota de versão:
- Em Storybook 9 e 10, importe de `storybook/test`.
- Em Storybook 8, importe de `@storybook/test`.

### Boas práticas para `play`

- Use consultas acessíveis na ordem de prioridade da Testing Library:
  `getByRole`, `getByLabelText`, `getByText`. Evite `querySelector` e classes
  Tailwind como seletor.
- Teste a interação por teclado quando o componente gerencia foco ou atalhos
  (`await userEvent.tab()`, `await userEvent.keyboard('{Enter}')`, `'{Escape}'`).
- Teste também o caminho de recuperação no estado `Error` (por exemplo, clicar
  no botão `Retry` e confirmar `expect(args.onRetry).toHaveBeenCalledTimes(1)`).
- Use `fn()` da biblioteca de testes para declarar espiões em `args`, mantendo
  o painel Actions sincronizado com as asserções.

## 2. Acessibilidade com `@storybook/addon-a11y`

O `@storybook/addon-a11y` executa o `axe-core` sobre o DOM real renderizado em
cada story.

### Checklist obrigatório antes da aprovação

1. **Papéis e nomes acessíveis**: todo controle interativo tem nome acessível
   legível (texto visível, `<label htmlFor>` ou `aria-label`).
2. **Estados anunciados**: estado de carregamento usa `aria-busy="true"` ou
   `role="status"`; estado de erro usa `role="alert"`.
3. **Contraste em claro e escuro**: alterne o seletor `Theme` na barra superior
   do Storybook e confira o painel Accessibility nos dois temas (contraste
   mínimo 4.5:1 para texto normal e 3:1 para texto grande e controles).
4. **Foco visível**: ao navegar com `Tab`, o anel de foco (`focus-visible:ring-*`)
   precisa ser nítido tanto no fundo claro quanto no escuro.
5. **Sem violações críticas ou sérias**: corrija toda violação reportada pelo
   `axe` antes de enviar o componente para aprovação. Só use `a11y.config` para
   exceção temporária documentada na spec, nunca para silenciar um erro real de
   contraste ou rótulo ausente.

## Fontes oficiais

- [Interaction testing](https://storybook.js.org/docs/writing-tests/interaction-testing)
- [Accessibility testing](https://storybook.js.org/docs/writing-tests/accessibility-testing)
- [Testing Library Queries](https://testing-library.com/docs/queries/about)
- [WCAG 2.2 Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)
