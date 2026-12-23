import type { TableBlockData, TableBlockProps } from "@/types/blocks";
import { BlockShell } from "@/components/ui/BlockShell";

/**
 * DataTable — pure RSC renderer for the blocks.table JSON payload.
 * The data is authored in the Strapi table-editor custom field, so it should
 * already match { headers, rows } — but the frontend never trusts it blindly
 * (decision #4): malformed data renders nothing, ragged rows are padded or
 * truncated to header length.
 */

function toCellText(cell: unknown): string {
  if (typeof cell === "string") return cell;
  if (typeof cell === "number" || typeof cell === "boolean") return String(cell);
  return "";
}

function normalizeTableData(data: unknown): TableBlockData | null {
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;

  const { headers, rows } = data as { headers?: unknown; rows?: unknown };
  if (!Array.isArray(headers) || headers.length === 0) return null;

  const safeHeaders = headers.map(toCellText);
  const safeRows = (Array.isArray(rows) ? rows : [])
    .filter((row): row is unknown[] => Array.isArray(row))
    .map((row) =>
      safeHeaders.map((_, col) => toCellText(row[col]))
    );

  return { headers: safeHeaders, rows: safeRows };
}

export default function DataTable({ title, description, data }: TableBlockProps) {
  const table = normalizeTableData(data);
  if (!table) return null;

  return (
    <BlockShell title={title} subtitle={description}>
      <div
        className="overflow-x-auto bg-[var(--color-foues-surface-raised)] rounded-[var(--radius-foues-card)] border"
        style={{ borderColor: "var(--color-foues-hairline)" }}
      >
        <table className="w-full border-collapse text-left text-sm sm:text-base">
          <thead>
            <tr className="bg-[var(--color-foues-tint)]">
              {table.headers.map((header, i) => (
                <th
                  key={i}
                  scope="col"
                  className="whitespace-nowrap px-5 py-4 font-semibold text-[var(--color-foues-heading)]"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className="border-t"
                style={{
                  borderColor: "var(--color-foues-hairline)",
                }}
              >
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className="px-5 py-4 align-top"
                    style={{ color: "var(--color-foues-text-body)" }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </BlockShell>
  );
}
