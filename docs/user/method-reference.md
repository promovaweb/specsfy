<!-- markdownlint-disable MD013 -->

# Referência do método

Este capítulo detalha os campos, estados, gates, blocos do contrato e regras de milestone do Specsfy 2.0. Use junto do [guia da metodologia](./method.md) quando quiser interpretar uma spec, a tela de progresso ou uma verificação de gate com precisão.

## A spec como registro único (`spec.json` e `spec.md`)

Cada entrega escolhida possui uma única pasta normativa:

```text
specs/<estado>/<NNNN>-<slug>/
  spec.json
  spec.md
```

`NNNN` mantém a sequência de criação e o `slug` identifica o assunto. A pasta mostra o estado operacional, espelhado no campo `Status`. Use `specsfy specs transition` para alterar os dois juntos, pois mover a pasta manualmente deixa o registro inconsistente.

Os dois arquivos têm papéis complementares:

- **`spec.json`:** fonte dos 10 blocos estruturados do contrato, do estado dos quatro atos (`define`, `mockup`, `plan`, `deliver`), do histórico de reabertura e do status e tempo das tarefas.
- **`spec.md`:** documento legível para pessoas. Os blocos estruturados são renderizados a partir do `spec.json` entre marcadores estáveis (`<!-- specsfy:section:<id> -->` e `<!-- specsfy:section:<id>:end -->`), enquanto o texto livre (contexto, narrativa, decisões e anotações) permanece no Markdown.

O parser lê sempre os marcadores e nunca os títulos traduzidos. Isso permite alternar o idioma do projeto entre português e inglês sem quebrar a leitura nem os gates.

## Os 10 blocos do contrato estruturado

No Ato I, o contrato da entrega é estruturado em `spec.json` em até 10 blocos (quando um bloco não se aplica à entrega, fica marcado como vazio ou não aplicável):

| Bloco | Identificador | O que registra |
| --- | --- | --- |
| Regras de negócio | `BR-NNN` | Condições obrigatórias, limites e validações de domínio |
| Modelo de dados | `model` | Entidades, campos tipados, enums, relações e restrições |
| Endpoints de API | `API-NNN` | Rotas, métodos, entradas, saídas, erros e regras associadas |
| Jobs e filas | `JOB-NNN` | Tarefas assíncronas, gatilhos, payload e política de falha |
| Permissões | `permissions` | Papéis, ações permitidas e restrições por recurso |
| Navegação | `navigation` | Menus, rotas visíveis, breadcrumbs e fluxos entre telas |
| E-mails e notificações | `emails` | Eventos disparadores, destinatários e conteúdo principal |
| Integrações | `integrations` | Serviços externos, webhooks, contratos e tratamento de erro |
| Variáveis de ambiente | `UPPER_SNAKE_CASE` | Nomes, finalidade, obrigatoriedade e formato (nunca os valores secretos) |
| Viewspec | `viewspec` | Telas, componentes, estados (carregando, vazio, erro, sucesso) e ações |

## Leitura do sistema existente

Antes de uma skill propor tecnologia, telas ou implementação, o setup lê as fontes relevantes do projeto: instruções, manifests, configuração, código, rotas, persistência, integrações, interface, testes e documentação. Essa leitura preserva o que já funciona e evita sugestões desconectadas da aplicação.

## Effort

`Effort` é uma escala inteira de 1 a 10 para a capacidade de raciocínio, investigação, coordenação e execução que a entrega exige no momento atual. O número não representa horas, custo nem prazo prometido.

| Effort | Perfil exibido | Situação típica | Acompanhamento |
| --- | --- | --- | --- |
| 1 a 2 | `light` | Ajuste atômico em padrão conhecido | Escopo e teste focal |
| 3 a 4 | `standard` | Mudança local com testes diretos | Requisitos, arquivos e variações |
| 5 a 6 | `standard` | Vários arquivos ou integração conhecida | Dependências, testes e ordem |
| 7 a 8 | `high` | Mudança transversal, migração ou integração externa | Contratos, dados, reversão e documentação |
| 9 a 10 | `maximum` | Arquitetura ou incerteza relevante | Descoberta progressiva e revisão frequente |

