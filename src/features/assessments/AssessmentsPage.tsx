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
import {
  ActiveFilterChips,
  type FilterChip,
} from '@/components/ActiveFilterChips';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { PageHeader } from '@/components/Page';
import { RatingMeter } from '@/components/RatingMeter';
import { AssessmentStatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ASSESSMENT_STATUSES,
  ASSESSMENT_STATUS_LABELS,
  type Assessment,
  type AssessmentStatus,
  type PageSize,
} from '@/data/types';
import { formatDate } from '@/lib/format';
import { buildPaginationItems } from '@/lib/pagination';
import { useStableSearchParams } from '@/lib/use-stable-search-params';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-context';
import {
  selectAssessmentsWithVendors,
  type AssessmentWithVendor,
} from '@/store/selectors';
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
      <Label
        htmlFor={id}
        className='text-[11px] text-muted-foreground'
      >
        {label}
      </Label>
      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </Select>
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
      aria-sort={
        active
          ? query.direction === 'asc'
            ? 'ascending'
            : 'descending'
          : 'none'
      }
      className={cn(
        'px-4 py-2.5 font-medium first:pl-5',
        align === 'right' && 'text-right',
      )}
    >
      <button
        type='button'
        onClick={() => onSort(field)}
        className={cn(
          'inline-flex items-center gap-1 rounded-sm text-xs font-medium transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          active ? 'text-foreground' : 'text-muted-foreground',
          align === 'right' && 'justify-end',
        )}
        aria-label={`Sort by ${label.toLowerCase()}`}
      >
        <span>{label}</span>
        <Icon
          aria-hidden='true'
          className={cn('size-3', active ? 'text-primary' : 'opacity-60')}
        />
      </button>
    </th>
  );
}

function Pagination({
  pagination,
  pageSize,
  onPage,
  onPageSize,
  standalone = false,
}: {
  pagination: ReturnType<typeof paginateAssessments>;
  pageSize: PageSize;
  onPage: (page: number) => void;
  onPageSize: (size: PageSize) => void;
  standalone?: boolean;
}) {
  return (
    <nav
      aria-label='Assessment pagination'
      className={cn(
        'flex flex-col gap-3 bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:px-5',
        !standalone && 'border-t',
      )}
    >
      <div className='flex flex-wrap items-center gap-3 text-xs text-muted-foreground'>
        <div className='flex items-center gap-2'>
          <span>Rows per page</span>
          <Select
            aria-label='Rows per page'
            compact
            wrapperClassName='w-auto'
            value={pageSize}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (value === 10 || value === 25 || value === 50) {
                onPageSize(value);
              }
            }}
          >
            {[10, 25, 50].map((size) => (
              <option
                key={size}
                value={size}
              >
                {size}
              </option>
            ))}
          </Select>
        </div>
        <span className='tabular-nums'>
          {pagination.total === 0 ? '0' : pagination.start + 1}–
          {Math.min(pagination.start + pageSize, pagination.total)} of{' '}
          {pagination.total}
        </span>
      </div>
      <div className='flex flex-wrap items-center justify-between gap-1.5 sm:justify-end'>
        <Button
          type='button'
          variant='outline'
          size='icon-sm'
          onClick={() => onPage(pagination.page - 1)}
          disabled={pagination.page <= 1}
          aria-label='Previous page'
        >
          <ChevronLeftIcon />
        </Button>
        <div className='flex flex-wrap items-center gap-1'>
          {buildPaginationItems(pagination.page, pagination.totalPages).map(
            (item) =>
              typeof item === 'number' ? (
                <Button
                  key={item}
                  type='button'
                  variant={item === pagination.page ? 'default' : 'ghost'}
                  size='sm'
                  onClick={() => onPage(item)}
                  aria-label={`Page ${item}`}
                  aria-current={item === pagination.page ? 'page' : undefined}
                  className='min-w-8 px-2 tabular-nums'
                >
                  {item}
                </Button>
              ) : (
                <span
                  key={item}
                  aria-hidden='true'
                  className='inline-flex h-8 items-center justify-center px-1 text-xs text-muted-foreground select-none'
                >
                  …
                </span>
              ),
          )}
        </div>
        <Button
          type='button'
          variant='outline'
          size='icon-sm'
          onClick={() => onPage(pagination.page + 1)}
          disabled={pagination.page >= pagination.totalPages}
          aria-label='Next page'
        >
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
    <div className='flex justify-end gap-0.5'>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            onClick={onEdit}
            aria-label={`Edit assessment from ${assessment.assessedAt}`}
            className='text-muted-foreground hover:text-foreground'
          >
            <PencilIcon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Edit assessment</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            onClick={onDelete}
            aria-label={`Delete assessment from ${assessment.assessedAt}`}
            className='text-muted-foreground hover:text-destructive'
          >
            <Trash2Icon />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Delete assessment</TooltipContent>
      </Tooltip>
    </div>
  );
}

