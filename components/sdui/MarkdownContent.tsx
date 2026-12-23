import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import { SAFE_HTML, isAllowedEmbed } from "@/lib/safe-html";

const VIDEO_EXT = /\.(mp4|webm|ogg|mov)(\?.*)?$/i;

interface MarkdownContentProps {
  content: string;
  /** Wrapper classes; callers provide their own `prose` scale/spacing. */
  className?: string;
}

/**
 * MarkdownContent — shared markdown renderer for richtext block fields.
 *
 * Same pipeline as the RichText block (GFM + the raw HTML that
 * lib/safe-html.ts allows + video links rendered as <video>). Extracted so Accordion/Tabs panels render
 * markdown exactly like RichText does. Usable from both server and client
 * components.
 */
export default function MarkdownContent({ content, className }: MarkdownContentProps) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        // SAFE_HTML adds the prefix to every id; twice would break footnotes.
        remarkRehypeOptions={{ clobberPrefix: "" }}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, SAFE_HTML]]}
        urlTransform={(url) => (url.startsWith("tel:") ? url : defaultUrlTransform(url))}
        components={{
          a({ href, children, ...props }) {
            if (href && VIDEO_EXT.test(href)) {
              return (
                <video
                  controls
                  preload="metadata"
                  className="w-full rounded-lg my-4"
                >
                  <source src={href} />
                  {children}
                </video>
              );
            }
            if (href?.startsWith("#")) {
              return (
                <a {...props} href={`#user-content-${href.slice(1)}`}>
                  {children}
                </a>
              );
            }
            return (
              <a href={href} {...props} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
          iframe({ src, title, width, height }) {
            if (!src || !isAllowedEmbed(src)) return null;
            return (
              <iframe
                src={src}
                title={title ?? "Contenido incrustado"}
                width={width}
                height={height}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
                allowFullScreen
                className="max-w-full"
              />
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
