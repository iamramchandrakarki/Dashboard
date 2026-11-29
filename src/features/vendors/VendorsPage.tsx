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
import { RiskBadge } from '@/components/RiskBadge';
import { VendorStatusBadge } from '@/components/StatusBadge';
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
  CRITICALITY_LABELS,
  CRITICALITY_TIERS,
  REGIONS,
  VENDOR_STATUSES,
  VENDOR_STATUS_LABELS,
  type PageSize,
  type Vendor,
} from '@/data/types';
import { RISK_TIER_LABELS, RISK_TIERS } from '@/lib/risk';
import { buildPaginationItems } from '@/lib/pagination';
import { useStableSearchParams } from '@/lib/use-stable-search-params';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-context';
import { DeleteVendorDialog } from './DeleteVendorDialog';
import { VendorFormDialog } from './VendorFormDialog';
import {
  countActiveVendorFilters,
  defaultSortDirection,
  filterAndSortVendors,
  paginateVendors,
  readVendorDirectoryQuery,
  writeVendorDirectoryQuery,
  type VendorDirectoryQuery,
  type VendorSortField,
} from './vendor-directory';

type FormState = { mode: 'create' } | { mode: 'edit'; vendor: Vendor } | null;

function parseOption<T extends string>(
  options: readonly T[],
  value: string,
): T | 'all' {
  return options.find((option) => option === value) ?? 'all';
}

