import {
  CRITICALITY_TIERS,
  REGIONS,
  VENDOR_STATUSES,
  type CriticalityTier,
  type PageSize,
  type Region,
  type Vendor,
  type VendorStatus,
} from '@/data/types';
import { RISK_TIERS, type RiskTier } from '@/lib/risk';
import { withRisk, type VendorWithRisk } from '@/store/selectors';

export const VENDOR_SORT_FIELDS = [
  'name',
  'region',
  'criticality',
  'rating',
  'risk',
  'status',
] as const;
export type VendorSortField = (typeof VENDOR_SORT_FIELDS)[number];
export type SortDirection = 'asc' | 'desc';

export type VendorDirectoryQuery = {
  query: string;
  risk: RiskTier | 'all';
  region: Region | 'all';
  status: VendorStatus | 'all';
  criticality: CriticalityTier | 'all';
  sort: VendorSortField;
  direction: SortDirection;
  page: number;
  pageSize: PageSize;
};

export type VendorDirectoryDefaults = {
  region: Region | 'all';
  criticality: CriticalityTier | 'all';
};

const NO_DEFAULTS: VendorDirectoryDefaults = {
  region: 'all',
  criticality: 'all',
};
const DEFAULT_SORT: VendorSortField = 'risk';

function isOneOf<T extends string>(
  options: readonly T[],
  value: string | null,
): value is T {
  return value !== null && (options as readonly string[]).includes(value);
}

function parsePageSize(value: string | null, fallback: PageSize): PageSize {
  if (value === '10') return 10;
  if (value === '25') return 25;
  if (value === '50') return 50;
  return fallback;
}

export function defaultSortDirection(field: VendorSortField): SortDirection {
  return field === 'rating' || field === 'risk' ? 'desc' : 'asc';
}

export function readVendorDirectoryQuery(
  searchParams: URLSearchParams,
  defaultPageSize: PageSize,
  defaults: VendorDirectoryDefaults = NO_DEFAULTS,
): VendorDirectoryQuery {
  const sortParam = searchParams.get('sort');
  const sort = isOneOf(VENDOR_SORT_FIELDS, sortParam)
    ? sortParam
    : DEFAULT_SORT;
  const directionParam = searchParams.get('dir');
  const direction =
    directionParam === 'asc' || directionParam === 'desc'
      ? directionParam
      : defaultSortDirection(sort);
  const pageValue = Number(searchParams.get('page') ?? '1');
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const pageSize = parsePageSize(searchParams.get('size'), defaultPageSize);
  const riskParam = searchParams.get('risk');
  const regionParam = searchParams.get('region');
  const statusParam = searchParams.get('status');
  const criticalityParam = searchParams.get('criticality');

  return {
    query: (searchParams.get('q') ?? '').slice(0, 100),
    risk: isOneOf(RISK_TIERS, riskParam) ? riskParam : 'all',
    region:
      regionParam === 'all'
        ? 'all'
        : isOneOf(REGIONS, regionParam)
          ? regionParam
          : defaults.region,
    status: isOneOf(VENDOR_STATUSES, statusParam) ? statusParam : 'all',
    criticality:
      criticalityParam === 'all'
        ? 'all'
        : isOneOf(CRITICALITY_TIERS, criticalityParam)
          ? criticalityParam
          : defaults.criticality,
    sort,
    direction,
    page,
    pageSize,
  };
}

const VENDOR_QUERY_KEYS = [
  'q',
  'risk',
  'region',
  'status',
  'criticality',
  'sort',
  'dir',
  'page',
  'size',
] as const;

export function writeVendorDirectoryQuery(
  current: URLSearchParams,
  patch: Partial<VendorDirectoryQuery>,
  defaultPageSize: PageSize,
  defaults: VendorDirectoryDefaults = NO_DEFAULTS,
): URLSearchParams {
  const next = {
    ...readVendorDirectoryQuery(current, defaultPageSize, defaults),
    ...patch,
  };
  const params = new URLSearchParams(current);
  for (const key of VENDOR_QUERY_KEYS) {
    params.delete(key);
  }

  if (next.query.length > 0) params.set('q', next.query);
  if (next.risk !== 'all') params.set('risk', next.risk);
  if (next.region !== defaults.region) params.set('region', next.region);
  if (next.status !== 'all') params.set('status', next.status);
  if (next.criticality !== defaults.criticality) {
    params.set('criticality', next.criticality);
  }
  if (next.sort !== DEFAULT_SORT) params.set('sort', next.sort);
  if (next.direction !== defaultSortDirection(next.sort))
    params.set('dir', next.direction);
  if (next.page > 1) params.set('page', String(next.page));
  if (next.pageSize !== defaultPageSize)
    params.set('size', String(next.pageSize));

  return params;
}

export function countActiveVendorFilters(
  query: VendorDirectoryQuery,
  defaults: VendorDirectoryDefaults = NO_DEFAULTS,
): number {
  return [
    query.query.trim().length > 0,
    query.risk !== 'all',
    query.region !== defaults.region,
    query.status !== 'all',
    query.criticality !== defaults.criticality,
  ].filter(Boolean).length;
}

export function filterAndSortVendors(
  vendors: readonly Vendor[],
  query: VendorDirectoryQuery,
): VendorWithRisk[] {
  const terms = query.query.trim().toLowerCase();
  const filtered = vendors.map(withRisk).filter((vendor) => {
    if (query.risk !== 'all' && vendor.riskTier !== query.risk) return false;
    if (query.region !== 'all' && vendor.region !== query.region) return false;
    if (query.status !== 'all' && vendor.status !== query.status) return false;
    if (query.criticality !== 'all' && vendor.criticality !== query.criticality)
      return false;
    if (terms.length === 0) return true;

    return [
      vendor.name,
      vendor.website,
      vendor.category,
      vendor.region,
      vendor.contactName,
      vendor.contactEmail,
    ]
      .join(' ')
      .toLowerCase()
      .includes(terms);
  });

  const criticalityRank: Record<CriticalityTier, number> = {
    'tier-1': 1,
    'tier-2': 2,
    'tier-3': 3,
  };
  const statusRank: Record<VendorStatus, number> = {
    active: 1,
    'under-review': 2,
    inactive: 3,
  };
  const compare = (a: VendorWithRisk, b: VendorWithRisk): number => {
    switch (query.sort) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'region':
        return a.region.localeCompare(b.region);
      case 'criticality':
        return criticalityRank[a.criticality] - criticalityRank[b.criticality];
      case 'rating':
        return a.rating - b.rating;
      case 'risk':
        return a.riskScore - b.riskScore;
      case 'status':
        return statusRank[a.status] - statusRank[b.status];
    }
  };
  const multiplier = query.direction === 'asc' ? 1 : -1;

  return filtered.sort(
    (a, b) => compare(a, b) * multiplier || a.name.localeCompare(b.name),
  );
}

export type VendorPage = {
  rows: VendorWithRisk[];
  page: number;
  totalPages: number;
  total: number;
  start: number;
  end: number;
};

export function paginateVendors(
  vendors: readonly VendorWithRisk[],
  requestedPage: number,
  pageSize: PageSize,
): VendorPage {
  const totalPages = Math.max(1, Math.ceil(vendors.length / pageSize));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  const startIndex = (page - 1) * pageSize;
  const rows = vendors.slice(startIndex, startIndex + pageSize);

  return {
    rows,
    page,
    totalPages,
    total: vendors.length,
    start: rows.length === 0 ? 0 : startIndex + 1,
    end: startIndex + rows.length,
  };
}
