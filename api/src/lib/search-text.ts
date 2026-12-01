// VM-001-FR-063: search text is matched literally. Prisma's `contains` becomes a SQL LIKE pattern and does not escape
// its wildcards, so `%`, `_` and the escape character itself are escaped here (backslash is PostgreSQL's LIKE escape).
export function literalText(text: string): string {
  return text.replace(/[\\%_]/g, (character) => `\\${character}`);
}
