/** Cells copied from a spreadsheet arrive as words with tabs between them and a line per row.
 *  This turns that into a Markdown table, first row as the heading, or gives back null when the
 *  text is not shaped like copied cells, so an ordinary paste is left alone. */
export function spreadsheetTable(text: string): string | null {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
  if (lines.length < 2) return null;
  const rows = lines.map((line) => line.split('\t'));
  if (rows.some((row) => row.length < 2)) return null;
  if (rows.every((row) => !row[0]!.trim())) return null; // lines of code that start with a tab
  const width = Math.max(...rows.map((row) => row.length));
  const cell = (value: string) => value.trim().replace(/\\/g, '\\\\').replace(/\|/g, '\\|');
  const row = (cells: string[]) => `| ${Array.from({ length: width }, (_, i) => cell(cells[i] ?? '')).join(' | ')} |`;
  return [row(rows[0]!), `| ${Array.from({ length: width }, () => '---').join(' | ')} |`, ...rows.slice(1).map(row)].join('\n');
}
