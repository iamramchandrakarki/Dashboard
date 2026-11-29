import { describe, expect, it } from 'vitest';
import { createSeedData } from '@/data/seed';
import { selectAssessmentsWithVendors } from '@/store/selectors';
import {
  countActiveAssessmentFilters,
  filterAndSortAssessments,
  paginateAssessments,
  readAssessmentDirectoryQuery,
  writeAssessmentDirectoryQuery,
  type AssessmentDirectoryQuery,
} from './assessment-directory';

const data = createSeedData();
const rows = selectAssessmentsWithVendors(data);
const query = (patch: Partial<AssessmentDirectoryQuery> = {}) => ({
  ...readAssessmentDirectoryQuery(new URLSearchParams(), 10, 'all'),
  ...patch,
});

describe('assessment directory', () => {
  it('reads safe defaults and explicit filter values', () => {
    const defaults = readAssessmentDirectoryQuery(
      new URLSearchParams(),
      25,
      'all',
    );
    expect(defaults).toMatchObject({
      query: '',
      status: 'all',
      vendorId: 'all',
      sort: 'assessedAt',
      direction: 'desc',
      page: 1,
      pageSize: 25,
    });

    const saved = readAssessmentDirectoryQuery(
      new URLSearchParams(
        'status=all&vendor=v1&sort=rating&dir=asc&page=2&size=50&q=rowan',
      ),
      10,
      'completed',
    );
    expect(saved).toMatchObject({
      status: 'all',
      vendorId: 'v1',
      sort: 'rating',
      direction: 'asc',
      page: 2,
      pageSize: 50,
      query: 'rowan',
    });
  });

  it('applies the saved default status only when the parameter is absent', () => {
    expect(
      readAssessmentDirectoryQuery(new URLSearchParams(), 10, 'follow-up')
        .status,
    ).toBe('follow-up');
    expect(
      readAssessmentDirectoryQuery(
        new URLSearchParams('status=all'),
        10,
        'follow-up',
      ).status,
    ).toBe('all');
  });

  it('searches vendors, assessors, findings and status labels', () => {
    const vendorName = rows[0].vendorName.split(' ')[0].toLowerCase();
    expect(
      filterAndSortAssessments(rows, query({ query: vendorName })).length,
    ).toBeGreaterThan(0);
    expect(
      filterAndSortAssessments(
        rows,
        query({ query: rows[0].assessor.split(' ')[0] }),
      ).length,
    ).toBeGreaterThan(0);
    expect(
      filterAndSortAssessments(rows, query({ query: 'follow-up required' })),
    ).toHaveLength(rows.filter((row) => row.status === 'follow-up').length);

    const assessor = rows[0].assessor;
    expect(
      filterAndSortAssessments(rows, query({ query: assessor })).some(
        (row) => row.id === rows[0].id,
      ),
    ).toBe(true);
  });

  it('filters by vendor and status and sorts deterministically', () => {
    const vendorId = rows[0].vendorId;
    const filtered = filterAndSortAssessments(
      rows,
      query({ vendorId, status: 'completed' }),
    );
    expect(filtered.every((row) => row.vendorId === vendorId)).toBe(true);
    expect(filtered.every((row) => row.status === 'completed')).toBe(true);

    const sorted = filterAndSortAssessments(
      rows,
      query({ sort: 'rating', direction: 'asc' }),
    );
    expect(sorted[0].rating).toBeLessThanOrEqual(
      sorted[sorted.length - 1].rating,
    );
  });

  it('clamps pagination and counts active filters against defaults', () => {
    const pagination = paginateAssessments(rows, 99, 10);
    expect(pagination.page).toBe(pagination.totalPages);
    expect(pagination.rows.length).toBeGreaterThan(0);

    expect(countActiveAssessmentFilters(query(), 'all')).toBe(0);
    expect(
      countActiveAssessmentFilters(
        query({ query: 'rowan', status: 'follow-up', vendorId: 'v1' }),
        'all',
      ),
    ).toBe(3);
  });

  it('round-trips URL state and omits defaults', () => {
    const params = writeAssessmentDirectoryQuery(
      new URLSearchParams(),
      { query: 'rowan', status: 'follow-up', vendorId: 'v1', page: 2 },
      10,
      'all',
    );
    expect(params.toString()).toContain('q=rowan');
    expect(params.get('status')).toBe('follow-up');
    expect(params.get('vendor')).toBe('v1');
    expect(params.get('page')).toBe('2');

    const cleared = writeAssessmentDirectoryQuery(
      params,
      {
        query: '',
        status: 'all',
        vendorId: 'all',
        sort: 'assessedAt',
        direction: 'desc',
        page: 1,
      },
      10,
      'completed',
    );
    expect(cleared.toString()).toBe('status=all');
  });

  it('preserves unrelated URL parameters across updates and clearing', () => {
    const updated = writeAssessmentDirectoryQuery(
      new URLSearchParams('utm=a&utm=b&ref=board&status=follow-up'),
      { vendorId: 'ven-008', page: 2 },
      10,
      'all',
    );
    expect(updated.getAll('utm')).toEqual(['a', 'b']);
    expect(updated.get('ref')).toBe('board');
    expect(updated.get('status')).toBe('follow-up');
    expect(updated.get('vendor')).toBe('ven-008');

    const cleared = writeAssessmentDirectoryQuery(
      updated,
      { query: '', status: 'all', vendorId: 'all', page: 1 },
      10,
      'all',
    );
    expect(cleared.toString()).toBe('utm=a&utm=b&ref=board');
  });
});
