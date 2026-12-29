# Como a metodologia funciona

Com o Specsfy 2.0, você conduz o projeto inteiro em um único fluxo: do [MVP](./mvp.md) e da [Marca](./brand.md) até as especificações, o mockup com [Tema](./theme.md), o sistema, os testes e a documentação. Você descreve o que precisa em linguagem natural e o agente reúne definição, mockup, plano, testes e implementação na mesma especificação.

A metodologia responde, durante todo o trabalho, a quatro perguntas:

1. **O que será entregue?**
2. **Como a experiência funciona na tela?** (quando há interface)
3. **O que comprova que o plano e os testes estão prontos?**
4. **Qual evidência comprova que a entrega funciona?**

Você não precisa decorar comandos nem escolher cada skill. O agente identifica a etapa atual, anuncia as transições e mantém o trabalho na mesma conversa.

Antes de iniciar uma descoberta, o setup lê o sistema que já existe. Ele reúne instruções do projeto, manifests, configuração, código, rotas, modelo de dados, integrações, interfaces, testes e documentação. Essa leitura evita sugestões desconectadas da aplicação e registra o que precisa continuar igual antes de propor mudanças.

## O fluxo completo no Specsfy 2.0

Em um projeto novo, o percurso segue cinco blocos conectados:

```text
MVP -> Marca -> specs -> mockup e tema -> sistema
```

Cada bloco gera artefatos salvos dentro do próprio repositório do projeto. Quando o projeto já tem código, você pode começar pelas specs ou importar o contexto existente antes de planejar novas entregas.

Para começar sem MVP após a instalação inicial, use
`specsfy project init --mvp skipped --project .`. O projeto começa na fase de
especificação. O [primeiro projeto](getting-started.md) mostra como preparar
`.env.testing`, gerar a chave e o build do Vite antes do primeiro teste.

## Uma única especificação: `spec.md` e `spec.json`

Cada entrega escolhida possui uma única pasta normativa. O caminho permite reconhecer a sequência e o assunto ao listar o diretório de specs:

```text
specs/<estado>/<NNNN>-<slug>/
  spec.md
  spec.json
```

`NNNN` é o número da spec (por exemplo, `0001`), e o `slug` identifica o assunto da entrega (como `recuperar-senha`). A pasta mostra o estado operacional:

```text
draft -> defined -> planned -> in-progress -> review -> completed
```

O campo `Status` na spec espelha essa pasta. Use `specsfy specs transition` para mover a pasta inteira, em vez de mover arquivos à mão. A pasta `completed/` preserva o histórico das entregas finalizadas.

No Specsfy 2.0, cada arquivo tem um papel bem definido dentro da pasta:

- **`spec.md`:** é a fonte de todas as seções da spec (contexto, regras de negócio `BR-NNN`, modelo de dados, endpoints `API-NNN`, jobs `JOB-NNN`, permissões, navegação, e-mails, integrações, variáveis de ambiente, viewspec e tarefas na seção 14). A pessoa e o agente editam o `spec.md` diretamente, preservando os 18 títulos `###` numerados que os validadores leem.
- **`spec.json`:** guarda apenas os registros operacionais controlados pelo binário: situação das tarefas, tempos, revisões, comentários, histórico, fases e aprovações dos atos. Só o binário grava nesse arquivo; nunca edite `spec.json` à mão.

O Specsfy não cria `plan.md` nem `tasks.md` paralelos. Todo projeto novo nasce no fluxo único; o modo `classic` existe apenas como leitura de projeto antigo sem `.specsfy/project.json`.

## Effort e perguntas estruturadas

Cada spec inclui `Effort`, uma estimativa de 1 a 10 da capacidade de raciocínio e execução necessária. A pontuação não é prazo: 1 a 2 indica trabalho atômico, 3 a 6 mudança local, 7 a 8 integração ou migração e 9 a 10 uma entrega com alta incerteza ou revisão humana frequente.

Quando uma lacuna puder mudar a próxima etapa, o agente faz perguntas estruturadas gravadas em `.specsfy/questions/` pelo protocolo de perguntas (disponível no painel e no terminal, igual nos quatro agentes de código). A Inbox continua sem perguntas.

