@AGENTS.md

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Next.js 16 (App Router, React 19, TypeScript, Tailwind v4, pnpm) frontend for the Facultad de Odontología UES site. 100% server-driven UI: every public page is rendered from content served by `foues-cms-api` (Strapi v5, cloned as a sibling directory) via GraphQL. Site content and audience are Spanish (es-SV) — user-facing copy must be Spanish.

This file is the **single source of truth for architecture decisions** (no separate ADR/CONTEXT files — those were lost with a previous machine and are consolidated in the "Decisions" section). Bugs and pending work are tracked in **GitHub Issues**.

Next.js 16 has breaking changes vs. training data — read `node_modules/next/dist/docs/` before writing code (see AGENTS.md). Notably: `params`/`searchParams` are Promises; `middleware.ts` is now `proxy.ts`; `revalidateTag(tag, { expire: 0 })` takes a second argument.

## Workflow

- `develop` is the working branch (promoted to `main` when v1 is ready). GitHub account `Bizaarkq` is Edwin (solo dev).
- Conventional commits, optionally gitmoji-prefixed. No AI attribution.
- Verification gate: `npx tsc --noEmit` and `pnpm test` (vitest, `tests/`).
- **Small commits, reviewed one by one**: at most 400 changed lines per commit (added + removed, generated files aside), with its tests and docs, and passing types and tests on its own. Review each one right after committing it (`gentle-ai review`, `--base-ref HEAD~1`). 400 is what a person can review well; the tool itself stops somewhere between 153 KB / 1,800 lines (accepted) and 170 KB / 2,200 lines (refused), measured with 5.3.1. Never cut tests or comments to fit: split by behavior.

## Commands

- `pnpm dev` — dev server (needs a running Strapi and a complete `.env`; `lib/env.ts` fails fast on any missing var).
- `npx tsc --noEmit` — type-check (the verification gate).
- `pnpm test` — vitest.
- `pnpm lint` — eslint.
- `pnpm blocks:sync` / `pnpm blocks:check` — regenerate / verify the block contract with the CMS.
- Docker: this app is built by the **CMS repo's** compose file (service `foues`, sibling context `../foues-cms-frontend`). See `../foues-cms-api/CLAUDE.md` for deploy commands.

## Environment

`lib/env.ts` is the ONLY place that reads `process.env` — it validates eagerly and fails fast. All vars are server-side only (no `NEXT_PUBLIC_`).

- `STRAPI_URL` — internal server-to-server URL (`http://cms:1337` in Docker).
- `STRAPI_PUBLIC_URL` — browser-facing base for media URLs (falls back to `STRAPI_URL`). `lib/media.ts` and the magazine viewer resolve relative upload paths against it.
- `STRAPI_API_TOKEN` (GraphQL read) / `FORM_SUBMIT_TOKEN` (form fetch + submission create only) / `MAGAZINE_TRACK_TOKEN` (track endpoint only) / `DOCUMENT_TOKEN` (upload tickets + download-log writes) — restricted tokens created by `../foues-cms-api/scripts/create-api-tokens.js`.
- `DOCUMENT_ACCESS_SECRET` — shared secret sent as `x-document-access-secret` when the download proxy fetches a protected file from Strapi's `/uploads`; checked by a CMS-side middleware, not a Strapi API token.
- `AUTH_SECRET`, `AUTH_URL`, `GOOGLE_CLIENT_ID/SECRET` — NextAuth v5. A test OAuth client exists and works on the test server.
- `REVALIDATE_SECRET` — shared secret for the Strapi → `/api/revalidate` webhook.
- `PREVIEW_SECRET` — optional; signs draft preview links, same value as the CMS.
- `SITE_URL` — optional; canonical public origin for metadata/sitemap/robots (e.g. `https://odontologia.ues.edu.sv`). Falls back to `AUTH_URL`; normalized without a trailing slash (`env.siteUrl`).
- `next.config.ts` deliberately does NOT import `lib/env.ts` (runtime vars are unavailable during `docker build`); the Dockerfile passes build-placeholder ARGs for runtime-only vars and real ARGs only for `STRAPI_URL`/`STRAPI_PUBLIC_URL`/tokens needed at build.

