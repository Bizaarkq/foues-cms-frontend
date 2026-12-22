/**
 * Strapi GraphQL client — server-side only.
 *
 * REQ-G01: Raw fetch POST, no third-party GraphQL client.
 * REQ-C01: STRAPI_URL + STRAPI_API_TOKEN are server-side only (no NEXT_PUBLIC_).
 * Decision #9: Single unified query per path (page + blocks + navbar + footer).
 *
 * Caching: Next.js 16 fetch with `next: { revalidate: 86400 }` (24h ISR).
 * Verified against node_modules/next/dist/docs/01-app/03-api-reference/04-functions/fetch.md:
 *   - `options.next.revalidate` is unchanged from Next 15.
 *   - Setting a number specifies cache lifetime in seconds.
 *   - Next.js keys POST fetches by URL + body (so each unique path = own cache entry).
 *
 * DEVIATION from design (#1): Strapi GraphQL returns `__typename` (GraphQL introspection field,
 *   e.g. "ComponentBlocksHeroLanding"), NOT `__component` (Strapi uid, e.g. "blocks.hero-landing").
 *   `__typename` CANNOT be aliased in GraphQL (meta-fields are unaliasable per spec).
 *   Strapi's plugin-graphql exposes `__component` internally for `resolveType` only — it is NOT
 *   a queryable schema field.
 *   Fix: normalizeBlocks() converts __typename → __component after fetch using a stable lookup map.
 *   All TS types retain the "blocks.X" / "elements.X" discriminant format per design.
 */

import type { PageQueryResult, RouteData, NavbarData, RouteNavItem, MobileNavItem, FooterColumn } from "@/types/page";
import type { SDUIBlock, BlockGroupContent, ArticleCategoryFilter } from "@/types/blocks";
import type { Article, DocumentCategory, RepoDocument } from "@/types/collections";
import type { ButtonVariant } from "@/types/elements";
import type { StrapiMedia } from "@/types/strapi";
import { env } from "./env";
import { cache } from "react";

// ---------------------------------------------------------------------------
// Core GraphQL fetcher
// ---------------------------------------------------------------------------

/**
 * gql — typed GraphQL POST with 24h Next.js ISR cache.
 *
 * @param query     - GraphQL document string
 * @param variables - Optional query variables
 * @param nextOpts  - Optional `next` override merged over `{ revalidate: 86400 }`.
 *                    Pass `{ tags: [...] }` to enable on-demand revalidation via
 *                    revalidateTag(). Spec C — "Cache Tags on Strapi Fetches".
 *                    Pass "no-store" for drafts, which must never be cached.
 * @returns Typed `data` field from the GraphQL response
 * @throws Error on non-2xx HTTP status or GraphQL `errors`
 */
export async function gql<T>(
  query: string,
  variables?: Record<string, unknown>,
  nextOpts?: { revalidate?: number; tags?: string[] } | "no-store"
): Promise<T> {
  const res = await fetch(`${env.strapi.url}/graphql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.strapi.token}`,
    },
    body: JSON.stringify({ query, variables }),
    // 24h time-based ISR — Decision #9
    // Source: node_modules/next/dist/docs/.../fetch.md §options.next.revalidate
    ...(nextOpts === "no-store"
      ? { cache: "no-store" as const }
      : { next: { revalidate: 86400, ...nextOpts } }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "(unreadable)");
    throw new Error(`Strapi GraphQL request failed: HTTP ${res.status} — ${body}`);
  }

  const json = (await res.json()) as { data: T; errors?: unknown[] };

  if (json.errors && json.errors.length > 0) {
    throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  return json.data;
}

// ---------------------------------------------------------------------------
// __typename → __component mapping
// Strapi GraphQL returns globalId names (e.g. "ComponentBlocksHeroLanding").
// We convert them to Strapi uid format (e.g. "blocks.hero-landing") so that
// the TS discriminated union and block registry use the stable "blocks.X" key.
// ---------------------------------------------------------------------------

/** Maps Strapi GraphQL globalId to Strapi component uid. */
const TYPENAME_TO_COMPONENT: Record<string, string> = {
  ComponentBlocksHeroLanding: "blocks.hero-landing",
  ComponentBlocksHeroPage: "blocks.hero-page",
  ComponentBlocksArticleList: "blocks.article-list",
  ComponentBlocksPhotoGallery: "blocks.photo-gallery",
  ComponentBlocksQuickLinks: "blocks.quick-links",
  ComponentBlocksTimeline: "blocks.timeline",
  ComponentBlocksMissionVision: "blocks.mission-vision",
  ComponentBlocksProcessSteps: "blocks.process-steps",
  ComponentBlocksBulletList: "blocks.bullet-list",
  ComponentBlocksKeyDates: "blocks.key-dates",
  ComponentBlocksInfoCard: "blocks.info-card",
  ComponentBlocksRichText: "blocks.rich-text",
  ComponentBlocksCta: "blocks.cta",
  ComponentBlocksMap: "blocks.map",
  ComponentBlocksStaffSection: "blocks.staff-section",
  ComponentBlocksClinicSchedule: "blocks.clinic-schedule",
  ComponentBlocksIconStrip: "blocks.icon-strip",
  ComponentBlocksMapSchedule: "blocks.map-schedule",
  ComponentBlocksSection: "blocks.section",
  ComponentBlocksForm: "blocks.form",
  ComponentBlocksMagazineArchive: "blocks.magazine-archive",
  ComponentBlocksDocumentRepository: "blocks.document-repository",
  ComponentBlocksAccordion: "blocks.accordion",
  ComponentBlocksTabs: "blocks.tabs",
  ComponentBlocksCarousel: "blocks.carousel",
  ComponentBlocksTable: "blocks.table",
};

