# CMS foundations

Objective: fix forms, drafts preview, block contract and page caching before building the visual editor plugin.
Branch `feat/cms-foundations` (from `origin/develop`) in foues-cms-frontend and foues-cms-api. Delivery: ask-on-risk; no push.
Runner: `pnpm test` (vitest, added by T1), `npx tsc --noEmit`, `pnpm lint`, `pnpm build`.

## Specs

- S1 Forms: "no funciona muy bien el tema de enviar respuestas de forms". Empty optional fields are accepted; an empty number is never stored as 0; a required empty number is rejected; a field just added in the CMS is accepted without a 5 minute wait; a rejected action (429, network) shows an error and keeps the form; the limit does not block a shared IP after 5 submissions; admins can read submissions in the panel.
- S2 "404 falso": when Strapi fails and nothing is cached, the site answers with an error (5xx), not 404. Unknown routes still answer 404.
- S3 "preview de borradores": an editor opens the draft of a page from Strapi and sees it rendered by the real site. Visitors never see drafts.
- S4 "Contrato de bloques automatizado": a block missing any piece of the contract fails a check instead of silently rendering nothing.
- S5 "Páginas públicas cacheables": public pages are served from cache; gated pages keep their per-request access check; session UI still works.
- Out of scope: the visual editor plugin ("despues trabajamos de manera aislada el 5").

## Tasks

- [x] T1 S1 frontend form fixes and test runner (inline) — RED 22 failed, GREEN 39 passed
- [x] T2 S1 submission panel permissions, CMS (inline) — api e5efdbd; live: submit 201, panel read 200, create 403
- [x] T3 S2 upstream failure is not a 404 (inline) — RED 6 failed, GREEN 47 passed
- [x] T4 S3 draft preview, both repos (inline) — live: signed link shows the draft, visitor sees published, tampered path 401. Risk: item 2 (skips the route gate in Draft Mode)
- [x] T5 S4 block contract check (inline) — generated fragments equal the hand-written ones except `cta.buttons.icon`, which was never requested; adding a block or renaming a field breaks tsc
- [x] T6 S5 cacheable public pages, both repos (inline) — live behind nginx: anonymous HIT, gated route 307/404/200 by session and role, sign-out, form submit, webhook refresh. Risk: item 2 (moves the access gate)

## Log

- L1 (2026-12-22) User: "dale, pero llega hasta el 4, y despues trabajamos de manera aislada el 5"
  Accepted order: 1. Formularios, con tests. 2. 404 falso y preview de borradores. 3. Contrato de bloques automatizado. 4. Páginas públicas cacheables. 5. Plugin propio.
- Earlier request: "no podemos crear nuestro propio plugin de preview y edición en tiempo real? ... al menos en el ambiente de pruebas no funciona muy bien el tema de enviar respuestas de forms"
- Finding (2026-12-22): branch `feat/nginx-tls` (unmerged) sends `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'` on the site; it must allow CMS_DOMAIN when merged or the preview iframe is blocked.
- S2 live check: CMS stopped + uncached path = 500; unknown path = 404.
- S3 browser check: "Open preview" in the CMS admin shows the draft with its banner.
- S1 browser check: anonymous and signed-in submits stored without the empty optional field; a 429 shows the error and keeps the values.
- S5 live check: CMS stopped = cached page 200, uncached 500, recovers when the CMS returns. A calendar rendered on an earlier day hydrates with the visitor's date.
- Independent verification (2026-12-22): no leak between the cached and signed-in variants. Blocker in S3: a draft link for one page opened every gated page through Next's global Draft Mode cookie. Fixed with a signed pass for one path and one hour, and `status` signed in the link; RED 4 + 2 failed, GREEN 87 + 6 passed; the attack replayed against the live build now answers 307.
- Recheck of the blocker (2026-12-22): closed. Not run: native review (`gentle-ai` stops with `managed_assets_outdated`), preview of a paginated child page.
- Merged develop with HTTPS (2026-12-22, api PR 42). nginx now allows only CMS_DOMAIN to embed the site; browser check: CMS shows the preview, another host is blocked.
