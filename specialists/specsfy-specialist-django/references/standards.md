# Padrões Django

## Índice das referências

- [standards.md](standards.md): estrutura de apps, ORM, migrations,
  permissões, escolha entre Inertia, DRF e Django Ninja, tarefas em segundo
  plano, segurança e fontes oficiais.
- [react.md](react.md): integração com React via `inertia-django` +
  `django-vite` ou SPA React com DRF/Django Ninja, CSRF, sessão e proxy.
- [testing.md](testing.md): `pytest-django` com JUnit XML, `manage.py test`,
  banco de teste isolado e contagem de queries.

## Estrutura de projeto recomendada

```text
config/
  settings/
    base.py                 # Configuração comum, apps, middleware, banco
    dev.py                  # Overrides locais
    prod.py                 # Segurança HTTPS, WhiteNoise/CDN, logs JSON
  urls.py                   # Roteamento raiz + /healthz
  wsgi.py / asgi.py
apps/
  customers/
    models.py               # Models, managers e constraints de banco
    services.py             # Regras de negócio dentro de transaction.atomic()
    views.py                # Views Inertia ou ViewSets DRF / routers Ninja
    serializers.py          # ou schemas.py (Django Ninja)
    permissions.py          # Permissões por objeto e tenant
    tasks.py                # Tarefas em segundo plano
    migrations/
    tests/
      test_customers.py
frontend/                   # Páginas React (Inertia + django-vite) ou web/ (SPA)
manage.py
pyproject.toml
```

## Escolha da camada web: Inertia vs DRF vs Django Ninja

| Opção | Quando escolher | Atenção principal |
| --- | --- | --- |
| `inertia-django` + `django-vite` | Aplicação web full-stack com sessão Django e páginas React aprovadas no `mockup-first` | Manter CSRF no cookie/header e props idênticas ao contrato do mockup |
| Django Ninja | API JSON nova com foco em validação Pydantic e OpenAPI automático | Declarar `Schema` explícito para entrada e saída; respeitar autenticação e CSRF quando usar sessão |
| Django REST Framework (DRF) | APIs que precisam de ViewSets, paginação, filtros e `drf-spectacular` | Listar `fields` explicitamente em `ModelSerializer` (nunca `"__all__"`) e configurar `DEFAULT_PERMISSION_CLASSES` restritivo |

## ORM e migrations

- Use `models.CheckConstraint`, `models.UniqueConstraint` e `models.Index` no
  `class Meta` dos models para garantir invariantes no banco.
- Otimize toda consulta de listagem com `select_related()` (chaves
  estrangeiras) e `prefetch_related()` (relações reversas/M2M), evitando N+1.
- Prefira atualizações atômicas com `F("counter") + 1` e operações compostas
  dentro de `with transaction.atomic():`.
- Nunca edite uma migration já aplicada em ambiente compartilhado. Rode
  `manage.py makemigrations --check --dry-run` no CI para detectar mudanças de
  model sem migration versionada.

## Permissões e segurança

- Autenticação (`@login_required`, `IsAuthenticated`) não substitui
  autorização: filtre sempre o queryset pelo tenant/dono (`Customer.objects.filter(tenant_id=user.tenant_id)`)
  para retornar `404` em tentativas de acesso cruzado (IDOR).
- Em DRF, defina `DEFAULT_AUTHENTICATION_CLASSES` e
  `DEFAULT_PERMISSION_CLASSES = ["rest_framework.permissions.IsAuthenticated"]`
  no `settings.py`, liberando rotas públicas explicitamente.
- Mantenha `SecurityMiddleware`, `CsrfViewMiddleware`, `SECURE_SSL_REDIRECT`,
  `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE` e `ALLOWED_HOSTS` explícito
  em produção; confira com `manage.py check --deploy`.

## Tarefas em segundo plano

- Utilize o framework de Tasks do Django (quando disponível na versão
  instalada com backend de produção configurado) ou workers consolidados
  (Celery / Dramatiq com Redis ou Postgres).
- Enfileire sempre dentro de `transaction.on_commit(lambda: send_welcome.enqueue(customer.id))`
  para o worker nunca consultar um registro antes do `COMMIT`.
- Passe apenas IDs primitivos e torne a tarefa idempotente.

## Comandos principais

```bash
uv run python manage.py runserver                 # Desenvolvimento local
uv run python manage.py makemigrations            # Gera migration a partir dos models
uv run python manage.py makemigrations --check --dry-run
uv run python manage.py migrate                   # Aplica migrations
uv run python manage.py showmigrations            # Estado das migrations
uv run python manage.py check --deploy            # Auditoria de segurança de settings
```

## Fontes oficiais

- Documentação Django: https://docs.djangoproject.com/en/stable/
- Django ORM e QuerySets: https://docs.djangoproject.com/en/stable/topics/db/optimization/
- Django Migrations: https://docs.djangoproject.com/en/stable/topics/migrations/
- Django Transactions (`on_commit`): https://docs.djangoproject.com/en/stable/topics/db/transactions/
- Django Security e `check --deploy`: https://docs.djangoproject.com/en/stable/howto/deployment/checklist/
- Django REST Framework: https://www.django-rest-framework.org/
- Django Ninja: https://django-ninja.dev/
- inertia-django: https://github.com/inertiajs/inertia-django
- django-vite: https://github.com/MrBin99/django-vite
