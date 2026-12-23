import type { InfoCardProps } from "@/types/blocks";
import { ButtonLink, kindFromVariant } from "@/components/ui/Button";
import { SplitPanel } from "@/components/ui/SplitPanel";
import MarkdownContent from "../MarkdownContent";

export default function InfoCard({ title, body, cta }: InfoCardProps) {
  return (
    <SplitPanel title={title}>
      {body && <MarkdownContent content={body} className="prose max-w-none md:prose-lg" />}
      {cta && (
        <div className="mt-6">
          <ButtonLink label={cta.label} url={cta.url} kind={kindFromVariant(cta.variant)} />
        </div>
      )}
    </SplitPanel>
  );
}
