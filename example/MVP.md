---
document_type: specsfy_mvp
schema_version: 2.0.0
project_id: agenda-clara
project_name: Agenda Clara
document_status: ready
interview_status: completed
document_version: 4
created_at: 2026-12-10T21:20:56Z
updated_at: 2026-12-10T21:20:56Z
language: pt-BR
---

# MVP: Agenda Clara

Este documento é gerado a partir de `.specsfy/mvp.json` no idioma do projeto (`pt-BR` ou `en`). Títulos e textos são localizados; os marcadores HTML `specsfy:mvp:<id>` permanecem invariáveis para parsers e ferramentas.

<!-- specsfy:mvp:executive-summary -->
## 1. Resumo executivo do MVP

**Status:** Confirmado · **Origem:** Confirmado

Agenda Clara é um SaaS de agendamento online para clínicas e salões pequenos (2 a 12 profissionais) que hoje perdem tempo no WhatsApp e sofrem com até 15% de faltas sem aviso. A versão 1.0 entrega equipe com papéis, grade semanal sem sobreposição, cadastro de clientes, agendamento e cancelamento pelo link em dois toques e lembretes automáticos 24h e 2h antes. Assinatura a partir de R$ 99/mês por clínica, em Laravel + Inertia React + Tailwind 4. Marco imediato: lançar a M01 com a Clínica Sorriso e mais 9 clínicas piloto.

<!-- specsfy:mvp:company-context -->
## 2. Empresa e contexto do produto

**Status:** Confirmado · **Origem:** Confirmado

O produto nasceu com Ana Silva após acompanhar a rotina de clínicas odontológicas e salões de bairro onde a recepção passava metade do dia respondendo mensagens de horário. Hoje o time central reúne Ana Silva (produto), Carlos Mendes (engenharia e operação) e Marina Costa (design e interface), validando a primeira rodada com a Dra. Paula Nogueira, da Clínica Sorriso.

<!-- specsfy:mvp:saas-business -->
## 3. Modelo da empresa SaaS no estágio inicial

**Status:** Confirmado · **Origem:** Confirmado

SaaS B2B verticalizado para negócios de atendimento recorrente por hora marcada, com cobrança recorrente por clínica e onboarding em 5 minutos. Operação enxuta com três pessoas no núcleo e validação assistida nas primeiras 10 clínicas.

<!-- specsfy:mvp:problem -->
## 4. Problema que o MVP resolve

**Status:** Confirmado · **Origem:** Confirmado

Para clínicas e salões pequenos, marcar horários pelo WhatsApp consome a recepção, gera encaixes sobrepostos e deixa horários ociosos quando clientes esquecem ou desmarcam em cima da hora, custando cerca de 15% da receita semanal.

<!-- specsfy:mvp:proof-and-hypotheses -->
## 5. Comprovações, alternativas atuais e hipóteses

**Status:** Recomendado · **Origem:** Recomendado

Em 16 entrevistas com donas de clínicas e salões, 13 gerenciam a agenda em caderno ou Google Agenda combinado com WhatsApp, e 12 relataram faltas semanais acima de 10%. Hipótese principal: clínicas que ativam o link público e o lembrete 24h antes reduzem faltas pela metade nas primeiras 4 semanas.

<!-- specsfy:mvp:audience -->
## 6. Público-alvo e segmento prioritário

**Status:** Confirmado · **Origem:** Confirmado

Mercado amplo: clínicas de saúde, estética, barbearias e salões independentes no Brasil. Segmento prioritário: clínicas odontológicas, de estética e salões com 2 a 12 profissionais que já atendem pelo WhatsApp e precisam organizar a semana sem virar ERP hospitalar.

<!-- specsfy:mvp:buying-roles -->
## 7. Usuários, comprador, pagador e papéis do sistema

**Status:** Confirmado · **Origem:** Confirmado

Compradora e pagadora: dona ou gestora da clínica (papel owner). Usuários diários: recepção (papel reception), profissionais de atendimento (papel professional) e clientes finais que agendam pelo link público sem criar conta.

