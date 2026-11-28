import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { PageHeader } from '@/components/Page';
import { AssessmentStatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ASSESSMENT_STATUSES,
  ASSESSMENT_STATUS_LABELS,
  type Assessment,
  type AssessmentStatus,
  type PageSize,
} from '@/data/types';
import { formatDate } from '@/lib/format';
import { useStableSearchParams } from '@/lib/use-stable-search-params';
import { useAppStore } from '@/store/app-context';
import { selectAssessmentsWithVendors, type AssessmentWithVendor } from '@/store/selectors';
import { AssessmentFormDialog } from './AssessmentFormDialog';
import { DeleteAssessmentDialog } from './DeleteAssessmentDialog';
import {
  countActiveAssessmentFilters,
  defaultSortDirection,
  filterAndSortAssessments,
  paginateAssessments,
  readAssessmentDirectoryQuery,
  writeAssessmentDirectoryQuery,
  type AssessmentDirectoryQuery,
  type AssessmentSortField,
} from './assessment-directory';

const SELECT_CLASS =
  'border-input focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border bg-background px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:ring-[3px] dark:bg-input/30';

type FormState =
  | { mode: 'create' }
  | { mode: 'edit'; assessment: Assessment }
  | null;

function parseStatus(value: string): AssessmentStatus | 'all' {
  return ASSESSMENT_STATUSES.find((status) => status === value) ?? 'all';
}

function FilterSelect({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className='space-y-1.5'>
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        className={SELECT_CLASS}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
    </div>
  );
}

function SortableHeader({
  field,
  label,
  query,
  onSort,
  align = 'left',
}: {
  field: AssessmentSortField;
  label: string;
  query: AssessmentDirectoryQuery;
  onSort: (field: AssessmentSortField) => void;
  align?: 'left' | 'right';
}) {
  const active = query.sort === field;
  const Icon = active
    ? query.direction === 'asc'
      ? ArrowUpIcon
      : ArrowDownIcon
    : ArrowUpDownIcon;

  return (
    <th
      scope='col'
      className={`px-4 py-3 font-medium ${align === 'right' ? 'text-right' : ''}`}
    >
      <button
        type='button'
        onClick={() => onSort(field)}
        className={['inline-flex items-center gap-1.5 rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', active ? 'text-foreground' : ''].join(' ')}
        aria-label={`Sort by ${label.toLowerCase()}`}
      >
        {label}
        <Icon className='size-3' />
      </button>
    </th>
  );
}

