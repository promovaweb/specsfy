---
name: specsfy-specialist-django
description: "Implementar, revisar e testar aplicações Django em Python com ORM, migrations versionadas, permissões por objeto e tenant, tarefas em segundo plano, entrega de React via Inertia (inertia-django + django-vite) ou API REST (Django REST Framework ou Django Ninja + SPA React) e testes com pytest-django ou manage.py test. Use quando existir manage.py ou pyproject.toml depender de django e a tarefa tocar apps, models, migrations, views, serializers, permissões, tarefas assíncronas ou integração React. Para APIs assíncronas puras com Pydantic e SQLAlchemy, use specsfy-specialist-fastapi; para componentes React no cliente, use specsfy-specialist-react."
---

# Django

Oriente a aplicação pela versão real de `django` no `pyproject.toml` (e
`uv.lock` ou `requirements*.txt`), pela arquitetura de entrega de tela
adotada no projeto (Inertia com `inertia-django` + `django-vite`, ou API com
DRF/Django Ninja + SPA React) e pelo runner de testes (`pytest-django` ou
`manage.py test`).

## Quando usar

| Situação | Abra |
| --- | --- |
| App Django, model, ORM, migration, view, serializer DRF, router Django Ninja, permissão ou tarefa em segundo plano | [Padrões Django](references/standards.md) |
| Entrega de React com `inertia-django` + `django-vite` ou SPA React consumindo DRF/Django Ninja, CSRF, sessão e proxy Vite | [Django com React](references/react.md) |
| Testes com `pytest-django` (JUnit XML) ou `manage.py test`, banco de teste isolado e ciclo vermelho/verde | [Testes em Django](references/testing.md) |

Não use para:

- APIs Python construídas sobre FastAPI com SQLAlchemy e Pydantic puro. Use
  `specsfy-specialist-fastapi`.
- Componentes, hooks e estado das páginas React. Use
  `specsfy-specialist-react` e, quando houver Inertia, combine com
  `specsfy-specialist-inertia`.
- Modelagem física avançada, índices ou `EXPLAIN` no PostgreSQL. Combine com
  `specsfy-specialist-postgres`.
- Auditoria profunda de autenticação, CSRF, uploads ou dado sensível. Combine
  com `specsfy-specialist-application-security`.

## No Specsfy

1. **Fonte de entrada por fase**
   - Em `specsfy-02-backlog`, leia o item em `specs/backlog/` e registre ali
     as decisões e sinais do especialista, além das dúvidas abertas.
   - Em `specsfy-03-specify` e `specsfy-04-validate`, use a
     spec aberta e devolva a conclusão à seção trabalhada pela fase.
   - Em `specsfy-05-tasks`, ajude a sugerir e sincronizar especialistas e modos
     entre o cabeçalho, a seção 8 e as tarefas. Só essa fase escreve a seção 14.
   - Em `specsfy-06-implement`, limite-se à tarefa indicada e ao passo carregado.

   Nas fases com spec, leia a spec aberta indicada pela skill chamadora ou
   localizada por `specsfy status`. Consulte a linha `| Especialistas |`,
   a subseção `#### Especialistas` em `### 8. Plano técnico` e a seção
   pertinente à fase. Leia também `.specsfy/STACK.md` e `.specsfy/RULES.md` e,
   quando a tarefa tocar persistência ou telas, `.specsfy/DATABASE.md` e
   `INTERFACE.md`.
2. Use o formato `Especialista: specsfy-specialist-django` na spec e na
   tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre apps Django,
   models, migrations, modo de entrega React (Inertia com `inertia-django` ou
   DRF/Ninja + SPA), permissões e worker de tarefas em `Arquitetura e módulos`
   na seção 8, e o contrato de props ou OpenAPI em
   `### 10. Interfaces e contratos`.

## Fluxo

1. Ler `pyproject.toml`, `manage.py` e `settings.py` para confirmar a versão
   de Django, a camada web (`inertia-django` + `django-vite`, DRF ou Django
   Ninja), o banco de dados e o runner de testes (`pytest-django` ou
   `manage.py test`), consultando
   [references/standards.md](references/standards.md).
2. Definir ou ajustar o app de domínio (`apps/<dominio>/`), separando models,
   serviços de negócio (`services.py`), serializers/schemas e views finas.
3. Definir a fronteira com React conforme [references/react.md](references/react.md):
   views `inertia.render` com props alinhadas ao mockup quando usar
   `inertia-django`, ou endpoints DRF/Ninja com OpenAPI tipado quando usar
   SPA React.
4. Garantir autenticação, proteção CSRF e autorização por objeto e tenant
   diretamente no queryset (`filter(tenant_id=request.user.tenant_id)`) e nas
   permissões da view.
5. Escrever primeiro o teste em vermelho com `pytest-django` (ou
   `manage.py test`) em banco de teste isolado, seguindo
   [references/testing.md](references/testing.md).
6. Implementar models, gerar e revisar migrations (`makemigrations --check` /
   `migrate`), implementar views e despachar tarefas em segundo plano dentro
   de `transaction.on_commit(...)`.
7. Rodar a suíte com saída JUnit XML, `manage.py check --deploy` (em modo de
   verificação de segurança) e `makemigrations --check --dry-run` para
   garantir que não há migration pendente.

## Padrões

- Escolher **Inertia (`inertia-django` + `django-vite`)** quando o produto
  for uma aplicação web centrada em sessão e formulários que reaproveita as
  páginas React do fluxo `mockup-first` sem manter camada REST extra; escolher
  **DRF ou Django Ninja + SPA React** quando houver múltiplos clientes
  (mobile, parceiros, webhooks) ou equipe separada de frontend.
