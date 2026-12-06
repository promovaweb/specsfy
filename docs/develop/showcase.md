# Showcase da TUI

Prints de todas as telas da TUI do Specsfy ficam em
`docs/user/assets/showcase/`, nos temas `night` e `day`, numa tela de
140×40. Eles mostram um projeto de demonstração, uma loja online com specs em
todos os estados, itens de backlog, capturas de inbox, milestones e os
arquivos de contexto, cuja raiz aparece nos prints como
`~/projects/loja-online`.

O binário e a TUI vivem no repositório
[`promovaweb/specsfy-cli`](https://github.com/promovaweb/specsfy-cli). É lá
que os prints nascem, a partir do próprio código da TUI, junto com os quadros
em texto que a verificação do CLI compara. Este repositório só guarda a cópia
que o guia e o ebook usam. Pode usar as imagens em material de divulgação.

## Telas

| Tela | night | day |
| --- | --- | --- |
| Overview | ![Overview night](../user/assets/showcase/night-overview.png) | ![Overview day](../user/assets/showcase/day-overview.png) |
| Specs | ![Specs night](../user/assets/showcase/night-specs.png) | ![Specs day](../user/assets/showcase/day-specs.png) |
| Backlog | ![Backlog night](../user/assets/showcase/night-backlog.png) | ![Backlog day](../user/assets/showcase/day-backlog.png) |
| Milestones | ![Milestones night](../user/assets/showcase/night-milestones.png) | ![Milestones day](../user/assets/showcase/day-milestones.png) |
| Context | ![Context night](../user/assets/showcase/night-context.png) | ![Context day](../user/assets/showcase/day-context.png) |
| Gates | ![Gates night](../user/assets/showcase/night-gates.png) | ![Gates day](../user/assets/showcase/day-gates.png) |
| Tests | ![Tests night](../user/assets/showcase/night-tests.png) | ![Tests day](../user/assets/showcase/day-tests.png) |
| Skills | ![Skills night](../user/assets/showcase/night-skills.png) | ![Skills day](../user/assets/showcase/day-skills.png) |
| About | ![About night](../user/assets/showcase/night-about.png) | ![About day](../user/assets/showcase/day-about.png) |
| Help de teclas (`?`) | ![Help night](../user/assets/showcase/night-help.png) | ![Help day](../user/assets/showcase/day-help.png) |

O tema `terminal`, padrão de `tui.theme`, usa as cores do terminal de quem
abre a TUI. Por isso ele não tem print fixo aqui.

## Como atualizar

1. No `specsfy-cli`, gere os prints com o fluxo descrito no repositório do
   CLI (`bun run showcase`). Eles saem em `docs/assets/showcase/` daquele
   repositório.
2. Aqui, copie os prints para o guia:

   ```bash
   npm run cli:assets
   ```

O script [`scripts/sync-cli-assets.mjs`](../../scripts/sync-cli-assets.mjs)
lê a pasta do CLI em `SPECSFY_CLI_DIR`, com padrão `../specsfy-cli` (o clone
irmão deste repositório), e grava:

| Destino | Conteúdo |
| --- | --- |
| `docs/user/assets/showcase/<tema>-<tela>.png` | todos os prints, com a remoção dos que o CLI deixou de gerar |
| `docs/user/assets/cli/` | os prints night de Overview, Backlog, Specs e Skills com os nomes usados pelo guia do CLI e pelo site (`cli-dash.png`, `cli-backlogs.png`, `cli-specs.png` e `cli-skills.png`) |

`npm run cli:assets:check` compara as duas pastas e falha quando a cópia do
guia está atrasada. Sem a pasta do CLI, a conferência avisa e sai com 0, para
que a validação do framework rode numa máquina que só tem este repositório.
Depois de copiar, recompile o ebook com `make ebook`.
