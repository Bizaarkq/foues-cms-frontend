import type { MissionVisionProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";

export default function MissionVision({
  mission_title,
  mission_text,
  vision_title,
  vision_text,
}: MissionVisionProps) {
  return (
    <BlockShell tone="tinted">
      <div className="grid gap-10 @3xl:grid-cols-2 @3xl:gap-0">
        <Statement title={mission_title} text={mission_text} />
        <Statement
          title={vision_title}
          text={vision_text}
          className="@3xl:border-l @3xl:border-[var(--color-foues-hairline)] @3xl:pl-12"
        />
      </div>
    </BlockShell>
  );
}

function Statement({ title, text, className = "" }: { title: string; text: string; className?: string }) {
  return (
    <div className={`@3xl:pr-12 ${className}`}>
      <h2 className="text-[length:var(--block-heading)] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--color-foues-heading)]">
        {title}
      </h2>
      <p className="mt-4 text-pretty text-lg leading-relaxed text-[var(--color-foues-text-body)]">{text}</p>
    </div>
  );
}