<!-- specsfy:mvp:personas -->
## 8. Personas de produto, compra e marketing

**Status:** Confirmado · **Origem:** Confirmado

Dona da clínica (ex.: Dra. Paula Nogueira, Clínica Sorriso): quer agenda cheia e caixa previsível. Recepção: atende telefone e WhatsApp o dia inteiro e precisa marcar sem erro. Profissional: quer ver a semana limpa no celular. Cliente: quer marcar ou remarcar em dois toques a qualquer hora.

<!-- specsfy:mvp:value-and-positioning -->
## 9. Proposta de valor e posicionamento

**Status:** Confirmado · **Origem:** Confirmado

Promessa: "Agenda cheia com menos faltas em 5 minutos de setup." Diferencial: fluxo público em dois toques sem obrigar o cliente a criar conta, combinado com lembrete automático 24h e 2h antes e grade semanal sem sobreposição.

<!-- specsfy:mvp:brand -->
## 10. Identidade em palavras

**Status:** Confirmado · **Origem:** Confirmado

Nome: Agenda Clara. Categoria: agenda online para clínicas e salões pequenos. Tagline: "Sua semana em ordem, seus clientes no horário." Slogan: "Agenda cheia, mente leve." Personalidade acolhedora, direta e calma, em verde-água (#0d9488) com destaque violeta (#7c3aed).

> A estratégia completa de marca, naming, guia de voz e tom, logo SVG, paleta, tipografia e manual de marca vivem na área **Marca** (`specsfy-brand-*`).

<!-- specsfy:mvp:main-journey -->
## 11. Jornada principal do usuário

**Status:** Confirmado · **Origem:** Confirmado

1) A dona cria a clínica, cadastra serviços e convida profissionais. 2) A clínica compartilha o link `/booking/clinica-sorriso` na bio do Instagram e no WhatsApp. 3) O cliente escolhe serviço, profissional e horário livre; o horário fica reservado por 10 minutos até confirmar. 4) 24h e 2h antes, recebe lembrete com botão Confirmar ou link de cancelamento.

<!-- specsfy:mvp:account-model -->
## 12. Modelo de tenant, conta, acesso e isolamento

**Status:** Confirmado · **Origem:** Confirmado

Cada clínica é um tenant isolado por `clinic_id` com slug único para o link público. Contas de equipe entram por convite com expiração de 72 horas; clientes finais não precisam criar senha para agendar.

- **Modelo de tenancy:** multi-tenant por clínica
- **Unidade de tenant:** clínica
- **Papel do dono:** owner
- **Estratégia de isolamento:** escopo obrigatório por clinic_id em toda consulta e policy

<!-- specsfy:mvp:onboarding -->
## 13. Onboarding, ativação e primeiro valor

**Status:** Confirmado · **Origem:** Confirmado

Em menos de 5 minutos a clínica define nome, fuso horário, um serviço e o primeiro profissional, recebendo imediatamente o link público testável e a opção de importar a planilha CSV de clientes.

<!-- specsfy:mvp:scope -->
## 14. Escopo funcional da versão 1.0

**Status:** Confirmado · **Origem:** Confirmado

M01 (Agenda funcionando): autenticação e equipes (0001), grade semanal (0002), cadastro de clientes (0003) e agendamento online (0004). M02 (Cliente agenda sozinho): cancelamento pelo link, lembretes WhatsApp/e-mail (0005) e lista de espera (0008). M03 (Cobrança e relatórios): planos e cobrança (0006) e relatório de ocupação (0007).

<!-- specsfy:mvp:modules -->
## 15. Módulos, funcionalidades, mapas e padrões adotados

**Status:** Confirmado · **Origem:** Confirmado

Módulos centrais: Equipes e Acesso, Grade Semanal, Cadastro de Clientes, Agendamento Público, Lembretes e Confirmações, Assinatura e Relatórios. Todos descritos de forma agnóstica de stack e mapeados para specs numeradas.