As faixas não autorizam pular nenhum gate. Para recalibrar depois de uma nova descoberta:

```bash
specsfy specs effort <id-da-spec> <1-10> --reason "<justificativa confirmada>"
```

## Estados e transições

O ciclo canônico de uma spec é:

```text
draft -> defined -> planned -> in-progress -> review -> completed
```

| Pasta | `Status` | O que já existe | O que ainda não vale |
| --- | --- | --- | --- |
| `draft` | `Draft` | Intenção e definição em construção | Tratar requisitos como aprovados |
| `defined` | `Defined` | Definition Gate aprovado (e Mockup Gate quando há tela) | Implementar servidor ou declarar plano pronto |
| `planned` | `Planned` | Plano, tarefas e RED válidos | Editar código de produção sem iniciar a execução |
| `in-progress` | `Implementing` | Tarefas e verificações em execução | Concluir com trabalho pendente |
| `review` | `Reviewing` | Delivery Gate aprovado | Alterar sem retornar ao ato necessário |
| `completed` | `Complete` | Aceite final e documentação atual | Incluir nova solicitação por edição direta |

### Retornos permitidos

| Origem | Destinos aceitos | Motivo de retorno |
| --- | --- | --- |
| `draft` | `draft`, `defined` | A definição ainda está aberta |
| `defined` | `draft`, `defined`, `planned` | Requisito, escopo ou aceite mudou |
| `planned` | `defined`, `planned`, `in-progress` | Plano revelou problema na definição ou RED precisa ser refeito |
| `in-progress` | `planned`, `in-progress`, `review` | Tarefa, teste ou plano perdeu validade |
| `review` | `in-progress`, `review`, `completed` | Aceite final encontrou trabalho pendente |
| `completed` | `completed` | Entrega fechada não recebe edição direta |

Mudança no Ato I depois da aprovação reabre apenas a spec afetada e registra o motivo no histórico de reabertura em `spec.json`.

## Os quatro atos e seus gates

Um gate fica `Pending` enquanto sua etapa não tem a comprovação exigida e fica `Passed` quando todas as condições foram verificadas e registradas.

### Ato I e Definition Gate

Exige problema e resultado observável, escopo incluído e fora de escopo, atores, regras de negócio (`BR-NNN`), histórias, requisitos funcionais e não funcionais, três cenários BDD distintos para cada item principal, os blocos aplicáveis do contrato em `spec.json` e nenhuma lacuna crítica em aberto. Quando há interface, exige também telas, navegação, formulários, estados e viewspec.

### Ato II e Mockup Gate

Aplica-se somente a specs com interface de usuário. **Specs sem interface marcam automaticamente o Ato II como `skipped`** e seguem direto para o Ato III.

Quando aplicável, o Mockup Gate exige telas funcionais com dados falsos gerados do modelo, regras simuladas, seletor de papel, tema aplicado, tarefas `[DESIGN]` tratadas e nenhuma sugestão aberta na revisão do mockup.

### Ato III e Plan Gate

Exige plano técnico proporcional, migrations e plano do servidor coerentes com o contrato em `spec.json`, tarefas com IDs e dependências, estratégia TDD derivada do BDD, RED válido, plano de testes e ordem de execução.

### Ato IV e Delivery Gate

Exige tarefas concluídas, GREEN para os testes derivados do comportamento, aceite e regressão no estado atual, rastreabilidade completa entre histórias, requisitos, cenários, testes e tarefas, registros dos comandos executados e documentação atualizada.

## Fases da milestone

O arquivo `.specsfy/project.json` controla a milestone ativa no bloco `milestone` (`id`, `phase` e `history`). Apenas uma milestone fica ativa por vez:

