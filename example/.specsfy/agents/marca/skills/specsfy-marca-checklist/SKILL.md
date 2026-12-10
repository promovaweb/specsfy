---
name: specsfy-marca-checklist
description: Weekly brand completeness and consistency checklist for the marca agent in project example, checking brand foundations, SVG logo variants, theme palette alignment, and brand manual freshness. Use on cron specsfy-marca-weekly or on demand.
---

# Weekly Checklist: Marca

Project `example` (`/home/luizeof/hub/specsfy/example`). Execute all items in order and report in the project's language.

## Before Starting

1. Start the run with `findings_run` (`agent: "marca"`, `checklist: "weekly"`, `checked: 4`).
2. List open findings via `findings_list` (`agent: "marca"`, `status: "open"`) to avoid duplicates.

## Items

### 1. Brand foundation completeness

Inspect `.specsfy/brand.json` against `.specsfy/mvp.json`.
Missing purpose, audience alignment, naming/slogan, or voice guidelines becomes a `low` or `medium` finding citing the missing section.

### 2. SVG logo asset completeness

Check brand logo SVG files (primary lockup, symbol/icon, light/dark monochrome variants, clean `viewBox`, no embedded raster bitmaps).
Missing or broken variants become a `medium` finding citing the asset path.

### 3. Brand palette and typography vs Interface Theme

Compare `.specsfy/brand.json` colors and font pair against `.specsfy/interface.json` and `theme.css`.
Any divergence between approved brand colors/fonts and the active UI theme becomes a `medium` finding citing both files.

### 4. Brand manual PDF freshness

Check whether the brand manual PDF is missing or older than the latest changes to `.specsfy/brand.json` or logo SVGs.
An outdated or missing manual becomes a `low` finding.

## Finish

Log findings via `findings_add` (`agent: "marca"`, `area: "brand"`, `run: <run-id>`). Propose concrete brand updates via `proposals_create`. Update `memory/log/YYYY-MM-DD.md` and report in the project language.