## Architecture: SDUI rendering

```
/[[...slug]] → getPageByPath(path) → { route, page.content[], navbar, footer } → BlockRenderer → registry
```

- `components/pages/SitePage.tsx` — catch-all renderer, mounted by `app/[[...slug]]` (cached) and `app/session-view/[[...slug]]` (per request, see "Caching"). Resolves the path with ONE unified GraphQL query (route + page blocks + nav tree + footer), 404s on unknown routes, picks the layout (`default` | `full-width`), enforces access via `enforceRouteAccess` (rule in `lib/route-access.ts`): `visibility === 'requires-login'` → anonymous redirected to `/login`; `route.allowed_roles` non-empty → session required AND `session.user.role.key` in the list (logged-in without the role → 404, the route is not revealed). The role comes from the JWT (zero extra queries); role changes apply on the user's next login — accepted limitation, no periodic re-fetch. **The Server Component is the authoritative access-control gate** — `proxy.ts` does no auth.
- `lib/strapi.ts` — GraphQL client (`gql<T>()`, raw fetch, 24 h ISR + cache tags) and all queries. Strapi GraphQL returns `__typename` (e.g. `ComponentBlocksHeroLanding`), NOT `__component`; `normalizeBlocks()` converts via the generated `TYPENAME_TO_COMPONENT` because `__typename` cannot be aliased and `__component` is not queryable.
- **CMS failures throw.** `getPageByPath`, `getArticleBySlug` and `getMagazineIssueBySlug` return "not found" only when Strapi answered and the entry does not exist. A failed request rejects → `app/error.tsx` with a 5xx; a 404 there would make search engines drop live pages. Block-level fetches (lists, archives) still degrade to empty, except the article list: it says that it could not load, and never turns `/pagina/{n}` into a 404. The sitemap answers 5xx, so crawlers keep the one they have.
- Fragments are stratified (GraphQL forbids recursive fragments): `LEAF_BLOCK_FRAGMENTS` (flat blocks) + `SECTION_BLOCK_FRAGMENT_L1` (`blocks.section` → `block-group.children` populated with leaf fragments). Max nesting depth 2, with cycle detection on block-group documentIds.
- `components/sdui/registry.ts` — `__component` → React component map. Unknown components render null.
- **Menu rules** (`lib/navigation.ts`, shared by both menus): entries the visitor cannot open are dropped with everything under them; entries without a published page are plain labels, and disappear when nothing is left under them. They return by themselves when the page is published.
- **Inherited access** (`lib/route-access.ts`): a section with `requires-login` or `allowed_roles` restricts every page under it. A page with its own roles needs both, and one nested deeper than the query reads stays closed. The page gate, menus, `noindex` and sitemap all use it.
- **Rich text** (`MarkdownContent`): raw HTML goes through the allowlist in `lib/safe-html.ts` (formatting, images, videos, and frames from YouTube, Vimeo and Google Maps). Never render CMS text with `dangerouslySetInnerHTML`.
- **Navigation**: the `navTree` query fetches THREE nested levels under the root routes (the seed tree is 3 levels deep — trimming the query silently drops the deepest level from every menu). Desktop nav is `Navbar` (RSC, hover/focus-within dropdowns); mobile and tablets (`< xl`: the full menu needs about 1180px) uses `MobileBottomNav` (RSC wrapper: session + visibility filtering + shortcut validation) → `MobileBottomNavClient` ("use client": fixed bottom bar + bottom-sheet with the full tree as accordion). The bar shows "Inicio" (hardcoded) + up to 3 CMS-governed shortcuts (single type `mobile-navbar`, field `mobileNav` in `NavbarData`) + "Menú". Shortcut rules: `external_url` wins over `route`; internal targets must be active `type: page` routes; `requires-login` targets hidden for anonymous; role-gated targets (`allowed_roles` non-empty) hidden unless the session role matches (`routeAccess`). Layouts (`DefaultLayout`/`FullWidthLayout`) mount it after the Footer.

