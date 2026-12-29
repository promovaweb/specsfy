# Specsfy 2.0 Technology Baseline

Origin: adapted from MVPfy `mvpfy-technology/references/technology-baseline.md`
(2026-12-10) and aligned with the stack-agnostic decision of 2026-12-29.

## Stack Matrix

Specsfy has no default stack. Pick the row that matches the product and the
team, and justify the recommendation in one sentence.

| Product profile | Backend ids | Frontend | When to prefer |
| --- | --- | --- | --- |
| Complete business system (auth, mail, queues, admin) | `rails`, `laravel-php`, `laravel-go`, `laravel-rust` | `inertia-react` | conventions cover most of v1.0; fast CRUD with server-side validation |
| Public product with SEO and SSR | `nextjs`, `tanstack-start`, `react-router` | same id as the backend | server rendering, metadata and routes in one React codebase |
| Light, global product with low fixed cost | `cloudflare-workers` | `react` | React + Hono on Workers, with D1, KV, R2 and Queues when needed |
| High load or strict latency | `go`, `rust` | `react` | single binary, low memory, predictable latency |
| Data, analytics or AI at the core | `fastapi`, `django` | `react` (or `inertia-react` with Django) | Python ecosystem for data and models |
| Team already fluent in the stack | `nestjs`, `dotnet`, `spring-boot`, `bun` | `react` | reuse the team's knowledge and tooling |

Any other slug is valid in `stack.backend`; the specialists of the catalog
cover the ids above. Framework that runs on Workers (Next.js, TanStack Start,
React Router) keeps its own id as backend; Workers becomes the deploy target.

## Interface Standard

- **Library:** React in every stack. Inertia when the backend renders pages
  (Laravel, Rails, Django); the framework's own routes in Next.js, TanStack
  Start and React Router; a Vite SPA receiving data by props otherwise.
- **Styling:** Tailwind 4 `theme.css` generated from the **Brand** and
  **Interface / Theme** areas (OKLCH 50–950 scale, contrast-checked roles,
  Google Fonts typography scale).
- **Component Libraries:** prefer free, permissively licensed React + Tailwind
  component systems with recorded origin before building custom primitives:
  - **shadcn/ui** (accessible primitives);
  - **ReUI** and **Kokonut UI** (ready-made blocks and patterns);
  - **Magic UI**, **Aceternity UI (free)**, **Origin UI** (specialized free
    components when license permits).

## Lean Infrastructure Baseline

- **Compute:** a single VPS with Docker Swarm (staging and production), or
  Cloudflare Workers for the light global profile.
- **Database:** PostgreSQL by default; D1 on Workers; SQLite only for
  single-node tools.
- **Files:** S3-compatible object storage (or R2) when user uploads exist.
- **Email & Jobs:** transactional email provider plus background queues and
  scheduled jobs only when v1.0 features require them.
- **Operations:** automated daily backups, structured logs, uptime and error
  monitoring, and secrets in `.env`, the platform secret store, or the global
  Specsfy vault (`~/.specsfy/`).
- **Avoid in v1.0:** microservices, Kubernetes, multi-region active-active, or
  multiple database engines without proven demand.

## Scaling Triggers

Document concrete thresholds that justify evolving the baseline (for example
CPU sustained above 70%, queue latency over 60 seconds, a regulatory
requirement for dedicated tenant databases, or AI spend exceeding 20% of
revenue).
