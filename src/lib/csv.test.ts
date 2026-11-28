import { describe, expect, it } from 'vitest';
import { escapeCsvCell, serializeCsv } from './csv';

describe('CSV serialization', () => {
  it('writes a BOM, a header and CRLF rows', () => {
    const csv = serializeCsv(
      [{ name: 'Aster Cloud', rating: 68 }],
      [
        { header: 'Vendor', value: (row) => row.name },
        { header: 'Rating', value: (row) => row.rating },
      ],
    );

    expect(csv).toBe('\uFEFFVendor,Rating\r\nAster Cloud,68\r\n');
  });

  it('quotes commas, quotes and newlines', () => {
    expect(escapeCsvCell('A, B')).toBe('"A, B"');
    expect(escapeCsvCell('A "quote"')).toBe('"A ""quote"""');
    expect(escapeCsvCell('line one\nline two')).toBe('"line one\nline two"');
  });

  it('neutralizes formula and control-character prefixes', () => {
    expect(escapeCsvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(escapeCsvCell('+cmd')).toBe("'+cmd");
    expect(escapeCsvCell('-2+3')).toBe("'-2+3");
    expect(escapeCsvCell('@import')).toBe("'@import");
    expect(escapeCsvCell('   =SUM(A1)')).toBe("'   =SUM(A1)");
    expect(escapeCsvCell('\t=SUM(A1)')).toBe("'\t=SUM(A1)");
    expect(escapeCsvCell('\r=SUM(A1)')).toBe('"\'\r=SUM(A1)"');
  });

  it('handles empty values', () => {
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(undefined)).toBe('');
  });
});
