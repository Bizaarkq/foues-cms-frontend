# Visual editor

Objective: edit a page in the CMS while seeing the real site update.
Branch `feat/visual-editor` (stacked on `feat/cms-foundations`) in foues-cms-frontend and foues-cms-api. Delivery: ask-on-risk; PRs open after the foundations merge.
Runner: `pnpm test`, `npx tsc --noEmit`, `pnpm build`; CMS: `pnpm test`.

## Specs

- S1 "crear desde el frontend una ruta especial llamada /preview y dentro de ese embeber lo que se quiera ver en tiempo real".
- S2 Click a block, edit it at the side and see the change live, before saving (accepted scope of the first version).
- S3 Only someone with a valid preview link for that page can use the view.
- Out of scope: showing a changed relation before saving; editing block groups inside a section from the page.

## Tasks

- [x] T1 S1 S3 `/preview`, live merging and gated rendering, frontend (inline) — RED 3 failed + missing module, GREEN
- [x] T2 S1 S2 `visual-editor` plugin, CMS (inline) — RED missing module, GREEN 9 passed

## Log

- L1 (2026-12-22) User: "dale, crea los pr y arranca con el plugin, aunque tenia la siguiente idea: crear desde el frontend una ruta especial llamada /preview y dentro de ese embeber lo que se quiera ver en tiempo real, o cual era tu idea?"
- Decision: the plugin docks the view next to Strapi's own form instead of building another form, so adding, moving, deleting, permissions, validation and saving come from Strapi.
- Browser checks on an isolated copy: live view equals the saved draft on 12 of 12 pages; click, typing (9 updates while typing 36 characters), drag, delete, add, mobile width, save, publish with relations, expired pass and forged message.
- Independent verification: a valid pass also lifted the rate limit of `submitForm`. Fixed: the proxy marks the requests it exempts and `submitForm` refuses them.
- Risk: item 2 (new entry behind the preview pass; it skips the action rate limit).
