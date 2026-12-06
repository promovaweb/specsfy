/**
 * Files of the mockup kit and of the Storybook setup, embedded as text
 * (specs 0033 and 0034).
 *
 * `RUNTIME_FILES` go to `.specsfy/run/mockup/` and are rewritten on every
 * `mockup init` (the Vite configuration, the Inertia protocol middleware,
 * the origin plugin, the floating bar and the frames). `PROJECT_FILES` are
 * written only when missing: the Inertia entry, the CSS, a first page and
 * the `mockup/` folder. `STORYBOOK_FILES` are written by `storybook init`
 * when missing.
 */
import protocol from "./runtime/protocol.ts.tpl" with { type: "text" };
import plugin from "./runtime/plugin.ts.tpl" with { type: "text" };
import sourcePlugin from "./runtime/source-plugin.ts.tpl" with { type: "text" };
import viewports from "./runtime/viewports.ts.tpl" with { type: "text" };
import bar from "./runtime/bar.ts.tpl" with { type: "text" };
import entry from "./runtime/entry.tsx.tpl" with { type: "text" };
import viteConfig from "./runtime/vite.config.ts.tpl" with { type: "text" };
import tsconfig from "./runtime/tsconfig.json.tpl" with { type: "text" };
import appEntry from "./project/app.tsx.tpl" with { type: "text" };
import appCss from "./project/app.css.tpl" with { type: "text" };
import welcomePage from "./project/welcome.tsx.tpl" with { type: "text" };
import routes from "./project/routes.json.tpl" with { type: "text" };
import shared from "./project/shared.ts.tpl" with { type: "text" };
import welcomeData from "./project/welcome-data.ts.tpl" with { type: "text" };
import storybookMain from "./storybook/main.ts.tpl" with { type: "text" };
import storybookPreview from "./storybook/preview.tsx.tpl" with { type: "text" };

/** Folder of the generated mockup server, relative to the project root. */
export const MOCKUP_RUNTIME_DIR = ".specsfy/run/mockup";

/** Files of `.specsfy/run/mockup/`, by name. */
export const RUNTIME_FILES: Readonly<Record<string, string>> = {
  "protocol.ts": protocol,
  "plugin.ts": plugin,
  "source-plugin.ts": sourcePlugin,
  "viewports.ts": viewports,
  "bar.ts": bar,
  "entry.tsx": entry,
  "vite.config.ts": viteConfig,
  "tsconfig.json": tsconfig,
};

/** Project files created only when missing, by path relative to the root. */
export const PROJECT_FILES: Readonly<Record<string, string>> = {
  "mockup/routes.json": routes,
  "mockup/shared.ts": shared,
  "mockup/data/welcome.ts": welcomeData,
  "resources/js/pages/welcome.tsx": welcomePage,
  "resources/css/app.css": appCss,
};

/** Inertia entry, created only when the project has no `resources/js/app.tsx` or `app.jsx`. */
export const APP_ENTRY = { path: "resources/js/app.tsx", content: appEntry } as const;

/** Storybook configuration files, created only when missing. */
export const STORYBOOK_FILES: Readonly<Record<string, string>> = {
  ".storybook/main.ts": storybookMain,
  ".storybook/preview.tsx": storybookPreview,
};