No refinamento, o agente faz uma pergunta numerada por rodada e no máximo oito perguntas por área. Cada resposta atualiza a análise, e o ciclo para antes quando não resta lacuna. Você pode escolher `Avançar` desde a primeira rodada: o agente confirma se a área deve ser encerrada, se você prefere responder depois ou se quer continuar agora. Uma área encerrada só volta quando você pedir; uma área adiada mantém o Definition Gate pendente.

A [Referência do método](./method-reference.md) detalha a escala de Effort, os estados, os quatro gates, o contrato estruturado e a rastreabilidade.

## Da ideia até a spec

Nem todo texto precisa virar uma entrega imediatamente. Você escolhe o destino conforme o nível de definição:

- Uma **ideia** preserva seu texto em `specs/inbox/` sem perguntas e sem autorizar implementação.
- O **backlog** guarda uma proposta que merece organização e refinamento em `specs/backlog/`, ainda sem autorizar código.
- A **spec** representa uma entrega escolhida, com todas as seções escritas em `spec.md` e os registros operacionais mantidos pelo binário em `spec.json`.

```text
inbox -> backlog -> spec (Atos I a IV) -> entrega comprovada
```

Você também pode começar pedindo diretamente uma mudança (por exemplo, "implemente recuperação de senha"). O agente só altera código depois de passar pelas etapas obrigatórias.

## Os quatro atos

Os atos dividem cada spec em quatro etapas verificáveis. Cada ato termina com um **gate**, um ponto de controle baseado em evidência.

### Ato I: Definir

**Objetivo:** esclarecer o problema e registrar o contrato completo do que muda.

**O que entra:** contexto, atores, escopo, histórias, requisitos, cenários BDD e as seções normativas do `spec.md` (regras `BR-NNN`, modelo de dados lógico tipado na seção 9, endpoints `API-NNN`, jobs `JOB-NNN`, permissões, navegação, e-mails, integrações, variáveis de ambiente e viewspec na seção 10).

**Sua participação:** você responde só às dúvidas que mudam a entrega. O agente reaproveita o que já foi informado.

**Gate:** o Ato I termina quando a validação confirma que não há contradições nem lacunas abertas e registra:

```text
Definition Gate: Passed
```

### Ato II: Mockup

**Objetivo:** validar a experiência visual e interativa antes de construir o servidor.

**Quando se aplica:** toda spec que cria ou altera telas executa o Ato II. **Specs sem interface pulam automaticamente o Ato II** (marcadas como `skipped`).

**O que entra:** telas montadas com dados falsos gerados a partir do modelo de dados da spec, regras de negócio simuladas, seletor de papel para testar permissões, componentes do registro visual (React + Tailwind 4), aplicação do [Tema](./theme.md) e tarefas `[DESIGN]`.

**Sua participação:** você navega pelas telas, comenta e aprova o mockup.

Após `specsfy mockup init`, rode `npm install` para disponibilizar os pacotes
de mockup adicionados ao projeto.

**Gate:** o Ato II termina quando as telas, os estados e as sugestões de revisão estão aprovados via `specsfy mockup approve --spec <id>` (ou `specsfy specs gate <id> mockup Passed|Skipped|Pending|Failed`):

```text
Mockup Gate: Passed
```

### Ato III: Planejar

**Objetivo:** definir como o servidor e a aplicação serão construídos e provar que os testes detectam a ausência do comportamento.

**O que entra:** migrations e plano do servidor derivados do `spec.md` e de `specsfy backend contract <spec>`, lista de tarefas escrita na seção 14 do `spec.md` com dependências, testes TDD derivados dos cenários BDD e a comprovação do **RED** (o teste falha exatamente porque o comportamento ainda não existe). Situação, marcações e evidências das tarefas mudam pelos comandos do binário.

**Sua participação:** você confirma as escolhas de produto ou de estratégia que alteram o resultado. O que o repositório comprova o agente resolve sozinho.

**Gate:** o Ato III termina quando o plano, as tarefas e o RED válido permitem registrar:

```text
Plan Gate: Passed
```

Erro de sintaxe, dependência ausente ou ambiente quebrado não valem como RED.

### Ato IV: Entregar

**Objetivo:** implementar cada tarefa e reunir evidências atuais de que o resultado atende ao contrato.