### Funcionalidades numeradas (`MVP-NNN`)

- MVP-001 `existente` **Equipe com login e papéis**: Donos convidam recepção e profissionais por e-mail; cada pessoa vê apenas a agenda permitida. Fonte: `specs/completed/0001-autenticacao-equipes`.
- MVP-002 `existente` **Agenda semanal do profissional**: Grade clara da semana com atendimentos, intervalos e bloqueios, recusando sobreposições. Fonte: `specs/completed/0002-agenda-semanal`.
- MVP-003 `parcial` **Cadastro de clientes**: Busca rápida por nome ou telefone, filtro por situação, histórico de atendimentos e importação CSV. Fonte: `specs/review/0003-cadastro-clientes`.
- MVP-004 `parcial` **Agendamento online pelo link**: Cliente escolhe serviço, profissional e horário em dois toques sem criar conta. Fonte: `specs/in-progress/0004-agendamento-online`.
- MVP-005 `planejada` **Cancelamento pelo link**: Cliente cancela ou remarca respeitando a antecedência mínima configurada pela clínica. Fonte: `specs/in-progress/0004-agendamento-online`.
- MVP-006 `planejada` **Lembretes automáticos 24h e 2h antes**: Envio automático por WhatsApp e e-mail com confirmação por um toque para reduzir faltas. Fonte: `specs/in-progress/0005-lembretes-whatsapp`.
- MVP-007 `planejada` **Lista de espera**: Clientes interessados entram na fila e recebem aviso imediato quando um horário vaga. Fonte: `specs/draft/0008-lista-espera`.
- MVP-008 `planejada` **Planos e cobrança recorrente**: Teste grátis de 14 dias e assinatura mensal ou anual sem intervenção manual. Fonte: `specs/planned/0006-planos-cobranca`.
- MVP-009 `planejada` **Relatório de ocupação e faltas**: Mapa de ocupação por dia e hora, taxa de faltas por profissional e receita prevista. Fonte: `specs/defined/0007-relatorios-ocupacao`.
- MVP-010 `planejada` `[negócio]` **Avaliação depois do atendimento**: Pedido automático de nota de 1 a 5 duas horas após o atendimento concluído. Fonte: `specs/backlog/0009-avaliacao-pos-atendimento.md`.

### Padrões adotados

| Assunto | Padrão | Motivo | Situação |
| --- | --- | --- | --- |
| Autenticação | Laravel Fortify com e-mail, senha e recuperação padrão | Menor atrito para recepção e profissionais no dia a dia. | confirmed |
| Isolamento | Escopo por clinic_id em toda consulta e policy | Banco único compartilhado mantém custo baixo e garante separação entre clínicas. | confirmed |
| Componentes de interface | shadcn/ui, ReUI e Kokonut UI sobre Tailwind 4 | Sistemas gratuitos com licença MIT, acessíveis e adaptados ao tema verde-água. | confirmed |
| Lembretes | Fila assíncrona respeitando fuso horário da clínica (janela 8h–21h) | Evita envio de mensagens de madrugada e protege contra falhas do provedor. | confirmed |
| Cobrança | Cartão e Pix recorrente com 14 dias de teste grátis por CNPJ | Aderente ao mercado brasileiro de clínicas e salões independentes. | recommended |

### Mapa de telas

