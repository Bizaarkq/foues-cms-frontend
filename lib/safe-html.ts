import { defaultSchema, type Options } from "rehype-sanitize";

/** Players and maps that can be embedded in a text: host and start of the path. */
const EMBEDS = [
  ["www.youtube.com", "/embed/"],
  ["www.youtube-nocookie.com", "/embed/"],
  ["player.vimeo.com", "/video/"],
  ["www.google.com", "/maps/embed"],
];

/** Compares the address as the browser will read it, with "../" already resolved. */
export function isAllowedEmbed(src: string): boolean {
  if (!URL.canParse(src)) return false;
  const { protocol, host, pathname } = new URL(src);
  return (
    protocol === "https:" &&
    EMBEDS.some(([site, path]) => host === site && (path.endsWith("/") ? pathname.startsWith(path) : pathname === path))
  );
}

/**
 * HTML allowed in CMS texts: formatting, images, videos and the embeds above.
 * Ids get a "user-content-" prefix, so they cannot replace page globals.
 * An editor account must not be able to run code in the visitors' browsers.
 */
export const SAFE_HTML: Options = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), "u", "mark", "figure", "figcaption", "video", "source", "iframe"],
  // MarkdownContent lets phone links through react-markdown's own filter too.
  protocols: { ...defaultSchema.protocols, href: [...(defaultSchema.protocols?.href ?? []), "tel"] },
  attributes: {
    ...defaultSchema.attributes,
    video: ["src", "poster", "width", "height", "controls"],
    source: ["src", "type"],
    // MarkdownContent also checks the address with isAllowedEmbed().
    iframe: ["src", "title", "width", "height", "allowFullScreen"],
  },
};
