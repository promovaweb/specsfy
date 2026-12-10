# Motor de PDF

O Specsfy 2.0 inclui um motor próprio para gerar documentos em PDF diretamente a partir de capítulos em Markdown dentro do seu projeto. Ele dispensa ferramentas externas de publicação como Pandoc ou WeasyPrint: gera HTML5 estilizado com o tema do projeto e imprime o PDF final via Chromium.

Todo o conteúdo lido e gerado permanece dentro da raiz do projeto. Os dois usos principais são:

- **Manual de marca:** a partir de `brand/manual/` para `brand/manual/brand-manual.pdf` (veja [Marca](./brand.md));
- **Ebook e guia do usuário:** a partir de `docs/user/` para `docs/ebook/<projeto>-<idioma>.pdf`.

## Como gerar um PDF

Pela área **Docs** ou **Marca** no painel, ou diretamente pelo terminal:

```bash
specsfy pdf build --source brand/manual --output brand/manual/brand-manual.pdf --title "Manual de Marca" --version 1.0.0
specsfy pdf build --source docs/user --output docs/ebook/meu-app-pt-BR.pdf --language pt-BR
```

Opções principais do comando `specsfy pdf build`:

| Opção | Para que serve |
| --- | --- |
| `--source <pasta>` | Diretório com os capítulos em Markdown |
| `--output <arquivo>` | Caminho do PDF gerado, relativo à raiz do projeto |
| `--title <texto>` | Título exibido na capa e no cabeçalho |
| `--subtitle <texto>` | Subtítulo opcional na capa |
| `--author <nomes>` | Autor ou equipe exibida na capa |
| `--version <semver>` | Versão do documento (por exemplo, `1.0.0`) |
| `--date YYYY-MM-DD` | Data de publicação |
| `--language pt-BR\|en` | Idioma dos rótulos editoriais (como o título do sumário) |
| `--logo <arquivo>` | Logo exibida na capa (quando omitida, busca automaticamente em `brand/logo/`) |
| `--format A4\|Letter` | Formato de página (padrão `A4`) |
| `--no-cover` | Gera o documento sem página de capa |
| `--no-toc` | Gera o documento sem sumário |

## Como organizar os capítulos

O diretório informado em `--source` aceita três formatos de organização:

1. **Manifesto explícito:** um arquivo `book.json` ou `manifest.json` dentro da pasta listando `chapters` em ordem e metadados opcionais (`title`, `subtitle`, `authors`, `version`, `date`, `language`, `logo`).
2. **Pastas de capítulo:** subpastas ordenadas contendo um arquivo `CHAPTER.md` cada (por exemplo, `01-introducao/CHAPTER.md`, `02-uso/CHAPTER.md`).
3. **Arquivos Markdown planos:** arquivos `.md` na pasta, ordenados naturalmente (`index.md` ou `README.md` primeiro, seguido por `01-*.md`, `02-*.md` e assim por diante).

## Estilo automático pelo tema do projeto

O motor aplica automaticamente as cores e fontes do seu projeto na seguinte ordem:

1. CSS de tema do projeto (como `resources/css/theme.css`, `src/styles/theme.css` ou `.specsfy/theme.css`), usando sempre o modo claro para preservar a legibilidade em impressão;
2. Paleta e tipografia de `.specsfy/brand.json` ou `brand/brand.json`;
3. Um tema editorial neutro em A4 embutido no Specsfy, caso o projeto ainda não tenha tema nem marca definidos.

## Recursos editoriais e regras de imagem

O PDF gerado já inclui capa dedicada, sumário numerado a partir dos títulos (`H1` a `H3`), cabeçalho e rodapé com numeração de página e proteção contra quebras ruins em tabelas, citações e blocos de código.

Por segurança e reprodutibilidade, **todas as imagens precisam ser locais** dentro do projeto. Referências a URLs remotas (`http://`, `https://`) ou caminhos que escapam da raiz do repositório são recusadas com indicação de arquivo e linha antes da compilação.

## Requisito de Chromium

A impressão final usa um navegador Chromium encontrado na máquina ou gerenciado pelo `playwright-core`. O motor procura automaticamente:

1. um caminho configurado em `SPECSFY_CHROMIUM_BIN`, `CHROMIUM_PATH` ou `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`;
2. o binário gerenciado pelo `playwright-core`;
3. um navegador instalado no sistema (`chromium`, `chromium-browser` ou `google-chrome`).

Se nenhum Chromium for encontrado, o comando avisa e exibe o comando exato de instalação:

```bash
bun add playwright-core && bunx playwright-core install chromium
```
