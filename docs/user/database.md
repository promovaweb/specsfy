# Banco de dados na spec

As mudanças de banco de uma entrega ficam dentro da spec, no bloco
`#### Banco de dados` da seção 9, logo depois das Entidades. Na tabela de
Entidades, a coluna Identidade traz a tabela no formato `tabela.id`, por
exemplo `holidays.id`. O bloco tem duas tabelas:

```markdown
| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |
| --- | --- | --- | --- | --- | --- | --- |
| holidays | id | id | não | — | pk | Criar |
| holidays | professional_id | foreignId | sim | — | fk:professionals.id | Criar |
| professionals | council | string(20) | sim | — | — | Adicionar |

| Tabela | Índice | Colunas | Tipo | Ação |
| --- | --- | --- | --- | --- |
| holidays | holidays_professional_id_date_unique | professional_id, date | único | Criar |
```

- **Tipo** usa os nomes das migrations: `id`, `string(20)`, `decimal(8,2)`,
  `enum(a,b)`, `foreignId`, `timestamp`, `text`, `json`, `date`.
- **Nulo** é `sim` quando a informação pode faltar, `não` quando é obrigatória.
- **Chave** é `pk` (chave primária), `uq` (valor único), `ix` (busca
  rápida), `fk:tabela.coluna` (ligação com outra tabela) ou `—`. Várias
  chaves vão separadas por vírgula, como `ix, fk:users.id`. As formas longas
  `primary`, `unique` e `index` valem o mesmo que `pk`, `uq` e `ix`.
- **Ação** diz o que muda em relação ao banco que já existe: `Criar` tabela
  nova, `Adicionar` campo novo, `Alterar`, `Remover` ou `Renomear` campo
  existente.
- O tipo do índice é `índice`, `único` ou `primária`, e a Ação do índice é
  `Criar`, `Remover` ou `Renomear`.

No `Renomear`, o próprio Campo (ou o Índice) leva o nome antigo à esquerda
e o novo à direita, separados por `→` ou `->`:

```markdown
| Tabela | Campo | Tipo | Nulo | Padrão | Chave | Ação |
| --- | --- | --- | --- | --- | --- | --- |
| visits | duration_minutes → length_minutes | integer | não | 30 | — | Renomear |

| Tabela | Índice | Colunas | Tipo | Ação |
| --- | --- | --- | --- | --- |
| visits | visits_starts_index → visits_starts_at_index | starts_at | índice | Renomear |
```

O nome antigo precisa existir no banco atual. Um `Renomear` sem a seta ainda
é aceito, mas o validador e o binário avisam que falta o nome antigo.

Spec que não toca o banco escreve “Não aplicável” no bloco, com o motivo.

Você não precisa escrever o bloco. A skill `specsfy-03-specify` lê o banco
atual com `specsfy database show` (tool MCP `database_show`), pergunta em
linguagem do dia a dia o que o produto precisa guardar e preenche as
tabelas. A skill `specsfy-04-validate` confere o vocabulário e a Ação contra
o banco atual, a `specsfy-05-tasks` transforma cada mudança numa tarefa
`[MIGRATION]` e a `specsfy-06-implement` escreve a migration com o comentário
`SPEC-NNNN` e roda `specsfy database sync` e `specsfy database check`.

O binário junta migrations, os blocos das specs e o `.specsfy/DATABASE.md`
no cache `.specsfy/database.json`. A [tela Database do painel](panel.md)
mostra esse cache: o que já está aplicado, o que uma spec prevê e o que
diverge entre spec e migration. O cache é gravado só pelo binário, com
`specsfy database sync`, a tool `database_sync` ou o botão Atualizar.
