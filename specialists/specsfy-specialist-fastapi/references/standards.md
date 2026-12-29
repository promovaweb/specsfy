# Padrões FastAPI

## Índice das referências

- [standards.md](standards.md): estrutura do projeto, Pydantic v2,
  dependências (`Depends`), concorrência `async`/`def`, SQLAlchemy 2, Alembic,
  `uv`, segurança e fontes oficiais.
- [react.md](react.md): SPA React (Vite), geração de cliente TypeScript a
  partir do OpenAPI do FastAPI, sessão, CORS e proxy de desenvolvimento.
- [testing.md](testing.md): pytest com JUnit XML, `httpx.AsyncClient` com
  `ASGITransport`, `dependency_overrides` e banco isolado.

## Estrutura de projeto recomendada

```text
app/
  main.py                  # FastAPI(lifespan=...), middlewares e routers
  core/
    config.py              # pydantic-settings (BaseSettings)
    database.py            # AsyncEngine, async_sessionmaker, get_db
    security.py            # Autenticação, hashing e verificação de sessão/token
  models/
    base.py                # DeclarativeBase e mixins comuns
    customer.py            # Models SQLAlchemy 2 (Mapped, mapped_column)
  schemas/
    customer.py            # Schemas Pydantic (Create, Update, Read)
  routers/
    customers.py           # APIRouter por recurso
  services/
    customers.py           # Regras de domínio e queries SQLAlchemy
alembic/
  env.py
  versions/                # Migrations revisadas
tests/
  conftest.py              # Fixtures de banco isolado e AsyncClient
  test_customers.py
pyproject.toml
uv.lock
web/                       # SPA React com Vite (opcional no mesmo repositório)
```

## Pydantic v2 e validação

- Use `pydantic-settings` (`BaseSettings`) para carregar e validar variáveis
  de ambiente no boot, evitando `os.getenv` solto nos módulos.
- Separe schemas por intenção: `CustomerCreate`, `CustomerUpdate` e
  `CustomerRead(model_config = ConfigDict(from_attributes=True))`.
- Use `Field(min_length=..., max_length=...)`, `EmailStr` e
  `@field_validator` para regras de formato; regras que consultam banco
  ficam no serviço ou em dependência.
- Em rotas de escrita, `ConfigDict(extra="forbid")` impede campos inesperados
  silenciosamente ignorados.

## Injeção de dependências (`Depends` e `Annotated`)

- Declare aliases reutilizáveis com `Annotated`:

```python
DbSession = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[AuthUser, Depends(get_current_user)]
```

- Use dependências geradoras (`yield`) para abrir e fechar a sessão do banco
  por requisição, garantindo `rollback` em caso de exceção.
- Aproveite o cache por requisição de `Depends` (padrão `use_cache=True`)
  para não consultar o usuário autenticado duas vezes na mesma chamada.

## `async def` vs `def` (concorrência correta)

| Tipo de rota | Como o FastAPI executa | Quando usar |
| --- | --- | --- |
| `async def` | Direto no event loop principal | Apenas quando toda chamada de I/O é assíncrona (`AsyncSession`, `asyncpg`, `httpx.AsyncClient`, `redis.asyncio`) |
| `def` | Em threadpool gerenciado pelo AnyIO | Quando a rota usa driver síncrono (`psycopg` sync, SDK bloqueante) ou I/O de disco síncrono |

- Nunca misture chamada bloqueante dentro de `async def`: o event loop para
  de atender outras requisições até o retorno.
- Tarefas em CPU pesadas ou trabalho que precisa sobreviver a reinícios do
  processo devem ir para fila dedicada (Redis + `arq`, `Dramatiq` ou `Celery`),
  não para `BackgroundTasks`.

## SQLAlchemy 2 e Alembic

- Use `create_async_engine(..., pool_pre_ping=True)` e
  `async_sessionmaker(engine, expire_on_commit=False)`.
- Modele colunas com `Mapped[str] = mapped_column(String(120), nullable=False)`
  e relações carregadas explicitamente com `selectinload()` ou `joinedload()`
  nas queries `select(...)`.
- Configure `alembic/env.py` apontando para `Base.metadata` e gere revisões
  com `uv run alembic revision --autogenerate -m "create_customers"`. Revise o
  arquivo gerado antes de aplicar, especialmente em renomeações ou índices.
- Aplique migrations com `uv run alembic upgrade head` e confira drift com
  `uv run alembic check`.

## Gerenciamento com `uv`

- Mantenha `pyproject.toml` com grupos `[dependency-groups]` (`dev` com
  `pytest`, `httpx`, `ruff`, `mypy`) e versione `uv.lock`.
- Execute todos os comandos no ambiente isolado do projeto com `uv run ...`
  e sincronize dependências em CI/Docker com `uv sync --frozen`.

## Segurança e desempenho

- Exponha `/healthz` sem tocar recursos pesados (liveness) e separe readiness
  quando precisar checar o banco.
- Restrinja `CORSMiddleware` a uma lista explícita de origens e métodos; não
  combine `allow_origins=["*"]` com `allow_credentials=True`.
- Em produção, rode `uvicorn` (ou `fastapi run` / `gunicorn -k uvicorn.workers.UvicornWorker`)
  com número de workers adequado à CPU e configure `lifespan` para encerrar o
  pool de conexões com `await engine.dispose()`.

## Comandos principais

```bash
uv sync --frozen                                  # Instala dependências exatas do lockfile
uv run fastapi dev app/main.py                    # Servidor de desenvolvimento com reload
uv run uvicorn app.main:app --host 0.0.0.0        # Servidor ASGI de produção
uv run alembic upgrade head                       # Aplica migrations Alembic
uv run alembic current                            # Mostra revisão aplicada no banco
uv run alembic check                              # Confere drift entre models e migrations
uv run ruff check .                               # Lint rápido
uv run mypy app                                   # Checagem estática de tipos
```

## Fontes oficiais

- Documentação FastAPI: https://fastapi.tiangolo.com/
- Dependências e `yield`: https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/
- Concorrência `async` / `def`: https://fastapi.tiangolo.com/async/
- Lifespan events: https://fastapi.tiangolo.com/advanced/events/
- Pydantic v2: https://docs.pydantic.dev/latest/
- SQLAlchemy 2.0 Asyncio: https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html
- Alembic: https://alembic.sqlalchemy.org/en/latest/
- Documentação `uv`: https://docs.astral.sh/uv/
