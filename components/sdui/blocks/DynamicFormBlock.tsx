import type { FormBlockProps } from "@/types/blocks";
import { submitForm } from "@/app/actions/submit-form";
import DynamicFormLoader from "./DynamicFormLoader";
import { BlockShell } from "@/components/ui/BlockShell";

export default function DynamicFormBlock({ title, submit_label, form }: FormBlockProps) {
  if (!form) return null;

  const formDef = {
    documentId: form.documentId,
    title: title ?? form.title,
    description: form.description,
    submit_label: submit_label ?? form.submit_label,
    success_message: form.success_message,
    error_message: form.error_message,
    fields: form.fields,
  };

  return (
    <BlockShell>
      <div className="max-w-2xl rounded-[var(--radius-foues-panel)] border border-[var(--color-foues-hairline)] bg-[var(--color-foues-surface-raised)] p-6 md:p-10">
        <DynamicFormLoader formDef={formDef} action={submitForm} />
      </div>
    </BlockShell>
  );
}
