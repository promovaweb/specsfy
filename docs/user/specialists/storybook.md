# Storybook

O especialista Storybook orienta o agente a documentar cada componente da
interface: uma story por variação e por estado, testes de interação e
conferência de acessibilidade. No Specsfy, componente novo ou alterado passa
por aprovação no Storybook antes de entrar numa tela.

## Quando usar

- O projeto depende de `storybook` e a tarefa cria ou altera um componente.
- A spec pede a aprovação dos componentes e o gate do Storybook acusa
  componente sem story ou com story desatualizada.

A composição da página inteira fica com o especialista Inertia. Este
especialista cuida do componente isolado.

## Como ele trabalha

1. Confirma a versão do Storybook e a integração com Vite e Tailwind.
2. Lista as variações e os estados do componente: padrão, vazio, carregando,
   erro, desabilitado e os tamanhos.
3. Escreve uma story para cada um, com dados fixos.
4. Acrescenta teste de interação onde há clique, teclado ou formulário.
5. Roda a conferência de acessibilidade e corrige o que ela acusar.
6. Pede a aprovação pelo Specsfy, que guarda a versão aprovada do componente.

## Padrões aplicados

- Todo componente tem story; componente sem story não entra em tela.
- As stories usam o mesmo tema e os mesmos tokens da aplicação.
- Dados das stories são fixos, para a imagem não mudar a cada abertura.
- Alterar o componente depois da aprovação pede aprovação nova.

## Erros que ele evita

- Story única que mostra só o caso bonito.
- Componente que depende de dado da página e não abre isolado.
- Estado de erro ou vazio descoberto só na tela final.
- Aprovação antiga valendo para um componente que mudou.

## Como conferir o resultado

- O Storybook abre pelo Specsfy e lista todas as stories do componente.
- Os testes de interação passam e a conferência de acessibilidade não
  acusa falha.
- `specsfy gate storybook` não aponta componente pendente.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-storybook --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [React](react.md) cuida da implementação do componente.
- [Componentes de UI](ui-components.md) traz os blocos de shadcn, ReUI e
  Kokonut UI que as stories documentam.
- [Tailwind CSS](tailwind-css.md) fornece os tokens usados nas stories.
- [Inertia](inertia.md) usa os componentes aprovados nas páginas.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-storybook/SKILL.md),
com a configuração, os estados, a interação e o ciclo de aprovação nos
arquivos de referência, e um componente de exemplo com suas stories.
