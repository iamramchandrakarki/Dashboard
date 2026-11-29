import { describe, expect, it } from 'vitest';
import { buildPaginationItems } from './pagination';

describe('buildPaginationItems', () => {
  it('returns all pages when totalPages is 5 or fewer', () => {
    expect(buildPaginationItems(1, 0)).toEqual([1]);
    expect(buildPaginationItems(1, 1)).toEqual([1]);
    expect(buildPaginationItems(2, 3)).toEqual([1, 2, 3]);
    expect(buildPaginationItems(4, 4)).toEqual([1, 2, 3, 4]);
    expect(buildPaginationItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('bounds large page counts to at most 5 items with ellipses', () => {
    expect(buildPaginationItems(1, 6)).toEqual([1, 2, 3, 'ellipsis-end', 6]);
    expect(buildPaginationItems(3, 6)).toEqual([1, 2, 3, 'ellipsis-end', 6]);
    expect(buildPaginationItems(4, 6)).toEqual([1, 'ellipsis-start', 4, 5, 6]);
    expect(buildPaginationItems(1, 25)).toEqual([1, 2, 3, 'ellipsis-end', 25]);
    expect(buildPaginationItems(12, 25)).toEqual([
      1,
      'ellipsis-start',
      12,
      'ellipsis-end',
      25,
    ]);
    expect(buildPaginationItems(25, 25)).toEqual([
      1,
      'ellipsis-start',
      23,
      24,
      25,
    ]);
    expect(buildPaginationItems(120, 250)).toEqual([
      1,
      'ellipsis-start',
      120,
      'ellipsis-end',
      250,
    ]);
  });

  it('clamps out-of-range currentPage values', () => {
    expect(buildPaginationItems(-5, 10)).toEqual([1, 2, 3, 'ellipsis-end', 10]);
    expect(buildPaginationItems(99, 10)).toEqual([
      1,
      'ellipsis-start',
      8,
      9,
      10,
    ]);
  });
});
