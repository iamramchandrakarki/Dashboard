import { describe, expect, it } from 'vitest';
import { createSeedData } from '@/data/seed';
import {
  countActiveVendorFilters,
  defaultSortDirection,
  filterAndSortVendors,
  paginateVendors,
  readVendorDirectoryQuery,
  writeVendorDirectoryQuery,
} from './vendor-directory';

const seed = createSeedData();

function query(overrides: Record<string, string> = {}) {
  return readVendorDirectoryQuery(
    new URLSearchParams(overrides),
    seed.preferences.pageSize,
  );
}

describe('vendor directory query', () => {
  it('reads valid URL state and ignores malformed values', () => {
    expect(
      query({
        q: 'cloud',
        risk: 'high',
        region: 'Europe',
        status: 'active',
        criticality: 'tier-1',
        sort: 'rating',
        dir: 'asc',
        page: '2',
        size: '25',
      }),
    ).toEqual({
      query: 'cloud',
      risk: 'high',
      region: 'Europe',
      status: 'active',
      criticality: 'tier-1',
      sort: 'rating',
      direction: 'asc',
      page: 2,
      pageSize: 25,
    });

    expect(
      query({
        risk: 'unknown',
        region: 'Mars',
        sort: 'bogus',
        dir: 'sideways',
        page: '-4',
        size: '999',
      }),
    ).toMatchObject({
      query: '',
      risk: 'all',
      region: 'all',
      sort: 'risk',
      direction: 'desc',
      page: 1,
      pageSize: 10,
    });
  });

  it('writes only non-default values and round-trips', () => {
    const params = writeVendorDirectoryQuery(
      new URLSearchParams(),
      {
        query: 'health',
        risk: 'critical',
        sort: 'name',
        direction: 'asc',
        page: 2,
        pageSize: 25,
      },
      seed.preferences.pageSize,
    );

    expect(params.get('q')).toBe('health');
    expect(params.get('risk')).toBe('critical');
    expect(params.get('sort')).toBe('name');
    expect(params.has('dir')).toBe(false);
    expect(params.get('page')).toBe('2');
    expect(params.get('size')).toBe('25');
    expect(
      readVendorDirectoryQuery(params, seed.preferences.pageSize),
    ).toMatchObject({
      query: 'health',
      risk: 'critical',
      sort: 'name',
      direction: 'asc',
      page: 2,
      pageSize: 25,
    });

    expect(
      writeVendorDirectoryQuery(
        new URLSearchParams(),
        { sort: 'rating', direction: 'asc' },
        seed.preferences.pageSize,
      ).toString(),
    ).toBe('sort=rating&dir=asc');
  });

  it('counts search and filters', () => {
    expect(countActiveVendorFilters(query())).toBe(0);
    expect(countActiveVendorFilters(query({ q: '   ' }))).toBe(0);
    expect(
      countActiveVendorFilters(
        query({ q: 'cloud', risk: 'high', region: 'Europe' }),
      ),
    ).toBe(3);
  });
});

