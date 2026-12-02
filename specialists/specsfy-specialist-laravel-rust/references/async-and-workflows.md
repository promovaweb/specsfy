# Concorrência, filas e workflows duráveis em Laravel Rust

Use este guia sempre que a tarefa envolver execução concorrente, trabalho em
segundo plano, filas, processos multi-etapa duráveis, eventos em tempo real ou
agendamento.

## Matriz de decisão

| Necessidade | Primitiva | Durabilidade | Quando usar | Quando NÃO usar |
| --- | --- | --- | --- | --- |
| Rodar queries ou chamadas HTTP independentes na mesma requisição | `task::try_join!` | Duração da requisição | Dashboard ou agregação que espera pela chamada mais lenta | Efeitos colaterais que não devem atrasar a resposta HTTP |
| Disparar efeito leve sem bloquear a resposta (ex.: webhook best-effort, telemetria) | `task::background` | Apenas memória do processo (respeita graceful shutdown) | Follow-up rápido com contexto e tracing onde perda em crash é aceitável | Cobrança, e-mail crítico, processamento longo ou que exige retry |
| Descarregar trabalho assíncrono com retry, fila e backoff | `#[derive(Queueable)]` + `#[job(...)]` | Persistida em banco, Redis ou SQS | Envio de e-mail, mídia, webhooks críticos, integrações externas | Fluxos com múltiplas etapas interdependentes ou esperas de horas/dias |
| Orquestrar fluxo multi-etapa ou multi-dia que sobrevive a deploys e restarts | `#[workflow]` (`run.step`, `run.sleep`, tokens/webhooks) | Checkpoints persistidos em store de workflow | Onboarding multi-dia, aprovações humanas, sagas de pagamento, pipelines longos | Tarefa única simples que cabe em um `#[job]` |
| Desacoplar reação a um fato do domínio ou atualizar UI em tempo real | `#[derive(Event)]` + `#[listener]` / `broadcast` (Reverb) | Listener síncrono ou em fila; broadcast via fila + Reverb | Notificar múltiplos consumidores ou atualizar props `.live()` no Inertia | Fluxo imperativo com um único passo acoplado |
| Executar trabalho periódico recorrente | Scheduler em `src/console/mod.rs` + `schedule:run` | Disparo por cron único | Limpezas, relatórios periódicos, sincronizações agendadas | Lógica pesada inline no callback (despache um `#[job]` ou `#[workflow]`) |

## Concorrência e Tokio (`laravel::task`)

- Nunca bloqueie uma worker thread do Tokio com I/O síncrono, compressão pesada
  ou CPU-bound dentro de um handler `async`: use o mecanismo de trabalho
  bloqueante documentado na crate para isolar fora do executor assíncrono.
- Limite a concorrência ao fan-out sobre coleções grandes para não esgotar o
  pool de conexões do banco ou atingir rate limit de APIs externas.
- Aplique timeouts explícitos em chamadas HTTP externas dentro de
  `task::try_join!` e `task::background`.
- Em ticks de longa duração, marque `run_on_shutdown` apenas para flush final
  curto compatível com `SERVER_SHUTDOWN_TIMEOUT`.

## Filas (`#[job]`)

- Declare o módulo de jobs em `src/lib.rs` (`pub mod jobs;` quando testado em
  `tests/`) e em `src/jobs/mod.rs` para que os atributos sejam compilados e
  descobertos.
- Configure explicitamente política de retentativa e proteção contra erro:
  `tries`, `retry_for`, `max_errors`, `queue`, `name` e `debounce_for` quando
  houver rajadas do mesmo evento.
- Use `fail_when_missing_models` (ou passe apenas IDs mínimos e trate ausência
  explicitamente) em vez de serializar estruturas pesadas.
- Despache jobs que dependem de dados gravados na transação atual apenas após o
  commit (`after_commit`), evitando que o worker leia antes da transação ficar
  visível.
- Todo job com efeito externo (e-mail, cobrança, webhook) exige chave de
  idempotência/deduplicação para tolerar reentrega.

## Workflows duráveis (`#[workflow]`)

- **Regra de determinismo de `handle`**: a cada retomada (após `run.sleep`,
  sinal externo, deploy ou restart), o runtime reexecuta `handle` reproduzindo
  os resultados já salvos de cada `run.step(...)`.
  - Todo efeito colateral (HTTP, banco, fila, e-mail) e todo valor não
    determinístico (tempo atual, UUID aleatório, decisão externa) **deve**
    estar dentro de um `run.step(...)`.
  - Nunca altere ou reordene steps de forma incompatível enquanto houver runs
    em andamento sem seguir a estratégia de evolução/versionamento da doc.
- Use "start once" / chave de idempotência ao iniciar um workflow a partir de
  webhook ou clique de usuário para evitar runs duplicados.
- Separe falhas transitórias (retentáveis pelo step com backoff/timeout) de
  falhas permanentes (`thiserror` / erro permanente que encerra sem retentar).
- Use steps paralelos quando etapas independentes puderem avançar ao mesmo
  tempo, e use typed tokens, resume URLs, webhook URLs ou inboxes para pausar
  aguardando eventos externos sem consumir memória.

## Eventos, Reverb e Inertia `.live()`

- Anote eventos de broadcast com canal explícito (`public`, `private`,
  `presence`) e autorize canais privados/presence em `src/routes/channels.rs`.
- Ao ligar um evento a uma prop Inertia com `.live()`, aplique throttle de
  refresh quando eventos puderem disparar em rajada, evitando tempestade de
  recarregamentos no banco.
- Em desenvolvimento local com WebSockets, habilite a feature `reverb` em
  `Cargo.toml` e rode `laravel reverb:start` ao lado de `laravel dev`.

## Fontes oficiais

- [Concurrency and Tasks](https://laravel.com/rust/docs/tasks)
- [Queues](https://laravel.com/rust/docs/queues)
- [Workflows](https://laravel.com/rust/docs/workflows)
- [Events](https://laravel.com/rust/docs/events)
- [Broadcasting](https://laravel.com/rust/docs/broadcasting) e [WebSockets](https://laravel.com/rust/docs/websockets)
- [Inertia Live Props](https://laravel.com/rust/docs/inertia#live-props)
- [Task Scheduling](https://laravel.com/rust/docs/scheduling)