| Fase | Regra principal |
| --- | --- |
| `definition` (Definição) | Specs da milestone concluem o Ato I e fecham o contrato |
| `mockup` (Mockup) | Specs com interface executam o Ato II; specs sem tela podem executar apenas o plano do Ato III, sem código de servidor |
| `construction` (Construção) | Liberada após `specsfy mockup approve --spec <specs da milestone>`; specs executam o Ato III completo e o Ato IV |
| `launch` (Lançamento) | Consolidação final, changelog, versão livre e encerramento da milestone |

Regras complementares:

- **Spec tardia:** demandas criadas depois do fechamento do escopo da milestone ativa entram na próxima milestone.
- **Hotfix:** correções urgentes rodam como spec própria fora da milestone ativa e geram lançamento patch.

## Visão do projeto por área

O Specsfy mantém consolidados por área em `.specsfy/<area>.json` acompanhados de Markdown gerado. Cada item (entidade, endpoint, job, permissão, tela, integração ou variável) registra a spec de origem e um de três estados:

- `previsto`: definido no contrato da spec, ainda não implementado;
- `implementado`: presente no código e alinhado ao contrato;
- `divergente`: diferença detectada entre o contrato e a implementação atual.

## Identificadores e rastreabilidade

| Prefixo | Representa | Uso |
| --- | --- | --- |
| `US-001` | História de usuário | Valor para um ator |
| `FR-001` | Requisito funcional | Comportamento obrigatório |
| `NFR-001` | Requisito não funcional | Condição mensurável de qualidade ou operação |
| `BR-001` | Regra de negócio | Restrição ou cálculo de domínio no contrato |
| `API-001` | Endpoint de API | Contrato de rota, entrada, saída e erro |
| `JOB-001` | Job ou fila | Trabalho assíncrono no contrato |
| `AC-001` | Cenário BDD de aceite | Caminho principal, regra crítica ou limite |
| `T001` | Tarefa da spec | Ação que atende referências declaradas |
| `R-001` | Pesquisa | Pergunta, conclusão, fonte e impacto |
| `FIND-*` | Achado de revisão | Tipo, severidade, estado e referência |

Cada história principal possui três cenários distintos (caminho principal, regra crítica e falha ou limite). Os testes TDD carregam o marcador `SPECSFY:` com os mesmos IDs, mantendo rastreabilidade nos dois sentidos.

## Tarefas, perguntas e progresso

Cada tarefa da spec (`T001`) registra ID, tipo, história relacionada, ação, caminho, referências e dependências, com checklist de seis movimentos: `PREP`, `EXECUTE`, `VERIFY`, `VISUAL`, `EVIDENCE` e `IMPROVE`.

Para dúvidas que exigem decisão humana, as skills usam o protocolo de perguntas gravado em `.specsfy/questions/` (com opções numeradas, múltipla escolha e texto livre), idêntico no painel e nos quatro agentes de código.

`specsfy progress` projeta o estado atual das specs sem editar arquivos. A porcentagem exibida ajuda a localizar trabalho pendente, mas nunca substitui a verificação dos gates e dos testes.

## Dúvidas frequentes

| Dúvida | Resposta |
| --- | --- |
| Posso implementar o servidor logo após o Definition Gate? | Não. Se a spec tem tela, falta o Ato II (Mockup); depois falta o Ato III (Plano e RED). |
| Minha spec não tem tela. Preciso fazer o Ato II? | Não. Specs sem interface marcam o Ato II como `skipped` automaticamente. |
| Posso escrever código de servidor durante a fase de Mockup da milestone? | Não. Durante o Mockup, specs sem tela fazem apenas o plano do Ato III. |
| Testes verdes permitem mover direto para `completed`? | Não. Falta o aceite final em `review` e a documentação atualizada. |
| Effort 10 significa dez dias? | Não. Indica a maior faixa de capacidade de raciocínio e coordenação necessária. |
| Mudar o idioma do projeto quebra as specs existentes? | Não. O parser lê os marcadores `<!-- specsfy:section:<id> -->`, nunca os títulos traduzidos. |

Retorne ao [guia da metodologia](./method.md) ou siga para a [Instalação](./installation.md).
