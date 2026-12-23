import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DocumentRepositoryClient } from "@/components/sdui/blocks/DocumentRepositoryClient";

const render = (hasFile: boolean) =>
  renderToStaticMarkup(
    <DocumentRepositoryClient
      maxUploadMb={15}
      categories={[
        {
          documentId: "c1",
          name: "Reglamentos",
          description: null,
          canRead: true,
          canUpload: false,
          documents: [
            { documentId: "d1", title: "Reglamento", publishedAt: "2026-12-22T12:00:00Z", fileSize: hasFile ? 240 : null, hasFile },
          ],
        },
      ]}
    />
  );

describe("DocumentRepositoryClient", () => {
  it("links a document to its download, with its size", () => {
    const html = render(true);
    expect(html).toContain('href="/api/documents/d1"');
    expect(html).toContain("240 KB");
    expect(html).not.toContain("Archivo no disponible");
  });

  it("says so when a document has no file, instead of calling it a PDF", () => {
    const html = render(false);
    expect(html).toContain("Archivo no disponible");
    expect(html).not.toContain("PDF");
    expect(html).not.toContain("/api/documents/");
  });
});
