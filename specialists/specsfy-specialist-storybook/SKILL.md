---
name: specsfy-specialist-storybook
description: "Configurar e manter Storybook com React, Vite e Tailwind CSS: .storybook/main.ts e preview.tsx com CSS da aplicação e temas claro/escuro, convenção de nome e pasta, stories CSF 3 por variação e por estado (Default, Empty, Loading, Error), interações com play, acessibilidade com addon-a11y e ciclo de aprovação do Specsfy (storybook scan, scaffold, approve e gate storybook). Use quando package.json declara storybook ou @storybook/react-vite ou a tarefa cria ou altera componentes em resources/js/components/. Para lógica de estado React use specsfy-specialist-react; para páginas Inertia use specsfy-specialist-inertia; para dados de rota com Faker use specsfy-specialist-mockup-data."
---

# Storybook

Documente e valide cada componente de interface em isolamento antes que a spec avance no Specsfy. A configuração usa `@storybook/react-vite` com o CSS real da aplicação, alternância de tema claro e escuro, uma story por variação e estado, testes de interação com `play` e checagem de acessibilidade.

## Quando usar

| Situação | Abra |
| --- | --- |
| Configuração inicial ou revisão de `.storybook/main.ts` e `.storybook/preview.tsx` com Vite, Tailwind e temas | [Configuração com Vite e Tailwind](references/setup-vite-tailwind.md) |
| Escrita de stories CSF 3, args, variações de prop, estados (`Default`, `Empty`, `Loading`, `Error`) e regra para `components/ui/` | [Stories por variação e estado](references/stories-states.md) |
| Funções `play` para interação de usuário, asserções com `storybook/test` e auditoria com `@storybook/addon-a11y` | [Interação e acessibilidade](references/interaction-a11y.md) |
| Rotina `specsfy storybook scan`, `scaffold`, `approve`, `revoke`, `gate storybook` e `.specsfy/storybook.json` | [Ciclo de aprovação do Specsfy](references/specsfy-approval.md) |
| Descoberta de versão (Storybook 8, 9 ou 10), convenção de pastas, regras comuns e fontes oficiais | [Padrões e referências Storybook](references/standards.md) |

Não use para:

- Implementação de hooks, concorrência ou ownership de estado dentro de componentes React. Use `specsfy-specialist-react`.
- Rotas, layouts persistentes, formulários `useForm` e protocolo HTTP do Inertia. Use `specsfy-specialist-inertia`.
- Dados falsos de páginas completas e `mockup/routes.json`. Use `specsfy-specialist-mockup-data`.
- Seleção ou adaptação de primitives shadcn/ui, ReUI ou Kokonut UI. Use `specsfy-specialist-ui-components`.
- Testes unitários de domínio ou E2E de fluxo completo da aplicação. Use `specsfy-specialist-testing`.

Combine com `specsfy-specialist-react` ao definir os estados do componente e com `specsfy-specialist-inertia` quando a página da spec compõe os componentes recém-documentados.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase. Leia também `.specsfy/STACK.md`, `.specsfy/RULES.md`
   e `INTERFACE.md` quando a tarefa tocar componentes ou stories.
2. Use o formato `Especialista: specsfy-specialist-storybook` na spec e na
   tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Em toda spec que cria ou altera componente em `resources/js/components/`,
   confirme a lista de stories esperadas, o resultado de `specsfy storybook scan`
   e o estado de aprovação no `.specsfy/storybook.json`, lembrando que qualquer
   edição no componente ou na story invalida o hash de aprovação anterior.

## Fluxo

1. Leia [references/standards.md](references/standards.md) e verifique no
   `package.json` a versão instalada de `storybook`, `@storybook/react-vite`
   e dos addons (em especial se o projeto usa `storybook/test` da v9+ ou
   `@storybook/test` da v8).
2. Confira `.storybook/main.ts` e `.storybook/preview.tsx` contra
   [references/setup-vite-tailwind.md](references/setup-vite-tailwind.md):
   o glob de `stories` deve cobrir `resources/js/components/**/*.stories.tsx`,
   o `preview.tsx` deve importar o CSS da aplicação e oferecer troca de tema
   claro e escuro via decorator e `globalTypes`.
3. Rode `specsfy storybook scan` para identificar componentes sem story,
   variações faltantes ou aprovações reabertas por mudança de hash. Se o
   arquivo de story ainda não existir, gere o esqueleto com
   `specsfy storybook scaffold <componente>`.
4. Complete `<nome>.stories.tsx` ao lado do componente seguindo
   [references/stories-states.md](references/stories-states.md): use CSF 3
   (`satisfies Meta<typeof Component>` e `StoryObj<typeof meta>`), declare uma
   story nomeada por variação de prop e as stories de estado `Default`,
   `Empty`, `Loading` e `Error` quando o componente possuir esses estados.
5. Escreva funções `play` e configure regras de acessibilidade seguindo
   [references/interaction-a11y.md](references/interaction-a11y.md) para
   exercitar cliques, teclado, foco e recuperação de erro sem violações do
   `axe`.
6. Compare a configuração e a story com os exemplos em
   `examples/.storybook/main.ts`, `examples/.storybook/preview.tsx`,
   `examples/customer-card.tsx` e `examples/customer-card.stories.tsx`.
