import {
  ASSESSMENT_STATUSES,
  ASSESSMENT_STATUS_LABELS,
  type AssessmentStatus,
  type PageSize,
} from '@/data/types';
import { compareAssessmentsNewest } from '@/lib/assessments';
import type { AssessmentWithVendor } from '@/store/selectors';

export const ASSESSMENT_SORT_FIELDS = [
  'assessedAt',
  'vendor',
  'assessor',
  'rating',
  'status',
] as const;

export type AssessmentSortField = (typeof ASSESSMENT_SORT_FIELDS)[number];
export type SortDirection = 'asc' | 'desc';

export type AssessmentDirectoryQuery = {
  query: string;
  status: AssessmentStatus | 'all';
  vendorId: string | 'all';
  sort: AssessmentSortField;
  direction: SortDirection;
  page: number;
  pageSize: PageSize;
};

const PAGE_SIZES: readonly PageSize[] = [10, 25, 50];

export function defaultSortDirection(
  field: AssessmentSortField,
): SortDirection {
  return field === 'assessedAt' || field === 'rating' ? 'desc' : 'asc';
}

function parsePageSize(value: string | null, fallback: PageSize): PageSize {
  const parsed = Number(value);
  return PAGE_SIZES.find((size) => size === parsed) ?? fallback;
}

function parsePage(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function parseSort(value: string | null): AssessmentSortField {
  return (
    ASSESSMENT_SORT_FIELDS.find((field) => field === value) ?? 'assessedAt'
  );
}

function parseDirection(
  value: string | null,
  sort: AssessmentSortField,
): SortDirection {
  if (value === 'asc' || value === 'desc') return value;
  return defaultSortDirection(sort);
}

export function readAssessmentDirectoryQuery(
  searchParams: URLSearchParams,
  fallbackPageSize: PageSize,
  defaultStatus: AssessmentStatus | 'all' = 'all',
): AssessmentDirectoryQuery {
  const statusParam = searchParams.get('status');
  const status =
    statusParam === 'all'
      ? 'all'
      : (ASSESSMENT_STATUSES.find((item) => item === statusParam) ??
        defaultStatus);
  const sort = parseSort(searchParams.get('sort'));

  return {
    query: (searchParams.get('q') ?? '').slice(0, 100),
    status,
    vendorId: (searchParams.get('vendor') ?? 'all').slice(0, 100) || 'all',
    sort,
    direction: parseDirection(searchParams.get('dir'), sort),
    page: parsePage(searchParams.get('page')),
    pageSize: parsePageSize(searchParams.get('size'), fallbackPageSize),
  };
}

const ASSESSMENT_QUERY_KEYS = [
  'q',
  'status',
  'vendor',
  'sort',
  'dir',
  'page',
  'size',
] as const;

export function writeAssessmentDirectoryQuery(
  current: URLSearchParams,
  patch: Partial<AssessmentDirectoryQuery>,
  fallbackPageSize: PageSize,
  defaultStatus: AssessmentStatus | 'all',
): URLSearchParams {
  const next = {
    ...readAssessmentDirectoryQuery(current, fallbackPageSize, defaultStatus),
    ...patch,
  };
  const params = new URLSearchParams(current);
  for (const key of ASSESSMENT_QUERY_KEYS) {
    params.delete(key);
  }

  if (next.query.length > 0) params.set('q', next.query);
  if (next.status !== defaultStatus) params.set('status', next.status);
  if (next.vendorId !== 'all') params.set('vendor', next.vendorId);
  if (next.sort !== 'assessedAt') params.set('sort', next.sort);
  if (next.direction !== defaultSortDirection(next.sort)) {
    params.set('dir', next.direction);
  }
  if (next.page > 1) params.set('page', String(next.page));
  if (next.pageSize !== fallbackPageSize)
    params.set('size', String(next.pageSize));

  return params;
}

export function countActiveAssessmentFilters(
  query: AssessmentDirectoryQuery,
  defaultStatus: AssessmentStatus | 'all' = 'all',
): number {
  return [
    query.query.trim().length > 0,
    query.status !== defaultStatus,
    query.vendorId !== 'all',
  ].filter(Boolean).length;
}

function searchableText(row: AssessmentWithVendor): string {
  return [
    row.vendorName,
    row.assessor,
    row.findings,
    ASSESSMENT_STATUS_LABELS[row.status],
  ]
    .join(' ')
    .toLowerCase();
}

function sortValue(
  row: AssessmentWithVendor,
  field: AssessmentSortField,
): string | number {
  switch (field) {
    case 'vendor':
      return row.vendorName;
    case 'assessor':
      return row.assessor;
    case 'rating':
      return row.rating;
    case 'status':
      return row.status;
    default:
      return row.assessedAt;
  }
}

export function filterAndSortAssessments(
  rows: readonly AssessmentWithVendor[],
  query: AssessmentDirectoryQuery,
): AssessmentWithVendor[] {
  const terms = query.query.trim().toLowerCase();
  const filtered = rows.filter((row) => {
    if (query.status !== 'all' && row.status !== query.status) return false;
    if (query.vendorId !== 'all' && row.vendorId !== query.vendorId)
      return false;
    return terms.length === 0 || searchableText(row).includes(terms);
  });

  return filtered.sort((a, b) => {
    const left = sortValue(a, query.sort);
    const right = sortValue(b, query.sort);
    const compared =
      typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right), undefined, {
            sensitivity: 'base',
          });
    const directed = query.direction === 'asc' ? compared : -compared;
    return directed || compareAssessmentsNewest(a, b);
  });
}

export function paginateAssessments(
  rows: readonly AssessmentWithVendor[],
  requestedPage: number,
  pageSize: PageSize,
) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  const start = (page - 1) * pageSize;

  return {
    rows: rows.slice(start, start + pageSize),
    page,
    totalPages,
    total: rows.length,
    start,
  };
}
