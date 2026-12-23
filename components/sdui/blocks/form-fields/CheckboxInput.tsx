"use client";
import type { FieldError, UseFormRegister, FieldValues } from "react-hook-form";
import type { FormFieldDef } from "@/types/forms";

interface Props {
  field: FormFieldDef;
  register: UseFormRegister<FieldValues>;
  error?: FieldError;
}

export function CheckboxInput({ field, register, error }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex items-center min-h-8 gap-3 text-base text-[var(--color-foues-text-body)] cursor-pointer">
        <input
          id={field.name}
          type="checkbox"
          {...register(field.name)}
          className="rounded border-[var(--color-foues-border-input)] text-[var(--color-foues-input-checked)] focus:ring-[var(--color-foues-input-focus-ring)]"
        />
        {field.label}{field.required ? " *" : ""}
      </label>
      {error ? <p className="text-sm text-[var(--color-foues-state-error)]">{error.message}</p> : null}
    </div>
  );
}
