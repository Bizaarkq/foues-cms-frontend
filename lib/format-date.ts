const DAY: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" };

/**
 * Formats a CMS date the same way on the server (UTC) and in any browser.
 * A date without a time ("2026-12-01") is that calendar day everywhere; a
 * moment ("2026-12-01T02:00:00Z") is shown on its day in El Salvador.
 */
export function formatDate(iso: string, options: Intl.DateTimeFormatOptions = DAY): string {
  const timeZone = iso.includes("T") ? "America/El_Salvador" : "UTC";
  return new Intl.DateTimeFormat("es-SV", { ...options, timeZone }).format(new Date(iso));
}
