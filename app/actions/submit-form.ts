"use server";
import { cache } from "react";
import { env } from "@/lib/env";
import { buildZodSchema, sanitizeFields } from "@/lib/build-zod-schema";
import { LIVE_EDITOR_HEADER } from "@/lib/live-editor";
import type { FormFieldDef } from "@/types/forms";
import { headers } from "next/headers";

export interface SubmitFormResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

// Per-request cached re-fetch of trusted form fields — never trust client-passed fields (server-cache-react)
interface FormMeta { fields: FormFieldDef[]; title: string }

const UNAVAILABLE =
  "El servicio no está disponible en este momento. Inténtalo de nuevo en unos minutos.";

const REJECTED = "No pudimos guardar tu respuesta. Comunícate con la facultad.";

/** Null when the CMS confirms that the form no longer exists; throws when it fails. */
const getFormMeta = cache(async (formId: string): Promise<FormMeta | null> => {
  const res = await fetch(
    `${env.strapi.url}/api/forms/${formId}?populate=fields`,
    {
      headers: { Authorization: `Bearer ${env.strapi.formSubmitToken}` },
      // Validate against the form as it is now: a cached definition rejects
      // or drops answers to fields the editor has just changed.
      cache: "no-store",
    }
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Strapi form request failed: HTTP ${res.status}`);
  const json = await res.json() as { data: { fields: FormFieldDef[]; title: string } | null };
  if (!json.data) return null;
  return { fields: json.data.fields, title: json.data.title };
});

export async function submitForm(input: { formId: string; data: unknown }): Promise<SubmitFormResult> {
  try {
    const headersList = await headers();
    if (headersList.has(LIVE_EDITOR_HEADER)) {
      return { ok: false, error: "No se pueden enviar formularios desde el editor visual." };
    }

    if (!input.formId || typeof input.formId !== "string") {
      return { ok: false, error: "Formulario inválido." };
    }

    const meta = await getFormMeta(input.formId);
    if (!meta) return { ok: false, error: "Este formulario ya no está disponible." };
    const { fields, title: formTitle } = meta;

    const schema = buildZodSchema(sanitizeFields(fields));
    const parsed = schema.safeParse(input.data);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const [field, issues] of Object.entries(parsed.error.flatten().fieldErrors)) {
        fieldErrors[field] = (issues as string[])?.[0] ?? "Inválido";
      }
      return { ok: false, error: "Datos inválidos.", fieldErrors };
    }

    const ip = headersList.get("x-forwarded-for") ?? headersList.get("x-real-ip") ?? "unknown";

    const res = await fetch(`${env.strapi.url}/api/form-submissions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.strapi.formSubmitToken}`,
      },
      body: JSON.stringify({
        data: {
          form_id: input.formId,
          form_title: formTitle,
          data: parsed.data,
          submitted_at: new Date().toISOString(),
          ip_address: ip,
        },
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "(unreadable)");
      console.error(`[submitForm] Strapi POST failed: HTTP ${res.status} — ${body}`);
      // Missing permission or wrong data stay the same however often it is sent.
      const canRetry = res.status >= 500 || res.status === 408 || res.status === 429;
      return { ok: false, error: canRetry ? UNAVAILABLE : REJECTED };
    }
    return { ok: true };
  } catch (err) {
    console.error("[submitForm] failed:", err);
    return { ok: false, error: UNAVAILABLE };
  }
}
