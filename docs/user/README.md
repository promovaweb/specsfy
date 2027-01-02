# Guia completo do usuário

<!-- markdownlint-disable MD033 -->
<p align="center">
  <picture>
    <source srcset="../../brand/logo/icon.svg" type="image/svg+xml">
    <img src="../../brand/logo/icon.png" alt="Logo do Specsfy" width="128">
  </picture>
</p>
<!-- markdownlint-enable MD033 -->

Com o Specsfy 2.0, você gerencia o projeto inteiro em um único framework:
planejamento de [MVP](./mvp.md), identidade de [Marca](./brand.md), specs,
mockup com [Tema OKLCH](./theme.md), sistema, testes, documentação em
[PDF](./pdf.md), [tarefas do dia a dia](./tasks.md),
[colaboração em equipe](./collaboration.md) e uma equipe de
[agentes](./agents.md). Tudo o que o Specsfy gera e lê permanece dentro do
repositório do seu projeto.

Este guia começa pela lógica da metodologia, prepara o ambiente e acompanha
uma entrega completa. Os capítulos seguintes apresentam as 11 áreas do painel,
o uso do CLI e os recursos avançados. Você não precisa conhecer a
implementação interna do framework para seguir esse percurso.

::: {.online-only}

## Leia online ou como ebook

Este mesmo percurso compõe a edição portátil vigente, com a mesma versão do
framework. Use o PDF para leitura e impressão ou o EPUB em leitores que
permitem ajustar fonte e tamanho:

- [PDF](../../ebook/ebook-specsfy.pdf), para leitura, compartilhamento e
  impressão.
- [EPUB](../../ebook/ebook-specsfy.epub), para leitores digitais com fonte e
  tamanho ajustáveis.

Os dois formatos são reconstruídos a partir destas páginas. O
[manifesto da edição](../../ebook/build.json) informa a versão vigente e os
hashes usados para conferir se o PDF e o EPUB correspondem ao mesmo build.

:::

## Percurso pedagógico

Siga a ordem abaixo na primeira leitura. Quando já conhecer o método, use os
links para voltar diretamente à tarefa que precisa executar.

### 1. Entenda a metodologia

Comece pela [Metodologia](./method.md). Cada entrega mantém os blocos
estruturados do contrato em `spec.json` e o documento legível em `spec.md` com
marcadores estáveis. O capítulo mostra como a spec evolui ao longo do trabalho,
como funcionam as fases da milestone e o que comprova a passagem entre os atos.

Os quatro atos ligam cada fase a uma evidência verificável:

1. **Ato I (Definir):** entender o problema e fechar o contrato estruturado do
   que muda.
2. **Ato II (Mockup):** validar telas, tema e interações com dados falsos
   (specs sem tela pulam automaticamente este ato).
3. **Ato III (Planejar):** definir o plano do servidor, preparar tarefas e
   obter o RED, a falha esperada enquanto o comportamento ainda não existe.
4. **Ato IV (Entregar):** implementar, obter testes verdes, atualizar a
   documentação e registrar evidências.

Para interpretar cada campo da spec, os 10 blocos do contrato e as fases da
milestone, consulte a [Referência do método](./method-reference.md).

### 2. Instale o Specsfy

Com o método entendido, siga a [Instalação](installation.md) para instalar o
CLI e preparar seu repositório. Ao final, `specsfy skills list` mostra os
especialistas do catálogo e `specsfy progress --project .` confirma que o CLI
consegue ler o projeto, mesmo que ainda não exista uma spec.

### 3. Faça a primeira entrega

Use [Primeiro projeto](getting-started.md) como tutorial guiado. Você começa
com uma mudança pequena, acompanha a criação da `spec.md` e termina conferindo
os testes e as evidências registradas, sem precisar decorar cada skill.

Depois do tutorial, veja o mesmo método aplicado a outras situações:

- [Casos de uso](use-cases.md): receitas para bug, CRUD com interface, MVP,
  mudança tardia, banco de dados, projeto existente e retomada de trabalho.
