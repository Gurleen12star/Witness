export type Table = { name: string; columns: string[]; rows: string[][] };
/** The tables a SQL problem sets up, read from its CREATE and INSERT statements. */
export function tablesIn(setup: string): Table[] {
  const tables = new Map<string, Table>();
  for (const [, name = "", body = ""] of setup.matchAll(/CREATE TABLE (\w+)\s*\(([\s\S]*?)\);/gi))
    tables.set(name, {
      name,
      // `PRIMARY KEY (a, b)` is a rule, not a column.
      columns: body
        .replace(/\([^)]*\)/g, "")
        .split(",")
        .map((part) => part.trim())
        .filter((part) => part && !/^(?:primary|foreign|unique|check|constraint)\b/i.test(part))
        .map((part) => part.split(/\s+/)[0] ?? ""),
      rows: [],
    });
  for (const [, name = "", body = ""] of setup.matchAll(
    /INSERT INTO (\w+)[^;]*?VALUES\s*([\s\S]*?);/gi,
  ))
    for (const [, row = ""] of body.matchAll(/\(((?:'(?:[^']|'')*'|[^()'])*)\)/g))
      tables
        .get(name)
        ?.rows.push(
          (row.match(/'(?:[^']|'')*'|[^,]+/g) ?? []).map((cell) =>
            cell.trim().replace(/^'|'$/g, "").replaceAll("''", "'"),
          ),
        );
  return [...tables.values()].filter((table) => table.rows.length > 0);
}
