import { useState, type ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeftIcon,
  CalendarClockIcon,
  ExternalLinkIcon,
  MailIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { PageHeader } from '@/components/Page';
import { RatingMeter } from '@/components/RatingMeter';
import { RiskBadge } from '@/components/RiskBadge';
import {
  AssessmentStatusBadge,
  VendorStatusBadge,
} from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ASSESSMENT_STATUS_LABELS,
  CRITICALITY_LABELS,
  DATA_ACCESS_LABELS,
  type Assessment,
} from '@/data/types';
import { latestEffectiveAssessment } from '@/lib/assessments';
import { localIsoDate } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import { RISK_TIER_LABELS } from '@/lib/risk';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-context';
import {
  selectScheduledAssessments,
  selectVendorAssessments,
  withRisk,
} from '@/store/selectors';
import { AssessmentFormDialog } from '@/features/assessments/AssessmentFormDialog';
import { DeleteAssessmentDialog } from '@/features/assessments/DeleteAssessmentDialog';
import { VendorFormDialog } from './VendorFormDialog';

type AssessmentFormState =
  | { mode: 'create' }
  | { mode: 'edit'; assessment: Assessment }
  | null;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='min-w-0'>
      <dt className='text-[11px] font-medium text-muted-foreground'>{label}</dt>
      <dd className='mt-1 text-[13px] text-foreground'>{children}</dd>
    </div>
  );
}

function hostName(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function RiskGaugeBar({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));

  return (
    <div className='mt-4'>
      <div className='relative h-2 w-full overflow-visible rounded-full bg-muted'>
        <div
          aria-hidden='true'
          className='grid h-full w-full grid-cols-[25fr_25fr_25fr_25fr] gap-[2px] overflow-hidden rounded-full'
        >
          <span style={{ backgroundColor: 'var(--risk-low)' }} className='opacity-35' />
          <span style={{ backgroundColor: 'var(--risk-medium)' }} className='opacity-35' />
          <span style={{ backgroundColor: 'var(--risk-high)' }} className='opacity-35' />
          <span style={{ backgroundColor: 'var(--risk-critical)' }} className='opacity-35' />
        </div>
        <span
          aria-hidden='true'
          className='absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-foreground shadow-sm'
          style={{ left: `${clamped}%` }}
        />
      </div>
      <div className='mt-1.5 flex justify-between text-[10px] tabular-nums text-muted-foreground'>
        <span>0 Low</span>
        <span>50 Med</span>
        <span>75 High</span>
        <span>100</span>
      </div>
    </div>
  );
}

