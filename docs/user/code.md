# Área Código (em construção)

A área **Código** é a 11ª área do painel do Specsfy 2.0. Ela reúne um editor de código completo e o fluxo de Git dentro do próprio painel web, para que você possa ler, editar arquivos e versionar alterações sem sair do navegador.

> **Status:** esta área está em construção. Os recursos marcados abaixo como **(em breve)** fazem parte do desenho oficial do Specsfy 2.0 e chegam nas próximas entregas do painel. Enquanto isso, continue usando seu editor habitual e o Git pelo terminal ou em uma aba do [Herdr](./herdr.md).

## Editor de código (em breve)

O editor da área **Código** segue o estilo do Sublime Text (baseado em CodeMirror 6) e abre o repositório inteiro, incluindo arquivos ocultos como `.env` e `.git/`.

- **Proteção para `.env`:** apenas uma pessoa logada no painel com papel `owner` ou `manager` pode abrir e salvar `.env`. O conteúdo de `.env` nunca passa por MCP, agente, log ou evento do servidor.
- **Navegação de arquivos (em breve):** barra lateral com árvore do projeto para abrir e fechar pastas, filtrar pelo nome, criar, renomear, mover e apagar arquivos.
- **Abas e tela dividida (em breve):** abas de prévia e fixas, indicação de arquivos com alterações não salvas, reordenação de abas e divisão de tela.
- **Edição avançada (em breve):** destaque de sintaxe, vários cursores, busca e substituição no arquivo e no projeto inteiro, paleta de comandos (`Ctrl+Shift+P`), abrir rápido (`Ctrl+P`), ir para linha, dobrar código, quebra de linha e formatação.
- **Prévia e leitura (em breve):** prévia de Markdown, marcas de alteração do Git na margem e visualização de imagens e PDFs.
- **Salvamento seguro (em breve):** verificação de conflito por `etag` ao salvar, evitando sobrescrever mudanças feitas fora do painel.

## Git integrado (em breve)

Na mesma área, a visão de **Git** cobre o ciclo completo de versionamento:

- **Estado e diff (em breve):** lista de arquivos alterados, diff lado a lado e unificado, com opção de preparar (`stage`) ou desfazer (`unstage`) por arquivo inteiro ou por trecho.
- **Commit assistido (em breve):** você escreve a mensagem de commit ou pede a um agente para sugerir a mensagem a partir do diff preparado. O agente apenas propõe o texto; a revisão e o commit ficam sempre com você.
- **Histórico, branches e organização (em breve):** histórico de commits com diff individual, criação, troca e mesclagem de branches, `stash` e `tags`.
- **Remotos com proteção (em breve):** `fetch`, `pull` e `push` (o `push` sempre exige confirmação explícita antes de enviar).
- **Conflitos de merge (em breve):** resolução direta no editor quando uma mesclagem gerar conflito.

## Como trabalhar hoje

Enquanto a área **Código** é finalizada:

- edite arquivos no seu editor de código normal ou pelo terminal;
- gerencie commits, branches e pushes pelo Git no terminal (lembrando que os agentes do Specsfy nunca fazem commit nem push por conta própria);
- acompanhe o restante do projeto nas demais áreas descritas em [Áreas do painel](./areas.md).
