# Bug reports

O Specsfy guarda os bugs do projeto dentro do próprio repositório, um por
pasta, e leva cada bug a uma spec aberta como tarefa de revisão. Assim a
correção segue o mesmo caminho de qualquer entrega: AC, teste, código e
Delivery Gate.

A referência completa fica no
[`docs/bugs.md` do binário](https://github.com/promovaweb/specsfy-cli/blob/main/docs/bugs.md),
com os campos, os status, os anexos e a verificação. Esta página resume o
que muda na sua rotina.

## Onde o bug fica

```text
specs/bugs/
└── BUG-0001-botao-salvar-nao-responde/
    ├── bug.md          título, descrição, passos, esperado e obtido
    ├── bug.json        estado, escrito só pelo binário
    └── attachments/    prints e logs
```

Você pode corrigir o texto do `bug.md` à mão. O `bug.json` muda só pelo
binário.

## Reportar e consultar

| Ação | Command | Tool MCP |
| --- | --- | --- |
| reportar | `specsfy bugs new --title "Botão salvar não responde"` | `bugs_new` |
| listar | `specsfy bugs list --status open` | `bugs_list` |
| ver um bug | `specsfy bugs show 1` | `bugs_show` |
| anexar print ou log | `specsfy bugs attach 1 --file tela.png` | `bugs_attach` |
| encerrar | `specsfy bugs close 1 --as wontfix --reason "<motivo>"` | `bugs_close` |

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
| `specsfy-03-specify` | Lê os bugs escolhidos no Especificar, usa o esperado e o obtido nos AC e roda `bugs assign` depois de criar a spec. |
| `specsfy-05-tasks` | Planeja as tarefas que corrigem o bug, com `Refs: BUG-NNNN`, e um teste de regressão feito a partir dos passos. |
| `specsfy-06-implement` | Lê o bug e os anexos antes do RED e fecha com `specsfy tasks status <spec> RNNN done`. |
| `specsfy-update-spec` | Quando o bug mostra que o comportamento definido estava errado, muda a spec e reabre só os atos afetados. |

O status do bug acompanha a tarefa: aberta deixa o bug `assigned`, em
andamento deixa `fixing` e fechada leva a `fixed`. Fechar com
`--dismiss "<motivo>"` leva a `wontfix`. Um bug numa spec já concluída não
reabre a spec: escolha outra spec aberta ou crie uma nova pelo Especificar.
