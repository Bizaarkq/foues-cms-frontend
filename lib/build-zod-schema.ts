import { z } from "zod";
import type { FormFieldDef } from "@/types/forms";

export function parseOptions(raw: string | null): string[] {
  if (!raw) return [];
  return raw.split("\n").map(s => s.trim()).filter(Boolean);
}

/**
 * Drops fields that cannot be rendered or validated — today that means
 * select/radio without options (a CMS content mistake). Never throws:
 * a misconfigured field must degrade to a warning, not crash the page.
 * Both DynamicForm (render) and the submit action (validation) must use
 * this so client and server agree on the effective field set.
 */
export function sanitizeFields(fields: FormFieldDef[]): FormFieldDef[] {
  return fields.filter((field) => {
    if (
      (field.field_type === "select" || field.field_type === "radio") &&
      parseOptions(field.options).length === 0
    ) {
      console.warn(
        `[forms] Field "${field.name}" (${field.field_type}) has no options defined — skipping it.`
      );
      return false;
    }
    return true;
  });
}

/**
 * Browsers submit "" for an untouched input and react-hook-form yields null
 * for a radio group with nothing selected. Both mean "no answer".
 */
function emptyToUndefined(value: unknown): unknown {
  return value === "" || value === null ? undefined : value;
}

/** Validation for a field that has an answer; emptiness is handled by the caller. */
function answerSchema(field: FormFieldDef): z.ZodTypeAny {
  switch (field.field_type) {
    case "email":
      return z.string().email("Correo electrónico inválido");
    case "number":
      return z.coerce.number("Número inválido");
    case "date":
      return z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");
    case "select":
    case "radio": {
      const opts = parseOptions(field.options);
      return z.string().refine((v) => opts.includes(v), "Opción inválida");
    }
    default: {
      let schema = z.string();
      if (field.max_length) schema = schema.max(field.max_length, `Máximo ${field.max_length} caracteres`);
      if (field.min_length) schema = schema.min(field.min_length, `Mínimo ${field.min_length} caracteres`);
      return schema;
    }
  }
}

/**
 * Pass fields through sanitizeFields() first. Unknown keys are dropped rather
 * than rejected: a page cached before a field was removed must still submit.
 */
export function buildZodSchema(fields: FormFieldDef[]): z.ZodObject<z.ZodRawShape> {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const field of fields) {
    const requiredMessage = `${field.label} es requerido`;

    if (field.field_type === "checkbox") {
      shape[field.name] = field.required
        ? z.boolean(requiredMessage).refine((v) => v, requiredMessage)
        : z.boolean().optional();
      continue;
    }

    const answer = answerSchema(field);
    shape[field.name] = z.preprocess(
      emptyToUndefined,
      field.required
        ? z.any().refine((v) => v !== undefined, { message: requiredMessage, abort: true }).pipe(answer)
        : answer.optional()
    );
  }
  return z.object(shape);
}
