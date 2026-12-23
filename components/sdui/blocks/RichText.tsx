import type { RichTextProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";
import MarkdownContent from "../MarkdownContent";

export default function RichText({ content }: RichTextProps) {
  if (!content) return null;

  return (
    <BlockShell>
      <MarkdownContent
        content={content}
        className="prose prose-lg max-w-[46rem] [&>:first-child]:mt-0 [&>:last-child]:mb-0"
      />
    </BlockShell>
  );
}
