# Marca no Specsfy 2.0

A área **Marca** cuida da identidade verbal e visual do produto, entre o [MVP](./mvp.md) e a área **Interface**. Tudo fica armazenado dentro do projeto em `.specsfy/brand.json` e na pasta `brand/`, com o consolidado em `BRAND.md` e o índice em `brand/README.md`.

Não é preciso instalar ferramentas externas de marca: o conjunto de skills `specsfy-brand*`, o editor vetorial de logo e a geração do manual em PDF fazem parte do próprio Specsfy 2.0.

## Etapas da área Marca

A orquestradora `specsfy-brand` coordena oito etapas especializadas:

1. **Estratégia (`specsfy-brand-strategy`):** lê `.specsfy/mvp.json` (sem alterá-lo), diagnostica materiais já existentes e consolida propósito, missão, visão, valores, públicos, posicionamento e personalidade.
2. **Naming e slogan (`specsfy-brand-naming`):** explora territórios semânticos, gera e filtra opções de nome com critérios de veto, realiza buscas indicativas de disponibilidade (que não substituem parecer jurídico) e define o slogan opcional.
3. **Voz e tom (`specsfy-brand-voice`):** registra princípios constantes de voz, vocabulário recomendado, exemplos e contraexemplos, além de uma matriz de tom por situação (descoberta, compra, onboarding, suporte, erro, cobrança e crise).
4. **Paleta e tipografia (`specsfy-brand-identity`):** define a direção visual, escolhe as cores sementes no círculo cromático e seleciona um dos 12 conjuntos de Google Fonts do framework. Essas escolhas alimentam diretamente o [Tema](./theme.md).
5. **Logo (`specsfy-brand-logo`):** gera e valida as variações vetoriais limpas em `brand/logo/*.svg`, com regras de área de proteção, tamanho mínimo e usos proibidos.
6. **Aplicações (`specsfy-brand-applications`):** cria templates SVG editáveis em `brand/templates/` e amostras em `brand/applications/` para canais como Open Graph, redes sociais, e-mail e avatares.
7. **Manual (`specsfy-brand-manual`):** gera os 11 capítulos em `brand/manual/*.md`, o arquivo `BRAND.md` e o manual final em PDF.
8. **Auditoria (`specsfy-brand-audit`):** confere consistência entre `brand.json`, SVGs, aplicações, `BRAND.md` e PDF, gravando o relatório em `.specsfy/brand-audit.md`.

## Editor vetorial de logo

Na tela **Marca > Logo**, o agente pode gerar um SVG inicial limpo e você ajusta cada detalhe diretamente no editor vetorial do painel:

- **Seleção e transformação:** mover, redimensionar com trava de proporção e girar (com `Shift` em passos de 15 graus).
- **Caneta Bézier e edição de nós:** desenhar curvas e ajustar âncoras e alças diretamente no canvas.
- **Formas e texto:** retângulo (com canto arredondado), elipse, linha, polígono e texto com as fontes permitidas da marca.
- **Camadas:** árvore hierárquica preservando `<g id="...">` (`layer-symbol`, `layer-wordmark`, `layer-tagline`), com renomeação, reordenação, visibilidade, trava e agrupamento.
- **Alinhamento e precisão:** réguas, guias arrastáveis, grade com encaixe, alinhar, distribuir, zoom, histórico de desfazer/refazer e atalhos de teclado.
- **Cores da marca:** preenchimento e traço usam apenas as cores da paleta definida para a marca, mantendo variáveis CSS com fallback.
- **Prévia das 6 variações:** visualização lado a lado de `horizontal`, `vertical`, `symbol`, `monochrome-dark`, `monochrome-light` e `favicon` (32 px e 16 px).

A opção de converter texto em contorno no editor ainda está em desenvolvimento e aparece sinalizada no inspetor.

Todo SVG gravado pelo Specsfy passa por validação de arquivo limpo: exige camada `<g>` nomeada com `id` e recusa `<script>`, atributos `on*`, `<foreignObject>` e imagens externas. Quando você substitui uma variação, a revisão anterior é arquivada automaticamente em `brand/archive/logo/`.

## Manual de marca em PDF

Com estratégia, voz, identidade e logo preenchidos, gere o manual completo em Markdown e em PDF pelo painel ou pelo terminal:

```bash
specsfy brand manual build
specsfy brand manual build --pdf
```

O PDF é compilado em `brand/manual/brand-manual.pdf` usando o [Motor de PDF](./pdf.md) embutido, já estilizado com as cores e fontes da própria marca.

## Comandos no terminal

```bash
specsfy brand show
specsfy brand set --path naming.brandName --value "Agenda Clara"
specsfy brand logo save --variant horizontal --file ./logo-horizontal.svg --background light
specsfy brand logo list
specsfy brand manual build --pdf
```
