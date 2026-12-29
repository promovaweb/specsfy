# Specsfy com FastAPI ou Django

Esta página completa o [primeiro projeto](../getting-started.md) em Python,
com React na interface. FastAPI combina com uma SPA React que consome a API;
Django aceita a SPA ou o Inertia (`inertia-django` com `django-vite`).

## Sumário

- [Criar o projeto](#criar-o-projeto)
- [Declarar a stack](#declarar-a-stack)
- [Mockup](#mockup)
- [Banco de teste](#banco-de-teste)
- [Testar](#testar)
- [Entregar](#entregar)

## Criar o projeto

FastAPI com o `uv`:

```bash
uv init --no-package loja
cd loja
uv add fastapi --extra standard
npm create vite@latest frontend -- --template react-ts
```

Django:

```bash
django-admin startproject loja
```

## Declarar a stack

`fastapi` ou `django` no `pyproject.toml` ou num `requirements*.txt` bastam
para a detecção:

```bash
specsfy install --project .
specsfy project init --mvp skipped --backend fastapi --frontend react --project .
specsfy project show --project .
```

No Django, use `--backend django` e `--frontend react` ou `inertia-react`.

## Mockup

As páginas ficam em `frontend/src/pages/` e os componentes em
`frontend/src/components/`, ou nas pastas de `stack.paths`. Sem Inertia,
cada página recebe os dados falsos como props:

```bash
specsfy mockup init --project .
```

Quando criar ou alterar componente em `frontend/src/components/`, gere e aprove
a story (`specsfy storybook scaffold` e `specsfy storybook approve`) antes de
`specsfy mockup approve`.

## Banco de teste

- **Django** cria o próprio banco de teste, com o prefixo `test_` (no SQLite,
  em memória). O gate só recusa um `TEST` `NAME` declarado que não se prova de
  teste.
- **FastAPI** com SQLAlchemy: declare em `.env.test` um `DATABASE_URL` cujo
  banco tenha a palavra `test` separada (`loja_test`) e seja diferente do `.env`.

```bash
specsfy gate database --project .
```

`manage.py flush`, `reset_db`, `alembic downgrade` e `DROP TABLE` são sempre
recusados.

## Testar

O runner é pytest (com `pytest-django` no Django) ou `python manage.py test`.
Marque cada caso com `# SPECSFY: US-001 FR-001 AC-001`.

```bash
specsfy test --project .
```

Uma tarefa `[MIGRATION]` registra aplicação e consulta no banco de teste:
`alembic upgrade head` e `alembic current` no FastAPI, `python manage.py
migrate` e `python manage.py showmigrations` no Django.

## Entregar

Suba a API com `fastapi dev` ou o Django com `python manage.py runserver` e
confira a tela contra o mockup aprovado. Sem Inertia, o `compare` é pulado
com motivo. O deploy em Docker Swarm usa o runtime `python`.
