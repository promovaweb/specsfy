---
name: specsfy-specialist-fastapi
description: "Implementar, revisar e testar backends FastAPI em Python com schemas Pydantic v2, injeção de dependências com Depends e Annotated, concorrência async correta sem travar o event loop, SQLAlchemy 2 com Alembic, gerenciamento via uv, pytest com JUnit XML e geração de cliente TypeScript a partir do OpenAPI para SPA React. Use quando pyproject.toml depender de fastapi e a tarefa tocar routers, schemas Pydantic, dependências, sessões SQLAlchemy, migrations Alembic ou contrato OpenAPI. Para projetos Django com ORM próprio ou Inertia, use specsfy-specialist-django; para componentes React no cliente, use specsfy-specialist-react."
---

# FastAPI

Oriente a aplicação pela versão real de `fastapi`, `pydantic`, `sqlalchemy` e
`alembic` no `pyproject.toml` e no `uv.lock`, pelo modo de execução (assíncrono
com `AsyncSession` e `asyncpg`/`aiosqlite` ou síncrono em threadpool) e pelo
contrato OpenAPI consumido pela SPA React.

## Quando usar

| Situação | Abra |
| --- | --- |
| Router, schema Pydantic, `Depends`, `async def` vs `def`, SQLAlchemy 2, migration Alembic, `uv`, OpenAPI ou ASGI (`uvicorn`) | [Padrões FastAPI](references/standards.md) |
| SPA React (Vite), geração de cliente TypeScript do OpenAPI do FastAPI, autenticação por cookie ou bearer, CORS e proxy de desenvolvimento | [FastAPI com React](references/react.md) |
| `pytest`, `httpx.AsyncClient` com `ASGITransport`, `dependency_overrides`, banco isolado e relatório JUnit XML | [Testes em FastAPI](references/testing.md) |

Não use para:

- Aplicações Django com ORM próprio, admin ou Inertia (`inertia-django`). Use
  `specsfy-specialist-django`.
- Componentes, hooks e estado da SPA React em `web/`. Use
  `specsfy-specialist-react` e `specsfy-specialist-vite`.
- Modelagem profunda de tabelas, índices ou `EXPLAIN` no PostgreSQL. Combine
  com `specsfy-specialist-postgres`.
- Auditoria de autenticação, upload ou dado sensível como foco principal.
  Combine com `specsfy-specialist-application-security`.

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
2. Use o formato `Especialista: specsfy-specialist-fastapi` na spec e na
   tarefa. O especialista tem um modo só.
3. Devolva a conclusão e as dúvidas abertas no destino indicado no item 1,
   no próprio backlog, na spec ou na tarefa da fase.
4. Não mude o estado da spec nem marque gate: isso pertence a
   `specsfy-03-specify`, `specsfy-04-validate`, `specsfy-05-tasks` e
   `specsfy-06-implement`.
5. Quando a fase trabalhar o plano técnico da spec, registre routers,
   dependências (`Depends`), modelos SQLAlchemy 2, revisões Alembic e o modo
   async/sync em `Arquitetura e módulos` na seção 8, e o schema OpenAPI
   exportado para o cliente TypeScript em `### 10. Interfaces e contratos`.

## Fluxo

1. Ler `pyproject.toml`, `uv.lock` e `alembic.ini` para confirmar versões de
   Python, FastAPI, Pydantic, SQLAlchemy e driver de banco (`asyncpg`,
   `psycopg`, `aiosqlite`), consultando
   [references/standards.md](references/standards.md).
2. Definir o router do domínio em `app/routers/<dominio>.py`, os schemas
   Pydantic separados (`Create`, `Update`, `Read` com `ConfigDict(from_attributes=True)`)
   e o model SQLAlchemy 2 com `Mapped[]` e `mapped_column()`.
3. Decidir explicitamente `async def` (apenas com I/O verdadeiramente
   assíncrono: `AsyncSession`, `httpx.AsyncClient`) ou `def` (quando houver
   driver síncrono ou chamada bloqueante, para o FastAPI despachar no
   threadpool sem travar o event loop).
4. Compor autenticação, sessão de banco e escopo de tenant via
   `Annotated[..., Depends(...)]` com `yield` para abertura e fechamento
   determinísticos da sessão.
5. Escrever primeiro o teste em vermelho com `pytest` e `httpx.AsyncClient`
   (`ASGITransport`) usando banco isolado e `app.dependency_overrides`,
   seguindo [references/testing.md](references/testing.md).
6. Implementar o recurso, gerar a revisão Alembic quando houver mudança de
   schema (`uv run alembic revision --autogenerate -m "..."`) e revisar o
   arquivo gerado antes de aplicar.
7. Exportar o OpenAPI JSON e regenerar o cliente TypeScript da SPA React
   conforme [references/react.md](references/react.md), rodando `uv run pytest`
   com `--junitxml` e checagem estática (`ruff`, `mypy`/`pyright`).

## Padrões

- Gerenciar ambiente, dependências e comandos com `uv` (`pyproject.toml` +
  `uv.lock` versionado), nunca com `pip install` solto em ambiente global.
- Separar schemas Pydantic de entrada e saída dos modelos SQLAlchemy 2 e
  declarar `response_model` ou tipo de retorno explícito na rota para filtrar
  colunas internas (`password_hash`) e gerar OpenAPI fiel.