const FOOTER_TYPENAME_TO_COMPONENT: Record<string, string> = {
  ComponentFooterColumnInstitution: "footer.column-institution",
  ComponentFooterColumnLinks: "footer.column-links",
  ComponentFooterColumnContact: "footer.column-contact",
  ComponentFooterColumnText: "footer.column-text",
};

function normalizeFooterColumns(
  columns: Array<Record<string, unknown>>
): FooterColumn[] {
  return columns.map((col) => {
    const typename = col.__typename as string | undefined;
    if (!typename) return col as unknown as FooterColumn;
    const component = FOOTER_TYPENAME_TO_COMPONENT[typename] ?? typename;
    const { __typename: _removed, ...rest } = col;
    return { ...rest, __component: component } as FooterColumn;
  });
}

const MAX_NESTING_DEPTH = 2;

/**
 * Converts __typename fields on a blocks array into __component (Strapi uid format).
 * For blocks.section: recurses into children[].blocks with cycle detection and depth guard.
 *
 * @param blocks   - Raw block array from GraphQL response
 * @param visited  - Set of block-group documentIds already in the current ancestor chain (ADR-3)
 * @param depth    - Current recursion depth; guard fires at MAX_NESTING_DEPTH (ADR-5, ADR-6)
 */
function normalizeBlocks(
  blocks: Array<Record<string, unknown>>,
  visited: Set<string> = new Set(),
  depth: number = 0
): SDUIBlock[] {
  return blocks.map((block) => {
    const typename = block.__typename as string | undefined;
    const component = typename ? (TYPENAME_TO_COMPONENT[typename] ?? typename) : undefined;
    const { __typename: _removed, ...rest } = block;
    const base = { ...rest, __component: component } as Record<string, unknown>;

    if (component === "blocks.section") {
      const rawChildren = (block.children as RawBlockGroup[] | undefined) ?? [];

      if (depth >= MAX_NESTING_DEPTH) {
        console.warn(
          `[normalizeBlocks] section at depth ${depth} exceeds MAX_NESTING_DEPTH (${MAX_NESTING_DEPTH}); rendering with empty children.`
        );
        return { ...base, children: [] } as unknown as SDUIBlock;
      }

      const normalizedChildren: BlockGroupContent[] = rawChildren
        .map((group) => {
          const id = group.documentId;
          if (!id) return null;
          if (visited.has(id)) {
            console.warn(
              `[normalizeBlocks] cycle detected on block-group "${id}"; skipping.`
            );
            return null;
          }
          const nextVisited = new Set(visited).add(id);
          return {
            id,
            name: group.name ?? null,
            group_columns: group.group_columns ?? null,
            blocks: normalizeBlocks(group.blocks ?? [], nextVisited, depth + 1),
          };
        })
        .filter((g): g is BlockGroupContent => g !== null);

      return { ...base, children: normalizedChildren } as SDUIBlock;
    }

    // Standard flat block (the 19 leaf types): no recursion.
    if (!typename) return block as SDUIBlock;
    return base as SDUIBlock;
  });
}

// ---------------------------------------------------------------------------
// Inline fragment helpers (REQ-G03)
// Stratified fragments — ADR-2: two levels to avoid recursive GraphQL fragments.
// LEAF_BLOCK_FRAGMENTS: the 19 flat blocks (no section). Reusable at any depth.
// SECTION_BLOCK_FRAGMENT_L1: section populated with LEAF children (level 1 only).
// TOP_LEVEL_BLOCK_FRAGMENTS: what page.content receives (LEAF + SECTION_L1).
// ---------------------------------------------------------------------------

const LEAF_BLOCK_FRAGMENTS = /* GraphQL */ `
  ... on ComponentBlocksHeroLanding {
    __typename
    title
    subtitle
    backgroundImage { documentId url alternativeText width height mime name }
    buttons { label url variant icon }
  }
  ... on ComponentBlocksHeroPage {
    __typename
    title
    subtitle
    backgroundImage { documentId url alternativeText width height mime name }
    gradient
  }
  ... on ComponentBlocksArticleList {
    __typename
    title
    category_filter
    page_size
    card_style
    columns
  }
  ... on ComponentBlocksPhotoGallery {
    __typename
    title
    subtitle
    images { documentId url alternativeText width height mime name }
    photo_columns
  }
  ... on ComponentBlocksQuickLinks {
    __typename
    title
    ql_columns
    links { label url icon description }
  }
  ... on ComponentBlocksTimeline {
    __typename
    title
    items { year title description }
  }
  ... on ComponentBlocksMissionVision {
    __typename
    mission_title
    mission_text
    vision_title
    vision_text
  }
  ... on ComponentBlocksProcessSteps {
    __typename
    title
    steps { number title description icon }
  }
  ... on ComponentBlocksRichText {
    __typename
    content
  }
  ... on ComponentBlocksCta {
    __typename
    title
    description
    buttons { label url variant }
  }
  ... on ComponentBlocksMap {
    __typename
    title
    address
    embed_url
    latitude
    longitude
  }
  ... on ComponentBlocksStaffSection {
    __typename
    titulo
    unidad {
      documentId
      nombre
      tipo
      miembros {
        documentId
        nombre
        cargo
        descripcion
        foto { documentId url alternativeText width height mime name }
      }
    }
  }
  ... on ComponentBlocksBulletList {
    __typename
    title
    items { text }
    cta { label url variant icon }
  }
  ... on ComponentBlocksKeyDates {
    __typename
    title
    display_mode
    items { start_date end_date label description category }
  }
  ... on ComponentBlocksInfoCard {
    __typename
    title
    body
    cta { label url variant icon }
  }
  ... on ComponentBlocksClinicSchedule {
    __typename
    clinic_name
    hours { day_range time_range }
    schedule_text
  }
  ... on ComponentBlocksIconStrip {
    __typename
    title
    links { label url icon description }
  }
  ... on ComponentBlocksMapSchedule {
    __typename
    clinic_name
    address
    embed_url
    hours { day_range time_range }
    schedule_text
  }
  ... on ComponentBlocksForm {
    __typename
    title
    submit_label
    form {
      documentId
      title
      description
      submit_label
      success_message
      error_message
      fields {
        name
        label
        field_type
        required
        placeholder
        help_text
        options
        min_length
        max_length
      }
    }
  }
  ... on ComponentBlocksMagazineArchive {
    __typename
    title
    publications { documentId name slug }
  }
  ... on ComponentBlocksDocumentRepository {
    __typename
    title
    categories { documentId name slug }
  }
  ... on ComponentBlocksAccordion {
    __typename
    title
    items { label content }
  }
  ... on ComponentBlocksTabs {
    __typename
    title
    items { label content }
  }
  ... on ComponentBlocksCarousel {
    __typename
    title
    autoplay
    slides {
      image { documentId url alternativeText width height mime name }
      title
      text
      link
    }
  }
  ... on ComponentBlocksTable {
    __typename
    title
    description
    data
  }
`;