- Entre DRF e Django Ninja para novas APIs, preferir **Django Ninja** quando
  a equipe quiser schemas Pydantic e OpenAPI automático com menos código, ou
  **DRF** quando precisar do ecossistema maduro de ViewSets, filtros e
  `drf-spectacular`.
- Filtrar todo queryset de recurso multi-tenant pelo tenant do usuário
  autenticado no servidor (ou em manager/QuerySet dedicado) e responder `404`
  para registros de outro tenant.
- Carregar relações com `select_related()` (FK/OneToOne) e
  `prefetch_related()` (M2M/reverse FK) em toda listagem e conferir contagem
  de queries nos testes com `assertNumQueries` ou `django_assert_num_queries`.
- Tratar migrations já aplicadas em produção como imutáveis: corrigir com
  nova migration; em renomeação ou mudança de tipo em tabela grande, separar
  em expandir, migrar dados e contrair.
- Enfileirar tarefas em segundo plano (Django Tasks, Celery ou Dramatiq)
  somente via `transaction.on_commit(...)`, passando apenas IDs simples e
  garantindo idempotência no worker.
- Nunca colocar regra de negócio em signals (`post_save`) para efeitos
  principais do domínio: manter chamadas explícitas em funções de serviço
  dentro de `transaction.atomic()`.
- Manter `CSRF` ativo em views de sessão e Inertia (`X-XSRF-TOKEN` /
  `X-CSRFToken`), sem `@csrf_exempt` em endpoints autenticados por cookie.
- Ler configuração sensível (`SECRET_KEY`, `DATABASE_URL`, `ALLOWED_HOSTS`)
  de variáveis de ambiente com `DEBUG=False` fora do desenvolvimento local.

## Antipadrões

- Usar `fields = "__all__"` em `ModelSerializer` ou `ModelForm`: expõe
  campos administrativos (`is_staff`, `tenant_id`) para atribuição em massa.
- Iterar relações dentro de serializer ou loop de template sem
  `select_related`/`prefetch_related`, multiplicando queries (N+1).
- Disparar job assíncrono dentro de `transaction.atomic()` sem
  `transaction.on_commit()`: o worker tenta ler um registro que ainda não foi
  confirmado no banco.
- Editar migration já aplicada em staging/produção ou rodar `migrate` sem
  conferir `makemigrations --check --dry-run`.
- Colocar lógica central de negócio em signals (`pre_save`/`post_save`),
  ocultando efeitos colaterais e dificultando testes e depuração.
- Servir mídia enviada por usuários (`MEDIA_ROOT`) direto pelo Django em
  produção ou deixar `DEBUG = True` e `ALLOWED_HOSTS = ["*"]`.

## Validação

- `uv run pytest --junitxml=test-results/junit.xml` (ou
  `python manage.py test` quando o projeto não usar `pytest-django`) verde
  após observar o teste novo falhar antes da implementação.
- Para cada endpoint ou rota Inertia alterado: teste sem autenticação
  (`401` ou redirect `302` para login), outro tenant (`404` ou `403`),
  entrada inválida (`400`/`422` com erros por campo) e caminho feliz com
  verificação no banco de teste isolado.
- Conferência de queries (`django_assert_num_queries` ou `assertNumQueries`)
  em listagens com relações para comprovar ausência de N+1.
- `manage.py makemigrations --check --dry-run` e `manage.py check` passando
  sem avisos pendentes.
- Não declarar uma rota protegida, sem N+1 ou com migrations íntegras sem
  essa comprovação; afirmação sem prova é proibida.

## Skills relacionadas

- `specsfy-specialist-inertia` para o protocolo Inertia, layouts, `useForm` e
  props quando o projeto usa `inertia-django`.
- `specsfy-specialist-react` e `specsfy-specialist-vite` para páginas e
  componentes React servidos por `django-vite` ou como SPA separada.
- `specsfy-specialist-mockup-data` para o contrato de props fixado pelo
  mockup que a view `inertia-django` assume na fase `backend`.
- `specsfy-specialist-postgres` para índices, constraints e planos SQL sob o
  Django ORM.
- `specsfy-specialist-application-security` para hardening de sessão, CSRF,
  permissões, uploads e `manage.py check --deploy`.
- `specsfy-specialist-modeling` para entidades e invariantes antes de gerar
  models e migrations.
- `specsfy-specialist-testing` para estratégia geral e testes E2E com
  Playwright sobre as telas React.
- `specsfy-specialist-delivery` e `specsfy-specialist-observability` para
  container com Gunicorn/Uvicorn, workers separados e telemetria.
- `specsfy-specialist-fastapi` para APIs Python baseadas em FastAPI e
  SQLAlchemy 2.
- `specsfy-specialist-nestjs`, `specsfy-specialist-dotnet` e
  `specsfy-specialist-spring-boot` são alternativas de servidor em TypeScript,
  .NET e Java/Kotlin.

Leia [references/standards.md](references/standards.md) para ORM, migrations,
permissões, DRF vs Ninja, tarefas em segundo plano e fontes oficiais.
Leia [references/react.md](references/react.md) para Inertia (`inertia-django`
+ `django-vite`) vs SPA React com DRF/Ninja.
Leia [references/testing.md](references/testing.md) para `pytest-django`,
JUnit XML, `manage.py test` e banco isolado.
