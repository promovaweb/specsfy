# Design Orchestration Workflow

## Routing by Screen Kind

| `kind` | Surface | Primary Specialist | Default Specialist Order |
| --- | --- | --- | --- |
| `dashboard` | `webapp` | `specsfy-design-screens` | `specsfy-design-system` -> `specsfy-design-screens` -> `specsfy-design-components` -> `specsfy-design-motion` -> `specsfy-design-responsive` -> `specsfy-design-accessibility` -> `specsfy-design-review` |
| `table` | `webapp` | `specsfy-design-screens` | same as `dashboard` |
| `form` | `webapp` | `specsfy-design-screens` | same as `dashboard` |
| `crud` | `webapp` | `specsfy-design-screens` | same as `dashboard` |
| `detail` | `webapp` | `specsfy-design-screens` | same as `dashboard` |
| `settings` | `webapp` | `specsfy-design-screens` | same as `dashboard` |
| `auth` | `webapp` | `specsfy-design-screens` | same as `dashboard` |
| `docs-page` | `content` | `specsfy-design-content` | `specsfy-design-system` -> `specsfy-design-content` -> `specsfy-design-components` -> `specsfy-design-motion` -> `specsfy-design-responsive` -> `specsfy-design-accessibility` -> `specsfy-design-review` |
| `blog-post` | `content` | `specsfy-design-content` | same as `docs-page` |
| `blog-index` | `content` | `specsfy-design-content` | same as `docs-page` |

## Integration with Specsfy 2.0 Acts

- **Act I (Define):** Spec defines entities, `BR-NNN` rules, permissions,
  navigation, and initial screen intent.
- **Act II (Mockup):** `specsfy-design` builds the interactive React + Tailwind 4
  mockup using fake data generated from the logical data model, simulated rules,
  a role switcher, and the project `theme.css`. Tasks tagged `[DESIGN]` track UI
  work inside the spec.
- **Act III (Plan) & Act IV (Deliver):** Approved mockup screens and components
  are wired to the real server of the declared stack (Inertia props in Laravel,
  Rails or Django; loaders, Server Components or JSON endpoints elsewhere) without
  altering approved visual contracts unless reopened via `specsfy-update-spec`.

## CLI & MCP Command Mapping

| Action | CLI Command | MCP Tool |
| --- | --- | --- |
| Project status | `specsfy status --json` | `project_status` |
| Read guide | read the root `VIEWSPEC.md` | none |
| Validate viewspecs | check against `specsfy-design-viewspec/references/viewspec-contract.md` | none |
| Show theme | `specsfy theme show --json` | `theme_show` |
| Check contrast & roles | `specsfy theme check --json` | `theme_check` |
| Choose screen patterns | read `specsfy-design-screens/references/screen-patterns.md` | none |
| Add components | `npx shadcn@latest add <item>` | none |
| Capture screenshots | `node .agents/skills/specsfy-design-review/scripts/capture.mjs <url> --viewport mobile,desktop` | none |