- **Error pages**: `app/not-found.tsx` (404) and `app/error.tsx` (500, client by contract) share `components/ErrorScreen.tsx`; `app/global-error.tsx` is fully self-contained (it replaces the whole document — no globals.css, no theme vars; brand colors hardcoded with a `prefers-color-scheme` fallback). Gotcha: Next wipes the `data-foues-theme` attribute set by the pre-paint script when rendering not-found/error boundaries (verified in prod: home keeps it, 404 loses it) — ErrorScreen re-runs the pre-paint script inline AND mounts `RestoreTheme` (client) to re-apply it after hydration.

**Block look** — every block sits in `BlockShell` (`components/ui/`), which owns the page edges, vertical spacing and heading; dark panels use `HeroPanel` / `Cta`, tinted ones `SplitPanel`. The measures are CSS variables in `app/globals.css` (`--shell-max`, `--block-space`, `--radius-foues-*`); `.foues-nested` resets them inside `blocks.section`. For columns use container variants (`@3xl:`), not `md:`/`lg:`: a block may sit in a narrow column. White text goes on `--color-foues-ground`, titles use `--color-foues-heading`; `--color-foues-navy` gets lighter in dark mode. Every colour must come from the palette editors set in the CMS (`ThemeVars`) or a token derived from it, never a fixed value (except the label of the main button and the shade behind text on photos): `tests/theme-vars.test.ts`.

**Adding/changing a block** — `lib/generated/blocks.ts` (GraphQL fragments, `__typename` map, block uids, field names) is generated from the CMS schemas; never edit it.

1. In the CMS: schema in `src/components/blocks/` and its entry in BOTH dynamic zones (`page.content` and `block-group.blocks`).
2. Here: `pnpm blocks:sync` (reads `../foues-cms-api`, or `CMS_DIR`). A new relation also needs its field selection in `RELATIONS` (`scripts/generate-blocks.mjs`).
3. `npx tsc --noEmit` now fails until the block has a type in `types/blocks.ts`, a component in `components/sdui/blocks/` and a registry entry. It also fails when a type declares a prop the CMS does not send.

`pnpm blocks:check` fails when the generated file is behind the CMS; run it before deploying (the Docker build cannot, it has no access to the CMS repo). A block the deployed frontend does not know is skipped and logged as `[sdui] No component for block …`.

## Caching & revalidation

- **Every page has two variants, one renderer** (`components/pages/`). Visitors without a session cookie get the cached page in `app/`, rendered with `viewer={null}`. `proxy.ts` rewrites requests that carry an Auth.js session cookie to `app/session-view/…`, which calls `auth()` on every request. The proxy does not verify the cookie: a forged or expired one renders the anonymous page.
- **Never call `auth()`, `cookies()` or `headers()` in blocks or layouts**: it would make the cached variant per-request. Use the `viewer` prop; `BlockRenderer` injects it into every block. Anything rendered with `viewer = null` is public and cached.
- A new page route needs both variants, and its first segment reserved in the CMS (`route` lifecycles).
- The cached pages rebuild in the background after 5 minutes (`revalidate = 300`) so a block that failed to load recovers on its own. Client components must not read the current date while rendering: the HTML may be days old (see `KeyDatesCalendarClient`).

- All page data: `next: { revalidate: 86400 }` (24 h ISR) + tags `page:{path}`, `pages`, `routes`. Magazine queries tag `magazine-issues` / `magazine-issue:{slug}`. Document repository queries tag `documents`. Site settings query tags `site-settings`. Theme query tags `routes`.
- `app/api/revalidate/route.ts` — Strapi webhook target (secret via `x-revalidate-secret` header, `body.secret` fallback). Uses `revalidateTag(tag, { expire: 0 })` for immediate expiry. Model mapping: `route` → `routes`; `page` → `pages` + `page:{path}`; `magazine-issue` → `magazine-issues` + `magazine-issue:{slug}`; `document` / `document-category` → `documents`; `site-setting` → `site-settings`; a changed or deleted photo (`media.update` / `media.delete`, no model) → `pages` + `routes` + `articles` + `magazine-issues`; **any other model** → `pages` + `routes` (footer, global-theme, block-group, staff, organizational-unit and form all ride inside the unified page query, so every page fetch must expire). The Strapi-side webhook is configured in the CMS admin — it must have create/update/delete/publish/unpublish entry events enabled for ALL content types that feed rendering, plus media update/delete.

