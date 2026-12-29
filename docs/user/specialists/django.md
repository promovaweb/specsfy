# Django

O especialista Django orienta aplicações Python com ORM, migrations
versionadas, permissões por objeto e tenant, tarefas em segundo plano,
integração com React via Inertia (`inertia-django` + `django-vite`) ou API
(DRF ou Django Ninja + SPA React) e testes com `pytest-django` ou
`manage.py test`.

## Quando usar

- O projeto possui `manage.py` ou depende de `django` no `pyproject.toml`.
- A tarefa cria ou altera apps, models, migrations, views Inertia, endpoints
  DRF/Django Ninja, permissões ou tarefas em segundo plano.
- Você precisa eliminar N+1 no ORM, garantir `transaction.on_commit()` para
  filas ou configurar `pytest-django` com JUnit XML.

APIs assíncronas com Pydantic e SQLAlchemy ficam com [FastAPI](fastapi.md).
Componentes React ficam com [React](react.md), [Vite](vite.md) e, quando
houver Inertia, [Inertia](inertia.md).

## Como ele trabalha

1. Confirma a versão de Django, o modo de entrega React (`inertia-django` +
   `django-vite` ou DRF/Ninja + SPA), o banco e o runner de testes no
   `pyproject.toml` e `settings.py`.
2. Organiza o app de domínio separando models, serviços (`services.py`),
   serializers/schemas e views finas.
3. Aplica autenticação, CSRF e filtro de tenant direto no queryset para
   responder `404` entre tenants.
4. Escreve primeiro o teste em vermelho com `pytest-django` (ou
   `manage.py test`) em banco de teste isolado, conferindo também a contagem
   de queries.
5. Gera e revisa migrations (`makemigrations`), implementa o recurso e
   despacha tarefas assíncronas dentro de `transaction.on_commit(...)`.
6. Roda a suíte com relatório JUnit XML, `makemigrations --check --dry-run` e
   `manage.py check`.

## Padrões aplicados

- `inertia-django` + `django-vite` para aplicações web full-stack com React;
  DRF ou Django Ninja + SPA React quando houver múltiplos clientes.
- `select_related()` e `prefetch_related()` em toda listagem com relações.
- `fields` explícito em serializers e forms (nunca `"__all__"`).
- Migrations já aplicadas tratadas como imutáveis.
- Tarefas em segundo plano enfileiradas só em `transaction.on_commit(...)`,
  carregando apenas IDs.
- Regras de negócio em `services.py` dentro de `transaction.atomic()`, sem
  esconder efeitos principais em signals.

## Erros que ele evita

- `fields = "__all__"` expondo campos internos para atribuição em massa.
- Queries N+1 em serializers ou loops sem `select_related`/`prefetch_related`.
- Enfileirar job antes do `COMMIT` da transação do banco.
- Editar migration já aplicada ou esquecer de gerar migration pendente.
- Desligar CSRF (`@csrf_exempt`) em rotas autenticadas por sessão.
- Deixar `DEBUG = True` ou `ALLOWED_HOSTS = ["*"]` em produção.

## Como conferir o resultado

- `uv run pytest --junitxml=test-results/junit.xml` (ou `manage.py test`)
  passa após observar o teste em vermelho.
- Rotas testadas para 401/302 sem sessão, 404 entre tenants, erro de
  validação e caminho feliz com `django_assert_num_queries`.
- `manage.py makemigrations --check --dry-run` e `manage.py check` passam sem
  pendências.

## Como instalar

```bash
npx skills add https://github.com/promovaweb/specsfy \
  --skill specsfy-specialist-django --agent claude-code --agent codex --agent antigravity-cli --agent opencode --copy --full-depth
```

## Especialistas relacionados

- [Inertia](inertia.md) cuida do protocolo, layouts e `useForm` quando o
  projeto usa `inertia-django`.
- [React](react.md) e [Vite](vite.md) cuidam das páginas e componentes React.
- [Mockup Data](mockup-data.md) fixa o contrato de props que a view
  `inertia-django` assume na fase `backend`.
- [PostgreSQL](postgres.md) cuida de índices, constraints e planos SQL.
- [Segurança de Aplicações](application-security.md) revisa sessão, CSRF,
  permissões e uploads.
- [Modelagem](modeling.md) define entidades e invariantes antes dos models.
- [Testes](testing.md) cobre jornada E2E com Playwright.
- [Entrega](delivery.md) e [Observabilidade](observability.md) cobrem
  Gunicorn/Uvicorn, workers e telemetria.
- [FastAPI](fastapi.md) atende APIs Python com Pydantic e SQLAlchemy 2.

## Referência técnica

As instruções completas ficam em
[SKILL.md](../../../specialists/specsfy-specialist-django/SKILL.md),
[standards.md](../../../specialists/specsfy-specialist-django/references/standards.md),
[react.md](../../../specialists/specsfy-specialist-django/references/react.md) e
[testing.md](../../../specialists/specsfy-specialist-django/references/testing.md).
