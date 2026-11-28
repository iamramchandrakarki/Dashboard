export type CsvValue = string | number | null | undefined;

export type CsvColumn<T> = {
  header: string;
  value: (row: T) => CsvValue;
};

const FORMULA_PREFIX = /^[\s]*[=+\-@]/;

function neutralizeFormula(value: string): string {
  const startsWithControl = value.startsWith('\t') || value.startsWith('\r');
  return startsWithControl || FORMULA_PREFIX.test(value) ? `'${value}` : value;
}

export function escapeCsvCell(value: CsvValue): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const text = neutralizeFormula(raw);

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

export function serializeCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
  const header = columns.map((column) => escapeCsvCell(column.header)).join(',');
  const body = rows.map((row) =>
    columns.map((column) => escapeCsvCell(column.value(row))).join(','),
  );

  return `\uFEFF${[header, ...body].join('\r\n')}\r\n`;
}

export function downloadCsv(filename: string, contents: string): void {
  const blob = new Blob([contents], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();

  // Firefox and Safari need the object URL to outlive the click task.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
