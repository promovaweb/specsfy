# Testes em Django

## Escolha do runner e relatório legível por máquina

- **Recomendado**: `pytest-django` com relatório JUnit XML:

```bash
uv run pytest
uv run pytest --junitxml=test-results/junit.xml
```

Configuração mínima em `pyproject.toml`:

```toml
[tool.pytest.ini_options]
DJANGO_SETTINGS_MODULE = "config.settings.test"
python_files = ["test_*.py", "*_test.py"]
```

- **Alternativa nativa** (quando o projeto não usa `pytest`):

```bash
uv run python manage.py test
```

Para JUnit XML com o runner nativo, adicione `xmlrunner` (`unittest-xml-reporting`)
ou migre a execução de CI para `pytest-django`.

## Banco de teste isolado

- Tanto `pytest-django` quanto `manage.py test` criam um banco de teste
  dedicado (prefixo `test_`) e rodam cada teste dentro de transação revertida
  (`TestCase` / marcador `@pytest.mark.django_db`), mantendo o banco de
  desenvolvimento intocado.
- Use `@pytest.mark.django_db(transaction=True)` ou `TransactionTestCase`
  apenas quando precisar testar comportamento real de `transaction.on_commit()`
  (ou `django_capture_on_commit_callbacks` em `TestCase` comum, que é mais
  rápido).
- Mantenha um `settings/test.py` com hasher de senha rápido (`MD5PasswordHasher`)
  apenas para testes, backend de email em memória e backend de fila síncrono
  ou fake.

## Teste em vermelho antes do código

1. Escreva o teste da rota (Inertia ou DRF/Ninja) antes da implementação:
   - acesso sem sessão (`401` em API ou `302` para login em view de sessão);
   - acesso a recurso de outro tenant (`404`);
   - payload inválido (`400`/`422` ou erro de campo no formulário Inertia);
   - caminho feliz conferindo banco e contagem de queries com
     `django_assert_num_queries` (ou `assertNumQueries`).
2. Rode `uv run pytest` e confirme a falha pelo motivo esperado.
3. Implemente model, migration, serviço e view até o teste passar.
4. Valide com `uv run pytest --junitxml=test-results/junit.xml`,
   `manage.py makemigrations --check --dry-run` e `manage.py check`.

## Fontes oficiais

- Django Testing: https://docs.djangoproject.com/en/stable/topics/testing/overview/
- Django `captureOnCommitCallbacks`: https://docs.djangoproject.com/en/stable/topics/testing/tools/#django.test.TestCase.captureOnCommitCallbacks
- pytest-django: https://pytest-django.readthedocs.io/en/latest/
- pytest JUnit XML: https://docs.pytest.org/en/stable/how-to/output.html#creating-junitxml-format-files
