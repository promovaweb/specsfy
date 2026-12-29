# FastAPI

O especialista FastAPI orienta backends Python com schemas Pydantic v2,
injeção de dependências via `Depends` e `Annotated`, concorrência `async`
correta, SQLAlchemy 2 com migrations Alembic, gerenciamento via `uv`, testes
com `pytest` (JUnit XML) e geração de cliente TypeScript a partir do OpenAPI
para SPA React.

## Quando usar

- O projeto depende de `fastapi` no `pyproject.toml`.
- A tarefa cria ou altera routers, schemas Pydantic, dependências `Depends`,
  models SQLAlchemy 2, revisões Alembic, `lifespan` ou o contrato OpenAPI
  consumido pelo frontend React.
- Você precisa investigar bloqueio de event loop (`async def` vs `def`),
  `MissingGreenlet` no SQLAlchemy assíncrono ou configurar `pytest` com banco
  isolado.

Projetos Django ficam com [Django](django.md). Componentes React ficam com
[React](react.md) e [Vite](vite.md). Modelagem física e índices SQL ficam com
[PostgreSQL](postgres.md).

## Como ele trabalha

1. Confirma versões de Python, FastAPI, Pydantic, SQLAlchemy e driver de banco
   em `pyproject.toml`, `uv.lock` e `alembic.ini`.
2. Desenha router, schemas Pydantic separados (`Create`, `Update`, `Read`) e
   models SQLAlchemy 2 (`Mapped`, `mapped_column`).
3. Define `async def` apenas com I/O assíncrono real ou `def` quando houver
   driver síncrono, evitando travar o event loop.
4. Compõe sessão de banco, autenticação e escopo de tenant via
   `Annotated[..., Depends(...)]` com `yield`.
5. Escreve primeiro o teste em vermelho com `pytest` e `httpx.AsyncClient`
   (`ASGITransport`) em banco isolado com `dependency_overrides`.
6. Implementa o recurso, gera e revisa a migration Alembic e exporta o
   OpenAPI para regenerar o cliente TypeScript em `web/`.
7. Roda `uv run pytest --junitxml=test-results/junit.xml`, `uv run ruff check .`,
   `uv run mypy app` e `uv run alembic check`.

## Padrões aplicados

- Ambiente e comandos padronizados em `uv` com `uv.lock` versionado.
- Schemas Pydantic de entrada e saída separados dos models SQLAlchemy 2.
- `AsyncSession` com `expire_on_commit=False` e carregamento explícito de
  relações (`selectinload`/`joinedload`).
- `lifespan` para abrir e encerrar pools de conexão em vez de `on_event`.
- Migrations versionadas e revisadas no Alembic (nunca `create_all` em
  produção).
- Cliente TypeScript da SPA gerado direto do `/openapi.json`.

## Erros que ele evita

- Chamar `requests` ou driver síncrono dentro de `async def`, congelando o
  event loop.
- Retornar objetos ORM crus sem `response_model`, vazando colunas internas ou
  disparando `MissingGreenlet`.
- Compartilhar sessão SQLAlchemy entre requisições concorrentes.
- Aplicar `alembic revision --autogenerate` sem revisar operações destrutivas.
- Usar `BackgroundTasks` para trabalho durável que exige fila externa.
- Combinar `allow_origins=["*"]` com `allow_credentials=True` no CORS.

## Como conferir o resultado

- `uv run pytest --junitxml=test-results/junit.xml` passa após ver o teste em
  vermelho.
- Endpoints testados para 401, 403/404 entre tenants, 422 e caminho feliz em
  banco isolado.
- `uv run ruff check .`, `uv run mypy app` e `uv run alembic check` passam.
- Cliente TypeScript regenerado do OpenAPI compila em `web/` sem erros.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-fastapi --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [React](react.md) e [Vite](vite.md) cuidam da SPA em `web/`.
- [TypeScript](typescript.md) cuida do consumo tipado do schema OpenAPI gerado.
- [PostgreSQL](postgres.md) cuida de índices, constraints e planos SQL.
- [Segurança de Aplicações](application-security.md) revisa autenticação,
  cookies, CORS e uploads.
- [Modelagem](modeling.md) define entidades e invariantes antes dos models.
- [Testes](testing.md) cobre jornada E2E com Playwright sobre a SPA.
- [Entrega](delivery.md) e [Observabilidade](observability.md) cobrem
  container `uv`, `uvicorn` e telemetria.
- [Django](django.md) atende projetos Python que usam Django.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-fastapi/SKILL.md),
[standards.md](../../../specialists/specsfy-specialist-fastapi/references/standards.md),
[react.md](../../../specialists/specsfy-specialist-fastapi/references/react.md) e
[testing.md](../../../specialists/specsfy-specialist-fastapi/references/testing.md).