function Pagination({
  pagination,
  pageSize,
  onPage,
  onPageSize,
}: {
  pagination: ReturnType<typeof paginateAssessments>;
  pageSize: PageSize;
  onPage: (page: number) => void;
  onPageSize: (size: PageSize) => void;
}) {
  return (
    <nav
      aria-label='Assessment pagination'
      className='flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between'
    >
      <div className='flex items-center gap-2 text-xs text-muted-foreground'>
        <span>Rows per page</span>
        <select
          aria-label='Rows per page'
          className='h-8 rounded-md border bg-background px-2 text-xs'
          value={pageSize}
          onChange={(event) => onPageSize(Number(event.target.value) as PageSize)}
        >
          {[10, 25, 50].map((size) => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>
        <span className='tabular-nums'>
          {pagination.total === 0 ? '0' : pagination.start + 1}–
          {Math.min(pagination.start + pageSize, pagination.total)} of {pagination.total}
        </span>
      </div>
      <div className='flex items-center gap-1'>
        <Button type='button' variant='outline' size='icon-sm' onClick={() => onPage(pagination.page - 1)} disabled={pagination.page <= 1} aria-label='Previous page'>
          <ChevronLeftIcon />
        </Button>
        {Array.from({ length: pagination.totalPages }, (_, index) => index + 1).map((page) => (
          <Button
            key={page}
            type='button'
            variant={page === pagination.page ? 'default' : 'ghost'}
            size='icon-sm'
            onClick={() => onPage(page)}
            aria-label={`Page ${page}`}
            aria-current={page === pagination.page ? 'page' : undefined}
            className='tabular-nums'
          >
            {page}
          </Button>
        ))}
        <Button type='button' variant='outline' size='icon-sm' onClick={() => onPage(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} aria-label='Next page'>
          <ChevronRightIcon />
        </Button>
      </div>
    </nav>
  );
}

function RowActions({
  assessment,
  onEdit,
  onDelete,
}: {
  assessment: AssessmentWithVendor;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className='flex justify-end gap-1'>
      <Button type='button' variant='ghost' size='icon-sm' onClick={onEdit} aria-label={`Edit assessment from ${assessment.assessedAt}`}>
        <PencilIcon />
      </Button>
      <Button type='button' variant='ghost' size='icon-sm' onClick={onDelete} aria-label={`Delete assessment from ${assessment.assessedAt}`} className='text-muted-foreground hover:text-destructive'>
        <Trash2Icon />
      </Button>
    </div>
  );
}

export default function AssessmentsPage() {
  const { state } = useAppStore();
  const location = useLocation();
  const [searchParams, setSearchParams] = useStableSearchParams();
  const pageSize = state.preferences.pageSize;
  const defaultStatus = state.preferences.defaultAssessmentStatus;
  const urlQuery = readAssessmentDirectoryQuery(searchParams, pageSize, defaultStatus);
  const [searchDraft, setSearchDraft] = useState<{ value: string; base: string | null }>({
    value: urlQuery.query,
    base: location.key,
  });
  const searchValue = searchDraft.base === location.key ? searchDraft.value : urlQuery.query;
  const query: AssessmentDirectoryQuery = {
    ...urlQuery,
    query: searchValue,
    page: searchValue === urlQuery.query ? urlQuery.page : 1,
  };
  const allRows = selectAssessmentsWithVendors(state);
  const filtered = filterAndSortAssessments(allRows, query);
  const pagination = paginateAssessments(filtered, query.page, query.pageSize);
  const activeFilters = countActiveAssessmentFilters(query, defaultStatus);
  const [formState, setFormState] = useState<FormState>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssessmentWithVendor | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const updateQuery = (patch: Partial<AssessmentDirectoryQuery>, options: { replace?: boolean } = {}) => {
    setSearchParams(
      (current) => writeAssessmentDirectoryQuery(current, patch, pageSize, defaultStatus),
      { replace: options.replace ?? false },
    );
  };
  const setFilter = (patch: Partial<AssessmentDirectoryQuery>) => updateQuery({ ...patch, page: 1 });
  const handleSort = (field: AssessmentSortField) => {
    const direction = query.sort === field
      ? query.direction === 'asc' ? 'desc' : 'asc'
      : defaultSortDirection(field);
    updateQuery({ sort: field, direction, page: 1 });
  };
  const clearFilters = () => {
    setSearchDraft({ value: '', base: null });
    setFilter({ query: '', status: defaultStatus, vendorId: 'all' });
  };

  return (
    <div className='space-y-6'>
      <PageHeader
        eyebrow='Programme'
        title='Assessments'
        description='Create and maintain simulated vendor reviews. The latest completed or follow-up assessment sets the vendor rating.'
        actions={
          <Button type='button' size='sm' onClick={() => setFormState({ mode: 'create' })} disabled={state.vendors.length === 0}>
            <PlusIcon />
            Record assessment
          </Button>
        }
      />

      {feedback && (
        <div role='status' className='flex items-start gap-2.5 rounded-lg border border-emerald-600/25 bg-emerald-500/[0.08] px-3.5 py-2.5 text-emerald-950 dark:border-emerald-400/25 dark:text-emerald-100'>
          <p className='flex-1 text-xs leading-5'>{feedback}</p>
          <button type='button' onClick={() => setFeedback(null)} className='rounded-sm p-0.5 text-emerald-800 hover:bg-emerald-500/10 dark:text-emerald-200' aria-label='Dismiss assessment update'>
            <XIcon className='size-3.5' />
          </button>
        </div>
      )}

      <section aria-label='Assessment filters' className='rounded-xl border bg-card p-4 shadow-xs'>
        <div className='grid grid-cols-2 gap-3 xl:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,1fr))]'>
          <div className='col-span-2 space-y-1.5 xl:col-span-1'>
            <Label htmlFor='assessment-search'>Search assessments</Label>
            <div className='relative'>
              <SearchIcon className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                id='assessment-search'
                type='search'
                value={searchValue}
                onChange={(event) => {
                  const value = event.target.value;
                  setSearchDraft({ value, base: location.key });
                  updateQuery({ query: value, page: 1 }, { replace: true });
                }}
                maxLength={100}
                placeholder='Vendor, assessor, findings or status'
                className='pl-9'
                aria-controls='assessment-results'
              />
            </div>
          </div>
          <FilterSelect id='assessment-status' label='Status' value={query.status} onChange={(value) => setFilter({ status: parseStatus(value) })}>
            <option value='all'>All statuses</option>
            {ASSESSMENT_STATUSES.map((status) => (
              <option key={status} value={status}>{ASSESSMENT_STATUS_LABELS[status]}</option>
            ))}
          </FilterSelect>
          <FilterSelect id='assessment-vendor' label='Vendor' value={query.vendorId} onChange={(value) => setFilter({ vendorId: value })}>
            <option value='all'>All vendors</option>
            {state.vendors.map((vendor) => (
              <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
            ))}
          </FilterSelect>
        </div>
        <div className='mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3'>
          <p role='status' className='text-xs text-muted-foreground'>
            <span className='font-medium text-foreground'>{filtered.length}</span>{' '}
            {filtered.length === 1 ? 'assessment' : 'assessments'}
            {activeFilters > 0
              ? ` match ${activeFilters} active ${activeFilters === 1 ? 'filter' : 'filters'}`
              : ' in the programme'}.
          </p>
          <Button type='button' variant='ghost' size='sm' onClick={clearFilters} disabled={activeFilters === 0}>
            <XIcon />
            Clear filters
          </Button>
        </div>
      </section>

      <div id='assessment-results'>
        {allRows.length === 0 ? (
          <div className='rounded-xl border bg-card p-8 text-center shadow-xs'>
            <p className='text-sm font-medium'>No assessments recorded</p>
            <p className='mt-1 text-xs text-muted-foreground'>
              {state.vendors.length === 0 ? 'Add a vendor before recording an assessment.' : 'Record a review to establish assessment history.'}
            </p>
            {state.vendors.length === 0 ? (
              <Link to='/vendors' className='mt-4 inline-flex text-xs font-medium text-primary underline-offset-4 hover:underline'>Open the vendor directory</Link>
            ) : (
              <Button type='button' variant='outline' size='sm' className='mt-4' onClick={() => setFormState({ mode: 'create' })}>
                <PlusIcon />
                Record assessment
              </Button>
            )}
          </div>
        ) : filtered.length === 0 ? (
          <div className='rounded-xl border bg-card p-8 text-center shadow-xs'>
            <p className='text-sm font-medium'>No assessments match these filters</p>
            <p className='mt-1 text-xs text-muted-foreground'>Try a different search or reset the active filters.</p>
            <Button type='button' variant='outline' size='sm' className='mt-4' onClick={clearFilters}>Reset all filters</Button>
          </div>
        ) : (
          <>
            <div className='hidden overflow-hidden rounded-xl border bg-card shadow-xs md:block'>
              <div className='overflow-x-auto'>
                <table className='w-full min-w-[900px] text-sm'>
                  <caption className='sr-only'>Assessment workspace with vendor, date, assessor, simulated rating, review status and management actions.</caption>
                  <thead className='border-b bg-muted/40 text-left'>
                    <tr className='text-[10px] uppercase tracking-[0.12em] text-muted-foreground'>
                      <SortableHeader field='vendor' label='Vendor' query={query} onSort={handleSort} />
                      <SortableHeader field='assessedAt' label='Assessed' query={query} onSort={handleSort} />
                      <SortableHeader field='assessor' label='Assessor' query={query} onSort={handleSort} />
                      <SortableHeader field='rating' label='Rating' query={query} onSort={handleSort} align='right' />
                      <SortableHeader field='status' label='Status' query={query} onSort={handleSort} />
                      <th scope='col' className='px-5 py-3 text-right font-medium'>Actions</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y'>
                    {pagination.rows.map((assessment) => (
                      <tr key={assessment.id} className='align-top transition-colors hover:bg-muted/30'>
                        <td className='max-w-[300px] px-5 py-3.5'>
                          <Link to={`/vendors/${assessment.vendorId}`} state={{ from: `${location.pathname}${location.search}` }} className='block truncate font-medium underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'>
                            {assessment.vendorName}
                          </Link>
                          <p className='mt-0.5 line-clamp-1 text-[11px] text-muted-foreground'>{assessment.findings}</p>
                        </td>
                        <td className='whitespace-nowrap px-4 py-3.5 text-xs text-muted-foreground tabular-nums'>{formatDate(assessment.assessedAt)}</td>
                        <td className='whitespace-nowrap px-4 py-3.5 text-xs'>{assessment.assessor}</td>
                        <td className='px-4 py-3.5 text-right text-xs font-medium tabular-nums'>{assessment.rating}</td>
                        <td className='px-4 py-3.5'><AssessmentStatusBadge status={assessment.status} /></td>
                        <td className='px-5 py-3.5'>
                          <RowActions assessment={assessment} onEdit={() => setFormState({ mode: 'edit', assessment })} onDelete={() => setDeleteTarget(assessment)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={pagination} pageSize={query.pageSize} onPage={(page) => updateQuery({ page })} onPageSize={(size) => updateQuery({ pageSize: size, page: 1 })} />
            </div>

            <div className='grid gap-3 md:hidden'>
              {pagination.rows.map((assessment) => (
                <article key={assessment.id} className='rounded-xl border bg-card p-4 shadow-xs'>
                  <div className='flex items-start justify-between gap-3'>
                    <div className='min-w-0'>
                      <h2 className='truncate text-sm font-semibold'>
                        <Link to={`/vendors/${assessment.vendorId}`} state={{ from: `${location.pathname}${location.search}` }} className='underline-offset-4 hover:text-primary hover:underline'>{assessment.vendorName}</Link>
                      </h2>
                      <p className='mt-0.5 text-[11px] text-muted-foreground'>{formatDate(assessment.assessedAt)} · {assessment.assessor}</p>
                    </div>
                    <AssessmentStatusBadge status={assessment.status} />
                  </div>
                  <p className='mt-3 line-clamp-2 border-t pt-3 text-xs leading-5 text-muted-foreground'>{assessment.findings}</p>
                  <div className='mt-3 flex items-center justify-between gap-3 border-t pt-2'>
                    <p className='text-[11px] text-muted-foreground'>
                      Simulated rating: <span className='font-medium tabular-nums text-foreground'>{assessment.rating}</span> / 100
                    </p>
                    <RowActions assessment={assessment} onEdit={() => setFormState({ mode: 'edit', assessment })} onDelete={() => setDeleteTarget(assessment)} />
                  </div>
                </article>
              ))}
              <div className='rounded-xl border bg-card shadow-xs'>
                <Pagination pagination={pagination} pageSize={query.pageSize} onPage={(page) => updateQuery({ page })} onPageSize={(size) => updateQuery({ pageSize: size, page: 1 })} />
              </div>
            </div>
          </>
        )}
      </div>

      {formState && (
        <AssessmentFormDialog
          assessment={formState.mode === 'edit' ? formState.assessment : undefined}
          defaultVendorId={state.vendors[0]?.id}
          defaultStatus={defaultStatus === 'all' ? 'completed' : defaultStatus}
          onClose={() => setFormState(null)}
          onSaved={setFeedback}
        />
      )}
      {deleteTarget && (
        <DeleteAssessmentDialog assessment={deleteTarget} vendorName={deleteTarget.vendorName} onClose={() => setDeleteTarget(null)} onDeleted={setFeedback} />
      )}
    </div>
  );
}