- [Exemplos completos](examples.md): cada arquivo produzido por uma entrega
  completa, do texto original aos testes, com mensagens prontas para cada
  etapa.

Para preservar uma ideia sem iniciar a especificação, escolha uma das entradas
abaixo de acordo com o que você quer fazer com ela agora, sem perder o texto
original:

- preserve um texto sem perguntas na [Inbox](inbox.md).
- refine e priorize uma proposta no [Backlog](backlog.md).
- organize o MVP e o roadmap com [Milestones](milestones.md).

### 4. Aprofunde o fluxo base

O índice de [Skills base](skills/README.md) reúne as 14 skills do framework.
Leia cada etapa do fluxo nesta ordem:

1. [Definir o MVP](skills/specsfy-00-mvp.md).
2. [Capturar uma entrada](skills/specsfy-01-inbox.md).
3. [Refinar no backlog](skills/specsfy-02-backlog.md).
4. [Criar a especificação](skills/specsfy-03-specify.md).
5. [Validar a definição](skills/specsfy-04-validate.md).
6. [Preparar as tarefas](skills/specsfy-05-tasks.md).
7. [Preparar os testes e implementar](skills/specsfy-06-implement.md), nos
   modos `tests`, `implement`, `mockup` e `servidor`.
8. [Atualizar a especificação](skills/specsfy-update-spec.md).
9. [Conversar com a spec](skills/specsfy-interviewer.md).
10. [Cuidar dos milestones](skills/specsfy-milestones.md).
11. [Revisar o mockup](skills/specsfy-mockup-review.md).
12. [Manter o changelog](skills/specsfy-changelog.md).
13. [Reportar, triar e encaminhar bugs](skills/specsfy-bug-report.md).
14. [Corrigir um bug da rodada](skills/specsfy-bug-fix.md).
15. [Descobrir informações a guardar](project-context.md#conversar-sobre-os-dados).

Para consultar o progresso, leia [Ver o progresso](reference.md#ver-o-progresso).

Essas páginas explicam quando usar cada skill, como descrever a tarefa em
linguagem natural, o resultado esperado, os erros comuns e o próximo passo. O
item 15 leva ao modo `data-discovery` da `specsfy-setup`, que conversa sobre os
dados que o sistema precisa guardar. Quando uma delas precisar perguntar, você
recebe uma pergunta numerada por rodada. Ela traz três ou mais opções numeradas,
`Escrever outra resposta`, `Gere outras opções` e `Avançar` desde o início da
conversa. Cada área aceita no máximo oito perguntas, salvo quando você solicita
mais e informa quantas deseja responder. Depois de avançar, você informa se quer
encerrar definitivamente as perguntas daquela área, responder depois ou retomar
agora. O encerramento é respeitado até você reabrir a área; o adiamento preserva
os pontos para retomada.

No setup, o perfil persistente em `.specsfy/USER-PROFILE.md` registra o nível
de conhecimento e as respostas já confirmadas. O agente consulta esse arquivo,
a conversa e as fontes do projeto antes de perguntar novamente.

### 5. Opere o projeto no dia a dia

Depois da primeira entrega, escolha os guias ligados à sua rotina no Specsfy 2.0:

- [Áreas do painel](./areas.md): as 11 áreas em abas no topo e a Caixa de
  atenção única.
- [Painel web](./panel.md): o projeto no navegador com `specsfy serve`.
- [Colaboração, usuários e chat](./collaboration.md): contas no cofre global,
  login no `specsfy serve`, participantes e papéis, chat por canais,
  comentários e anexos no Git (com Git LFS acima de 5 MB).
- [Tarefas do projeto](./tasks.md): quadro Kanban, lista, calendário, minhas
  tarefas, conversão em spec e entrega para agentes.
- [Agentes do Specsfy 2.0](./agents.md): kit padrão de agentes, perfis no
  projeto, execução pelo `herdr-core`, chat, rotinas proativas, propostas e
  exportação para o Hermes.
- [MVP no Specsfy 2.0](./mvp.md): jornada, entrevista em cartões, produto,
  números, identidade em palavras, validação e `MVP.md` com 37 seções.
- [Marca no Specsfy 2.0](./brand.md): estratégia, naming, voz e tom, editor
  vetorial de logo, paleta e manual de marca em PDF.
- [Tema OKLCH e Tailwind 4](./theme.md): escalas OKLCH, contraste WCAG 2.2 e
  APCA, 12 conjuntos de fontes e gravação do CSS do Tailwind 4.
- [Motor de PDF](./pdf.md): geração local de manual de marca e ebook em PDF.
- [Área Código](./code.md): editor de código e Git integrado no painel (em
  construção).
- [Idiomas no Specsfy 2.0](./languages.md): idioma do binário e do projeto
  (`pt-BR` e `en`) e idiomas do produto configurados à parte.
- [Migrar para o 2.0](./migration-v2.md): o comando único `specsfy migrate`
  com simulação, cópia de segurança e relatório.
- [CLI e TUI](./cli.md): interface no terminal e acompanhamento.
- [Referência dos comandos](./cli-reference.md): parâmetros, efeitos, saídas e
  exemplos do CLI.
- [Jornada mockup-first](./v2-journey.md): as fases da jornada do MVP à
  entrega.
- [Agentes no painel com o Herdr](./herdr.md): os terminais do Herdr no painel,
  as perguntas dos agentes e o botão Implementar da spec.
- [Folha de ponto](./timesheet.md): o tempo de cada tarefa, etapa e agente.
- [Agendamento de specs](./scheduling.md): data e hora para o Specsfy rodar
  uma etapa da spec sozinho, o serviço e o que acontece com a máquina
  desligada.
- [Comentários e revisão](./comments.md): comentários nas specs e tarefas de
  revisão.
- [Bug reports](./bugs.md): bugs do repositório e a rodada de bugs da spec.
- [Versões e linha do tempo](./releases.md): changelog, versões e a história
  do projeto.
- [Informações permanentes do projeto](./project-context.md): stack, banco e
  convenções confirmadas.
- [Banco de dados na spec](./database.md): o bloco de banco e a tela Database
  do painel.
- [Design system de interface](./design-system.md): orientações gerais, padrões
  CRUD, estados e exceções com alcance.
- [Documentação do sistema](./system-documentation.md): documentação técnica
  derivada da aplicação.
- [Mudanças posteriores](./update-spec.md): como incorporar um novo requisito à
  mesma especificação.

### 6. Avance quando precisar

Os próximos guias são opcionais. Consulte-os quando a entrega exigir uma
integração ou tecnologia específica:

- [Especialistas](specialists.md), para conhecimento técnico adicional, com
  um guia para cada especialista do catálogo:
  - [Ansible](specialists/ansible.md)
  - [Arquitetura](specialists/architecture.md)
  - [Cloudflare](specialists/cloudflare.md)
  - [Code Review](specialists/code-review.md)
  - [Componentes de UI](specialists/ui-components.md)
  - [Debugging](specialists/debugging.md)
  - [Dados do mockup](specialists/mockup-data.md)
  - [Docker](specialists/docker.md)
  - [Entrega](specialists/delivery.md)
  - [Git](specialists/git.md)
  - [Inertia](specialists/inertia.md)
  - [Interface](specialists/interface.md)
  - [Laravel](specialists/laravel.md)
  - [Laravel for Go](specialists/laravel-go.md)
  - [Laravel for Rust](specialists/laravel-rust.md)
  - [ASP.NET Core](specialists/dotnet.md)
  - [Bun](specialists/bun.md)
  - [Cloudflare Workers](specialists/cloudflare-workers.md)
  - [Django](specialists/django.md)
  - [Drizzle](specialists/drizzle.md)
  - [FastAPI](specialists/fastapi.md)
  - [Go](specialists/go.md)
  - [Termfy Go](specialists/termfy.md)
  - [Promovaweb Go SDK](specialists/go-sdk.md)
  - [Hono](specialists/hono.md)
  - [NestJS](specialists/nestjs.md)
  - [Rails](specialists/rails.md)
  - [React Router](specialists/react-router.md)
  - [Rust](specialists/rust.md)
  - [Spring Boot](specialists/spring-boot.md)
  - [TanStack Start](specialists/tanstack-start.md)
  - [Vite](specialists/vite.md)
  - [MCP](specialists/mcp.md)
  - [Modelagem](specialists/modeling.md)
  - [MongoDB](specialists/mongodb.md)
  - [MySQL](specialists/mysql.md)
  - [n8n](specialists/n8n.md)
  - [Next.js](specialists/nextjs.md)
  - [Observabilidade](specialists/observability.md)
  - [Pesquisa](specialists/research.md)
  - [PostgreSQL](specialists/postgres.md)
  - [React](specialists/react.md)
  - [Redis](specialists/redis.md)
  - [Segurança de Aplicações](specialists/application-security.md)
  - [Servidor](specialists/server.md)
  - [Storybook](specialists/storybook.md)
  - [Supabase](specialists/supabase.md)
  - [Tailwind CSS](specialists/tailwind-css.md)
  - [Testes](specialists/testing.md)
  - [TypeScript](specialists/typescript.md)
- [Como funciona o Deploy da aplicação](deploy.md), para ligar `SEMVER`, imagem, Ansible e
  Docker Swarm em um deploy verificável.
- [Servidores e comandos de deploy](deploy-operations.md), para cadastrar
  servidores, conferir conexões, sincronizar chaves públicas e usar os comandos
  curtos no Herdr.
- [Deploy no Cloudflare Workers](deploy-cloudflare.md), para publicar pelo
  `cf` com confirmação, versões, segredos e migrations do D1.
- [Senha do Vault e deploy pela IA](deploy-vault.md), para configurar a senha
  fora do Git e alternar entre execução manual e automatizada.
- [Uso avançado](advanced-usage.md), para automação e integrações.
- aplicação em projetos [Laravel](laravel.md) ou [Next.js](nextjs.md), e as
  páginas curtas de cada stack: [Rails](stacks/rails.md),
  [Next.js, TanStack Start e React Router](stacks/nextjs.md),
  [Cloudflare Workers](stacks/cloudflare-workers.md), [Go](stacks/go.md),
  [Termfy Go](stacks/termfy.md),
  [Rust](stacks/rust.md), [Bun](stacks/bun.md) e
  [FastAPI ou Django](stacks/python.md).
- [Gerenciador de skills](skills-manager.md), para instalar e administrar as
  skills pelo painel, pelo CLI e pelo MCP.
- [Quadro técnico](../develop/modules.md), para conhecer os módulos do monorepo.
- [Referência rápida](reference.md), para consultar arquivos, estados, gates,
  IDs, skills, comandos, glossário e fontes externas em uma página.
- [Créditos](credits.md), para autoria e identidade do projeto.

Para contribuir ou modificar o próprio framework, continue no
[guia técnico](../develop/README.md), um percurso separado do uso em projetos
consumidores.

## Justificativa de tamanho

Esta página passa de 250 linhas porque reúne, em um só lugar, os links de todas
as páginas do guia na ordem de leitura.

## Conversa contínua entre etapas

Quando uma etapa depende de outra skill, o agente anuncia a transição, explica
o que falta e retoma o trabalho na mesma conversa. Você acompanha a mudança de
etapa sem repetir a instrução inicial nem escolher manualmente cada skill.

## A ideia central em um exemplo

Imagine uma página de boas-vindas. Você pode preservar a ideia, refiná-la no
backlog e promovê-la até chegar a:

```text
specs/<estado>/0001-pagina-boas-vindas/spec.md
```

Em seguida, o agente valida a definição, monta as tarefas, prepara testes,
implementa e registra evidências nesse mesmo arquivo. Se depois você solicitar
um botão novo, a alteração retorna à mesma `spec.md`. O agente reabre somente
os atos cujas provas perderam validade, sem criar `plan.md`, `tasks.md` ou
outra fonte normativa.

Para começar esse percurso com orientação passo a passo, siga agora
[a Metodologia](method.md).
