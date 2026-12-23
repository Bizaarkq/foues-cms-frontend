"use client";
import { useForm, type FieldValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useTransition, useState } from "react";
import { buildZodSchema, sanitizeFields } from "@/lib/build-zod-schema";
import type { FormDefinition } from "@/types/forms";
import { buttonClass } from "@/components/ui/Button";
import type { SubmitFormResult } from "@/app/actions/submit-form";
import { TextInput } from "./form-fields/TextInput";
import { NumberInput } from "./form-fields/NumberInput";
import { TextareaInput } from "./form-fields/TextareaInput";
import { SelectInput } from "./form-fields/SelectInput";
import { CheckboxInput } from "./form-fields/CheckboxInput";
import { RadioInput } from "./form-fields/RadioInput";
import { DateInput } from "./form-fields/DateInput";
import type { FormFieldDef } from "@/types/forms";

function renderField(
  field: FormFieldDef,
  register: ReturnType<typeof useForm>["register"],
  errors: ReturnType<typeof useForm>["formState"]["errors"]
) {
  const error = errors[field.name] as import("react-hook-form").FieldError | undefined;
  switch (field.field_type) {
    case "text": case "email": case "tel":
      return <TextInput key={field.name} field={field} register={register} error={error} />;
    case "number":
      return <NumberInput key={field.name} field={field} register={register} error={error} />;
    case "textarea":
      return <TextareaInput key={field.name} field={field} register={register} error={error} />;
    case "select":
      return <SelectInput key={field.name} field={field} register={register} error={error} />;
    case "checkbox":
      return <CheckboxInput key={field.name} field={field} register={register} error={error} />;
    case "radio":
      return <RadioInput key={field.name} field={field} register={register} error={error} />;
    case "date":
      return <DateInput key={field.name} field={field} register={register} error={error} />;
    default:
      return null;
  }
}

const REQUEST_FAILED_MESSAGE =
  "No se pudo enviar el formulario. Espera un momento e inténtalo de nuevo.";
const FORM_CHANGED_MESSAGE =
  "El formulario cambió. Recarga la página para completar los campos nuevos.";

const SUCCESS_MESSAGE = "Formulario enviado correctamente.";
const focus = (element: HTMLElement | null) => element?.focus();

type Status = "idle" | "submitting" | "success" | "error";

interface Props {
  formDef: FormDefinition;
  action: (input: { formId: string; data: unknown }) => Promise<SubmitFormResult>;
}

export default function DynamicForm({ formDef, action }: Props) {
  const fields = useMemo(() => sanitizeFields(formDef.fields), [formDef.fields]);
  const schema = useMemo(() => buildZodSchema(fields), [fields]);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<FieldValues>({
    resolver: zodResolver(schema),
  });
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState<string | null>(null);

  function onSubmit(data: FieldValues) {
    startTransition(async () => {
      setStatus("submitting");
      let result: SubmitFormResult;
      try {
        result = await action({ formId: formDef.documentId, data });
      } catch {
        // The action rejects when the request itself fails (network, 429 from
        // proxy.ts). Uncaught, it would replace the page with the error screen.
        setStatus("error");
        setServerError(formDef.error_message ?? REQUEST_FAILED_MESSAGE);
        return;
      }
      if (result.ok) {
        setStatus("success");
      } else {
        const formChanged = Object.keys(result.fieldErrors ?? {}).some(
          (name) => !fields.some((field) => field.name === name)
        );
        if (result.fieldErrors) {
          for (const [name, message] of Object.entries(result.fieldErrors)) {
            setError(name, { type: "server", message });
          }
        }
        setStatus("error");
        setServerError(formChanged ? FORM_CHANGED_MESSAGE : result.error ?? formDef.error_message ?? "Error al enviar el formulario.");
      }
    });
  }

  if (status === "success") {
    // The message replaces the form, which can leave the reader further down
    // the page; focusing it scrolls to it and announces it.
    return (
      <p ref={focus} role="status" tabIndex={-1} className="scroll-mt-32 text-[var(--color-foues-state-success)] font-medium outline-none">
        {formDef.success_message || SUCCESS_MESSAGE}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      {formDef.title ? <h2 className="mb-2 text-balance text-[length:var(--block-heading)] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--color-foues-heading)]">{formDef.title}</h2> : null}
      {fields.map(field => renderField(field, register, errors))}
      {status === "error" ? <p role="alert" className="text-[var(--color-foues-state-error)] text-sm">{serverError}</p> : null}
      <button
        type="submit"
        disabled={isPending}
        className={`${buttonClass("primary")} self-start disabled:pointer-events-none disabled:opacity-50`}
      >
        {isPending ? "Enviando…" : (formDef.submit_label || "Enviar")}
      </button>
    </form>
  );
}
