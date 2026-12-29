# Runtimes, Dockerfile e serviços

Referência da skill `specsfy-deploy` para o destino `swarm`: empacotar a
aplicação pelo runtime detectado em `deploy/deploy.json` e separar os
processos no Docker Swarm. Para Cloudflare Workers, leia
[cloudflare.md](cloudflare.md).

## Detecção de runtime

`specsfy deploy detect` identifica o runtime pelos arquivos do projeto, sem
supor stack. A versão da linguagem sai do manifest; o `Dockerfile` traz um
`ARG` com essa versão e um padrão quando o manifest não diz.

| Runtime | Arquivos que comprovam | Versão lida de | Imagem final | Porta padrão |
| --- | --- | --- | --- | --- |
| `laravel-php` | `artisan` + `laravel/framework` no `composer.json` | `composer.json` | PHP com Octane e Open Swoole | 8000 |
| `laravel-go` | `go.mod` com `go.laravel.com` | `go.mod` | binário estático | 8080 |
| `laravel-rust` | `Cargo.toml` com `laravel-rust` | `Cargo.toml` | binário `release` | 8080 |
| `rails` | `Gemfile` com `rails` | `.ruby-version` ou `Gemfile` | Ruby slim com o bundle | 3000 |
| `go` | `go.mod` | `go.mod` | binário estático | 8080 |
| `rust` | `Cargo.toml` | `rust-toolchain` ou `rust-version` | Debian slim com o binário | 8080 |
| `bun` | `package.json` com `bun.lock` ou `packageManager: bun` | `packageManager` | Bun slim | 3000 |
| `node` | `package.json` | `.nvmrc` ou `engines.node` | Node slim | 3000 |
| `python` | `pyproject.toml`, `requirements.txt` ou `manage.py` | `.python-version` ou `requires-python` | Python slim com virtualenv | 8000 |
| `dotnet` | `*.csproj` | `TargetFramework` | ASP.NET runtime | 8080 |
| `java` | `pom.xml` ou `build.gradle(.kts)` | `java.version`, `maven.compiler.release` ou toolchain | JRE Temurin | 8080 |
| `other` | nenhum dos anteriores | não se aplica | não gerada | não se aplica |

Todo `Dockerfile` gerado é multi-stage, roda com usuário sem privilégio, tem
`HEALTHCHECK` no caminho de saúde do runtime e usa `CMD` em forma exec para o
processo receber `SIGTERM` no shutdown do Swarm.

## Processos no stack

O serviço `app` sempre existe. `worker` e `scheduler` só entram quando a
stack tem esses processos:

| Runtime | `worker` | `scheduler` |
| --- | --- | --- |
| Laravel (PHP, Go, Rust) | `queue:work` | `schedule:work` ou `schedule:run` |
| Rails | `bin/jobs` com `solid_queue`, ou `bundle exec sidekiq` | linha `scheduler` ou `clock` do `Procfile` |
| Demais | linha `worker` do `Procfile` | linha `scheduler` ou `clock` do `Procfile` |

Sem processo declarado, o stack sai só com `app`. Quando a pessoa tiver fila
ou agenda fora do `Procfile`, registre o comando no `Procfile` e rode
`specsfy deploy init --force` com a confirmação dela.

## Caminho de saúde

O healthcheck usa `/up` em Laravel e Rails, `/actuator/health` em Java
(Spring Boot Actuator) e `/health` nos demais. Confirme que a rota existe no
código antes do primeiro deploy; ajuste `app.healthcheck` pelo
`specsfy deploy init` ou crie a rota na aplicação.

## Notas por stack

- **Laravel em PHP:** o contrato de runtime de `.specsfy/Spec.md` vale:
  Octane com Open Swoole (`--server=swoole`). Gere caches de configuração no
  entrypoint, nunca no build, porque os segredos chegam por `/run/secrets/`.
- **Laravel for Go e Laravel for Rust:** o runtime é o binário compilado, sem
  Octane nem Composer; o mesmo binário atende HTTP, `queue:work` e
  `schedule:run`.
- **Rails:** `bundle install` sem grupos de desenvolvimento e
  `assets:precompile` no estágio de build; `SECRET_KEY_BASE` entra como
  Docker Secret.
- **Go e Rust:** compile com cache de módulos (`--mount=type=cache`) e copie
  só o binário e os certificados para a imagem final.
- **Bun e Node:** instale pelo lockfile (`bun install --frozen-lockfile`,
  `npm ci`, `pnpm install --frozen-lockfile`) e leve só o build e as
  dependências de produção.
- **Python:** Django sobe com `gunicorn <projeto>.wsgi:application`; FastAPI
  com `uvicorn main:app`. Sem entrada reconhecida, o `CMD` gerado encerra com
  erro até a pessoa definir o comando.
- **.NET e Java:** publique no estágio SDK e rode no runtime enxuto; no Java,
  confira se o Actuator está no projeto para o healthcheck.
- **other:** o `Dockerfile` sai com aviso de atenção no topo e um `CMD` que
  encerra com erro. Defina a imagem e o comando com a pessoa antes do build.

## Conferência obrigatória com o binário

- Rode `specsfy deploy dockerfile explain` após criar ou editar o
  `Dockerfile` e corrija cada alerta de segurança ou cache.
- Rode `specsfy deploy build --tag <versao>` e, em caso de falha, inspecione
  `specsfy deploy builds log <id>` a partir da primeira linha de erro.
- Rode `specsfy deploy image layers <tag>` para garantir que compiladores,
  `.git`, `.env` e caches temporários não entraram na imagem final.