const STATUS_DOT: Record<AssessmentStatus | 'all', string> = {
  all: 'bg-primary',
  completed: 'bg-emerald-600 dark:bg-emerald-400',
  'follow-up': 'bg-amber-500 dark:bg-amber-400',
  scheduled: 'bg-sky-600 dark:bg-sky-400',
};

export default function AssessmentsPage() {
  const { state } = useAppStore();
  const location = useLocation();
  const [searchParams, setSearchParams] = useStableSearchParams();
  const pageSize = state.preferences.pageSize;
  const defaultStatus = state.preferences.defaultAssessmentStatus;
  const urlQuery = readAssessmentDirectoryQuery(
    searchParams,
    pageSize,
    defaultStatus,
  );
  const [searchDraft, setSearchDraft] = useState<{
    value: string;
    base: string | null;
  }>({
    value: urlQuery.query,
    base: location.key,
  });
  const searchValue =
    searchDraft.base === location.key ? searchDraft.value : urlQuery.query;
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
  const [deleteTarget, setDeleteTarget] = useState<AssessmentWithVendor | null>(
    null,
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const statusTotals = {
    all: allRows.length,
    completed: allRows.filter((row) => row.status === 'completed').length,
    'follow-up': allRows.filter((row) => row.status === 'follow-up').length,
    scheduled: allRows.filter((row) => row.status === 'scheduled').length,
  };

  const updateQuery = (
    patch: Partial<AssessmentDirectoryQuery>,
    options: { replace?: boolean } = {},
  ) => {
    setSearchParams(
      (current) =>
        writeAssessmentDirectoryQuery(current, patch, pageSize, defaultStatus),
      { replace: options.replace ?? false },
    );
  };
  const setFilter = (patch: Partial<AssessmentDirectoryQuery>) =>
    updateQuery({ ...patch, page: 1 });
  const handleSort = (field: AssessmentSortField) => {
    const direction =
      query.sort === field
        ? query.direction === 'asc'
          ? 'desc'
          : 'asc'
        : defaultSortDirection(field);
    updateQuery({ sort: field, direction, page: 1 });
  };
  const clearFilters = () => {
    setSearchDraft({ value: '', base: null });
    setFilter({ query: '', status: defaultStatus, vendorId: 'all' });
  };

  const filterChips: FilterChip[] = [];
  if (query.query.trim()) {
    filterChips.push({
      id: 'query',
      label: 'Search',
      value: query.query.trim(),
      onRemove: () => {
        setSearchDraft({ value: '', base: null });
        setFilter({ query: '' });
      },
    });
  }
  if (query.status !== defaultStatus) {
    filterChips.push({
      id: 'status',
      label: 'Status',
      value:
        query.status === 'all'
          ? 'All statuses'
          : ASSESSMENT_STATUS_LABELS[query.status],
      onRemove: () => setFilter({ status: defaultStatus }),
    });
  }
  if (query.vendorId !== 'all') {
    const vendorLabel =
      state.vendors.find((vendor) => vendor.id === query.vendorId)?.name ??
      query.vendorId;
    filterChips.push({
      id: 'vendor',
      label: 'Vendor',
      value: vendorLabel,
      onRemove: () => setFilter({ vendorId: 'all' }),
    });
  }

  return (
    <div className='space-y-5'>
      <PageHeader
        title='Assessments'
        description='Create and maintain simulated vendor reviews. The latest completed or follow-up assessment sets the vendor rating.'
        actions={
          <Button
            type='button'
            size='sm'
            onClick={() => setFormState({ mode: 'create' })}
            disabled={state.vendors.length === 0}
          >
            <PlusIcon />
            Record assessment
          </Button>
        }
      />

      {feedback && (
        <FeedbackBanner
          message={feedback}
          dismissLabel='Dismiss assessment update'
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div
        role='group'
        aria-label='Filter by workflow stage'
        className='vrc-surface grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-4'
      >
        {(
          [
            { value: 'all', label: 'All reviews' },
            { value: 'completed', label: ASSESSMENT_STATUS_LABELS.completed },
            {
              value: 'follow-up',
              label: ASSESSMENT_STATUS_LABELS['follow-up'],
            },
            { value: 'scheduled', label: ASSESSMENT_STATUS_LABELS.scheduled },
          ] as const
        ).map((item) => {
          const active = query.status === item.value;

          return (
            <button
              key={item.value}
              type='button'
              aria-pressed={active}
              onClick={() => setFilter({ status: item.value })}
              className={cn(
                'relative flex flex-col items-start bg-card px-4 py-3 text-left transition-colors duration-150 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                active
                  ? 'shadow-[inset_0_-2px_0_var(--primary)]'
                  : 'hover:bg-muted/40',
              )}
            >
              <span
                className={cn(
                  'flex items-center gap-1.5 text-xs font-medium',
                  active ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                <span
                  aria-hidden='true'
                  className={cn(
                    'size-1.5 rounded-full',
                    STATUS_DOT[item.value],
                  )}
                />
                <span>{item.label}</span>
              </span>
              <span className='mt-1.5 text-xl font-semibold tracking-tight tabular-nums text-foreground'>
                {statusTotals[item.value]}
              </span>
            </button>
          );
        })}
      </div>

      <section
        aria-label='Assessment filters'
        className='vrc-surface rounded-lg border bg-card p-4'
      >
        <div className='grid grid-cols-2 gap-3 xl:grid-cols-[minmax(0,1.65fr)_repeat(2,minmax(0,1fr))]'>
          <div className='col-span-2 space-y-1.5 xl:col-span-1'>
            <Label
              htmlFor='assessment-search'
              className='text-[11px] text-muted-foreground'
            >
              Search assessments
            </Label>
            <div className='relative'>
              <SearchIcon className='pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground' />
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
                className='pl-8.5'
                aria-controls='assessment-results'
              />
            </div>
          </div>
          <FilterSelect
            id='assessment-status'
            label='Status'
            value={query.status}
            onChange={(value) => setFilter({ status: parseStatus(value) })}
          >
            <option value='all'>All statuses</option>
            {ASSESSMENT_STATUSES.map((status) => (
              <option
                key={status}
                value={status}
              >
                {ASSESSMENT_STATUS_LABELS[status]}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            id='assessment-vendor'
            label='Vendor'
            value={query.vendorId}
            onChange={(value) => setFilter({ vendorId: value })}
          >
            <option value='all'>All vendors</option>
            {state.vendors.map((vendor) => (
              <option
                key={vendor.id}
                value={vendor.id}
              >
                {vendor.name}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div className='mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t pt-3'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <p
              role='status'
              className='text-xs text-muted-foreground'
            >
              <span className='font-semibold tabular-nums text-foreground'>
                {filtered.length}
              </span>{' '}
              {filtered.length === 1 ? 'assessment' : 'assessments'}
              {activeFilters > 0
                ? ` match ${activeFilters} active ${activeFilters === 1 ? 'filter' : 'filters'}`
                : ' in the programme'}
              .
            </p>
            <ActiveFilterChips chips={filterChips} />
          </div>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={clearFilters}
            disabled={activeFilters === 0}
          >
            <XIcon />
            Clear filters
          </Button>
        </div>
      </section>

      <div id='assessment-results'>
        {allRows.length === 0 ? (
          <div className='vrc-surface rounded-lg border bg-card p-10 text-center'>
            <p className='text-[13px] font-medium text-foreground'>
              No assessments recorded
            </p>
            <p className='mt-1 text-xs text-muted-foreground'>
              {state.vendors.length === 0
                ? 'Add a vendor before recording an assessment.'
                : 'Record a review to establish assessment history.'}
            </p>
            {state.vendors.length === 0 ? (
              <Link
                to='/vendors'
                className='mt-4 inline-flex text-xs font-medium text-primary underline-offset-4 hover:underline'
              >
                Open the vendor directory
              </Link>
            ) : (
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='mt-4'
                onClick={() => setFormState({ mode: 'create' })}
              >
                <PlusIcon />
                Record assessment
              </Button>
            )}
          </div>
        ) : filtered.length === 0 ? (
          <div className='vrc-surface rounded-lg border bg-card p-10 text-center'>
            <p className='text-[13px] font-medium text-foreground'>
              No assessments match these filters
            </p>
            <p className='mt-1 text-xs text-muted-foreground'>
              Try a different search or reset the active filters.
            </p>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='mt-4'
              onClick={clearFilters}
            >
              Reset all filters
            </Button>
          </div>
        ) : (
          <>
            <div className='vrc-surface hidden overflow-hidden rounded-lg border bg-card md:block'>
              <div className='overflow-x-auto'>
                <table className='w-full min-w-[880px] text-[13px]'>
                  <caption className='sr-only'>
                    Assessment workspace with vendor, date, assessor, simulated
                    rating, review status and management actions.
                  </caption>
                  <thead className='border-b bg-muted/35 text-left'>
                    <tr>
                      <SortableHeader
                        field='vendor'
                        label='Vendor'
                        query={query}
                        onSort={handleSort}
                      />
                      <SortableHeader
                        field='assessedAt'
                        label='Assessed'
                        query={query}
                        onSort={handleSort}
                      />
                      <SortableHeader
                        field='assessor'
                        label='Assessor'
                        query={query}
                        onSort={handleSort}
                      />
                      <SortableHeader
                        field='rating'
                        label='Rating'
                        query={query}
                        onSort={handleSort}
                        align='right'
                      />
                      <SortableHeader
                        field='status'
                        label='Status'
                        query={query}
                        onSort={handleSort}
                      />
                      <th
                        scope='col'
                        className='px-5 py-2.5 text-right text-xs font-medium text-muted-foreground'
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className='divide-y'>
                    {pagination.rows.map((assessment) => (
                      <tr
                        key={assessment.id}
                        className='align-top transition-colors duration-150 hover:bg-muted/35'
                      >
                        <td className='max-w-[320px] px-5 py-3'>
                          <Link
                            to={`/vendors/${assessment.vendorId}`}
                            state={{
                              from: `${location.pathname}${location.search}`,
                            }}
                            className='block truncate font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                          >
                            {assessment.vendorName}
                          </Link>
                          <p
                            className='mt-0.5 line-clamp-1 text-[11px] text-muted-foreground'
                            title={assessment.findings}
                          >
                            {assessment.findings}
                          </p>
                        </td>
                        <td className='whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted-foreground'>
                          {formatDate(assessment.assessedAt)}
                        </td>
                        <td className='whitespace-nowrap px-4 py-3 text-xs text-foreground/90'>
                          {assessment.assessor}
                        </td>
                        <td className='whitespace-nowrap px-4 py-3 text-right'>
                          <RatingMeter rating={assessment.rating} />
                        </td>
                        <td className='px-4 py-3'>
                          <AssessmentStatusBadge status={assessment.status} />
                        </td>
                        <td className='px-5 py-3'>
                          <RowActions
                            assessment={assessment}
                            onEdit={() =>
                              setFormState({ mode: 'edit', assessment })
                            }
                            onDelete={() => setDeleteTarget(assessment)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                pagination={pagination}
                pageSize={query.pageSize}
                onPage={(page) => updateQuery({ page })}
                onPageSize={(size) => updateQuery({ pageSize: size, page: 1 })}
              />
            </div>

            <div className='grid gap-3 md:hidden'>
              {pagination.rows.map((assessment) => (
                <article
                  key={assessment.id}
                  className='vrc-surface rounded-lg border bg-card p-4'
                >
                  <div className='flex items-start justify-between gap-3'>
                    <div className='min-w-0'>
                      <h2 className='truncate text-[13px] font-semibold text-foreground'>
                        <Link
                          to={`/vendors/${assessment.vendorId}`}
                          state={{
                            from: `${location.pathname}${location.search}`,
                          }}
                          className='underline-offset-4 hover:text-primary hover:underline'
                        >
                          {assessment.vendorName}
                        </Link>
                      </h2>
                      <p className='mt-0.5 text-[11px] text-muted-foreground'>
                        <span className='tabular-nums'>
                          {formatDate(assessment.assessedAt)}
                        </span>{' '}
                        · {assessment.assessor}
                      </p>
                    </div>
                    <AssessmentStatusBadge status={assessment.status} />
                  </div>
                  <p className='mt-3 line-clamp-2 border-t pt-3 text-xs leading-5 text-muted-foreground'>
                    {assessment.findings}
                  </p>
                  <div className='mt-3 flex items-center justify-between gap-3 border-t pt-2.5'>
                    <p className='text-[11px] text-muted-foreground'>
                      Simulated rating:{' '}
                      <span className='font-semibold tabular-nums text-foreground'>
                        {assessment.rating}
                      </span>{' '}
                      / 100
                    </p>
                    <RowActions
                      assessment={assessment}
                      onEdit={() => setFormState({ mode: 'edit', assessment })}
                      onDelete={() => setDeleteTarget(assessment)}
                    />
                  </div>
                </article>
              ))}
              <div className='vrc-surface overflow-hidden rounded-lg border bg-card'>
                <Pagination
                  pagination={pagination}
                  pageSize={query.pageSize}
                  onPage={(page) => updateQuery({ page })}
                  onPageSize={(size) =>
                    updateQuery({ pageSize: size, page: 1 })
                  }
                  standalone
                />
              </div>
            </div>
          </>
        )}
      </div>

      {formState && (
        <AssessmentFormDialog
          assessment={
            formState.mode === 'edit' ? formState.assessment : undefined
          }
          defaultVendorId={state.vendors[0]?.id}
          defaultStatus={defaultStatus === 'all' ? 'completed' : defaultStatus}
          onClose={() => setFormState(null)}
          onSaved={setFeedback}
        />
      )}
      {deleteTarget && (
        <DeleteAssessmentDialog
          assessment={deleteTarget}
          vendorName={deleteTarget.vendorName}
          onClose={() => setDeleteTarget(null)}
          onDeleted={setFeedback}
        />
      )}
    </div>
  );
}