describe('vendor filtering and sorting', () => {
  it('searches names and relevant vendor fields', () => {
    expect(
      filterAndSortVendors(seed.vendors, query({ q: 'aster' })),
    ).toHaveLength(1);
    expect(
      filterAndSortVendors(seed.vendors, query({ q: 'payments' })).length,
    ).toBeGreaterThan(0);
    expect(
      filterAndSortVendors(seed.vendors, query({ q: 'Priya Nair' })),
    ).toHaveLength(1);
    expect(
      filterAndSortVendors(seed.vendors, query({ q: 'Cloud Infrastructure' })),
    ).toHaveLength(1);
    expect(
      filterAndSortVendors(seed.vendors, query({ q: 'aster-cloud.example' })),
    ).toHaveLength(1);
    expect(
      filterAndSortVendors(
        seed.vendors,
        query({ q: 'security@aster-cloud.example' }),
      ),
    ).toHaveLength(1);
    expect(
      filterAndSortVendors(seed.vendors, query({ q: 'does-not-exist' })),
    ).toHaveLength(0);
  });

  it('combines risk region status and criticality filters', () => {
    const rows = filterAndSortVendors(
      seed.vendors,
      query({
        risk: 'high',
        region: 'North America',
        status: 'under-review',
        criticality: 'tier-1',
      }),
    );

    expect(rows.length).toBeGreaterThan(0);
    expect(
      rows.every(
        (vendor) =>
          vendor.riskTier === 'high' &&
          vendor.region === 'North America' &&
          vendor.status === 'under-review' &&
          vendor.criticality === 'tier-1',
      ),
    ).toBe(true);
  });

  it('sorts by rating and risk in both directions', () => {
    const ascending = filterAndSortVendors(
      seed.vendors,
      query({ sort: 'rating', dir: 'asc' }),
    );
    const descending = filterAndSortVendors(
      seed.vendors,
      query({ sort: 'risk', dir: 'desc' }),
    );

    expect(ascending[0].rating).toBeLessThanOrEqual(ascending[1].rating);
    expect(descending[0].riskScore).toBeGreaterThanOrEqual(
      descending[1].riskScore,
    );
    expect(defaultSortDirection('name')).toBe('asc');
    expect(defaultSortDirection('risk')).toBe('desc');
  });

  it('paginates and clamps an out-of-range page', () => {
    const rows = filterAndSortVendors(seed.vendors, query());
    const first = paginateVendors(rows, 1, 10);
    const last = paginateVendors(rows, 99, 10);
    const empty = paginateVendors([], 4, 10);

    expect(first).toMatchObject({ page: 1, totalPages: 3, start: 1, end: 10 });
    expect(last).toMatchObject({ page: 3, totalPages: 3, start: 21, end: 24 });
    expect(empty).toMatchObject({
      page: 1,
      totalPages: 1,
      total: 0,
      start: 0,
      end: 0,
      rows: [],
    });
  });
});
describe('saved vendor defaults', () => {
  const defaults = { region: 'Europe', criticality: 'tier-1' } as const;

  it('applies defaults when URL filters are absent and supports explicit all', () => {
    const fromDefaults = readVendorDirectoryQuery(
      new URLSearchParams(),
      seed.preferences.pageSize,
      defaults,
    );
    expect(fromDefaults.region).toBe('Europe');
    expect(fromDefaults.criticality).toBe('tier-1');
    expect(countActiveVendorFilters(fromDefaults, defaults)).toBe(0);

    const explicitAll = readVendorDirectoryQuery(
      new URLSearchParams('region=all&criticality=all'),
      seed.preferences.pageSize,
      defaults,
    );
    expect(explicitAll.region).toBe('all');
    expect(explicitAll.criticality).toBe('all');
    expect(countActiveVendorFilters(explicitAll, defaults)).toBe(2);
  });

  it('writes explicit all values when they differ from saved defaults', () => {
    const params = writeVendorDirectoryQuery(
      new URLSearchParams(),
      { region: 'all', criticality: 'all' },
      seed.preferences.pageSize,
      defaults,
    );
    expect(params.toString()).toBe('region=all&criticality=all');
    expect(
      readVendorDirectoryQuery(params, seed.preferences.pageSize, defaults),
    ).toMatchObject({ region: 'all', criticality: 'all' });
  });

  it('preserves unrelated URL parameters across filter updates and clearing', () => {
    const updated = writeVendorDirectoryQuery(
      new URLSearchParams('utm=a&utm=b&ref=audit&region=Europe'),
      { risk: 'high', page: 2 },
      seed.preferences.pageSize,
    );

    expect(updated.getAll('utm')).toEqual(['a', 'b']);
    expect(updated.get('ref')).toBe('audit');
    expect(updated.get('region')).toBe('Europe');
    expect(updated.get('risk')).toBe('high');
    expect(updated.get('page')).toBe('2');

    const cleared = writeVendorDirectoryQuery(
      updated,
      {
        query: '',
        risk: 'all',
        region: 'all',
        status: 'all',
        criticality: 'all',
        page: 1,
      },
      seed.preferences.pageSize,
    );
    expect(cleared.toString()).toBe('utm=a&utm=b&ref=audit');
  });
});