// Section fragment level 1: populates children.blocks with LEAF fragments only.
// GraphQL prohibits recursive fragments, so section nesting is resolved at query-build time.
const SECTION_BLOCK_FRAGMENT_L1 = /* GraphQL */ `
  ... on ComponentBlocksSection {
    __typename
    name
    section_columns
    children {
      documentId
      name
      group_columns
      blocks {
        ${LEAF_BLOCK_FRAGMENTS}
      }
    }
  }
`;

// What gets inserted into page.content dynamic zone: all leaf blocks + section-with-leaf-children.
const TOP_LEVEL_BLOCK_FRAGMENTS = /* GraphQL */ `
  ${LEAF_BLOCK_FRAGMENTS}
  ${SECTION_BLOCK_FRAGMENT_L1}
`;

// ---------------------------------------------------------------------------
// Unified page query (Decision #9 — single round-trip)
// ---------------------------------------------------------------------------

const PAGE_BY_PATH_QUERY = /* GraphQL */ `
  query PageByPath($path: String!, $status: PublicationStatus!) {
    routeByPath: routes(filters: { path: { eq: $path } }, status: $status) {
      documentId
      path
      label
      type
      slug
      active
      visibility
      allowed_roles { key }
      parent {
        active
        parent {
          active
        }
      }
      page {
        documentId
        title
        layout
        seo {
          meta_title
          meta_description
          no_index
          og_image { documentId url alternativeText width height mime name }
        }
        content {
          ${TOP_LEVEL_BLOCK_FRAGMENTS}
        }
      }
    }
    navTree: routes(
      filters: { parent: { documentId: { null: true } } }
      sort: "order:asc"
      pagination: { limit: 100 }
    ) {
      documentId
      path
      label
      slug
      type
      order
      active
      visibility
      allowed_roles { key }
      children(sort: "order:asc") {
        documentId
        path
        label
        slug
        type
        order
        active
        visibility
        allowed_roles { key }
        children(sort: "order:asc") {
          documentId
          path
          label
          slug
          type
          order
          active
          visibility
          allowed_roles { key }
          children(sort: "order:asc") {
            documentId
            path
            label
            slug
            type
            order
            active
            visibility
            allowed_roles { key }
          }
        }
      }
    }
    mobileNavbar {
      items {
        label
        icon
        external_url
        route {
          path
          visibility
          allowed_roles { key }
          active
          type
          page {
            documentId
          }
        }
      }
    }
    footer {
      copyright
      bottom_links { label url variant icon }
      columns {
        ... on ComponentFooterColumnInstitution {
          __typename
          institution_name
          sub_name
          description
          logo { documentId url alternativeText width height mime name }
          social_links { label url variant icon }
        }
        ... on ComponentFooterColumnLinks {
          __typename
          heading
          links { label url variant icon }
        }
        ... on ComponentFooterColumnContact {
          __typename
          heading
          address
          phone
          email
        }
        ... on ComponentFooterColumnText {
          __typename
          heading
          body
        }
      }
    }
  }
`;

// ---------------------------------------------------------------------------
// Strapi GraphQL response shape for PageByPath (raw, before normalization)
// ---------------------------------------------------------------------------

interface RawBlock extends Record<string, unknown> {
  __typename: string;
}

/** Raw block-group as returned by GraphQL inside a section's children array. */
interface RawBlockGroup {
  documentId: string;
  name: string | null;
  group_columns: number | null;
  blocks: RawBlock[];
}

/** Raw allowed_roles relation — `key` is a Strapi uid, nullable until generated. */
type RawAllowedRoles = Array<{ key: string | null }> | null;

interface RawRouteNode {
  documentId: string;
  path: string;
  label: string | null;
  slug: string | null;
  type: 'page' | 'section' | 'header';
  order: number;
  active: boolean;
  visibility?: string | null; // GraphQL serialises the enum as 'requires_login' (no hyphens allowed)
  allowed_roles?: RawAllowedRoles;
  children?: RawRouteNode[];
}

interface RawRouteParent {
  active: boolean;
  parent?: RawRouteParent | null;
}

