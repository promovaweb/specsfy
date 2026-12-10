# Design system da Agenda Clara

<!-- markdownlint-disable MD013 -->

Este documento é a fonte normativa das escolhas macro de interface da
**Agenda Clara**. Ele orienta a composição de todas as telas antes do registro
de componentes em [`INTERFACE.md`](INTERFACE.md). Uma tela nova consulta este
arquivo, as regras do domínio, as permissões e as telas relacionadas.

Os valores exatos de cor, fonte, raio, densidade e movimento vivem em
`.specsfy/theme.json`, gerado pelo Tema do Specsfy a partir da marca
(`.specsfy/brand.json`). Este arquivo registra as decisões e o porquê; não
instala tokens nem CSS.

## Sumário

1. [Classificação](#classificação)
2. [Política de direção](#política-de-direção)
3. [Tema do projeto](#tema-do-projeto)
4. [Componentes e exemplos adotados](#componentes-e-exemplos-adotados)
5. [Linguagem visual](#linguagem-visual)
6. [Shell global](#shell-global)
7. [CRUD canônico](#crud-canônico)
8. [Estados e mensagens](#estados-e-mensagens)
9. [Regras de negócio expostas na interface](#regras-de-negócio-expostas-na-interface)
10. [Cenários canônicos](#cenários-canônicos)
11. [Revisão visual obrigatória](#revisão-visual-obrigatória)
12. [Histórico](#histórico)

## Classificação

| Campo | Valor |
| --- | --- |
| Escopo | Produto inteiro |
| Status | Ativo |
| Versão | 2.0.0 |
| Base do Specsfy | 2.0.0 |
| Atualizado em | 2026-12-10 |
| Responsável | Marina Costa (design), aprovação de Ana Silva |

## Política de direção

A Agenda Clara é usada o dia inteiro pela recepção e pelos profissionais de
clínicas e salões pequenos, além de clientes finais que agendam pelo celular
em dois toques. A interface prioriza leitura imediata da grade semanal,
contraste alto em telas pequenas (344–390 px) e nenhuma decoração que dispute
atenção com o horário. A cor primária verde-água sinaliza ações principais e
confirmação; o violeta destaca ações de agenda e seleção de horário.

- Uma ação primária por tela, à direita do título.
- Tabelas (`DataGrid`) antes de cartões quando houver mais de oito registros.
- Cartões (`CustomerCard`, `ScheduleSummary`) só para resumo de um registro ou agendamento.
- Texto de interface segue a voz da marca: segunda pessoa (você), frases curtas e próximo passo explícito.

## Tema do projeto

| Campo | Valor | Origem |
| --- | --- | --- |
| Marca | Agenda Clara | `.specsfy/brand.json` |
| Tipo de produto | Agenda online para clínicas e salões pequenos | MVP |
| Clima | acolhedor, organizado, direto e calmo | voz da marca |
| Cor primária | `#0d9488` verde-água, ajustada pela curva OKLCH nos modos claro e escuro | marca, Tema do Specsfy |
| Cor de acento | `#7c3aed` violeta | marca |
| Neutro | `#64748b` cinza-ardósia | marca |
| Paleta | `agenda-clara` | Tema do Specsfy |
| Harmonia | `analogous` (baseHue `184`) | marca |
| Estados | `success` verde, `warning` âmbar, `destructive` vermelho, todos com contraste medido | Tema do Specsfy |
| Fonte de texto (corpo) | Inter | marca, conjunto `manrope-inter` |
| Fonte de títulos | Manrope | marca, conjunto `manrope-inter` |
| Fonte mono (código) | JetBrains Mono | conjunto tipográfico da marca |
| Escala tipográfica | `system-default`, corpo com no mínimo 1rem | Tema do Specsfy |
| Raio: `1rem` | preset `friendly`, cantos arredondados como o símbolo | marca |
| Densidade: confortável | preset `comfortable`: uso diário em notebook e tablet | MVP |
| Movimento | preset `calm`, transições curtas e suaves (150–220 ms) | marca |
| Modo | claro e escuro (`light` e `dark`), seguindo o aparelho (`system`) até a pessoa escolher | decisão da equipe |
| Arquivo de tokens | `resources/css/tokens.css` importado em `resources/css/app.css` (bloco `specsfy:theme`) | stack Laravel |

Paleta: `agenda-clara`, com as escalas `primary`, `accent` e `neutral` de 50 a
950 geradas pelo Tema.

Contraste: todos os pares obrigatórios passam em WCAG 2.2 e APCA nos modos
claro e escuro (`specsfy theme check`).

## Componentes e exemplos adotados

Antes de criar um componente do zero, procure-o nos sistemas gratuitos de React
+ Tailwind e adapte ao tema. A origem fica registrada em `INTERFACE.md`.

| Necessidade | Componente | Origem e licença |
| --- | --- | --- |
| Botões, campos, rótulos, diálogos, menus, alternadores | `Button`, `Input`, `Label`, `Select`, `Switch`, `Dialog`, `DropdownMenu` | shadcn/ui (MIT) |
| Cabeçalho único de tela | `PageHeader` | próprio, sobre `Button`, `Badge` e `Link` |
| Tabela de clientes com busca e paginação | `DataGrid` | ReUI (MIT) |
| Estado vazio com próximo passo | `EmptyState` | Kokonut UI (MIT) |
| Grade semanal do profissional | `WeekGrid` | próprio, sobre primitivos shadcn/ui |
| Gaveta de bloqueio de horário | `BlockDrawer` | próprio, sobre `Sheet` do shadcn/ui |
| Seletor de horário público | `SlotPicker` | próprio, sobre `Button` e `Badge` do shadcn/ui |
| Resumo do agendamento | `ScheduleSummary` | próprio, sobre `Card` do shadcn/ui |
| Prévia de lembrete WhatsApp | `MessagePreview` | próprio, sobre `Card` do shadcn/ui |
| Cartão e formulário de cliente | `CustomerCard`, `CustomerForm` | próprio, sobre primitivos shadcn/ui |
| Troca de plano | `PlanSwitch` | próprio, sobre `Card` e `Badge` do shadcn/ui |
| Confirmação destrutiva | `AlertDialog` | shadcn/ui (MIT) |

## Linguagem visual

- Superfícies claras com bordas `border` e sombra leve; cartões elevados só em diálogos e gavetas.
- Ícones Lucide com traço de 1,75 px e tamanho de 1rem ou 1.25rem.
- Rótulos de situação (`active`, `inactive`, `confirmed`, `cancelled`) como `Badge` com texto, nunca só cor.
- Horários e valores em reais alinhados com `font-variant-numeric: tabular-nums`.

## Shell global

Layout autenticado com menu lateral recolhível (`AppSidebar`), cabeçalho com
breadcrumb e seletor de clínica, e conteúdo com largura máxima de 80rem.

| Grupo do menu | Itens |
| --- | --- |
| Clínica | Agenda semanal, Clientes, Lembretes |
| Equipe | Pessoas, Equipes |
| Conta | Planos e assinatura, Relatórios |

A página pública `/booking/:slug` usa layout limpo sem menu lateral, focado em
dispositivos móveis (344–390 px) com resumo fixo da clínica e do horário escolhido.

## CRUD canônico

Todo cadastro da Agenda Clara (clientes, serviços, profissionais) segue:

- `PageHeader` único reutilizado em lista, detalhe, criação e edição;
- listagem em `DataGrid` de largura total com coluna `ID` visível e busca imediata;
- linha clicável por mouse e teclado levando ao detalhe;
- ações independentes de editar e apagar com `AlertDialog` explícito.

## Estados e mensagens

- **Vazio:** explica o estado e oferece a próxima ação (ex.: importar planilha CSV de clientes ou criar o primeiro lembrete).
- **Carregando:** esqueletos com a mesma geometria da lista ou grade, sem salto de layout.
- **Erro:** explica o que aconteceu em linguagem simples e oferece tentar novamente sem perder os dados digitados.

## Regras de negócio expostas na interface

- Sobreposição de horário na grade semanal é recusada mostrando o próximo horário livre.
- No agendamento público, o horário escolhido exibe contagem de reserva provisória de 10 minutos.
- A política de cancelamento gratuito (ex.: até 24h antes) aparece no resumo antes da confirmação.

## Cenários canônicos

- Recepção marca atendimento na Clínica Sorriso em menos de 15 segundos.
- Cliente escolhe serviço, profissional e horário em `/booking/clinica-sorriso` no celular de 344 px sem quebra de coluna.
- Dona da clínica consulta ocupação semanal e faltas por profissional no tema claro ou escuro.

## Revisão visual obrigatória

Resoluções conferidas em toda entrega com interface: **1920**, **1366**,
**820**, **717**, **390** e **344** px, nos modos claro e escuro.

## Histórico

| Versão | Data | Responsável | Mudança |
| --- | --- | --- | --- |
| 2.0.0 | 2026-12-10 | Marina Costa / Ana Silva | Consolidação do design system da Agenda Clara sobre `.specsfy/theme.json` (verde-água `#0d9488`, violeta `#7c3aed`, Manrope + Inter). |