## Draft preview

- The "Preview" button on a page in the CMS opens `/api/preview?path&status&token`. The token is an HMAC of status + path + expiry (10 min) made with `PREVIEW_SECRET` (optional env, shared with the CMS; unset = every link is rejected). Signing lives in `../foues-cms-api/src/utils/preview-url.ts`, checking in `lib/preview-token.ts`; both test suites pin the same signature.
- A valid draft link starts a preview of **that page only, for one hour** (`lib/draft-session.ts`). Always ask `isPreviewing(path)`, never `draftMode().isEnabled`: Next's cookie only bypasses the page cache; it is the same for everyone and covers the whole site. The signed `foues-preview` cookie is what grants access.
- While previewing, `getPageByPath(path, { draft: true })` reads `status: DRAFT` with `no-store`, and the route access gate is skipped: editors already read that content in the CMS. `DraftBanner` shows the exit link. Links to other pages show the published site with its normal gate.
- `lib/draft-session.ts` re-issues the Draft Mode cookie without `Secure` when the site runs on plain HTTP (test server); browsers would drop it otherwise.
- The admin embeds the site in an iframe, so the site must allow `CMS_DOMAIN` in `frame-ancestors` if that header is ever sent.

## Dates

Format CMS dates with `formatDate` (`lib/format-date.ts`), never `toLocaleDateString`: the server runs in UTC and visitors do not, so a local format shows the wrong day and breaks hydration.

## Photos

- Editors upload one good original. `next/image` resizes it for each screen from `sizes`, so **set `sizes` to the width the photo really takes**; Strapi's own `formats` are not used.
- Any photo cropped with `object-cover` gets `style={{ objectPosition: mediaPosition(media) }}` (`lib/media.ts`): the focal point set in the media library stays in view. Queries must ask for `focalPoint`.

## Visual editor (live view)

- `/preview?path=…` shows a draft inside the real layout and follows the CMS form while someone types. It is embedded by the `visual-editor` plugin of foues-cms-api and opened through `/api/preview?…&live=1`, so it needs the same per-page pass as a draft preview.
- The plugin posts the unsaved blocks; `LivePreview` accepts messages only from `STRAPI_PUBLIC_URL`'s origin and its parent window. `renderLiveBlocks` (Server Action, gated by `isPreviewing(path)`) renders them with the real components. `/preview` requests with a valid pass skip the Server Action rate limit in `proxy.ts` and carry `LIVE_EDITOR_HEADER`: **every Server Action that writes data must refuse that header**, as `submitForm` does.
- `mergeLiveContent` (`lib/live-content.ts`) gives each block the fields of the generated contract (`EMPTY_BLOCKS`) and takes relations from the saved draft (`BLOCK_RELATIONS`): the form only holds relation ids, so **a changed relation shows after saving**.
- The selected block shows its tools (`BlockTools`: move, duplicate, remove, add). They only send an `action` with the block's form key; the plugin changes the form and the new content comes back. The page never edits content itself.
- The message shape is shared with `src/plugins/visual-editor/admin/src/liveBlocks.ts` in the CMS; change both together.

## Auth

- `lib/auth.ts` — NextAuth v5, Google provider, JWT session (no DB). `signIn` callback rejects any account not ending in `@ues.edu.sv`.
- `app/login/page.tsx` — sign-in page (Server Action → `signIn('google')`); redirects home if already authenticated; shows `AccessDenied` for wrong-domain accounts.
- `proxy.ts` — rate-limits Server Actions (30/min/IP, in-memory; campus users share a public IP) and picks the page variant by the presence of a session cookie. No auth here by design.
- Navbar shows login/logout in the top bar based on session.

