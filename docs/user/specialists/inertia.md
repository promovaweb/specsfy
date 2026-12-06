# Inertia

O especialista Inertia orienta o agente na camada de páginas de uma aplicação
Laravel com React: o protocolo entre servidor e navegador, as páginas em
`resources/js/pages/`, os layouts que não recarregam e os formulários. As
mesmas páginas servem ao mockup do Specsfy e à aplicação com o servidor real.

## Quando usar

- O projeto depende de `@inertiajs/react` e a tarefa cria ou altera uma
  página, um layout, um formulário ou a navegação.
- Você está no fluxo com mockup primeiro e precisa definir as props de cada
  tela antes de existir controller.

O estado interno dos componentes fica com o especialista React. Os dados
falsos das telas ficam com o especialista Dados do mockup.

## Como ele trabalha

1. Confirma a versão do Inertia no `package.json` e o padrão de nomes das
   páginas do projeto.
2. Define o contrato de cada rota: URL, nome da página, props, props
   compartilhadas e o que acontece depois de enviar um formulário.
3. Cria a página com os tipos das props separados, o título e o layout
   persistente.
4. Escreve formulários com `useForm`, com erro por campo e estado de envio.
5. Registra a rota em `mockup/routes.json`, para a tela abrir no mockup
   sem servidor.

## Padrões aplicados

- A página recebe tudo por props; ela não busca dados por conta própria.
- Os tipos das props ficam num arquivo próprio, usado pela página, pelo
  mockup e pelo servidor.
- Layout persistente guarda menu, usuário e avisos sem remontar a cada
  navegação.
- Depois de gravar, o servidor responde com redirecionamento 303, e o
  mockup imita esse comportamento.
- Recarga parcial (`only`, `except`) atualiza só a parte da tela que mudou.

## Erros que ele evita

- Página que funciona no mockup e quebra no servidor por diferença de props.
- `fetch` solto dentro da página no lugar das props.
- Formulário sem estado de envio, que aceita dois cliques.
- Layout declarado dentro da página, que perde o estado a cada navegação.

## Como conferir o resultado

- Cada tela abre no mockup com as variações de dados (padrão, vazia, muitos
  itens e erro).
- O formulário mostra o erro de cada campo e bloqueia o envio repetido.
- Os tipos compilam com TypeScript em modo `strict`.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-inertia --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [React](react.md) cuida dos componentes usados pelas páginas.
- [Dados do mockup](mockup-data.md) gera os dados que as páginas recebem
  antes de existir servidor.
- [Storybook](storybook.md) documenta os componentes fora das páginas.
- [Laravel](laravel.md), [Laravel for Go](laravel-go.md) e
  [Laravel for Rust](laravel-rust.md) entregam as mesmas props pelo servidor.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-inertia/SKILL.md),
com o protocolo, as páginas, os formulários e o mockup nos arquivos de
referência, e páginas de exemplo na pasta `examples/`.