| Tela | Rota | Papel | Funcionalidades | Variações | Componentes de UI |
| --- | --- | --- | --- | --- | --- |
| Entrar | `/login` | visitante | MVP-001 | default, error | Input, Button |
| Grade semanal | `/schedule` | owner, reception, professional | MVP-002 | default, empty, many, error | WeekGrid, BlockDrawer, Badge |
| Lista de clientes | `/customers` | owner, reception, professional | MVP-003 | default, empty, many, error | DataGrid, CustomerCard, Input |
| Ficha do cliente | `/customers/:id` | owner, reception, professional | MVP-003 | default, loading, error | CustomerCard, AlertDialog |
| Agendamento público | `/booking/:slug` | client | MVP-004 | default, empty, error | SlotPicker, ScheduleSummary, Button |
| Cancelamento pelo link | `/booking/:slug/cancel` | client | MVP-005 | default, error, done | Card, Button, AlertDialog |
| Configuração de lembretes | `/settings/reminders` | owner, reception | MVP-006 | default, empty, error | MessagePreview, EmptyState, Button |
| Planos e assinatura | `/billing/plans` | owner | MVP-008 | trial, active, past_due | PlanSwitch, Card, Button |
| Relatório de ocupação | `/reports/occupancy` | owner | MVP-009 | default, empty | Card, DataGrid |

### Mapa de entidades

| Entidade | Campos principais | Relações | Estados |
| --- | --- | --- | --- |
| Clinic | id, name, slug, timezone, cancellation_hours | hasMany users, professionals, services, customers, appointments | active, trial, suspended |
| User | id, name, email, password, role, clinic_id | belongsTo clinic | active, invited |
| Customer | id, clinic_id, name, phone, email, status | belongsTo clinic, hasMany appointments | active, inactive |
| Service | id, clinic_id, name, duration_minutes, price_cents | belongsTo clinic | active, archived |
| Appointment | id, clinic_id, professional_id, customer_id, service_id, starts_at, ends_at, status | belongsTo clinic, professional, customer, service | reserved, scheduled, confirmed, cancelled, done, no_show |
| Reminder | id, appointment_id, channel, scheduled_for, sent_at, status | belongsTo appointment | queued, sent, confirmed, opted_out, failed |
| Subscription | id, clinic_id, plan, status, trial_ends_at, renews_at | belongsTo clinic | trial, active, past_due, canceled |

<!-- specsfy:mvp:permissions -->
## 16. Perfis, permissões e regras de negócio

**Status:** Confirmado · **Origem:** Confirmado

Owner configura clínica, serviços, planos e convites. Recepção gerencia clientes, horários e lembretes de toda a equipe. Profissional vê e bloqueia a própria agenda. Cliente acessa apenas o link público e o próprio agendamento via token.

<!-- specsfy:mvp:subscription -->
## 17. Assinatura, cobrança e ciclo do cliente

**Status:** Confirmado · **Origem:** Confirmado

Teste grátis de 14 dias (uma vez por CNPJ) sem cartão inicial. Ao final do teste, a clínica escolhe Essencial (R$ 99), Clínica (R$ 199) ou Rede (R$ 399), com desconto de dois meses no plano anual. Conta vencida entra em modo leitura sem apagar dados.

<!-- specsfy:mvp:support-retention -->
## 18. Suporte, retenção, cancelamento e expansão

**Status:** Confirmado · **Origem:** Confirmado

Suporte em horário comercial por WhatsApp e e-mail conduzido por Ana Silva e Carlos Mendes, com meta de primeira resposta em até 4 horas úteis. Retenção apoiada no relatório mensal de faltas evitadas.

<!-- specsfy:mvp:manual-processes -->
## 19. Processos manuais permitidos na validação

**Status:** Confirmado · **Origem:** Confirmado

Na validação da M01 são permitidos: importação assistida de planilhas antigas de clientes (Carlos Mendes), configuração inicial dos textos de lembrete com a recepção (Ana Silva) e revisão visual semanal do mockup com a Clínica Sorriso (Marina Costa).

<!-- specsfy:mvp:out-of-mvp -->
## 20. Fora do MVP e evolução futura

**Status:** Confirmado · **Origem:** Confirmado

Ficam fora da v1.0: aplicativo móvel nativo, prontuário eletrônico hospitalar, integração com convênios médicos, emissão de nota fiscal e comissionamento complexo de folha.

<!-- specsfy:mvp:market -->
## 21. Concorrentes e alternativas

**Status:** Recomendado · **Origem:** Recomendado