## Forms

`blocks.form` → `DynamicFormBlock` (RSC) → `DynamicFormLoader` (client, `ssr: false`) → `DynamicForm` (react-hook-form + zod resolver).

- `app/actions/submit-form.ts` — Server Action. **Never trusts client-passed field definitions**: re-fetches the form from Strapi (React `cache()`, never the data cache, so a field edited in the CMS applies immediately) with `FORM_SUBMIT_TOKEN`, rebuilds the zod schema server-side (`lib/build-zod-schema.ts`), validates, then POSTs the submission with `form_id`, `form_title`, `data`, `submitted_at`, `ip_address`.

## Articles

- **`blocks.article-list`** (`ArticleList.tsx`) loads its own articles (`getArticles`), newest first, with an optional category filter. The date on cards, search results and the article page is `articleDate()` (`lib/format-date.ts`): the event date for events, the publication date otherwise.
- **Article pages** live at the fixed route `/articulos/{slug}` (`components/pages/ArticlePage.tsx`), so **`articulos` is a reserved path segment**. They are always public: neither the page that lists them nor its section restricts them.
- **Pagination** is a virtual child of the page that holds the list: `{page}/pagina/{n}`. `resolvePath` (`SitePage.tsx`) accepts it only when `findBlocksByComponent()` (`lib/seo.ts`, also looks inside sections) finds an article list in the parent; `/pagina/1` redirects to the parent and a number after the last page shows the not-found screen with `noindex` (the status is 200: the list streams after the headers are sent). Each page has its own cache entry, there are no search params.
- **Cache tags**: `articles` (lists, search, sitemap) and `article:{slug}`. The webhook expires both when an article changes.

## Magazine viewer (revista / publicaciones)

- **Multi-publication**: the `blocks.magazine-archive` block carries a `title` and a `publications` relation — each placement lists only the selected publications' editions (none selected = all). Issues belong to a `publication` (required relation in the CMS).
- **Editions live at the dedicated route `/revista/{slug}`** (`app/revista/[slug]/page.tsx`) — public by design (only `conversionStatus: "ready"` + published), no visibility/role inheritance. The archive block's `publications` selection only governs what each archive *lists*, not who can open an edition URL. The static segment shadows the catch-all; **`revista` is a reserved path segment** (with `magazine`, `articulos`, `login`, `api`, `pagina`, `_next`) — the CMS `route` content type rejects paths whose first segment is reserved (lifecycle validation in `foues-cms-api`).
- Back navigation is `BackLink` (client): `history.back()` when the referrer is same-origin, else fallback to `/` — editions are reachable from any page holding an archive block, so there is no fixed back target.
- `MagazineViewer` (RSC) fetches the issue by slug (only `conversionStatus: "ready"` + published), resolves page image URLs to absolute against `STRAPI_PUBLIC_URL`, renders header + PDF download + `FlipbookClient`.
- `FlipbookClient` — react-pageflip with windowed rendering (only ±2 pages around the current one get real `<img>`s). Fires a `visit` beacon on mount and a `depth` beacon (max page reached, %) on `pagehide` with `keepalive`.
- Beacons POST to `app/api/magazine-track/route.ts`, which validates and forwards server-to-server to Strapi with `MAGAZINE_TRACK_TOKEN` (never exposed to the browser). Tracking failures return 200 — reader experience is never degraded by metrics.
- The archive grid is the `blocks.magazine-archive` SDUI block — a self-fetching async RSC (no fields from the page query). The RSC resolves cover URLs and hands serialisable data to `MagazineArchiveClient`, which owns a client-side search box (title/edition number, accent-insensitive via `lib/search.ts`).

## Document repository (stage 1 — read-only)