export default function VendorDetailPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const { state } = useAppStore();
  const routedFrom = (location.state as { from?: unknown } | null)?.from;
  const backTo =
    typeof routedFrom === 'string' &&
    routedFrom.startsWith('/vendors') &&
    !routedFrom.startsWith('//')
      ? routedFrom
      : '/vendors';
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingVendor, setEditingVendor] = useState(false);
  const [formState, setFormState] = useState<AssessmentFormState>(null);
  const [deleteTarget, setDeleteTarget] = useState<Assessment | null>(null);
  const vendor = state.vendors.find((item) => item.id === id);

  if (!vendor) {
    return (
      <div className='py-8'>
        <div className='vrc-surface mx-auto max-w-md rounded-lg border bg-card p-8 text-center'>
          <h1 className='text-lg font-semibold tracking-tight'>
            Vendor not found
          </h1>
          <p className='mt-2 text-xs leading-5 text-muted-foreground'>
            This vendor may have been deleted, or the link is no longer valid.
            The rest of the portfolio is unchanged.
          </p>
          <Button asChild size='sm' className='mt-5'>
            <Link to={backTo}>Back to vendors</Link>
          </Button>
        </div>
      </div>
    );
  }

  const risk = withRisk(vendor);
  const assessments = selectVendorAssessments(state.assessments, vendor.id);
  const scheduled = selectScheduledAssessments(state.assessments, vendor.id);
  const latest = latestEffectiveAssessment(state.assessments, vendor.id);
  const todayIso = localIsoDate();
  const chronological = [...assessments].reverse();

  return (
    <div className='space-y-5'>
      <Link
        to={backTo}
        className='inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
      >
        <ArrowLeftIcon className='size-3.5' />
        Back to vendors
      </Link>

      <PageHeader
        title={vendor.name}
        description={[
          vendor.category,
          vendor.region,
          CRITICALITY_LABELS[vendor.criticality],
        ].join(' · ')}
        actions={
          <>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setEditingVendor(true)}
            >
              <PencilIcon />
              Edit vendor
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => setFormState({ mode: 'create' })}
            >
              <PlusIcon />
              Record assessment
            </Button>
          </>
        }
      />

      {feedback && (
        <FeedbackBanner
          message={feedback}
          dismissLabel='Dismiss vendor update'
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className='grid gap-5 xl:grid-cols-[minmax(0,1fr)_328px]'>
        <div className='min-w-0 space-y-5'>
          <section className='vrc-surface min-w-0 overflow-hidden rounded-lg border bg-card'>
            <div className='flex items-center justify-between gap-3 border-b px-5 py-3.5'>
              <div>
                <h2 className='text-[13px] font-semibold tracking-[-0.01em]'>
                  Vendor profile
                </h2>
                <p className='mt-0.5 text-xs text-muted-foreground'>
                  Ownership, data exposure and primary contact details.
                </p>
              </div>
              <VendorStatusBadge status={vendor.status} />
            </div>
            <dl className='grid gap-x-6 gap-y-4 px-5 py-5 sm:grid-cols-2 lg:grid-cols-3'>
              <Field label='Category'>{vendor.category}</Field>
              <Field label='Region'>{vendor.region}</Field>
              <Field label='Criticality'>
                {CRITICALITY_LABELS[vendor.criticality]}
              </Field>
              <Field label='Data access'>
                {DATA_ACCESS_LABELS[vendor.dataAccess]}
              </Field>
              <Field label='Website'>
                <a
                  href={vendor.website}
                  target='_blank'
                  rel='noreferrer noopener'
                  className='inline-flex max-w-full items-center gap-1 text-primary underline-offset-4 hover:underline'
                >
                  <span className='truncate'>{hostName(vendor.website)}</span>
                  <ExternalLinkIcon className='size-3 shrink-0' />
                </a>
              </Field>
              <Field label='Contact'>
                <span className='block truncate font-medium'>
                  {vendor.contactName}
                </span>
                <a
                  href={`mailto:${vendor.contactEmail}`}
                  className='mt-0.5 inline-flex max-w-full items-center gap-1 text-xs text-primary underline-offset-4 hover:underline'
                >
                  <MailIcon className='size-3 shrink-0' />
                  <span className='truncate'>{vendor.contactEmail}</span>
                </a>
              </Field>
              <div className='border-t pt-4 sm:col-span-2 lg:col-span-3'>
                <dt className='text-[11px] font-medium text-muted-foreground'>
                  Notes
                </dt>
                <dd className='mt-1 max-w-3xl text-[13px] leading-6 text-foreground/85'>
                  {vendor.notes || 'No notes recorded.'}
                </dd>
              </div>
            </dl>
            <div className='flex flex-wrap gap-x-6 gap-y-1.5 border-t bg-muted/20 px-5 py-2.5 text-[11px] tabular-nums text-muted-foreground'>
              <span>Added {formatDate(vendor.createdAt)}</span>
              <span>Last updated {formatDate(vendor.updatedAt)}</span>
              <span className='inline-flex items-center gap-1'>
                <CalendarClockIcon className='size-3' />
                {scheduled.length}{' '}
                {scheduled.length === 1
                  ? 'scheduled review'
                  : 'scheduled reviews'}
              </span>
            </div>
          </section>

          <section className='vrc-surface min-w-0 overflow-hidden rounded-lg border bg-card'>
            <div className='flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5'>
              <div>
                <h2 className='text-[13px] font-semibold tracking-[-0.01em]'>
                  Assessment history
                </h2>
                <p className='mt-0.5 text-xs text-muted-foreground'>
                  {assessments.length}{' '}
                  {assessments.length === 1 ? 'review' : 'reviews'} on record.
                  Ratings are simulated.
                </p>
              </div>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => setFormState({ mode: 'create' })}
              >
                <PlusIcon />
                Add review
              </Button>
            </div>

            {chronological.length > 1 && (
              <div className='border-b bg-muted/20 px-5 py-3.5'>
                <div className='flex items-center justify-between gap-2 text-[11px] text-muted-foreground'>
                  <span className='font-medium text-foreground'>
                    Score trajectory
                  </span>
                  <span>Oldest to most recent (simulated rating / 100)</span>
                </div>
                <div className='mt-2.5 flex items-end gap-2 overflow-x-auto pb-0.5'>
                  {chronological.map((item) => (
                    <div
                      key={item.id}
                      className='flex min-w-[68px] flex-1 flex-col items-center gap-1'
                    >
                      <span className='text-[11px] font-semibold tabular-nums text-foreground'>
                        {item.rating}
                      </span>
                      <div className='flex h-10 w-full items-end rounded-[3px] bg-muted/70 p-0.5'>
                        <div
                          className={cn(
                            'w-full rounded-[2px]',
                            item.status === 'scheduled'
                              ? 'bg-sky-500/60 dark:bg-sky-400/60'
                              : item.rating >= 75
                                ? 'bg-emerald-600/80 dark:bg-emerald-400/80'
                                : item.rating >= 55
                                  ? 'bg-amber-500/80 dark:bg-amber-400/80'
                                  : 'bg-orange-500/85 dark:bg-orange-400/85',
                          )}
                          style={{
                            height: `${Math.max(12, Math.min(100, item.rating))}%`,
                          }}
                        />
                      </div>
                      <span className='truncate text-[10px] tabular-nums text-muted-foreground'>
                        {formatDate(item.assessedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {assessments.length === 0 ? (
              <div className='px-5 py-10 text-center'>
                <p className='text-[13px] font-medium text-foreground'>
                  No assessments recorded
                </p>
                <p className='mt-1 text-xs text-muted-foreground'>
                  Record a review to establish an assessment timeline and
                  synchronize the vendor rating.
                </p>
              </div>
            ) : (
              <>
                <div className='hidden overflow-x-auto md:block'>
                  <table className='w-full text-[13px]'>
                    <caption className='sr-only'>
                      Assessment history with date, assessor, rating, status and
                      management actions.
                    </caption>
                    <thead className='border-b bg-muted/35 text-left'>
                      <tr className='text-xs text-muted-foreground'>
                        <th scope='col' className='px-5 py-2.5 font-medium'>
                          Date
                        </th>
                        <th scope='col' className='px-4 py-2.5 font-medium'>
                          Assessor
                        </th>
                        <th
                          scope='col'
                          className='px-4 py-2.5 text-right font-medium'
                        >
                          Rating
                        </th>
                        <th scope='col' className='px-4 py-2.5 font-medium'>
                          Status
                        </th>
                        <th scope='col' className='px-4 py-2.5 font-medium'>
                          Findings
                        </th>
                        <th
                          scope='col'
                          className='px-5 py-2.5 text-right font-medium'
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className='divide-y'>
                      {assessments.map((assessment) => (
                        <tr
                          key={assessment.id}
                          className='align-top transition-colors duration-150 hover:bg-muted/35'
                        >
                          <td className='whitespace-nowrap px-5 py-3 text-xs font-medium tabular-nums text-foreground'>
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
                          <td className='max-w-[320px] px-4 py-3 text-xs leading-5 text-muted-foreground'>
                            <p
                              className='line-clamp-2'
                              title={assessment.findings}
                            >
                              {assessment.findings}
                            </p>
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
                                      setFormState({ mode: 'edit', assessment })
                                    }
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
                                    onClick={() => setDeleteTarget(assessment)}
                                    aria-label={`Delete assessment from ${assessment.assessedAt}`}
                                    className='text-muted-foreground hover:text-destructive'
                                  >
                                    <Trash2Icon />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  Delete assessment
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className='divide-y md:hidden'>
                  {assessments.map((assessment) => (
                    <article key={assessment.id} className='p-4'>
                      <div className='flex items-start justify-between gap-3'>
                        <div>
                          <p className='text-xs font-medium tabular-nums text-foreground'>
                            {formatDate(assessment.assessedAt)}
                          </p>
                          <p className='mt-0.5 text-[11px] text-muted-foreground'>
                            {assessment.assessor}
                          </p>
                        </div>
                        <AssessmentStatusBadge status={assessment.status} />
                      </div>
                      <p
                        className='mt-2.5 line-clamp-2 text-xs leading-5 text-muted-foreground'
                        title={assessment.findings}
                      >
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
                        <div className='flex gap-0.5'>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon-sm'
                            onClick={() =>
                              setFormState({ mode: 'edit', assessment })
                            }
                            aria-label={`Edit mobile assessment from ${assessment.assessedAt}`}
                          >
                            <PencilIcon />
                          </Button>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon-sm'
                            onClick={() => setDeleteTarget(assessment)}
                            aria-label={`Delete mobile assessment from ${assessment.assessedAt}`}
                            className='text-muted-foreground hover:text-destructive'
                          >
                            <Trash2Icon />
                          </Button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>

        <aside className='min-w-0 space-y-5'>
          <section className='vrc-surface rounded-lg border bg-card p-5'>
            <div className='flex items-center justify-between gap-2'>
              <h2 className='text-[13px] font-semibold tracking-[-0.01em]'>
                Risk posture
              </h2>
              <RiskBadge tier={risk.riskTier} />
            </div>

            <div className='mt-4'>
              <p className='text-[11px] text-muted-foreground'>
                Calculated risk score (simulated)
              </p>
              <p className='mt-1 text-[34px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground'>
                {risk.riskScore}
                <span className='ml-1 text-sm font-normal text-muted-foreground'>
                  / 100
                </span>
              </p>
            </div>

            <RiskGaugeBar score={risk.riskScore} />

            <dl className='mt-5 space-y-2.5 border-t pt-4 text-xs'>
              <div className='flex items-center justify-between'>
                <dt className='text-muted-foreground'>Current rating</dt>
                <dd
                  data-testid='vendor-rating'
                  className='font-semibold tabular-nums text-foreground'
                >
                  {vendor.rating} / 100
                </dd>
              </div>
              <div className='flex items-center justify-between'>
                <dt className='text-muted-foreground'>Classification</dt>
                <dd className='font-medium text-foreground'>
                  {RISK_TIER_LABELS[risk.riskTier]}
                </dd>
              </div>
              <div className='flex items-center justify-between'>
                <dt className='text-muted-foreground'>Data exposure</dt>
                <dd className='font-medium text-foreground'>
                  {DATA_ACCESS_LABELS[vendor.dataAccess]}
                </dd>
              </div>
            </dl>

            <p className='mt-4 text-[11px] leading-5 text-muted-foreground'>
              Combines the simulated rating with criticality and data access
              exposure. Updates automatically when assessment history changes.
            </p>

            {latest ? (
              <div className='mt-4 rounded-md border bg-muted/25 p-3'>
                <div className='flex items-center justify-between gap-2'>
                  <p className='text-[11px] font-medium text-muted-foreground'>
                    Latest effective review
                  </p>
                  <span className='text-[11px] font-semibold tabular-nums text-foreground'>
                    {latest.rating} / 100
                  </span>
                </div>
                <p className='mt-1 text-xs font-medium text-foreground'>
                  {latest.assessor}
                </p>
                <p className='mt-0.5 text-[11px] text-muted-foreground'>
                  <span className='tabular-nums'>
                    {formatDate(latest.assessedAt)}
                  </span>{' '}
                  · {ASSESSMENT_STATUS_LABELS[latest.status]}
                </p>
              </div>
            ) : (
              <p className='mt-4 rounded-md border border-dashed bg-muted/20 p-3 text-[11px] leading-5 text-muted-foreground'>
                No completed review yet. The current rating remains a manual
                baseline.
              </p>
            )}
          </section>

          <section className='vrc-surface rounded-lg border bg-card p-5'>
            <h2 className='text-[13px] font-semibold tracking-[-0.01em]'>
              Scheduled follow-ups
            </h2>
            <p className='mt-0.5 text-xs text-muted-foreground'>
              Upcoming and overdue reviews for this vendor.
            </p>
            {scheduled.length === 0 ? (
              <p className='mt-4 rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground'>
                No scheduled reviews.
              </p>
            ) : (
              <ul className='mt-4 divide-y'>
                {scheduled.map((assessment) => {
                  const isOverdue = assessment.assessedAt < todayIso;

                  return (
                    <li
                      key={assessment.id}
                      className='flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0'
                    >
                      <div className='min-w-0'>
                        <p className='flex items-center gap-2 text-xs font-medium tabular-nums text-foreground'>
                          <span>{formatDate(assessment.assessedAt)}</span>
                          {isOverdue && (
                            <span className='text-[11px] font-medium text-amber-800 dark:text-amber-300'>
                              Overdue
                            </span>
                          )}
                        </p>
                        <p className='mt-0.5 text-[11px] text-muted-foreground'>
                          {assessment.assessor}
                        </p>
                      </div>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        onClick={() =>
                          setFormState({ mode: 'edit', assessment })
                        }
                        aria-label={`Edit scheduled review from ${assessment.assessedAt}`}
                        className='text-muted-foreground hover:text-foreground'
                      >
                        <PencilIcon />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {editingVendor && (
        <VendorFormDialog
          vendor={vendor}
          hasAssessments={assessments.length > 0}
          onClose={() => setEditingVendor(false)}
          onSaved={setFeedback}
        />
      )}
      {formState && (
        <AssessmentFormDialog
          assessment={
            formState.mode === 'edit' ? formState.assessment : undefined
          }
          defaultVendorId={vendor.id}
          onClose={() => setFormState(null)}
          onSaved={setFeedback}
        />
      )}
      {deleteTarget && (
        <DeleteAssessmentDialog
          assessment={deleteTarget}
          vendorName={vendor.name}
          onClose={() => setDeleteTarget(null)}
          onDeleted={setFeedback}
        />
      )}
    </div>
  );
}
