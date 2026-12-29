# Bug reports

O Specsfy guarda os bugs do projeto dentro do próprio repositório, um por
pasta, e leva cada bug a uma spec aberta como tarefa de revisão. Assim a
correção segue o mesmo caminho de qualquer entrega: AC, teste, código e
Delivery Gate.

A referência completa sai do próprio programa, com `specsfy bugs --help`.
Esta página resume o que muda na sua rotina.

## Onde o bug fica

```text
specs/bugs/
└── BUG-0001-botao-salvar-nao-responde/
    ├── bug.md          texto do bug, no padrão do template Bug.md
    ├── bug.json        estado, escrito só pelo binário
    └── attachments/    prints e logs
```

Você pode corrigir o texto do `bug.md` à mão. O `bug.json` muda só pelo
binário.

## Como escrever um bom bug report

O `bug.md` segue o template `.specsfy/templates/Bug.md`. Para mudar as
seções do seu projeto, copie-o para `.specsfy/templates/custom/Bug.md`: o
binário usa a cópia e preserva as seções que você acrescentar. O exemplo
preenchido fica em `.specsfy/examples/Bug.md`.

| Seção | O que escrever |
| --- | --- |
| Título | O que você vê, onde e em que condição, em até 80 caracteres. Ex.: "Agenda do dia quebra quando um horário está vago". |
| Tags | Linha logo abaixo do título, com as tags separadas por vírgula: `Tags: agenda, recepção`. Bug sem tags não tem a linha. |
| Descrição | Duas ou três frases sobre o defeito. |
| Passos para reproduzir | Lista numerada, um gesto por passo, com os dados usados. |
| Esperado | O que deveria acontecer. |
| Obtido | O que acontece, com a mensagem exata. |
| Frequência | `Sempre`, `Às vezes` ou `Uma vez`, com o detalhe. |
| Impacto | Quem é afetado, o quanto, e se existe contorno. |
| Ambiente | Navegador, sistema e versão, mais o que importar (conta, dados). |
| Evidências | O que cada print ou log mostra, citado pelo nome do anexo, e o trecho do log num bloco de código. |
| Hipótese de causa | Preenchida na triagem: a causa provável. |
| Área suspeita | Preenchida na triagem: os arquivos onde a correção deve ficar. |
| Critério de correção | Como saber que está corrigido. Vira o teste de regressão. |
| Anexos | Gerada pelo binário. |

A severidade vai de `critical` (dados perdidos, segurança, sistema parado)
a `low` (aparência ou texto). `specsfy bugs lint 1` (tool `bugs_lint`)
confere se o bug segue o padrão; com `--stage triage`, cobra também a
hipótese e a área.

Você não precisa preencher tudo sozinho: conte o problema para o agente, com
o print ou o log, e a skill `specsfy-bug-report` escreve o bug, pergunta só
o que falta e anexa as evidências.

## Tags

As tags agrupam os bugs por área ou tela. No `bug.md` elas ficam numa
linha logo abaixo do título, separadas por vírgula:

```markdown
# BUG-0001 — Agenda do dia quebra quando um horário está vago

Tags: agenda, recepção
```

Essa linha é a fonte: se você editar à mão, o binário relê na próxima
leitura. Ele apara os espaços e tira tag vazia e tag repetida, sem
diferenciar maiúsculas. No terminal, use `--tag agenda` (repetível) ou
`--tags "agenda, recepção"`; `specsfy bugs list --tag agenda` filtra. No
painel, as tags aparecem como pills: digite e aperte Enter ou vírgula para
criar, clique no × para tirar e clique numa pill da lista para filtrar.

## Reportar e consultar

| Ação | Command | Tool MCP |
| --- | --- | --- |
| reportar | `specsfy bugs new --title "Botão salvar não responde" --frequency Sempre` | `bugs_new` |
| conferir o padrão | `specsfy bugs lint 1` | `bugs_lint` |
| listar | `specsfy bugs list --status open --tag agenda` | `bugs_list` |
| ver um bug | `specsfy bugs show 1` | `bugs_show` |
| anexar print ou log | `specsfy bugs attach 1 --file tela.png` | `bugs_attach` |
| encerrar | `specsfy bugs close 1 --as wontfix --reason "<motivo>"` | `bugs_close` |

A opção `--file` aceita somente arquivos que estejam dentro do projeto
(caminhos externos, como `/tmp` ou `~/Downloads`, são recusados). Para anexar
um arquivo de fora, copie-o primeiro para o projeto ou envie o texto direto
com `--name` e `--content`:

```bash
specsfy bugs attach 1 --name erro.log --content "TypeError: x is undefined"
```

No painel, a tela Bug reports faz as mesmas operações e aceita colar um
print com Ctrl+V.

## A rodada de bugs da spec

Para corrigir, coloque o bug numa spec que ainda não foi concluída:

```bash
specsfy bugs assign 1 0007
```

A tool MCP é `bugs_assign`. O binário cria no fim da spec a seção
`Rodada de bugs`, com uma linha como esta:

```markdown
- [ ] R004 [bug BUG-0001] Botão salvar não responde — severidade alta
```

A linha é uma tarefa de revisão, com a mesma numeração de
[Comentários e revisão](comments.md). Enquanto ela estiver aberta, o
Delivery Gate não passa. Para tirar o bug da spec, use
`specsfy bugs unassign 1` (tool `bugs_unassign`). Ninguém edita essa seção
à mão, nem você nem as skills.

## O que cada skill faz com o bug

| Skill | O que faz |
| --- | --- |
| `specsfy-bug-report` | Escreve o bug no padrão a partir do seu relato, faz a triagem (severidade, duplicidade, hipótese e área) e coloca o bug na rodada da spec aberta que você confirmar. |
| `specsfy-03-specify` | Lê os bugs escolhidos no Especificar, usa o esperado e o obtido nos AC e roda `bugs assign` depois de criar a spec. |
| `specsfy-05-tasks` | Planeja as tarefas que corrigem o bug, com `Refs: BUG-NNNN`, e um teste de regressão feito a partir dos passos. |
| `specsfy-06-implement` | Ao chegar à tarefa da rodada, chama a `specsfy-bug-fix`. |
| `specsfy-bug-fix` | Lê o bug e os anexos, escreve o teste de regressão pelo critério de correção, vê falhar, corrige e fecha com `specsfy tasks status <spec> RNNN done`, comentando no bug a causa e o teste. |
| `specsfy-update-spec` | Quando o bug mostra que o comportamento definido estava errado, muda a spec e reabre só os atos afetados. |

O status do bug acompanha a tarefa: aberta deixa o bug `assigned`, em
andamento deixa `fixing` e fechada leva a `fixed`. Fechar com
`--dismiss "<motivo>"` leva a `wontfix`. Um bug numa spec já concluída não
reabre a spec: escolha outra spec aberta ou crie uma nova pelo Especificar.
