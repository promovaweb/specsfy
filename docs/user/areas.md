# Áreas do painel

O painel web do Specsfy 2.0 (`specsfy serve`) organiza todo o trabalho do projeto em **12 áreas** exibidas em abas no topo da tela. Cada área tem seu próprio menu lateral e funciona como a interface visual das skills e dos arquivos salvos dentro do repositório do projeto (`.specsfy/`).

Você navega clicando e escolhendo, sem precisar decorar comandos ou editar arquivos JSON manualmente.

## As 12 áreas

| Área | Para que serve | Telas e recursos principais |
| --- | --- | --- |
| **Projeto** | Acompanhar o andamento geral e conversar com a equipe | Visão geral, milestone e fase atual, specs, inbox, backlog, versões, linha do tempo, folha de ponto, chat por canais e participantes |
| **Tarefas** | Organizar o trabalho do dia a dia fora das specs | Quadro Kanban, lista com filtros, calendário por prazo, minhas tarefas, conversão em spec e entrega para um agente |
| **Código** | Ler, editar arquivos e operar o Git no próprio painel | Editor de código no estilo Sublime Text e fluxo completo de Git (em construção; veja [Código](./code.md)) |
| **MVP** | Planejar o negócio e o escopo antes de construir | Jornada, entrevista em cartões, produto, números, identidade em palavras, validação e linha do tempo até o lançamento da M01 |
| **Marca** | Definir a identidade verbal e visual do produto | Propósito e estratégia, naming e slogan, voz e tom, editor vetorial de logo, paleta, tipografia e manual em PDF |
| **Interface** | Desenhar, ajustar e validar as telas antes do servidor | Mockup, Tema (escala OKLCH e Tailwind 4), Design sobre o mockup, navegação, e-mails, Storybook, compartilhamento por túnel e regressão visual |
| **Sistema** | Consolidar a arquitetura técnica e testar a aplicação | Database, catálogo de API e `openapi.json`, testador visual de API, filas, integrações e webhooks, acesso e permissões, variáveis de ambiente |
| **Testes** | Executar e acompanhar todas as verificações automáticas | Suítes de servidor, componentes, stories, Playwright, contrato de API e gates, sempre em uma aba do Herdr com botão para corrigir com agente |
| **Docs** | Manter a documentação e gerar publicações em PDF | Documentação técnica derivada das specs e do código, guia do usuário final e geração de ebook em PDF |
| **Deploy** | Gerenciar o caminho da aplicação até o Docker Swarm | Visão geral, Dockerfile com explicação linha a linha, camadas de imagem, builds com log ao vivo, variáveis, secrets e Ansible Vault, stack, topologia de nós, Ansible e agentes `deploy` e `docker` |
| **Agentes** | Configurar, conversar e controlar a autonomia dos agentes | Kit padrão de 12 agentes, editor visual de perfil, chat, memória, rotinas proativas, achados e propostas pendentes |
| **Operação** | Acompanhar execução, bugs e rotina operacional | Servidores e deploy, bug reports, agendamentos e arquivos operacionais do projeto |

## Como as áreas se conectam no fluxo

Em um projeto novo, você costuma percorrer as áreas nesta sequência:

```text
MVP -> Marca -> Projeto (specs) -> Interface (mockup e tema) -> Sistema e Testes -> Docs -> Deploy e Operação
```

As áreas **Tarefas**, **Código** e **Agentes** acompanham todas as etapas. Você pode alternar entre qualquer aba a qualquer momento; o breadcrumb no topo mostra sempre o projeto, a área, o módulo e a tela aberta.

Quando um projeto já existe, você pode começar por **Projeto**, **Sistema** ou **MVP** a partir do código atual, sem obrigação de preencher todas as áreas desde o primeiro dia.

## Caixa de atenção

No canto superior do painel, o ícone de sino abre a **Caixa de atenção**. Ela reúne em uma única lista tudo o que precisa de resposta, revisão ou decisão da equipe:

- entradas novas na **Inbox**;
- **comentários** abertos em specs, tarefas, telas ou documentos;
- **bugs** abertos;
- **sugestões** registradas durante a revisão do mockup;
- **achados** de revisão técnica ou de segurança;
- **propostas** de mudança criadas pelos agentes aguardando aprovação;
- **perguntas** abertas pelos agentes pelo protocolo de perguntas.

Dentro da caixa, você pode filtrar por categoria e clicar em qualquer item para ir direto à tela correspondente. O contador no topo atualiza automaticamente conforme itens são resolvidos.

## Próximos passos

Consulte os guias detalhados de cada área:

- [Painel web](./panel.md), para abrir o servidor local e entender o uso básico;
- [Colaboração, usuários e chat](./collaboration.md), para equipe, login, comentários e anexos;
- [Tarefas do projeto](./tasks.md), para quadro, calendário e entrega para agentes;
- [Código](./code.md), para editor e Git no painel;
- [MVP](./mvp.md), [Marca](./brand.md) e [Tema](./theme.md), para planejamento e visual;
- [Agentes do Specsfy 2.0](./agents.md), para o kit de 12 agentes e propostas;
- [Motor de PDF](./pdf.md), para manual de marca e ebook;
- [Idiomas](./languages.md), para alternar entre português e inglês no painel e no projeto.