Alternativas atuais: caderno de papel, Google Agenda + WhatsApp manual, e sistemas inchados de gestão clínica com implantação demorada. A Agenda Clara vence na simplicidade do agendamento sem cadastro e no foco em reduzir faltas.

<!-- specsfy:mvp:commercial -->
## 22. Modelo comercial e precificação

**Status:** Confirmado · **Origem:** Confirmado

Três planos transparentes por clínica (Essencial R$ 99, Clínica R$ 199, Rede R$ 399), pagamento por cartão ou Pix, sem taxa de implantação e cancelamento em um clique.

| Plano | Preço mensal | Preço anual | Unidade de cobrança | Limites principais | Origem |
| --- | --- | --- | --- | --- | --- |
| Essencial | BRL 99.00 | BRL 990.00 | clínica/mês | Até 3 profissionais, agenda semanal, link público e lembretes por e-mail | confirmed |
| Clínica | BRL 199.00 | BRL 1990.00 | clínica/mês | Até 12 profissionais, lembretes por WhatsApp, lista de espera e relatórios | confirmed |
| Rede | BRL 399.00 | BRL 3990.00 | conta/mês | Unidades e profissionais ilimitados, relatório consolidado e suporte prioritário | recommended |

<!-- specsfy:mvp:economics -->
## 23. Números: custos mensais, ponto de equilíbrio e economia unitária

**Status:** Confirmado · **Origem:** Confirmado

Custo fixo mensal estimado em R$ 1.200 (infraestrutura, domínio, e-mail transacional e gateway) e custo variável de R$ 14 por clínica ativa (mensagens de lembrete e armazenamento). Ponto de equilíbrio atingido com poucas clínicas pagantes no plano base.

- **Custo fixo mensal:** BRL 1200.00
- **Custo variável por cliente:** BRL 14.00
- **Preço médio mensal (ARPA):** BRL 232.33
- **Margem bruta:** 93.97%
- **Clientes para cobrir os custos mensais (ponto de equilíbrio):** 6

| Cenário | Clientes pagantes | ARPA | MRR | Custo mensal | Resultado líquido | Margem | Origem |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Enxuto | 15 | BRL 129.00 | BRL 1935.00 | BRL 1410.00 | BRL 525.00 | 27.13% | hypothesis |
| Base | 40 | BRL 149.00 | BRL 5960.00 | BRL 1760.00 | BRL 4200.00 | 70.47% | recommended |
| Crescimento | 120 | BRL 169.00 | BRL 20280.00 | BRL 2880.00 | BRL 17400.00 | 85.8% | hypothesis |

<!-- specsfy:mvp:technology -->
## 24. Tecnologia e arquitetura

**Status:** Confirmado · **Origem:** Confirmado

Laravel 12 (PHP 8.4) no back-end com Fortify e filas, Inertia + React + TypeScript no front-end, Tailwind 4 com tema OKLCH/APCA e componentes shadcn/ui, ReUI e Kokonut UI. Fluxo mockup-first validado antes da construção do servidor.

- **Stack de servidor:** Laravel 12 (PHP 8.4) com Fortify e filas
- **Frontend:** Inertia React + TypeScript + Tailwind 4
- **Sistemas de componentes de UI:** shadcn/ui, ReUI, Kokonut UI

<!-- specsfy:mvp:infrastructure -->
## 25. Infraestrutura e operação

**Status:** Recomendado · **Origem:** Recomendado

VPS gerenciada com PostgreSQL, Redis para filas de lembretes, backups diários automáticos e monitoramento de entregas de WhatsApp/e-mail.

<!-- specsfy:mvp:ai -->
## 26. Uso de inteligência artificial

**Status:** Confirmado · **Origem:** Confirmado

Sem IA generativa na interface do cliente na v1.0 para manter previsibilidade e custo baixo. IA é usada apenas no desenvolvimento com o time de agentes Specsfy (specs, interface, dados, segurança e revisão).

<!-- specsfy:mvp:website -->
## 27. Website e ativos de conversão

**Status:** Recomendado · **Origem:** Recomendado

