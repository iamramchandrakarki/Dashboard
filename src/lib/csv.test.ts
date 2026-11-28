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

  it('neutralizes formulas after leading whitespace, tabs and carriage returns', () => {
    expect(escapeCsvCell('\t\t=SUM(A1)')).toBe("'\t\t=SUM(A1)");
    expect(escapeCsvCell('\r\n=SUM(A1)')).toBe('"\'\r\n=SUM(A1)"');
    expect(escapeCsvCell(' \t @cmd')).toBe("' \t @cmd");
    expect(escapeCsvCell('safe=SUM(A1)')).toBe('safe=SUM(A1)');
  });

  it('preserves Unicode, quotes, commas and multiline text', () => {
    expect(escapeCsvCell('Zoë 東京, "ops"')).toBe('"Zoë 東京, ""ops"""');
    expect(escapeCsvCell('line one\r\nline two')).toBe('"line one\r\nline two"');
    expect(
      serializeCsv(
        [{ name: 'Zoë 東京', note: 'line one\nline two' }],
        [
          { header: 'Name', value: (row) => row.name },
          { header: 'Note', value: (row) => row.note },
        ],
      ),
    ).toBe('\uFEFFName,Note\r\nZoë 東京,"line one\nline two"\r\n');
  });

  it('handles empty values', () => {
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(undefined)).toBe('');
    expect(escapeCsvCell('')).toBe('');
    expect(
      serializeCsv(
        [{ name: '', note: null }],
        [
          { header: 'Name', value: (row) => row.name },
          { header: 'Note', value: (row) => row.note },
        ],
      ),
    ).toBe('\uFEFFName,Note\r\n,\r\n');
  });
});
