/** CSV helpers with spreadsheet-formula injection neutralization. */

export function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const raw = typeof value === "string" ? value : String(value);
  // Neutralize spreadsheet formula injection without dropping user text.
  const text = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${text.replaceAll('"', '""')}"`;
}

export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const lines = [columns.map(escapeCell).join(",")];
  for (const row of rows) {
    lines.push(columns.map((column) => escapeCell(row[column])).join(","));
  }
  // UTF-8 BOM keeps Indonesian characters readable in spreadsheet apps.
  return `\uFEFF${lines.join("\r\n")}`;
}
