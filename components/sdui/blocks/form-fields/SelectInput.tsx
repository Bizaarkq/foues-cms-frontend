"use client";
import type { FieldError, UseFormRegister, FieldValues } from "react-hook-form";
import type { FormFieldDef } from "@/types/forms";
import { parseOptions } from "@/lib/build-zod-schema";

interface Props {
  field: FormFieldDef;
  register: UseFormRegister<FieldValues>;
  error?: FieldError;
}

export function SelectInput({ field, register, error }: Props) {
  const options = parseOptions(field.options);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={field.name} className="text-sm font-medium text-[var(--color-foues-text-body)]">
        {field.label}{field.required ? " *" : ""}
      </label>
      <select
        id={field.name}
        disabled={options.length === 0}
        {...register(field.name)}
        className="min-h-12 rounded-[var(--radius-foues-control)] border border-[var(--color-foues-border-input)] bg-[var(--color-foues-input-bg)] px-4 py-2.5 text-base text-[var(--color-foues-input-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-foues-input-focus-ring)] disabled:bg-[var(--color-foues-surface-sunken)]"
      >
        <option value="">— Seleccionar —</option>
        {options.map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
      {error ? <p className="text-sm text-[var(--color-foues-state-error)]">{error.message}</p> : null}
    </div>
  );
}