- `blocks.document-repository` — self-fetching async RSC (`components/sdui/blocks/DocumentRepository.tsx`), same pattern as `blocks.magazine-archive`. Block fields are just `title` + a `categories` relation (none selected = all). Anonymous visitors never see repository content: the block checks `auth()` first and renders a Spanish login prompt instead of fetching anything.
- `getDocumentRepositoryData()` (`lib/strapi.ts`) fetches categories + published documents WITHOUT role filtering (cached, tag `documents`) — role gating happens per request in JS against the session role. Never bake the role filter into the cached fetch.
- Rendering is split: the RSC resolves the role gate and hands serialisable data to `DocumentRepositoryClient` (search box + sections). **Gate invariant:** upload-only categories (`canRead` false) are sent with an EMPTY `documents` array — their list data must never reach the browser. The search only narrows already-loaded lists (title or category name, accent-insensitive), so it cannot widen access.
- **Category visibility vs. document-list visibility are two different rules.** A category section renders when the session can either READ it (`canReadCategory()`, `lib/document-upload-rule.ts`: `allowed_roles` empty → any logged-in user, else role ∈ `allowed_roles`, same rule as `filterByVisibility` in the Navbar) OR upload to it (`canUploadToCategory()`) — otherwise an upload-only role (in `upload_roles` but not `allowed_roles`) could never reach its own upload form. The documents list itself still only renders for sessions that pass the read rule; upload-only sessions see a short note instead. Download gating in the proxy route stays read-rule-only, unaffected by this.
- Downloads never expose the raw Strapi `/uploads` URL: links point at `app/api/documents/[documentId]/route.ts`, which re-validates the session + category role gate server-to-server (mismatch → plain 404, never 403 — existence is not revealed), then streams the file with a sanitised `Content-Disposition: attachment` header.
- The proxy authenticates three ways: `STRAPI_API_TOKEN` to read the document and its category roles (`DOCUMENT_TOKEN` cannot read `user-role`, and Strapi silently omits a relation the token cannot read — the gates refuse access when the roles are missing), `DOCUMENT_TOKEN` to POST the download log, and `DOCUMENT_ACCESS_SECRET` (header `x-document-access-secret`) for the raw file fetch, which a CMS-side middleware requires to let server-to-server reads through the protected "Documents" media folder.
- The download log write is fire-and-forget via `after()` (`next/server`) scheduled once the file response is committed — a logging failure never affects the download (magazine-track precedent, applied post-response here since the file stream itself is the thing blocking the client).
- **Stage 2 — site uploads (one-time ticket, direct browser→CMS transfer).** `app/api/documents/upload-ticket/route.ts` validates session + role (`getDocumentCategoryForUpload()` + `canUploadToCategory()`, same as before) and calls the CMS's `POST /documents/upload-tickets` to mint a short-lived, single-use ticket. The browser then uploads the file directly to the CMS via XHR (`DocumentUploadForm.tsx`) against the returned `uploadUrl` (the CMS's public, ticket-gated endpoint) — this app never touches file bytes on either hop anymore. `mapUploadError`/`lib/document-upload-messages.ts` is shared by both the issuance route and the client for CMS error-code mapping.
- The CMS side requires `SITE_ORIGIN` configured for CORS, since the browser now calls the CMS's origin directly instead of going through this app — see `foues-cms-api`.
- **Site settings.** `getSiteSettings()` (`lib/strapi.ts`) fetches the single type `site-setting` (GraphQL field `max_upload_mb`), cache tag `site-settings`, falling back to `{ maxUploadMb: 15 }` on any failure and clamping to `[1, 500]` even on success. Used here only for UI messaging (the form's "PDF, máximo N MB" hint and the client-side pre-check in `DocumentUploadForm.tsx`) — this app no longer sits on the file-bytes path at all, so it enforces nothing itself. The real ceiling chain now lives entirely on the CMS side: `resolveMaxUploadMb` (`src/api/document/controllers/upload.ts`, same `[1, 500]` clamp) → formidable's `maxFileSize` (`../foues-cms-api/config/middlewares.ts`, `strapi::body` → `config.formidable.maxFileSize`) → the reverse proxy's `client_max_body_size` on the **`CMS_DOMAIN`** server block (`../foues-cms-api/nginx/templates/default.conf.template`) — the browser uploads directly there now, so the `FRONTEND_DOMAIN` block's limit is no longer in this path. A 500 MB ceiling also means the CMS host needs enough free disk for concurrent large uploads' temp files plus permanent storage. `DocumentRepository.tsx` calls `getSiteSettings()` once per render and passes `maxUploadMb` down as a prop to `DocumentUploadForm.tsx` (never fetched client-side).

## Theming

- `app/layout.tsx` injects a pre-paint script (reads `localStorage['foues-theme']`, sets `data-foues-theme='dark'` before first paint — no flash) and `<ThemeVars/>`.
- `ThemeVars` (RSC) fetches the admin-editable palette (`getGlobalTheme()`, single type `global-theme` in Strapi; requires public `find` permission — falls back to hardcoded defaults on any failure) and emits `--color-foues-*` CSS variables for light/dark. Components style with those vars, never raw colors.
- `ThemeToggle` (client) persists the preference.

## SEO

- **Per-page metadata**: `generateMetadata` in the catch-all consumes the same React.cache-wrapped `resolvePath()` as the page render (getPageByPath is a POST — Next only memoizes GET, so cache() dedupes the two calls). CMS override via the `shared.seo` component on `page` (`meta_title`/`meta_description`/`og_image`/`no_index`, mapped to `PageData.seo`); fallbacks derived in `lib/seo.ts`: title = page title/route label, description mined from hero subtitles or the first rich-text block, og:image from the first hero background.
- **noindex rules**: non-public routes (visibility `requires-login` or `allowed_roles` non-empty) are ALWAYS `robots: noindex, nofollow`, regardless of CMS SEO settings; `/pagina/{n}` virtual paths inherit the parent route's gate. Magazine editions (`/revista/{slug}`) are public and indexable (still excluded from the sitemap in v1).
- **`app/sitemap.ts`**: public active `type: page` routes, home included (`getIndexableRoutes()`, visibility/role filtering in JS — enum underscore gotcha) + published articles (`getSitemapArticles()`). Magazine edition URLs are deliberately excluded in v1 — discoverable via their archive pages.
- **`app/robots.ts`**: allow all, disallow `/api/` and `/login`, points to the sitemap.
- **JSON-LD** via `jsonLdScriptProps()` (escapes `<`): global `EducationalOrganization` in `app/layout.tsx`, `NewsArticle` on `/articulos/[slug]`.

## Decisions (consolidated — formerly ADRs)

1. **Single unified GraphQL query per path** (route + blocks + nav + footer) — one round-trip, one cache entry per path (Next keys POST fetches by URL + body).
2. **Raw `fetch` GraphQL client** — no Apollo/urql; keeps the caching story native to Next.
3. **Stratified fragments + normalize pass** instead of recursive fragments (GraphQL spec forbids them); `__typename → __component` mapping table.
4. **O(1) block registry**; unknown blocks render nothing rather than crashing.
5. **Auth enforcement in the Server Component**, not middleware/proxy — the route's `visibility`/`allowed_roles` live in the CMS and are only known after the query resolves. Role gating reads the role from the JWT (set at login via track-login); changes apply on next login by design.
6. **JWT sessions** — no session DB; keeps the stack stateless.
7. **Server-side form re-fetch** — the client never defines what fields are valid.
8. **Token-holding proxy routes** (`/api/magazine-track`, `/api/documents/[documentId]`, `/api/articles/search`) so restricted Strapi tokens never reach the browser. Article search is public-content-only (containsi on title), rate-limited in-memory per IP in the route itself (proxy.ts only covers Server Actions), because path-based `/pagina/{n}` pagination means client-side filtering would only see the visible page.
9. **`env.ts` fail-fast, `next.config.ts` decoupled from it** — Docker builds run without runtime secrets (placeholder ARGs).

## Known gaps

Canonical tracker is GitHub Issues. Gotcha to remember: Strapi enums with hyphens reach GraphQL with underscores (`requires-login` → `requires_login`) — normalize at the strapi.ts mapper boundary like `normalizeVisibility()` does, or use hyphen-free enum values in new CMS schemas.
