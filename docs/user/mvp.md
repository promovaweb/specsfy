# MVP no Specsfy 2.0

A área **MVP** organiza a definição do negócio e do produto antes de escrever specs e código. No Specsfy 2.0, todo o fluxo de MVP faz parte nativa do framework, sem precisar instalar ferramentas externas.

Os dados ficam salvos dentro do projeto em `.specsfy/mvp.json`, e o documento legível `MVP.md` na raiz do repositório é gerado a partir dele com as **37 seções** canônicas e marcadores estáveis (`<!-- specsfy:mvp:<id> -->`), no idioma configurado do projeto.

## Telas da área MVP

No painel web, a área **MVP** divide o planejamento em telas conectadas:

- **Jornada:** mostra o avanço nas 37 seções (agrupadas em 7 blocos), a situação de cada item (`confirmed`, `recommended`, `hypothesis`, `pending` ou `not_applicable`) e qual é a próxima lacuna a responder.
- **Entrevista em cartões:** conduz perguntas por tema (problema, público, produto, mercado, precificação, operação SaaS, tecnologia e marketing) usando o protocolo de perguntas do Specsfy.
- **Produto:** consolida a proposta de valor, o escopo da v1.0, as funcionalidades numeradas (`MVP-NNN`) agnósticas de stack, os módulos prontos de SaaS, o mapa de telas e o mapa de entidades.
- **Números:** calcula preço dos planos, custo mensal fixo e variável por cliente, margem de contribuição, quantos clientes cobrem os custos mensais (ponto de equilíbrio) e três cenários (`lean`, `base` e `growth`).
- **Identidade em palavras:** reúne a base verbal inicial do produto (seção 10 do `MVP.md`), que alimenta diretamente a área [Marca](./brand.md).
- **Validação:** define canais prioritários, estratégia de lançamento com venda assistida, métricas de validação, ameaças e plano de execução.
- **Linha do tempo:** acompanha os marcos até o lançamento da M01. Depois do lançamento, a área continua funcionando como um painel vivo do produto.

## Como o MVP vira specs e milestones

Quando o escopo e os mapas de telas e entidades estão definidos, você importa as funcionalidades `MVP-NNN` para as milestones e inicia as specs:

```bash
specsfy milestones import-mvp
```

Os módulos prontos de SaaS (como cadastro, organização, cobrança e permissões) são descritos de forma agnóstica de stack, prontos para rodar na stack escolhida (Laravel, Rails, Next.js, Go, FastAPI e as demais), sempre com interface React e Tailwind 4. A skill `specsfy-mvp-technology` apresenta as stacks que cabem no produto, com a recomendada justificada.

## Trabalhando com as skills de MVP

No terminal ou no chat com o agente, a skill `specsfy-00-mvp` coordena toda a família `specsfy-mvp-*`:

- `specsfy-mvp-problem` e `specsfy-mvp-audience`, para problema, dor e personas;
- `specsfy-mvp-product`, para proposta de valor, escopo `MVP-NNN` e identidade em palavras;
- `specsfy-mvp-market` e `specsfy-mvp-pricing`, para concorrentes, planos e números;
- `specsfy-mvp-saas`, para multitenancy, onboarding, assinatura e retenção;
- `specsfy-mvp-technology` e `specsfy-mvp-marketing`, para base técnica e lançamento;
- `specsfy-mvp-progress` e `specsfy-mvp-document`, para relatório de progresso e geração de `MVP.md`.

Se o projeto já possui código existente, a skill lê a aplicação antes de perguntar, evitando refazer decisões já tomadas no código.

## Comandos no terminal

```bash
specsfy mvp show
specsfy mvp set --path project_name --value "Agenda Clara"
specsfy mvp set --section problem --status confirmed --narrative "Clínicas perdem agendamentos no WhatsApp."
specsfy mvp numbers --save
specsfy mvp progress
specsfy mvp render
```

## Importar um projeto anterior com `.mvpfy/`

Se você já tinha planejado o MVP anteriormente com a pasta `.mvpfy/` e `MVP.md`, importe tudo para o formato 2.0 sem perder texto:

```bash
specsfy mvp import-mvpfy
specsfy mvp import-mvpfy --apply
```

Por padrão, o comando apenas simula e mostra o que será convertido. A pasta `.mvpfy/` original permanece intacta. O migrador completo `specsfy migrate` também executa essa etapa; veja [Migrar para o 2.0](./migration-v2.md).
