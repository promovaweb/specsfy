# Planejar tarefas com `specsfy-05-tasks`

Esta skill transforma uma definição aprovada em tarefas pequenas, ordenadas e
verificáveis. As tarefas ficam na seção 14 da própria `spec.md`.

## Quando usar

Use depois do Definition Gate ou quando uma alteração exigir replanejamento.
Não use para escrever código nem para marcar uma tarefa como concluída.

Quando houver mais de um escopo, ordem ou próximo passo possível, a skill reúne a
consulta em uma pergunta numerada. Ela oferece três ou mais sugestões,
`Escrever outra resposta`, `Gere outras opções` e `Avançar` desde a primeira
rodada.

## Como descrever a tarefa

```text
Use a skill specsfy-05-tasks em
specs/<estado>/0004-recuperar-senha/spec.md.
```

Se a spec contiver mais de uma entrega observável, indique a fatia vertical que
deve ser planejada primeiro:

```text
Prepare as tarefas da primeira fatia vertical da spec 0004.
```

## Exemplo passo a passo

1. A skill lê a spec e o código existente.
2. Identifica a menor entrega observável: solicitar o link.
3. Liga cada tarefa aos requisitos e às condições de aceite correspondentes.
4. Faz cada tarefa de produção depender de um teste com RED registrado.
5. Registra:

```text
T001 [ ] Criar caso TDD para solicitação válida — cobre AC-001
T002 [ ] Criar caso TDD para e-mail desconhecido — cobre AC-002
T003 [ ] Implementar solicitação sem revelar existência do cadastro
```

Em uma spec cuja linha `Operações:` inclui somente `listar, criar`, use os
IDs reservados para as tarefas da grade e do formulário. As linhas da grade
exibem dados e a ação de criação fica no cabeçalho. Link para detalhe, editar
e apagar dependem das respectivas operações no Contrato CRUD.

Quando a spec declara uma interface, o plano inclui tarefas para telas,
menus, navegação, formulário, ações e seus testes de navegação, validação e recuperação de erro.
Uma tarefa de API ou persistência não substitui essas tarefas.

Quando qualquer tarefa cria ou altera schema, tabela, coluna, índice, relação
ou model persistente, o plano inclui uma tarefa separada com as tags
`[CODE] [MIGRATION]`. Ela aponta para o arquivo versionado e fica entre os
testes TDD e o código que usa a nova estrutura.

```text
T004 [CODE] [MIGRATION] Criar tabela em
database/migrations/2026_09_04_120000_create_clients_table.php
```

O `VERIFY` registra um comando que aplica a migration no banco de teste e outro
que consulta seu estado. Em Laravel, por exemplo:

```bash
php artisan migrate --env=testing
php artisan migrate:status --env=testing
```

Sem a tarefa `[MIGRATION]`, o validador recusa um plano que crie ou altere a
estrutura do banco. Consultar ou usar uma tabela existente não exige migration
por si só.

Essas tarefas ficam em uma `Fase de interface` dedicada. Há uma tarefa por tela
registrada, usando os componentes e a stack já existentes no projeto.
Em projetos React, o `PREP` de cada tarefa carrega
`specsfy-specialist-ui-components` antes da escrita de JSX ou TSX. Se o
especialista estiver ausente, o fluxo retorna ao setup para instalar a skill
detectada antes de liberar o código da tela.

Depois de registrar as tarefas, a skill chama `specsfy-06-implement` no modo
`tests`, passo `prepare`. A fase prepara um RED válido por chamada. Em cada
retorno, a skill de tarefas usa `specsfy tasks next <spec> --phase red` para
encontrar o próximo teste pronto. A spec fica `Defined` com o Plan Gate
pendente até o último RED exigido. Quando um teste depende da estrutura de
banco nova, o checklist e a evidência do AC indicam o que já pode ser testado
e quais asserções precisam da migration, com a tarefa que vai verificá-las.

O validador usa `[TEST] [TDD]` para contar os predecessores de código. As
tarefas de aceite e regressão pós-código usam `[TEST]` e aparecem em um
subtotal próprio.

## O que esperar

- tarefas pequenas e com resultado verificável.
- ordem explícita de dependência.
- testes com RED como predecessores do código.
- caminhos e comandos reais do projeto.
- migration explícita para toda tarefa ligada ao banco.
- tarefas mantidas dentro da fonte única.

## Erros comuns

- criar `tasks.md`.
- escrever tarefas vagas como “fazer backend”.
- colocar várias mudanças independentes em uma tarefa.
- planejar sem inspecionar a stack real.
- marcar uma tarefa pronta sem evidência.

## Próximo passo

Use [`specsfy-06-implement`](specsfy-06-implement.md) no modo `tests`, passo
`prepare`, para materializar o próximo teste e observar RED.
