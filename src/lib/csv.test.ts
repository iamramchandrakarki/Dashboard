import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadCsv, escapeCsvCell, serializeCsv } from './csv';

const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: originalCreateObjectURL,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: originalRevokeObjectURL,
  });
});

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
    expect(escapeCsvCell('\uFEFF=SUM(A1)')).toBe("'\uFEFF=SUM(A1)");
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

  it('keeps the CSV object URL alive until after the download click', () => {
    vi.useFakeTimers();
    const createObjectURL = vi.fn(() => 'blob:vendor-csv');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    });
    let linkWasConnected = false;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      function (this: HTMLAnchorElement) {
        linkWasConnected = this.isConnected;
      },
    );

    downloadCsv('vendors.csv', 'Vendor\r\nAster Cloud\r\n');

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(linkWasConnected).toBe(true);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:vendor-csv');
    expect(document.querySelector('a[download]')).toBeNull();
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
