import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    // lib/env.ts fails fast on missing variables; none of these are real.
    env: {
      PREVIEW_SECRET: "test-preview-secret",
      STRAPI_URL: "http://cms.test:1337",
      STRAPI_PUBLIC_URL: "http://cms.test",
      STRAPI_API_TOKEN: "test-strapi-api-token",
      FORM_SUBMIT_TOKEN: "test-form-submit-token",
      AUTH_SECRET: "test",
      AUTH_URL: "http://site.test",
      GOOGLE_CLIENT_ID: "test",
      GOOGLE_CLIENT_SECRET: "test",
      REVALIDATE_SECRET: "test-revalidate-secret",
      MAGAZINE_TRACK_TOKEN: "test-magazine-track-token",
      SITE_USER_TOKEN: "test-site-user-token",
      DOCUMENT_TOKEN: "test-document-token",
      DOCUMENT_ACCESS_SECRET: "test",
    },
  },
});