**O que entra:** cada tarefa de código segue o ciclo `RED -> GREEN -> REFACTOR`, com execução das suítes de teste em uma aba do [Herdr](./herdr.md), conferência de aceite, regressão completa, rastreabilidade entre requisitos e testes e atualização da documentação.

**Sua participação:** você acompanha mudanças de escopo e confere o resultado, sem conduzir os ciclos de teste.

Antes do Delivery Gate de uma spec com tela, compare o contrato do mockup com
o aplicativo em execução. No exemplo Laravel, inicie `php artisan serve` e rode
`specsfy compare --route /boas-vindas --project .` em outro terminal. Use a rota
da sua spec e resolva as diferenças de página e props antes de avançar.

**Gate:** o Ato IV termina com:

```text
Delivery Gate: Passed
Status: Reviewing
```

Depois do aceite final, a spec passa de `review/` para `completed/` com `Status: Complete`.

## Fases da milestone

O projeto trabalha em **uma milestone por vez**, registrada em `.specsfy/project.json`. Cada milestone percorre quatro fases:

```text
Definição -> Mockup -> Construção -> Lançamento
```

| Fase | O que acontece na milestone |
| --- | --- |
| **Definição** | As specs da milestone completam o Ato I e fecham o contrato estruturado |
| **Mockup** | As specs com tela executam o Ato II; specs sem tela podem adiantar apenas o plano do Ato III, sem código de servidor |
| **Construção** | As specs completam o Ato III (quando ainda não concluído) e o Ato IV, implementando servidor, testes e documentação |
| **Lançamento** | Conferência final, changelog, versão escolhida livremente e encerramento da milestone |

Regras importantes das milestones:

- **Aprovação conjunta do mockup:** `specsfy mockup approve --spec <specs da milestone>` aprova o mockup da milestone inteira e fixa o contrato antes de iniciar a fase de Construção.
- **Spec tardia:** se uma demanda nova surgir depois de a milestone já estar em andamento, ela entra na próxima milestone.
- **Hotfix:** correções urgentes em produção rodam como uma spec própria fora da milestone ativa e geram um lançamento patch.
- **Mudança após aprovação:** se algo mudar no Ato I depois da aprovação, o Specsfy reabre apenas a spec afetada, sem invalidar o restante da milestone.

## Como BDD e TDD trabalham juntos

O **BDD** descreve o comportamento esperado em cenários legíveis que produto e desenvolvimento conseguem revisar juntos:

```gherkin
Cenário: cliente solicita recuperação de senha
  Dado que existe um cadastro para o e-mail informado
  Quando o cliente solicita a recuperação
  Então o sistema confirma a solicitação sem revelar informações privadas
```

O **TDD** transforma esses cenários em testes executáveis na ferramenta do projeto. Primeiro o teste falha pelo motivo correto (**RED**), depois a menor implementação o deixa verde (**GREEN**) e o código é refinado mantendo a suíte verde (**REFACTOR**).

## O agente conduz as transições

As skills dividem responsabilidades, mas você não precisa operar o fluxo manualmente. Quando uma etapa depende de outra, o agente informa a transição, explica a pendência, resolve o que falta na etapa correta e retoma o ponto anterior.

## Mudanças durante o trabalho

Se a necessidade mudar depois que a spec já existe, descreva a alteração em linguagem normal usando [`specsfy-update-spec`](./skills/specsfy-update-spec.md). O Specsfy reabre somente os atos cujas provas perderam validade:

- mudança de comportamento reabre desde o Ato I (somente na spec afetada);
- mudança apenas no plano técnico reabre os Atos III e IV;
- evidência desatualizada exige apenas repetir a verificação correspondente.

## Visão permanente do projeto

Além das specs individuais, o Specsfy mantém arquivos consolidados por área em `.specsfy/<area>.json` (com Markdown gerado, como `PROJECT.md`, `.specsfy/STACK.md`, `.specsfy/RULES.md` e `.specsfy/DATABASE.md`). Cada item registra seu estado (`previsto`, `implementado` ou `divergente`) e a spec de origem.

## Limites do método

O método não define requisitos importantes sem você, não transforma toda ideia em spec e não trata pesquisa como requisito aprovado. Também não aceita erro de ambiente como RED nem substitui os testes da sua aplicação.

Siga agora para a [Referência do método](./method-reference.md) ou para a [Instalação](./installation.md).