function SortableHeader({
  field,
  label,
  query,
  onSort,
  align = 'left',
}: {
  field: VendorSortField;
  label: string;
  query: VendorDirectoryQuery;
  onSort: (field: VendorSortField) => void;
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

export default function VendorsPage() {
  const { state } = useAppStore();
  const location = useLocation();
  const [searchParams, setSearchParams] = useStableSearchParams();
  const defaults = {
    region: state.preferences.defaultRegion,
    criticality: state.preferences.defaultCriticality,
  };
  const urlQuery = readVendorDirectoryQuery(
    searchParams,
    state.preferences.pageSize,
    defaults,
  );
  // Keep typing local while navigation commits; URL state wins on history changes.
  const [searchDraft, setSearchDraft] = useState<{
    value: string;
    base: string | null;
  }>({
    value: urlQuery.query,
    base: location.key,
  });
  const searchValue =
    searchDraft.base === location.key ? searchDraft.value : urlQuery.query;
  const query = {
    ...urlQuery,
    query: searchValue,
    page: searchValue === urlQuery.query ? urlQuery.page : 1,
  };
  const filtered = filterAndSortVendors(state.vendors, query);
  const pagination = paginateVendors(filtered, query.page, query.pageSize);
  const activeFilters = countActiveVendorFilters(query, defaults);
  const [formState, setFormState] = useState<FormState>(null);
  const [deleteVendor, setDeleteVendor] = useState<Vendor | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const updateQuery = (
    patch: Partial<VendorDirectoryQuery>,
    options: { replace?: boolean } = {},
  ) => {
    setSearchParams(
      (current) =>
        writeVendorDirectoryQuery(
          current,
          patch,
          state.preferences.pageSize,
          defaults,
        ),
      { replace: options.replace ?? false },
    );
  };
  const setFilter = (patch: Partial<VendorDirectoryQuery>) =>
    updateQuery({ ...patch, page: 1 });
  const handleSort = (field: VendorSortField) => {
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
    setFilter({
      query: '',
      risk: 'all',
      region: defaults.region,
      status: 'all',
      criticality: defaults.criticality,
    });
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
  if (query.risk !== 'all') {
    filterChips.push({
      id: 'risk',
      label: 'Risk',
      value: RISK_TIER_LABELS[query.risk],
      onRemove: () => setFilter({ risk: 'all' }),
    });
  }
  if (query.region !== defaults.region) {
    filterChips.push({
      id: 'region',
      label: 'Region',
      value: query.region === 'all' ? 'All regions' : query.region,
      onRemove: () => setFilter({ region: defaults.region }),
    });
  }
  if (query.status !== 'all') {
    filterChips.push({
      id: 'status',
      label: 'Status',
      value: VENDOR_STATUS_LABELS[query.status],
      onRemove: () => setFilter({ status: 'all' }),
    });
  }
  if (query.criticality !== defaults.criticality) {
    filterChips.push({
      id: 'criticality',
      label: 'Criticality',
      value:
        query.criticality === 'all'
          ? 'All tiers'
          : CRITICALITY_LABELS[query.criticality],
      onRemove: () => setFilter({ criticality: defaults.criticality }),
    });
  }

  return (
    <div className='space-y-5'>
      <PageHeader
        title='Vendors'
        description='Search, filter and manage the vendor portfolio. Risk scores and ratings are simulated demonstration values.'
        actions={
          <Button
            type='button'
            size='sm'
            onClick={() => setFormState({ mode: 'create' })}
          >
            <PlusIcon />
            <span>Add vendor</span>
          </Button>
        }
      />

      {feedback && (
        <FeedbackBanner
          message={feedback}
          dismissLabel='Dismiss vendor update'
          onDismiss={() => setFeedback(null)}
        />
      )}

      <section
        aria-label='Vendor filters'
        className='vrc-surface rounded-lg border bg-card p-4'
      >
        <div className='grid grid-cols-2 gap-3 xl:grid-cols-[minmax(0,1.65fr)_repeat(4,minmax(0,1fr))]'>
          <div className='col-span-2 space-y-1.5 xl:col-span-1'>
            <Label
              htmlFor='vendor-search'
              className='text-[11px] text-muted-foreground'
            >
              Search vendors
            </Label>
            <div className='relative'>
              <SearchIcon className='pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground' />
              <Input
                id='vendor-search'
                type='search'
                value={searchValue}
                onChange={(event) => {
                  const value = event.target.value;
                  setSearchDraft({ value, base: location.key });
                  updateQuery({ query: value, page: 1 }, { replace: true });
                }}
                maxLength={100}
                placeholder='Name, website or contact'
                className='pl-8.5'
                aria-controls='vendor-results'
              />
            </div>
          </div>

          <FilterSelect
            id='vendor-risk'
            label='Risk'
            value={query.risk}
            onChange={(value) =>
              setFilter({ risk: parseOption(RISK_TIERS, value) })
            }
          >
            <option value='all'>All risk tiers</option>
            {RISK_TIERS.map((tier) => (
              <option
                key={tier}
                value={tier}
              >
                {RISK_TIER_LABELS[tier]}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            id='vendor-region'
            label='Region'
            value={query.region}
            onChange={(value) =>
              setFilter({ region: parseOption(REGIONS, value) })
            }
          >
            <option value='all'>All regions</option>
            {REGIONS.map((region) => (
              <option
                key={region}
                value={region}
              >
                {region}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            id='vendor-status'
            label='Status'
            value={query.status}
            onChange={(value) =>
              setFilter({ status: parseOption(VENDOR_STATUSES, value) })
            }
          >
            <option value='all'>All statuses</option>
            {VENDOR_STATUSES.map((status) => (
              <option
                key={status}
                value={status}
              >
                {VENDOR_STATUS_LABELS[status]}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            id='vendor-criticality'
            label='Criticality'
            value={query.criticality}
            onChange={(value) =>
              setFilter({
                criticality: parseOption(CRITICALITY_TIERS, value),
              })
            }
          >
            <option value='all'>All tiers</option>
            {CRITICALITY_TIERS.map((tier) => (
              <option
                key={tier}
                value={tier}
              >
                {CRITICALITY_LABELS[tier]}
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
              {filtered.length === 1 ? 'vendor' : 'vendors'}
              {activeFilters > 0
                ? ` match ${activeFilters} active ${activeFilters === 1 ? 'filter' : 'filters'}`
                : ' in the portfolio'}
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

      <div id='vendor-results'>
        {state.vendors.length === 0 ? (
          <EmptyPortfolio onAdd={() => setFormState({ mode: 'create' })} />
        ) : filtered.length === 0 ? (
          <div className='vrc-surface rounded-lg border bg-card p-10 text-center'>
            <p className='text-[13px] font-medium text-foreground'>
              No vendors match these filters
            </p>
            <p className='mt-1 text-xs text-muted-foreground'>
              Try broadening your search or clearing the active filter criteria.
            </p>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='mt-4'
              onClick={clearFilters}
            >
              Clear filters
            </Button>
          </div>
        ) : (
          <>
            <div className='vrc-surface hidden overflow-hidden rounded-t-lg border border-b-0 bg-card md:block'>
              <div className='overflow-x-auto'>
                <table className='w-full min-w-[880px] text-[13px]'>
                  <caption className='sr-only'>
                    Vendor portfolio with simulated risk, criticality, rating,
                    region, status and management actions.
                  </caption>
                  <thead className='border-b bg-muted/35 text-left'>
                    <tr>
                      <SortableHeader
                        field='name'
                        label='Vendor'
                        query={query}
                        onSort={handleSort}
                      />
                      <SortableHeader
                        field='region'
                        label='Region'
                        query={query}
                        onSort={handleSort}
                      />
                      <SortableHeader
                        field='criticality'
                        label='Criticality'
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
                        field='risk'
                        label='Risk'
                        query={query}
                        onSort={handleSort}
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
                    {pagination.rows.map((vendor) => (
                      <tr
                        key={vendor.id}
                        className='group transition-colors duration-150 hover:bg-muted/35'
                      >
                        <td className='max-w-[280px] px-5 py-3'>
                          <Link
                            to={`/vendors/${vendor.id}`}
                            state={{
                              from: `${location.pathname}${location.search}`,
                            }}
                            className='block truncate font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                          >
                            {vendor.name}
                          </Link>
                          <p className='mt-0.5 truncate text-[11px] text-muted-foreground'>
                            {vendor.category}
                          </p>
                        </td>
                        <td className='whitespace-nowrap px-4 py-3 text-xs text-muted-foreground'>
                          {vendor.region}
                        </td>
                        <td className='whitespace-nowrap px-4 py-3 text-xs text-foreground/90'>
                          {CRITICALITY_LABELS[vendor.criticality]}
                        </td>
                        <td className='whitespace-nowrap px-4 py-3 text-right'>
                          <RatingMeter rating={vendor.rating} />
                        </td>
                        <td className='px-4 py-3'>
                          <RiskBadge
                            tier={vendor.riskTier}
                            score={vendor.riskScore}
                          />
                        </td>
                        <td className='px-4 py-3'>
                          <VendorStatusBadge status={vendor.status} />
                        </td>
                        <td className='px-5 py-3'>
                          <div className='flex justify-end gap-0.5'>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type='button'
                                  variant='ghost'
                                  size='icon-sm'
                                  onClick={() =>
                                    setFormState({ mode: 'edit', vendor })
                                  }
                                  aria-label={`Edit ${vendor.name}`}
                                  className='text-muted-foreground hover:text-foreground'
                                >
                                  <PencilIcon />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Edit vendor</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type='button'
                                  variant='ghost'
                                  size='icon-sm'
                                  onClick={() => setDeleteVendor(vendor)}
                                  aria-label={`Delete ${vendor.name}`}
                                  className='text-muted-foreground hover:text-destructive'
                                >
                                  <Trash2Icon />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Delete vendor</TooltipContent>
                            </Tooltip>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className='grid gap-3 md:hidden'>
              {pagination.rows.map((vendor) => (
                <article
                  key={vendor.id}
                  className='vrc-surface rounded-lg border bg-card p-4'
                >
                  <div className='flex items-start justify-between gap-3'>
                    <div className='min-w-0'>
                      <h2 className='truncate text-[13px] font-semibold text-foreground'>
                        <Link
                          to={`/vendors/${vendor.id}`}
                          state={{
                            from: `${location.pathname}${location.search}`,
                          }}
                          className='underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                        >
                          {vendor.name}
                        </Link>
                      </h2>
                      <p className='mt-0.5 text-[11px] text-muted-foreground'>
                        {vendor.category}
                      </p>
                    </div>
                    <RiskBadge
                      tier={vendor.riskTier}
                      score={vendor.riskScore}
                    />
                  </div>
                  <dl className='mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t pt-3 text-xs'>
                    <div>
                      <dt className='text-[11px] text-muted-foreground'>
                        Region
                      </dt>
                      <dd className='mt-0.5 font-medium text-foreground'>
                        {vendor.region}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[11px] text-muted-foreground'>
                        Criticality
                      </dt>
                      <dd className='mt-0.5 text-foreground'>
                        {CRITICALITY_LABELS[vendor.criticality]}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[11px] text-muted-foreground'>
                        Rating
                      </dt>
                      <dd className='mt-0.5 font-medium tabular-nums text-foreground'>
                        {vendor.rating} / 100
                      </dd>
                    </div>
                    <div>
                      <dt className='text-[11px] text-muted-foreground'>
                        Status
                      </dt>
                      <dd className='mt-1'>
                        <VendorStatusBadge status={vendor.status} />
                      </dd>
                    </div>
                  </dl>
                  <div className='mt-3.5 flex items-center gap-2 border-t pt-3'>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() => setFormState({ mode: 'edit', vendor })}
                      aria-label={`Edit ${vendor.name}`}
                    >
                      <PencilIcon />
                      Edit
                    </Button>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      onClick={() => setDeleteVendor(vendor)}
                      aria-label={`Delete ${vendor.name}`}
                      className='text-muted-foreground hover:text-destructive'
                    >
                      <Trash2Icon />
                      Delete
                    </Button>
                  </div>
                </article>
              ))}
            </div>

            <Pagination
              pagination={pagination}
              pageSize={query.pageSize}
              onPage={(page) => updateQuery({ page })}
              onPageSize={(pageSize) => updateQuery({ pageSize, page: 1 })}
            />
          </>
        )}
      </div>

      {formState && (
        <VendorFormDialog
          key={formState.mode === 'edit' ? formState.vendor.id : 'new-vendor'}
          vendor={formState.mode === 'edit' ? formState.vendor : undefined}
          hasAssessments={
            formState.mode === 'edit' &&
            state.assessments.some(
              (assessment) => assessment.vendorId === formState.vendor.id,
            )
          }
          onClose={() => setFormState(null)}
          onSaved={setFeedback}
        />
      )}
      {deleteVendor && (
        <DeleteVendorDialog
          vendor={deleteVendor}
          onClose={() => setDeleteVendor(null)}
          onDeleted={setFeedback}
        />
      )}
    </div>
  );
}

function EmptyPortfolio({ onAdd }: { onAdd: () => void }) {
  return (
    <div className='vrc-surface rounded-lg border bg-card p-10 text-center'>
      <p className='text-[13px] font-medium text-foreground'>
        No vendors in the portfolio
      </p>
      <p className='mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground'>
        Add the first vendor, or restore the demonstration dataset from
        Settings.
      </p>
      <div className='mt-4 flex flex-wrap justify-center gap-2'>
        <Button
          type='button'
          size='sm'
          onClick={onAdd}
        >
          <PlusIcon />
          Add vendor
        </Button>
        <Button
          asChild
          variant='outline'
          size='sm'
        >
          <Link to='/settings'>Open settings</Link>
        </Button>
      </div>
    </div>
  );
}

function Pagination({
  pagination,
  pageSize,
  onPage,
  onPageSize,
}: {
  pagination: ReturnType<typeof paginateVendors>;
  pageSize: PageSize;
  onPage: (page: number) => void;
  onPageSize: (pageSize: PageSize) => void;
}) {
  return (
    <nav
      aria-label='Vendor pagination'
      className='vrc-surface mt-3 flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:mt-0 md:rounded-t-none md:bg-muted/20 md:px-5'
    >
      <div className='flex flex-wrap items-center gap-3'>
        <p className='text-xs tabular-nums text-muted-foreground'>
          Showing {pagination.start}–{pagination.end} of {pagination.total}
        </p>
        <div className='flex items-center gap-2'>
          <Label
            htmlFor='vendor-page-size'
            className='text-xs font-normal text-muted-foreground'
          >
            Rows per page
          </Label>
          <Select
            id='vendor-page-size'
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
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </Select>
        </div>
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