Landing page focada em clínicas e salões com demonstração interativa do link `/booking/clinica-sorriso`, calculadora simples de faltas evitadas e botão direto para iniciar os 14 dias grátis.

<!-- specsfy:mvp:marketing -->
## 28. Marketing, aquisição e conteúdo

**Status:** Recomendado · **Origem:** Recomendado

Aquisição inicial por indicação de clínicas piloto, conteúdo prático no Instagram sobre redução de faltas e parcerias com consultores de gestão de clínicas pequenas.

<!-- specsfy:mvp:sales -->
## 29. Vendas e lançamento

**Status:** Confirmado · **Origem:** Confirmado

Venda assistida nas primeiras 10 clínicas (começando pela Clínica Sorriso da Dra. Paula Nogueira), com 30 minutos de setup guiado e oferta de lançamento de 3 meses pelo preço de 2.

<!-- specsfy:mvp:metrics -->
## 30. Métricas SaaS e validação

**Status:** Confirmado · **Origem:** Confirmado

Ativação: clínica publica o link e recebe o primeiro agendamento online em até 48h. Engajamento: pelo menos 20 agendamentos semanais ativos. Resultado: queda na taxa de faltas e churn mensal abaixo de 3,5%.

<!-- specsfy:mvp:threats-and-validation -->
## 31. Ameaças, dependências e ações de validação

**Status:** Confirmado · **Origem:** Confirmado

Riscos principais: bloqueio de número no WhatsApp (mitigação: API oficial e janela 8h–21h com opt-out PARAR); resistência da recepção em abandonar o caderno (mitigação: importação CSV e grade visual rápida); concorrência por preço (mitigação: foco em redução comprovada de faltas).

<!-- specsfy:mvp:execution -->
## 32. Plano de execução do MVP

**Status:** Confirmado · **Origem:** Confirmado

M01 fecha autenticação, grade semanal, cadastro de clientes e agendamento online em mockup-first. M02 entrega cancelamento pelo link, lembretes automáticos e lista de espera. M03 fecha planos, cobrança recorrente e relatório de ocupação.

<!-- specsfy:mvp:confirmed-choices -->
## 33. Escolhas confirmadas

**Status:** Confirmado · **Origem:** Confirmado

Confirmado por Ana Silva em 08/12/2026: multi-tenant por clinic_id; agendamento público sem obrigar conta; reserva provisória de 10 minutos; lembretes 24h e 2h antes respeitando fuso da clínica; tema verde-água (#0d9488) com destaque violeta (#7c3aed).

<!-- specsfy:mvp:hypotheses-and-gaps -->
## 34. Hipóteses e lacunas abertas

**Status:** Recomendado · **Origem:** Recomendado

Em validação com a Clínica Sorriso: antecedência mínima de cancelamento no plano Essencial (24h vs. 48h) e se clientes idosos preferem confirmar por áudio no WhatsApp.

<!-- specsfy:mvp:sources -->
## 35. Fontes e referências

**Status:** Confirmado · **Origem:** Confirmado

Entrevistas com 16 clínicas e salões (novembro/2026), piloto na Clínica Sorriso (Dra. Paula Nogueira), especificações 0001–0008 em `specs/` e guia de marca em `.specsfy/brand.json`.

<!-- specsfy:mvp:requirements-analysis -->
## 36. Análise de requisitos

**Status:** Confirmado · **Origem:** Confirmado

Requisitos críticos: zero sobreposição de horários por profissional, isolamento estrito entre clínicas, carregamento rápido em celulares de 344–390 px para o link público e respeito ao opt-out de lembretes.

<!-- specsfy:mvp:requirements-specification -->
## 37. Especificação funcional detalhada

**Status:** Confirmado · **Origem:** Confirmado

As funcionalidades MVP-001 a MVP-009 já estão distribuídas nas specs 0001 a 0008 (M01–M03) e o item MVP-010 está em refinamento no backlog (0009-avaliacao-pos-atendimento).