7. Execute a verificação local e conclua o ciclo descrito em
   [references/specsfy-approval.md](references/specsfy-approval.md): confirme
   que `specsfy storybook scan` reconhece todas as exportações
   `export const <Nome>: Story` e deixe o componente pronto para aprovação
   humana via painel web ou `specsfy storybook approve <componente>` antes de
   rodar `specsfy gate storybook <spec>`.

## Padrões

- Cada componente em `resources/js/components/<nome>.tsx` tem sua story como
  arquivo irmão em `resources/js/components/<nome>.stories.tsx` (colocalização
  obrigatória). (regra da casa)
- Toda story usa CSF 3 com `export const <Nome>: Story = { ... }` para que a
  análise estática de `specsfy storybook scan` identifique cada variação sem
  precisar subir o servidor do Storybook. (regra da casa)
- Componentes de domínio expõem uma story por variação de prop (ex.: `Default`,
  `Compact`) e stories explícitas para `Empty`, `Loading` e `Error` sempre que
  o componente suportar esses estados.
- Componentes de terceiros copiados para `resources/js/components/ui/`
  (shadcn/ui, ReUI, Kokonut UI) exigem story, mas uma única story
  representativa (`Default`) basta. (regra da casa)
- `.storybook/preview.tsx` importa o CSS real da aplicação (`app.css` com
  Tailwind e tokens de tema) e aplica a classe `dark` no container do decorator
  para validar os dois temas no mesmo catálogo.
- Toda story interativa usa `fn()` nos callbacks de `args` e uma função `play`
  que interage via `userEvent` e `within(canvasElement)` buscando elementos
  por papel acessível (`getByRole`, `getByLabelText`), nunca por seletor CSS
  frágil.
- As stories não fazem requisições de rede reais nem dependem do servidor
  Laravel: recebem dados deterministas via `args` ou mocks locais.
- A aprovação de um componente em `.specsfy/storybook.json` grava o hash SHA-256
  do componente e da story: nunca edite `.specsfy/storybook.json` manualmente;
  use o painel web ou `specsfy storybook approve` e `specsfy storybook revoke`.
  (regra da casa)

## Antipadrões

- Centralizar todas as stories em uma pasta distante (`stories/`) longe de
  `resources/js/components/`: quebra a descoberta do `specsfy storybook scan`
  e faz a story envelhecer desconectada do componente.
- Escrever apenas uma story `Default` para um componente que tem estados
  `Empty`, `Loading` e `Error`: esconde regressões visuais e reprova no
  `specsfy gate storybook <spec>`.
- Usar `export const Default = () => <Comp />` (estilo CSF 2 / template
  manual) sem tipagem `StoryObj` e `args`: impede o painel Controls de variar
  props e dificulta o reconhecimento uniforme no `scan`.
- Usar `Math.random()` ou `new Date()` sem valor fixo dentro dos `args` da
  story: produz snapshots visuais instáveis e falhas intermitentes em revisão.
- Esquecer de importar o CSS da aplicação no `.storybook/preview.tsx`: o
  componente renderiza sem tokens Tailwind ou sem suporte a tema escuro e
  diverge do mockup real.
- Consultar elementos no `play` por `querySelector('.btn-primary')` em vez de
  `canvas.getByRole('button', { name: ... })`: mascara problemas reais de
  semântica HTML e acessibilidade.

## Validação

- Rodar `npm run types:check` (ou `npx tsc --noEmit`) sem erros em
  `.storybook/*` e nos arquivos `*.stories.tsx`.
- Rodar `specsfy storybook scan` e confirmar que todo componente criado ou
  alterado pela spec aparece com sua story e todas as variações esperadas.
- Subir o Storybook (`specsfy serve` ou `npx storybook dev -p 4312 --no-open --ci`)
  ou rodar o build estático (`npx storybook build`) sem erros de importação,
  Tailwind ou Vite.
- Conferir cada story nos temas claro e escuro, executar as funções `play` no
  painel Interactions sem falhas e verificar zero violações críticas no painel
  Accessibility (`@storybook/addon-a11y`).
- Após aprovação humana, validar com `specsfy gate storybook <spec>` com saída
  zero.
- Não declarar um componente "documentado", "acessível" ou "aprovado" sem a
  evidência dos comandos e inspeções acima; linguagem absoluta sem prova é
  proibida.

## Skills relacionadas

- `specsfy-specialist-inertia` compõe nas páginas em `resources/js/pages/` os
  componentes documentados e aprovados no Storybook.
- `specsfy-specialist-mockup-data` gera os conjuntos de dados deterministas
  usados nas rotas de mockup, que compartilham os mesmos tipos de domínio das
  props das stories.
- `specsfy-specialist-react` governa composição interna, estado e hooks dos
  componentes renderizados nas stories.
- `specsfy-specialist-ui-components` governa o catálogo copiável em
  `resources/js/components/ui/` (shadcn/ui, ReUI, Kokonut UI).
- `specsfy-specialist-interface` define tokens, estados visuais e critérios
  WCAG verificados nas stories.
- `specsfy-specialist-tailwind-css` governa os tokens e variantes carregados em
  `.storybook/preview.tsx`.
- `specsfy-specialist-testing` cobre testes unitários com Vitest e E2E com
  Playwright fora do catálogo visual do Storybook.
- `specsfy-specialist-vite` para configuração de build, aliases e plugins compartilhados com `@storybook/react-vite`.

Leia [references/standards.md](references/standards.md) como índice das
referências por assunto, convenções de arquivo e fontes oficiais do Storybook.
