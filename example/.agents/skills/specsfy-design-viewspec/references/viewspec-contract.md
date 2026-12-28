# Viewspec Contract Reference

## Root Guide (`VIEWSPEC.md`)

Required frontmatter: `schemaVersion: "1.0.0"`, `scope: project`, `name`,
`description`, `surfaces` (`webapp`, `content`), `frameworks` (`react`,
`react-vite`), `tokensFile`, `themes` (`light`, `dark`), `createdAt`,
`updatedAt`.

Required 14 sections in order:
1. Overview (`v`)
2. Colors (`c`)
3. Typography (`y`)
4. Layout (`l`)
5. Surfaces & Depth (`f`)
6. Shapes (`s`)
7. Motion (`m`)
8. Voice & Content (`w`)
9. Components (`k`)
10. Screen Patterns (`t`)
11. Responsive (`r`)
12. Accessibility (`a`)
13. Do & Don't (`d`)
14. Learnings

Rule format: `- <Verifiable rule and reason>. `@person|@agent|@review` {#<prefix><3-digits>}`
Learning format: `- YYYY-MM-DD `@person|@agent|@review` <observation> -> {#<id>|proposal|discarded: <reason>}`

## Screen Viewspec (`viewspec/<id>-<slug>/VIEWSPEC.md`)

Required frontmatter: `schemaVersion: "1.0.0"`, `scope: view`, `id` (`^[0-9]{4}$`),
`slug` (kebab-case), `title`, `summary`, `status` (`draft`, `in_progress`,
`blocked`, `done`, `archived`), `kind`, `surface` (`webapp`, `content`),
`framework` (`react`, `react-vite`), `route`, `createdAt`, `updatedAt`,
`skills` (ordered list of `specsfy-design-*`), `components`, `relatedFiles`.
Optional: `priority`, `dependsOn`, `trackedBy` (`system: specsfy`, `id`, `path`),
`captures`, `guideRules`, `deviations`, `blockedReason`, `archivedReason`.

Required 9 sections in order:
1. Objective
2. Content
3. Structure
4. States
5. Responsive
6. Motion
7. Accessibility
8. Checklist (`- [ ] Task description \`#specsfy-design-<specialist>\` {#a1b2}`)
9. Notes

## Validation

Check by reading the file; every line must hold:

- the frontmatter has every required field and `trackedBy` names an existing spec;
- `id` is unique among `viewspec/*/VIEWSPEC.md` and matches the folder prefix;
- the nine sections are present, in order, and none is empty;
- each checklist item names its specialist and has a unique `{#id}`;
- each `guideRules` id exists in the root `VIEWSPEC.md`;
- `status: done` has every item checked and `captures` filled in.