- Usar `extra="forbid"` no `ConfigDict` dos schemas de escrita quando o
  contrato exigir rejeição de campos desconhecidos.
- Nunca executar chamada bloqueante (`psycopg2`, `requests`, `time.sleep`,
  criptografia pesada) dentro de `async def`: ou usar biblioteca assíncrona
  real (`asyncpg`, `httpx.AsyncClient`) ou declarar a rota como `def` (ou
  `anyio.to_thread.run_sync`).
- Usar SQLAlchemy 2 no estilo declarativo tipado (`DeclarativeBase`,
  `Mapped[...]`, `mapped_column(...)`) e `select()` explícito com
  `selectinload`/`joinedload` em sessões assíncronas (`expire_on_commit=False`),
  porque lazy loading implícito falha em `AsyncSession` (`MissingGreenlet`).
- Versionar toda mudança de banco em revisões Alembic revisadas manualmente
  antes de subir; nunca usar `Base.metadata.create_all()` em produção.
- Usar `lifespan` (`@asynccontextmanager`) na instância `FastAPI` para criar e
  encerrar engine, pools e clientes HTTP; não usar os eventos legados
  `@app.on_event("startup")` e `@app.on_event("shutdown")`.
- Conferir autorização por objeto e tenant dentro de dependências ou serviços
  usando o usuário autenticado da sessão/token, respondendo `404` quando o
  recurso pertencer a outro tenant.
- Definir `operation_id` ou nomes estáveis de rotas e `tags` para que o
  cliente TypeScript gerado do `/openapi.json` mantenha nomes previsíveis.

## Antipadrões

- Chamar `requests.get()`, `time.sleep()` ou query síncrona do SQLAlchemy
  dentro de `async def`: congela o event loop inteiro e derruba todas as
  outras requisições concorrentes.
- Retornar o objeto ORM direto sem `response_model` ou schema de leitura:
  vaza atributos internos e dispara `MissingGreenlet` ao serializar relações
  em `AsyncSession`.
- Compartilhar a mesma `Session` ou `AsyncSession` entre tarefas concorrentes
  ou em variável global de módulo: causa erro de estado e vazamento de
  transação entre requisições.
- Confiar cegamente no `alembic revision --autogenerate` sem ler o arquivo
  gerado: renomeações de coluna viram `drop_column` + `add_column` com perda
  de dados.
- Usar `BackgroundTasks` do FastAPI para trabalho durável que não pode se
  perder num reinício do processo: tarefas duráveis pedem fila externa
  (Redis + arq/Dramatiq/Celery).
- Habilitar `CORSMiddleware` com `allow_origins=["*"]` e
  `allow_credentials=True` juntos: o navegador rejeita a resposta ou expõe a
  API indevidamente.

## Validação

- `uv run pytest --junitxml=test-results/junit.xml` passando após observar o
  teste novo falhar antes da implementação.
- Para cada endpoint novo ou alterado: teste sem autenticação (`401`), outro
  tenant (`403` ou `404`), payload inválido (`422` com campo esperado) e
  caminho feliz (`200`/`201`) conferindo o registro no banco isolado.
- Checagem estática de lint e tipos (`uv run ruff check .` e
  `uv run mypy .` ou `uv run pyright`) sem erros.
- Conferência de `uv run alembic check` (sem drift entre models e migrations)
  e regeneração do cliente TypeScript em `web/` a partir do OpenAPI sem erro
  de compilação.
- Não declarar uma rota assíncrona segura, sem N+1 ou com contrato alinhado
  sem comprovar esses testes e checagens; linguagem absoluta sem prova é
  proibida.

## Skills relacionadas

- `specsfy-specialist-react` e `specsfy-specialist-vite` para a SPA React em
  `web/` que consome o cliente TypeScript gerado do OpenAPI.
- `specsfy-specialist-typescript` para o consumo tipado do schema gerado em
  `web/src/lib/api/`.
- `specsfy-specialist-postgres` para modelagem física, índices e planos de
  execução SQL por trás do SQLAlchemy 2 e Alembic.
- `specsfy-specialist-application-security` para hardening de OAuth2/JWT,
  cookies, CORS, uploads e proteção contra vulnerabilidades de API.
- `specsfy-specialist-modeling` para definir entidades e invariantes antes de
  criar models SQLAlchemy e schemas Pydantic.
- `specsfy-specialist-testing` para estratégia de testes e jornada E2E com
  Playwright sobre a SPA React.
- `specsfy-specialist-delivery` e `specsfy-specialist-observability` para
  imagem multi-stage com `uv`, `uvicorn`/`gunicorn` e telemetria OpenTelemetry.
- `specsfy-specialist-django` para aplicações Python que adotam Django, ORM
  próprio, DRF/Ninja ou Inertia.
- `specsfy-specialist-nestjs`, `specsfy-specialist-dotnet` e
  `specsfy-specialist-spring-boot` são alternativas de servidor em TypeScript,
  .NET e Java/Kotlin.

Leia [references/standards.md](references/standards.md) para estrutura,
Pydantic, dependências, async correto, SQLAlchemy 2, Alembic, `uv` e fontes
oficiais.
Leia [references/react.md](references/react.md) para cliente TypeScript gerado
do OpenAPI, autenticação, CORS e proxy Vite.
Leia [references/testing.md](references/testing.md) para pytest, JUnit XML,
`ASGITransport` e banco isolado.