interface PageByPathResponse {
  routeByPath: Array<{
    documentId: string;
    path: string;
    label: string | null;
    type: 'page' | 'section' | 'header';
    slug: string | null;
    active: boolean;
    visibility?: string | null; // GraphQL serialises the enum as 'requires_login' (no hyphens allowed)
    allowed_roles?: RawAllowedRoles;
    parent: RawRouteParent | null;
    page: {
      documentId: string;
      title: string;
      layout: "default" | "full-width";
      seo: {
        meta_title: string | null;
        meta_description: string | null;
        no_index: boolean | null;
        og_image: StrapiMedia | null;
      } | null;
      content: RawBlock[];
    } | null;
  }>;
  navTree: RawRouteNode[];
  mobileNavbar: {
    items: Array<{
      label: string;
      icon: string | null;
      external_url: string | null;
      route: {
        path: string;
        visibility?: string | null; // GraphQL serialises the enum as 'requires_login' (no hyphens allowed)
        allowed_roles?: RawAllowedRoles;
        active: boolean;
        type: 'page' | 'section' | 'header';
        page: { documentId: string } | null;
      } | null;
    }> | null;
  } | null;
  footer: {
    copyright: string | null;
    bottom_links: Array<{ label: string; url: string | null; variant: ButtonVariant; icon: string | null }>;
    columns: Array<Record<string, unknown> & { __typename: string }>;
  } | null;
}

// ---------------------------------------------------------------------------
// Nav tree mapper
// ---------------------------------------------------------------------------

/**
 * GraphQL cannot represent hyphens in enum values, so Strapi serialises the
 * `requires-login` enum as `requires_login`. Normalise back to the domain
 * form here — every consumer (page gate, navbar filter) compares against
 * 'requires-login'.
 */
function normalizeVisibility(
  v: string | null | undefined
): 'public' | 'requires-login' {
  return v === 'requires_login' || v === 'requires-login'
    ? 'requires-login'
    : 'public';
}

/** Flattens the allowed_roles relation to role keys, dropping never-generated uids. */
function mapAllowedRoles(roles: RawAllowedRoles | undefined): string[] {
  return (roles ?? []).flatMap((r) => (r.key ? [r.key] : []));
}

