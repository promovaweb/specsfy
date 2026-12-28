# Marca Specsfy

<!-- markdownlint-disable MD033 -->
<p align="center">
  <picture>
    <source srcset="logo/icon.svg" type="image/svg+xml">
    <img src="logo/icon.png" alt="Logo do Specsfy" width="128">
  </picture>
</p>
<!-- markdownlint-enable MD033 -->

O Specsfy conecta intenção, especificação, implementação e evidência. Sua
identidade combina o petróleo e o turquesa da Promovaweb com violeta, variação
que diferencia o trabalho de modelagem e especificação.

Este diretório é a fonte normativa da identidade visual do Specsfy.

## Conceito visual

O símbolo **Encaixe** é um S formado por duas peças iguais: a especificação e o
código provado. As cores do logo são Floresta (`#10261B`) e Lima (`#B6F23C`).

![Variações do logo do Specsfy: horizontal, vertical, símbolo, ícone e nome, em cores e em uma cor, sobre fundos claros e escuros](logos.png)

## Arquivos oficiais

| Arquivo | Uso |
| --- | --- |
| `logo/icon.svg` | ícone principal com placa verde-floresta |
| `logo/icon-light.svg` | ícone transparente sobre fundo claro |
| `logo/icon-dark.svg` | ícone transparente sobre fundo escuro |
| `logo/logo-light.svg` | assinatura horizontal sobre fundo claro |
| `logo/logo-dark.svg` | assinatura horizontal sobre fundo escuro |
| `logo/logo-vertical-light.svg` e `logo/logo-vertical-dark.svg` | símbolo acima do nome, para espaços quadrados |
| `logo/wordmark-light.svg` e `logo/wordmark-dark.svg` | só o nome, quando o símbolo já aparece por perto |
| `logo/*-mono-*.svg` | versões em uma cor |
| `logos.png` | arte com todas as variações |
| `logo/icon.png` | fallback raster de 512 × 512 px |

Preserve 12,5% de área livre ao redor do ativo. O tamanho mínimo é 16 px para
o ícone e 100 px para a assinatura horizontal.

## Sistema digital

- `colors/palette.json`: fonte editável da paleta;
- `tokens.json`: tokens agnósticos;
- `global.css`: webfontes, variáveis CSS e troca de tema;
- `tailwind-theme.js`: extensão para Tailwind CSS;
- `accessibility.md`: relatório de contraste;
- `typography/README.md`: hierarquia tipográfica.

## Regras para agentes

1. Violeta identifica especificação; turquesa mantém o vínculo institucional.
2. Use tokens semânticos e a variante correta para light ou dark mode.
3. Mantenha juntas as duas peças do símbolo.
4. Não aplique filtros, gradientes, sombras, rotações ou deformações.
5. Estado e evidência devem ter rótulo textual, não apenas cor.

A assinatura verbal canônica é **Especifique. Comprove. Entregue.**
