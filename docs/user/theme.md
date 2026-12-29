# Tema OKLCH e Tailwind 4

Na área **Interface > Tema**, o Specsfy 2.0 transforma as sementes de cor e tipografia definidas na [Marca](./brand.md) em um sistema visual completo para **Tailwind 4** e React, com contraste verificado nos modos claro e escuro.

Todo o estado do tema fica salvo no projeto em `.specsfy/theme.json`, e o CSS gerado é gravado de forma isolada dentro do arquivo CSS de entrada da sua aplicação.

## Escala OKLCH e roda de cores

Você informa cores hex comuns como semente (`primary`, `accent` e `neutral`) ou deixa o Specsfy puxar as sementes de `.specsfy/brand.json`. A partir delas, o motor calcula escalas de **11 degraus (`50` a `950`)** em **OKLCH**, mantendo luminosidade e legibilidade consistentes dentro do gamut sRGB.

- A escala `neutral` recebe um matiz sutil da cor primária para evitar cinzas frios desconectados da marca.
- A roda de cores oferece seis harmonias: `monochromatic`, `analogous`, `complementary`, `split-complementary`, `triadic` e `tetradic`.

## Contraste verificado por papel

O tema trabalha com 54 papéis semânticos (como fundo, superfície, texto principal, texto secundário, borda, primária e estados de feedback) e 36 pares obrigatórios de contraste nos modos claro e escuro.

Cada par é validado simultaneamente por dois critérios:

- **WCAG 2.2** (razão mínima de `7:1`, `4.5:1` ou `3:1`, conforme o papel);
- **APCA** (`|Lc|` mínimo de `75`, `60` ou `45`).

Ao escolher um degrau para um papel, o painel e o comando `specsfy theme options` mostram apenas os degraus aprovados no contraste. O comando `specsfy theme check` recusa qualquer combinação que fique abaixo do mínimo.

## Fontes, escalas e presets

Para manter consistência visual e evitar escolhas quebradas, o tema usa conjuntos curados embutidos no framework:

- **Tipografia:** 12 conjuntos de fontes do Google Fonts / Fontsource com licença aberta (`OFL-1.1`).
- **Escala tipográfica:** `system-compact`, `system-default`, `editorial` ou `expressive` (respeitando mínimos de leitura).
- **Raio de borda:** `sharp`, `technical`, `balanced` ou `friendly`.
- **Densidade:** `compact`, `comfortable` ou `spacious`.
- **Movimento:** `minimal`, `calm` ou `expressive`.

## Gravação do CSS do Tailwind 4

Quando o tema passa na validação, grave os tokens diretamente no CSS da aplicação:

```bash
specsfy theme write --dry-run
specsfy theme write
```

O Specsfy localiza automaticamente o arquivo CSS de entrada do projeto (por padrão `resources/css/app.css` nas stacks Laravel com Inertia React e Tailwind 4, ou o caminho informado em `--target`).

O conteúdo é inserido entre dois marcadores próprios:

```css
/* specsfy:theme:start */
...
/* specsfy:theme:end */
```

Esse bloco inclui os `@import` das fontes selecionadas, `@custom-variant dark`, as variáveis `:root` (modo claro) e `.dark` (modo escuro), `@theme inline` com as escalas `50` a `950` e `@theme` com a escala tipográfica e curvas de movimento. Tudo o que você escrever fora dos marcadores permanece intacto em futuras atualizações.

## Páginas prontas do starter kit e logo

O comando `specsfy theme write` atualiza apenas os tokens CSS dentro dos marcadores:

- **Cores fixas em páginas prontas:** telas iniciais entregues pelo starter kit (como `welcome.tsx` com classes literais do tipo `bg-[#161615]` ou `text-[#f53003]`) não mudam de cor automaticamente com `theme write`; só a tipografia muda. Para conferir se o tema entrou em vigor, abra uma rota que já usa tokens semânticos (como `/login`). Para alinhar as páginas prontas ao tema, troque as cores literais por papéis semânticos (`bg-background`, `text-foreground`, `bg-primary`, `border-border`).
- **Logo do starter kit:** o `theme write` não substitui o logo padrão do framework. Copie o logo aprovado da marca (gerado em `brand/`) para os ativos públicos ou substitua o componente de logo do starter kit pelo componente da sua marca.
- **Definições anteriores de `:root` e `.dark`:** o `theme write` preserva o CSS do starter kit fora dos marcadores e insere o bloco gerenciado depois dele, de modo que os tokens do Specsfy prevalecem por cascata. Se quiser limpar variáveis duplicadas do starter kit, remova-as manualmente fora dos marcadores `/* specsfy:theme:start */` e `/* specsfy:theme:end */`.

## Comandos no terminal

```bash
specsfy theme propose --save
specsfy theme propose --primary "#0F766E" --harmony complementary --save
specsfy theme options --role primary --mode light --only-valid
specsfy theme set --font geist-geist --radius technical
specsfy theme set --role primary --step 800 --mode light
specsfy theme check
specsfy theme write
```
