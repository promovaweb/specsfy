# Migrar para o 2.0

O Specsfy 2.0 unifica o fluxo de trabalho do projeto: todo projeto novo nasce no fluxo único, e o antigo modo `classic` só existe como leitura de projeto antigo sem `.specsfy/project.json`. As ferramentas de MVP, marca, tema e geração de PDF agora fazem parte do próprio Specsfy, cada spec passa a ter quatro atos (pulando o Ato II quando não há tela) e os agentes vivem dentro do projeto em `.specsfy/agents/`.

Para levar qualquer projeto existente para esse formato sem perder dados, o Specsfy oferece um único comando: `specsfy migrate`.

## Como rodar com segurança

Por padrão, `specsfy migrate` executa em modo **simulação** (`--dry-run` implícito). Ele analisa o projeto, monta o plano completo das seis etapas e mostra exatamente o que seria criado, atualizado ou removido, sem gravar nem apagar nenhum arquivo.

```bash
specsfy migrate
specsfy migrate --json
```

Depois de revisar o plano, aplique a migração com `--apply`:

```bash
specsfy migrate --apply
```

Ao aplicar:

1. **Cópia de segurança automática:** todo arquivo ou pasta afetado que já existe no disco é copiado antes para `.specsfy/backups/migrate-YYYYMMDD-HHMMSS/`.
2. **Rollback automático:** se qualquer etapa falhar no meio, todas as alterações daquela execução são desfeitas.
3. **Relatório completo:** ao concluir, o Specsfy grava `.specsfy/migrate-report.md` listando tudo o que foi feito, o caminho do backup e eventuais avisos.

O comando é idempotente: rodar `specsfy migrate` novamente em um projeto já migrado não altera nenhum arquivo.

## As seis etapas da migração

| Etapa (`--only`) | O que faz no projeto |
| --- | --- |
| `flow` | Unifica `classic` e `mockup-first` para o fluxo 2.0 em `.specsfy/project.json`, infere a milestone ativa e sua fase a partir das specs existentes e grava o idioma do projeto (`pt-BR` ou `en`) |
| `specs` | Registra o bloco `acts` dos quatro atos em `spec.json` (specs com tela recebem o Ato II `mockup`; specs sem tela marcam o Ato II como `skipped`) e mantém `spec.md` como fonte editável com seus 18 títulos `###` numerados intactos, preservando todo o texto |
| `mvpfy` | Converte `.mvpfy/` e `MVP.md` para `.specsfy/mvp.json` e `MVP.md` com as 37 seções e marcadores `<!-- specsfy:mvp:<id> -->`, preservando `.mvpfy/` intacto |
| `design` | Extrai tema, fontes, raio, densidade e escala tipográfica de `DESIGNSYSTEM.MD` para `.specsfy/design.json` quando legível, mantendo o arquivo original intacto |
| `skills` | Identifica skills antigas `mvpfy-*` e `designfy*` em `.agents/skills/` e `.claude/skills/`; apenas lista na simulação e só remove com `--apply` (após backup) |
| `hermes` | Copia perfis Hermes instalados do projeto para `.specsfy/agents/<agente>/` preservando `SOUL.md`, `config.yaml`, `mcp.json`, `distribution.yaml`, `skills/`, `cron/` e `memory/`, ignorando credenciais e segredos |

## Opções úteis do comando

| Opção | Para que serve |
| --- | --- |
| `--dry-run` | Simula a migração sem modificar arquivos (comportamento padrão) |
| `--check` | Alias de `--dry-run`: mostra o plano sem gravar arquivos e sai com código `0` |
| `--apply` | Executa a migração com cópia de segurança e gera `.specsfy/migrate-report.md` |
| `--language <pt-BR\|en>` | Define o idioma do projeto em `project.json` e `mvp.json` |
| `--milestone <id>` | Define a milestone ativa em `project.json` (padrão inferido das milestones existentes ou `M01`) |
| `--only <etapas>` | Roda apenas as etapas informadas separadas por vírgula (por exemplo, `--only flow,specs`) |
| `--hermes-home <pasta>` | Informa outra pasta base ao localizar perfis Hermes instalados |
| `--project <pasta>` | Aponta a raiz do projeto alvo (padrão: diretório atual) |
| `--json` | Emite o plano ou o resultado em JSON para scripts |

Exemplos:

```bash
specsfy migrate --language pt-BR --apply
specsfy migrate --only flow,specs --apply
specsfy migrate --project apps/portal --apply
```

## Importar somente um projeto MVPfy

Se você quer trazer apenas o planejamento de uma pasta `.mvpfy/` e `MVP.md` para o formato 2.0 (`.specsfy/mvp.json` e `MVP.md` com 37 seções), use o comando dedicado:

```bash
specsfy mvp import-mvpfy
specsfy mvp import-mvpfy --apply
```

Ele também simula por padrão e só grava quando `--apply` é informado.

## Projetos vindos da versão 1

Se o projeto ainda está no formato antigo da versão 1 (sem `spec.json` ao lado de cada `spec.md` e sem `.specsfy/changelog.json`), o subcomando legado `specsfy migrate v2` continua disponível para gerar esses registros antes de rodar `specsfy migrate --apply`.

Atenção à diferença no `--check`: `specsfy migrate --check` apenas simula o plano da migração 2.0 e sai com `0`, enquanto `specsfy migrate v2 --check` sai com `10` quando há itens pendentes da migração v1 para v2 (e `0` quando já está migrado), sendo a opção indicada para conferir pendências em CI.

Depois da migração, rode `specsfy update --project .` para garantir que todas as skills fundidas do Specsfy 2.0 estejam atualizadas e confira o resultado com `specsfy doctor --project .`. Para conhecer o painel renovado, siga para [Áreas do painel](./areas.md).
