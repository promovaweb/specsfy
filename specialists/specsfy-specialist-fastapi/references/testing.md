# Testes em FastAPI

## Comando e relatório JUnit XML

Execute os testes via `uv` com `pytest` e gere relatório JUnit XML para
leitura automática pelo Specsfy e pelo CI:

```bash
uv run pytest
uv run pytest --junitxml=test-results/junit.xml
```

Configure `pytest` em `pyproject.toml`:

```toml
[tool.pytest.ini_options]
testpaths = ["tests"]
asyncio_mode = "auto"
```

## Cliente HTTP e `dependency_overrides`

- Para rotas `async def` e `AsyncSession`, use `httpx.AsyncClient` com
  `ASGITransport(app=app)` dentro de testes `async def` (`pytest-asyncio` ou
  `anyio`). Para aplicações puramente síncronas, `fastapi.testclient.TestClient`
  atende bem.
- Substitua a dependência `get_db` em `app.dependency_overrides[get_db]` na
  fixture de teste e limpe `app.dependency_overrides.clear()` no encerramento
  da fixture para não contaminar outros testes.

## Banco isolado nos testes

- Nunca aponte `pytest` para o banco de desenvolvimento. Configure uma
  `TEST_DATABASE_URL` dedicada (banco PostgreSQL de teste ou SQLite isolado
  por sessão quando a sintaxe SQL for compatível; preferir PostgreSQL real
  quando houver tipos específicos como `JSONB`, `ARRAY` ou índices parciais).
- Aplique as migrations Alembic no início da sessão de testes e envolva cada
  teste numa transação com `SAVEPOINT` (`join_transaction_mode="create_savepoint"`)
  revertida ao final do teste.

## Teste em vermelho antes do código

1. Escreva o teste de endpoint antes da implementação cobrindo:
   - chamada sem credencial (`401`);
   - acesso a registro de outro tenant (`404` ou `403`);
   - payload inválido (`422` verificando `detail` do Pydantic);
   - caminho feliz (`200`/`201`) conferindo o registro gravado na sessão de
     teste.
2. Execute `uv run pytest` e observe a falha esperada antes de criar o router ou
   serviço.
3. Implemente a menor fatia necessária até o teste passar.
4. Execute `uv run pytest --junitxml=test-results/junit.xml`, `uv run ruff check .`
   e `uv run mypy app`.

## Fontes oficiais

- FastAPI Testing: https://fastapi.tiangolo.com/tutorial/testing/
- FastAPI Async Tests: https://fastapi.tiangolo.com/advanced/async-tests/
- pytest JUnit XML: https://docs.pytest.org/en/stable/how-to/output.html#creating-junitxml-format-files
- SQLAlchemy Joining a Session into an External Transaction: https://docs.sqlalchemy.org/en/20/orm/session_transaction.html#joining-a-session-into-an-external-transaction-such-as-for-test-suites
