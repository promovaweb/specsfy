# Dados do mockup

O especialista Dados do mockup orienta o agente a gerar os dados falsos que
as telas mostram antes de existir servidor. Os dados vêm do Faker com
semente fixa, então a mesma tela mostra sempre o mesmo conteúdo, e cada tela
tem variações para o caso vazio, o caso cheio e o caso de erro.

## Quando usar

- O projeto está na fase de mockup e a tarefa cria ou altera uma tela que
  precisa de dados.
- Você precisa ver como a tela se comporta sem nenhum item, com centenas
  de itens ou com falha.

A página em si fica com o especialista Inertia. Este especialista cuida do
que ela recebe.

## Como ele trabalha

1. Lê os tipos das props da página, que são o contrato com o servidor futuro.
2. Cria o arquivo de dados em `mockup/data/`, com o Faker em português e a
   semente do projeto.
3. Escreve as variações `default`, `empty`, `many` e `error`.
4. Mantém a coerência entre telas: o cliente da lista é o mesmo do detalhe.
5. Registra a rota e as variações em `mockup/routes.json`.

## Padrões aplicados

- Semente fixa e data de referência fixa: nada muda entre uma abertura e
  outra.
- Os dados seguem os mesmos tipos que o servidor vai devolver.
- Valores com cara de verdade: nomes brasileiros, valores em centavos,
  datas plausíveis.
- Dados compartilhados (usuário, equipe, menu) ficam num arquivo só.

## Erros que ele evita

- Dado aleatório que muda a cada recarga e impede a revisão da tela.
- Texto de preenchimento em latim no lugar de conteúdo plausível.
- Lista com três itens perfeitos, que esconde quebra de linha e paginação.
- Detalhe que mostra um registro diferente do que foi clicado na lista.

## Como conferir o resultado

- A tela abre igual duas vezes seguidas.
- Cada variação aparece no seletor do mockup e muda a tela.
- Os arquivos de dados compilam contra os tipos das props.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-mockup-data --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Inertia](inertia.md) define as páginas e as props que estes dados
  preenchem.
- [TypeScript](typescript.md) tipa o contrato entre mockup e servidor.
- [Modelagem](modeling.md) define as entidades que os dados imitam.

## Referência técnica

As instruções completas que o agente segue estão no
[SKILL.md do especialista](../../../specialists/specsfy-specialist-mockup-data/SKILL.md),
com semente, variações, coerência e tipos nos arquivos de referência, e um
conjunto de dados de exemplo na pasta `examples/`.