function mapRouteNode(r: RawRouteNode): RouteNavItem {
  return {
    documentId: r.documentId,
    path: r.path,
    label: r.label,
    slug: r.slug,
    type: r.type,
    order: r.order,
    active: r.active,
    visibility: normalizeVisibility(r.visibility),
    allowedRoles: mapAllowedRoles(r.allowed_roles),
    children: (r.children ?? [])
      .filter((c) => c.active !== false)
      .map(mapRouteNode),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * getPageByPath — resolves a URL path to its route, page (with blocks),
 * and global navbar/footer data in a single GraphQL request.
 *
 * Decision #9: unified query, cached 24h via `next: { revalidate: 86400 }`.
 *
 * @param path - URL path starting with "/" (e.g. "/", "/historia", "/posgrado/admision")
 * @param options.draft - Read the draft version, uncached (editor preview)
 * @returns PageQueryResult; `route` is null when the path does not exist
 * @throws when the Strapi request fails — an outage must answer 5xx, never the
 *         404 that would make search engines drop the page
 */
export async function getPageByPath(
  path: string,
  { draft = false }: { draft?: boolean } = {}
): Promise<PageQueryResult> {
  // Spec C: tag with page-specific + collection tags for on-demand revalidation
  const data = await gql<PageByPathResponse>(
    PAGE_BY_PATH_QUERY,
    { path, status: draft ? "DRAFT" : "PUBLISHED" },
    draft ? "no-store" : { tags: [`page:${path}`, 'pages', 'routes'] }
  );

  // Resolve route (first match or null)
  const rawRoute = data.routeByPath[0] ?? null;

  function isAncestorDisabled(parent: RawRouteParent | null | undefined): boolean {
    if (!parent) return false;
    if (parent.active === false) return true;
    return isAncestorDisabled(parent.parent);
  }

  const isRouteEnabled = rawRoute
    ? rawRoute.active !== false && !isAncestorDisabled(rawRoute.parent)
    : false;

  const route: RouteData | null = rawRoute && isRouteEnabled
    ? {
        documentId: rawRoute.documentId,
        path: rawRoute.path,
        label: rawRoute.label,
        type: rawRoute.type,
        slug: rawRoute.slug,
        visibility: normalizeVisibility(rawRoute.visibility),
        allowedRoles: mapAllowedRoles(rawRoute.allowed_roles),
        page: rawRoute.page
          ? {
              documentId: rawRoute.page.documentId,
              title: rawRoute.page.title,
              layout: rawRoute.page.layout,
              seo: rawRoute.page.seo
                ? {
                    metaTitle: rawRoute.page.seo.meta_title,
                    metaDescription: rawRoute.page.seo.meta_description,
                    ogImage: rawRoute.page.seo.og_image,
                    noIndex: rawRoute.page.seo.no_index ?? false,
                  }
                : null,
              content: normalizeBlocks(rawRoute.page.content),
            }
          : null,
      }
    : null;

  // Build navbar from root routes tree
  const mobileNav: MobileNavItem[] = (data.mobileNavbar?.items ?? []).map(
    (item) => ({
      label: item.label,
      icon: item.icon,
      external_url: item.external_url,
      route: item.route
        ? {
            path: item.route.path,
            visibility: normalizeVisibility(item.route.visibility),
            allowedRoles: mapAllowedRoles(item.route.allowed_roles),
            active: item.route.active,
            type: item.route.type,
            hasPage: item.route.page != null,
          }
        : null,
    })
  );

  const navbar: NavbarData = {
    items: data.navTree
      .filter((r) => r.active !== false)
      .map(mapRouteNode),
    mobileNav,
  };

  return {
    route,
    navbar,
    footer: data.footer
      ? {
          columns: normalizeFooterColumns(data.footer.columns ?? []),
          copyright: data.footer.copyright,
          bottom_links: data.footer.bottom_links ?? [],
        }
      : {
          columns: [],
          copyright: null,
          bottom_links: [],
        },
  };
}

// ---------------------------------------------------------------------------
// Global Theme (admin-editable brand palette)
// ---------------------------------------------------------------------------

export interface BasicColors {
  navy: string | null;
  accent: string | null;
  red: string | null;
  surface: string | null;
  surface_raised: string | null;
  text_base: string | null;
  text_body: string | null;
  border_input: string | null;
  input_focus_ring: string | null;
  action_primary: string | null;
}

export interface AdvancedColors {
  surface_sunken: string | null;
  border: string | null;
  border_subtle: string | null;
  text_strong: string | null;
  text_secondary: string | null;
  text_muted: string | null;
  text_faint: string | null;
  input_bg: string | null;
  input_text: string | null;
  input_checked: string | null;
  action_primary_hover: string | null;
  state_success: string | null;
  state_error: string | null;
}

export interface GlobalTheme {
  light: BasicColors | null;
  dark: BasicColors | null;
  light_advanced: AdvancedColors | null;
  dark_advanced: AdvancedColors | null;
}

const BASIC_FIELDS = `
  navy accent red surface surface_raised
  text_base text_body border_input input_focus_ring action_primary
`;

const ADVANCED_FIELDS = `
  surface_sunken border border_subtle
  text_strong text_secondary text_muted text_faint
  input_bg input_text input_checked action_primary_hover
  state_success state_error
`;

const GLOBAL_THEME_QUERY = /* GraphQL */ `
  query GetGlobalTheme {
    globalTheme {
      light { ${BASIC_FIELDS} }
      dark { ${BASIC_FIELDS} }
      light_advanced { ${ADVANCED_FIELDS} }
      dark_advanced { ${ADVANCED_FIELDS} }
    }
  }
`;

interface GlobalThemeResponse {
  globalTheme: GlobalTheme | null;
}

/**
 * getGlobalTheme — fetches the admin-editable brand palette.
 *
 * Uses the shared `gql<T>()` helper (inherits the 24h ISR cache — no inline
 * `next: { revalidate }` override). On ANY failure (network, GraphQL errors,
 * Strapi unreachable, or missing public read permission) it logs and returns
 * `null` so the consumer (`<ThemeVars/>`) can fall back to hardcoded defaults.
 * It never re-throws and is fully independent of `getPageByPath`.
 *
 * T-03 MANUAL: enable public GraphQL read for this singleType in Strapi Admin
 * → Settings → Roles → Public → global-theme → enable `find`. Without it this
 * call resolves to `null` (handled gracefully) and the site uses fallbacks.
 *
 * @returns The palette (fields may be null) or `null` if the request fails.
 */
export async function getGlobalTheme(): Promise<GlobalTheme | null> {
  try {
    const data = await gql<GlobalThemeResponse>(GLOBAL_THEME_QUERY, undefined, { tags: ['routes'] });
    return data.globalTheme;
  } catch (err) {
    console.error("[strapi] getGlobalTheme() failed:", err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Site settings (admin-editable registry — currently: upload size limit)
// ---------------------------------------------------------------------------

export interface SiteSettings {
  maxUploadMb: number;
}

const DEFAULT_SITE_SETTINGS: SiteSettings = { maxUploadMb: 15 };

// The browser uploads straight to the CMS now (ticket-based direct upload —
// this app only issues the ticket via app/api/documents/upload-ticket/route.ts
// and never touches the file bytes), so there is no next.config.ts build-time
// body-size ceiling to stay under — the real ceiling chain is this clamp →
// the CMS's upload-ticket-gate middleware's Content-Length check → the CMS's
// own clamp (src/api/document/controllers/upload.ts resolveMaxUploadMb) →
// formidable's maxFileSize (foues-cms-api's config/middlewares.ts) →
// the reverse proxy's client_max_body_size, all kept in lockstep at 500 MB.
// Matches the CMS `site-setting.max_upload_mb` schema bounds (min 1, max 500).
const MAX_UPLOAD_MB_CEILING = 500;
const MAX_UPLOAD_MB_FLOOR = 1;

const SITE_SETTINGS_QUERY = /* GraphQL */ `
  query GetSiteSettings {
    siteSetting {
      max_upload_mb
    }
  }
`;

interface SiteSettingResponse {
  siteSetting: { max_upload_mb: number | null } | null;
}

/**
 * getSiteSettings — fetches the admin-editable site settings registry.
 *
 * Mirrors getGlobalTheme()'s defensive pattern: on ANY failure (network,
 * GraphQL errors, Strapi unreachable, missing public read permission, or a
 * null response) it logs and falls back to hardcoded defaults so upload UX
 * never breaks. The resolved value is additionally clamped to [1, 500] even
 * on a successful response, in case of bad CMS data.
 *
 * @returns SiteSettings — always populated (defaults on failure/bad data).
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const data = await gql<SiteSettingResponse>(SITE_SETTINGS_QUERY, undefined, {
      tags: ["site-settings"],
    });
    const raw = data.siteSetting?.max_upload_mb;
    if (raw === null || raw === undefined || !Number.isFinite(raw)) {
      return DEFAULT_SITE_SETTINGS;
    }
    const maxUploadMb = Math.min(MAX_UPLOAD_MB_CEILING, Math.max(MAX_UPLOAD_MB_FLOOR, raw));
    return { maxUploadMb };
  } catch (err) {
    console.error("[strapi] getSiteSettings() failed:", err);
    return DEFAULT_SITE_SETTINGS;
  }
}

// ---------------------------------------------------------------------------
// Magazine issues
// ---------------------------------------------------------------------------

/** A single converted page image from Strapi. */
export interface MagazineIssuePage {
  url: string;
  width: number | null;
  height: number | null;
}

/** Normalised magazine issue — used by the viewer and archive grid. */
export interface MagazineIssue {
  documentId: string;
  slug: string;
  title: string;
  number: number | null;
  date: string | null;
  description: string | null;
  cover: StrapiMedia | null;
  pdf: { url: string } | null;
  pages: MagazineIssuePage[];
  conversionStatus: "processing" | "ready" | "failed";
  publishedAt: string | null;
  publication: { documentId: string } | null;
}

// Raw response shapes (pre-normalisation, straight from GraphQL)
interface RawMagazineIssue {
  documentId: string;
  slug: string;
  title: string;
  number: number | null;
  date: string | null;
  description: string | null;
  cover: StrapiMedia | null;
  pdf: { url: string } | null;
  pages: MagazineIssuePage[];
  conversionStatus: "processing" | "ready" | "failed";
  publishedAt: string | null;
  publication: { documentId: string } | null;
}

interface MagazineIssueBySlugResponse {
  magazineIssues: RawMagazineIssue[];
}

interface AllMagazineIssuesResponse {
  magazineIssues: RawMagazineIssue[];
}

const MAGAZINE_ISSUE_BY_SLUG_QUERY = /* GraphQL */ `
  query MagazineIssueBySlug($slug: String!) {
    magazineIssues(
      filters: { slug: { eq: $slug }, conversionStatus: { eq: "ready" } }
      pagination: { limit: 1 }
    ) {
      documentId
      slug
      title
      number
      date
      description
      cover { documentId url alternativeText width height mime name }
      pdf { url }
      pages(pagination: { limit: -1 }) { url width height }
      conversionStatus
      publishedAt
      publication { documentId }
    }
  }
`;

// $publicationIds narrows the archive to the block's selected publications;
// pass null/omit for "all publications".
const ALL_READY_MAGAZINE_ISSUES_QUERY = /* GraphQL */ `
  query AllReadyMagazineIssues($filters: MagazineIssueFiltersInput) {
    magazineIssues(
      filters: $filters
      sort: "date:desc"
      pagination: { limit: 100 }
    ) {
      documentId
      slug
      title
      number
      date
      description
      cover {
        documentId
        url
        alternativeText
        width
        height
        mime
        name
      }
      conversionStatus
      publishedAt
      publication { documentId }
    }
  }
`;

/**
 * getMagazineIssueBySlug — fetch a single ready magazine issue by its slug.
 *
 * Returns null when the slug does not exist or the issue is not yet ready;
 * throws when the request fails, so an outage is not served as a 404.
 *
 * @param slug - The issue slug (e.g. "edicion-1")
 */
export async function getMagazineIssueBySlug(
  slug: string
): Promise<MagazineIssue | null> {
  const data = await gql<MagazineIssueBySlugResponse>(
    MAGAZINE_ISSUE_BY_SLUG_QUERY,
    { slug },
    { tags: [`magazine-issue:${slug}`, "magazine-issues"] }
  );
  return data.magazineIssues[0] ?? null;
}

/**
 * getAllReadyMagazineIssues — fetch published + ready magazine issues for
 * the archive grid, sorted newest-first. Capped at 100 items.
 *
 * @param publicationIds - When provided and non-empty, only issues belonging
 *                         to these publications are returned (archive block
 *                         selection). Omit for all publications.
 *
 * Returns an empty array on failure (component renders the empty state).
 */
export async function getAllReadyMagazineIssues(
  publicationIds?: string[]
): Promise<MagazineIssue[]> {
  const filters: Record<string, unknown> = {
    conversionStatus: { eq: "ready" },
  };
  if (publicationIds && publicationIds.length > 0) {
    filters.publication = { documentId: { in: publicationIds } };
  }

  try {
    const data = await gql<AllMagazineIssuesResponse>(
      ALL_READY_MAGAZINE_ISSUES_QUERY,
      { filters },
      { tags: ["magazine-issues"] }
    );
    return data.magazineIssues;
  } catch (err) {
    console.error("[strapi] getAllReadyMagazineIssues() failed:", err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Document repository (stage 1 — read-only)
// ---------------------------------------------------------------------------

/** Raw category shape straight from GraphQL, pre role-key normalisation. */
interface RawDocumentCategory {
  documentId: string;
  name: string;
  slug: string;
  description: string | null;
  allowed_roles: RawAllowedRoles;
  upload_enabled: boolean;
  requires_approval: boolean;
  upload_roles: RawAllowedRoles;
}

/** Raw document shape straight from GraphQL. */
interface RawRepoDocument {
  documentId: string;
  title: string;
  publishedAt: string | null;
  file: { url: string; name: string; mime: string; size: number | null } | null;
  category: { documentId: string } | null;
}

interface DocumentRepositoryResponse {
  documentCategories: RawDocumentCategory[];
  documents: RawRepoDocument[];
}

// $categoryFilters narrows the block to the selected categories; pass
// null/omit for "all categories". Documents are fetched WITHOUT role
// filtering — role gating happens in JS in the RSC, never baked into the
// cached fetch (design doc §"Frontend: SDUI block").
const DOCUMENT_REPOSITORY_QUERY = /* GraphQL */ `
  query DocumentRepositoryData(
    $categoryFilters: DocumentCategoryFiltersInput
    $documentFilters: DocumentFiltersInput
  ) {
    documentCategories(filters: $categoryFilters, pagination: { limit: 100 }) {
      documentId
      name
      slug
      description
      allowed_roles { key }
      upload_enabled
      requires_approval
      upload_roles { key }
    }
    documents(filters: $documentFilters, pagination: { limit: -1 }) {
      documentId
      title
      publishedAt
      file { url name mime size }
      category { documentId }
    }
  }
`;

/**
 * getDocumentRepositoryData — fetch document categories (optionally narrowed
 * to the block's selected categories) plus all published documents, role
 * mapping applied at this boundary (mapAllowedRoles pattern).
 *
 * Fails open to empty arrays on error — the block renders its empty state
 * rather than crashing the page.
 *
 * @param categoryIds - When provided and non-empty, only these categories
 *                      are returned (block selection). Omit for all categories.
 */
export async function getDocumentRepositoryData(
  categoryIds?: string[]
): Promise<{ categories: DocumentCategory[]; documents: RepoDocument[] }> {
  const categoryFilters =
    categoryIds && categoryIds.length > 0
      ? { documentId: { in: categoryIds } }
      : undefined;
  const documentFilters =
    categoryIds && categoryIds.length > 0
      ? { category: { documentId: { in: categoryIds } } }
      : undefined;

  try {
    const data = await gql<DocumentRepositoryResponse>(
      DOCUMENT_REPOSITORY_QUERY,
      { categoryFilters, documentFilters },
      { tags: ["documents"] }
    );

    const categories: DocumentCategory[] = data.documentCategories.map((c) => ({
      documentId: c.documentId,
      name: c.name,
      slug: c.slug,
      description: c.description,
      allowedRoles: mapAllowedRoles(c.allowed_roles),
      uploadEnabled: c.upload_enabled,
      requiresApproval: c.requires_approval,
      uploadRoles: mapAllowedRoles(c.upload_roles),
    }));

    const documents: RepoDocument[] = data.documents
      .filter((d) => d.category !== null)
      .map((d) => ({
        documentId: d.documentId,
        title: d.title,
        file: d.file,
        categoryId: d.category!.documentId,
        publishedAt: d.publishedAt,
      }));

    return { categories, documents };
  } catch (err) {
    console.error("[strapi] getDocumentRepositoryData() failed:", err);
    return { categories: [], documents: [] };
  }
}

/** Category shape needed for the stage-2 upload authoritative re-check. */
export interface DocumentCategoryForUpload {
  uploadEnabled: boolean;
  requiresApproval: boolean;
  allowedRoles: string[];
  uploadRoles: string[];
}

interface RawDocumentCategoryForUpload {
  data: {
    upload_enabled: boolean;
    requires_approval: boolean;
    allowed_roles: RawAllowedRoles;
    upload_roles: RawAllowedRoles;
  } | null;
}

/**
 * getDocumentCategoryForUpload — REST re-fetch of ONLY the fields the
 * upload-ticket route handler (app/api/documents/upload-ticket/route.ts)
 * needs to authoritatively re-check permission (submit-form trust model:
 * never trust client-passed category config).
 *
 * `cache: "no-store"` deliberately bypasses Next's data cache — this is the
 * authoritative gate, it must never serve a stale `upload_enabled`/role
 * config. Wrapped in React's per-request `cache()` only so a single
 * route-handler invocation that reads the category twice doesn't
 * double-fetch.
 */
export const getDocumentCategoryForUpload = cache(
  async (documentId: string): Promise<DocumentCategoryForUpload | null> => {
    try {
      const res = await fetch(
        `${env.strapi.url}/api/document-categories/${encodeURIComponent(documentId)}` +
          `?populate[allowed_roles]=true&populate[upload_roles]=true`,
        {
          headers: { Authorization: `Bearer ${env.documentToken}` },
          cache: "no-store",
          signal: AbortSignal.timeout(10_000),
        }
      );
      if (!res.ok) return null;

      const json = (await res.json()) as RawDocumentCategoryForUpload;
      if (!json.data) return null;

      return {
        uploadEnabled: json.data.upload_enabled,
        requiresApproval: json.data.requires_approval,
        allowedRoles: mapAllowedRoles(json.data.allowed_roles),
        uploadRoles: mapAllowedRoles(json.data.upload_roles),
      };
    } catch (err) {
      console.error(`[strapi] getDocumentCategoryForUpload(${documentId}) failed:`, err);
      return null;
    }
  }
);

// ---------------------------------------------------------------------------
// Articles (news / events)
// ---------------------------------------------------------------------------

/** Page slice of published articles plus the pagination totals. */
export interface ArticlePage {
  articles: Article[];
  pagination: { total: number; page: number; pageSize: number; pageCount: number };
}

const ARTICLE_LIST_FIELDS = /* GraphQL */ `
  documentId
  Title
  slug
  excerpt
  image { documentId url alternativeText width height mime name }
  category
  event_date
  publishedAt
`;

// _connection variant: same collection but wrapped in { nodes, pageInfo } so
// the list block gets the total needed to build /pagina/{n} links.
const ARTICLES_QUERY = /* GraphQL */ `
  query Articles($filters: ArticleFiltersInput, $page: Int!, $pageSize: Int!) {
    articles_connection(
      filters: $filters
      sort: "publishedAt:desc"
      pagination: { page: $page, pageSize: $pageSize }
    ) {
      nodes {
        ${ARTICLE_LIST_FIELDS}
      }
      pageInfo { total page pageSize pageCount }
    }
  }
`;

const SEARCH_ARTICLES_QUERY = /* GraphQL */ `
  query SearchArticles($filters: ArticleFiltersInput, $limit: Int!) {
    articles(filters: $filters, sort: "publishedAt:desc", pagination: { limit: $limit }) {
      documentId
      Title
      slug
      category
      event_date
      publishedAt
    }
  }
`;

const ARTICLE_BY_SLUG_QUERY = /* GraphQL */ `
  query ArticleBySlug($slug: String!) {
    articles(filters: { slug: { eq: $slug } }, pagination: { limit: 1 }) {
      ${ARTICLE_LIST_FIELDS}
      content
      updatedAt
    }
  }
`;

interface ArticlesConnectionResponse {
  articles_connection: {
    nodes: Article[];
    pageInfo: { total: number; page: number; pageSize: number; pageCount: number };
  } | null;
}

interface ArticleBySlugResponse {
  articles: Article[];
}

/**
 * getArticles — published articles for the article-list block, newest first.
 *
 * @param category - "news" | "event" narrows the list; "all" (or omitted) does not.
 * @param page     - 1-based page number (virtual `/pagina/{n}` child paths).
 * @param pageSize - Items per page (block's `page_size`, 1–24 in the CMS).
 *
 * Returns an empty page on failure (the block renders its empty state).
 */
export async function getArticles({
  category = "all",
  page = 1,
  pageSize = 9,
}: {
  category?: ArticleCategoryFilter;
  page?: number;
  pageSize?: number;
}): Promise<ArticlePage> {
  const filters: Record<string, unknown> = {};
  if (category !== "all") filters.category = { eq: category };

  const empty: ArticlePage = {
    articles: [],
    pagination: { total: 0, page, pageSize, pageCount: 0 },
  };

  try {
    const data = await gql<ArticlesConnectionResponse>(
      ARTICLES_QUERY,
      { filters, page, pageSize },
      { tags: ["articles"] }
    );
    const connection = data.articles_connection;
    if (!connection) return empty;
    return { articles: connection.nodes, pagination: connection.pageInfo };
  } catch (err) {
    console.error("[strapi] getArticles() failed:", err);
    return empty;
  }
}

/** Slim article shape returned by searchArticles (no media, no body). */
export interface ArticleSearchHit {
  documentId: string;
  Title: string;
  slug: string | null;
  category: Article["category"];
  event_date: string | null;
  publishedAt: string | null;
}

/**
 * searchArticles — published articles whose title contains `q`
 * (case-insensitive, Strapi containsi), newest first. Serves the
 * /api/articles/search route handler; short 5-minute cache per distinct
 * query. Returns [] on failure — search never breaks the page.
 */
export async function searchArticles(q: string, limit = 8): Promise<ArticleSearchHit[]> {
  try {
    const data = await gql<{ articles: ArticleSearchHit[] | null }>(
      SEARCH_ARTICLES_QUERY,
      { filters: { Title: { containsi: q } }, limit },
      { revalidate: 300, tags: ["articles"] }
    );
    return data.articles ?? [];
  } catch (err) {
    console.error("[strapi] searchArticles() failed:", err);
    return [];
  }
}

/**
 * getArticleBySlug — fetch a single published article (with body) by slug.
 * Returns null when the slug does not exist or is unpublished; throws when the
 * request fails, so an outage is not served as a 404.
 */
export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const data = await gql<ArticleBySlugResponse>(
    ARTICLE_BY_SLUG_QUERY,
    { slug },
    { tags: [`article:${slug}`, "articles"] }
  );
  return data.articles[0] ?? null;
}

// ---------------------------------------------------------------------------
// Sitemap sources (app/sitemap.ts)
// ---------------------------------------------------------------------------

/** Sitemap entry source: a public, active page route. */
export interface IndexableRoute {
  path: string;
  lastModified: string | null;
}

const INDEXABLE_ROUTES_QUERY = /* GraphQL */ `
  query IndexableRoutes {
    routes(filters: { active: { eq: true } }, pagination: { limit: -1 }) {
      path
      type
      visibility
      updatedAt
      allowed_roles { key }
      page { documentId updatedAt }
    }
  }
`;

interface IndexableRoutesResponse {
  routes: Array<{
    path: string;
    type: "page" | "section" | "header";
    visibility?: string | null; // GraphQL serialises the enum as 'requires_login' (no hyphens allowed)
    updatedAt: string | null;
    allowed_roles?: RawAllowedRoles;
    page: { documentId: string; updatedAt: string | null } | null;
  }>;
}

/**
 * getIndexableRoutes — public, active page routes for the sitemap.
 *
 * Visibility/role filtering happens in JS, NOT in GraphQL: the visibility
 * enum serialises as `requires_login` (underscore gotcha), so we normalise
 * with normalizeVisibility() first. Only `type: page` routes with a page,
 * public visibility and no role restriction are indexable.
 *
 * Returns an empty array on failure (the sitemap degrades to fixed entries).
 */
export async function getIndexableRoutes(): Promise<IndexableRoute[]> {
  try {
    const data = await gql<IndexableRoutesResponse>(INDEXABLE_ROUTES_QUERY, undefined, {
      tags: ["routes", "pages"],
    });
    return data.routes
      .filter(
        (r) =>
          r.type === "page" &&
          normalizeVisibility(r.visibility) === "public" &&
          mapAllowedRoles(r.allowed_roles).length === 0 &&
          r.page !== null
      )
      .map((r) => ({
        path: r.path,
        lastModified: r.page?.updatedAt ?? r.updatedAt ?? null,
      }));
  } catch (err) {
    console.error("[strapi] getIndexableRoutes() failed:", err);
    return [];
  }
}

/** Sitemap entry source: a published article. */
export interface SitemapArticle {
  slug: string;
  lastModified: string | null;
}

const SITEMAP_ARTICLES_QUERY = /* GraphQL */ `
  query SitemapArticles {
    articles(sort: "publishedAt:desc", pagination: { limit: -1 }) {
      slug
      updatedAt
    }
  }
`;

interface SitemapArticlesResponse {
  articles: Array<{ slug: string | null; updatedAt: string | null }>;
}

/**
 * getSitemapArticles — every published article slug for the sitemap.
 * Articles without a slug are skipped (no URL to index).
 *
 * Returns an empty array on failure (the sitemap degrades gracefully).
 */
export async function getSitemapArticles(): Promise<SitemapArticle[]> {
  try {
    const data = await gql<SitemapArticlesResponse>(SITEMAP_ARTICLES_QUERY, undefined, {
      tags: ["articles"],
    });
    return data.articles.flatMap((a) =>
      a.slug ? [{ slug: a.slug, lastModified: a.updatedAt ?? null }] : []
    );
  } catch (err) {
    console.error("[strapi] getSitemapArticles() failed:", err);
    return [];
  }
}
