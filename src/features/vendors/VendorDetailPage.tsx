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
  XIcon,
} from 'lucide-react';
import { Page, PageHeader } from '@/components/Page';
import { RiskBadge } from '@/components/RiskBadge';
import { VendorStatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  ASSESSMENT_STATUS_LABELS,
  CRITICALITY_LABELS,
  DATA_ACCESS_LABELS,
  type Assessment,
} from '@/data/types';
import { latestEffectiveAssessment } from '@/lib/assessments';
import { formatDate } from '@/lib/format';
import { RISK_TIER_LABELS } from '@/lib/risk';
import { useAppStore } from '@/store/app-context';
import { selectScheduledAssessments, selectVendorAssessments, withRisk } from '@/store/selectors';
import { AssessmentFormDialog } from '@/features/assessments/AssessmentFormDialog';
import { DeleteAssessmentDialog } from '@/features/assessments/DeleteAssessmentDialog';
import { VendorFormDialog } from './VendorFormDialog';

type AssessmentFormState =
  | { mode: 'create' }
  | { mode: 'edit'; assessment: Assessment }
  | null;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className='text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground'>{label}</dt>
      <dd className='mt-1 text-sm'>{children}</dd>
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
      <Page className='space-y-6'>
        <div className='mx-auto max-w-lg rounded-xl border bg-card p-8 text-center shadow-xs'>
          <h1 className='text-xl font-semibold'>Vendor not found</h1>
          <p className='mt-2 text-sm leading-6 text-muted-foreground'>
            This vendor may have been deleted, or the link is no longer valid. The rest of the portfolio is unchanged.
          </p>
          <Link to={backTo} className='mt-5 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'>
            Back to vendors
          </Link>
        </div>
      </Page>
    );
  }

  const risk = withRisk(vendor);
  const assessments = selectVendorAssessments(state.assessments, vendor.id);
  const scheduled = selectScheduledAssessments(state.assessments, vendor.id);
  const latest = latestEffectiveAssessment(state.assessments, vendor.id);

  return (
    <Page className='space-y-6'>
      <Link to={backTo} className='inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'>
        <ArrowLeftIcon className='size-3.5' />
        Back to vendors
      </Link>

      <PageHeader
        eyebrow='Vendor dossier'
        title={vendor.name}
        description={[vendor.category, vendor.region, CRITICALITY_LABELS[vendor.criticality]].join(' · ')}
        actions={
          <>
            <Button type='button' variant='outline' size='sm' onClick={() => setEditingVendor(true)}>
              <PencilIcon />
              Edit vendor
            </Button>
            <Button type='button' size='sm' onClick={() => setFormState({ mode: 'create' })}>
              <PlusIcon />
              Record assessment
            </Button>
          </>
        }
      />

      {feedback && (
        <div role='status' className='flex items-start gap-2.5 rounded-lg border border-emerald-600/25 bg-emerald-500/[0.08] px-3.5 py-2.5 text-emerald-950 dark:border-emerald-400/25 dark:text-emerald-100'>
          <p className='flex-1 text-xs leading-5'>{feedback}</p>
          <button type='button' onClick={() => setFeedback(null)} className='rounded-sm p-0.5 text-emerald-800 hover:bg-emerald-500/10 dark:text-emerald-200' aria-label='Dismiss vendor update'>
            <XIcon className='size-3.5' />
          </button>
        </div>
      )}

      <div className='grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]'>
        <div className='min-w-0 space-y-6'>
          <section className='min-w-0 rounded-xl border bg-card shadow-xs'>
            <div className='flex items-center justify-between gap-3 border-b px-5 py-4'>
              <div>
                <h2 className='text-sm font-semibold'>Vendor profile</h2>
                <p className='mt-0.5 text-xs text-muted-foreground'>Ownership, access and contact details.</p>
              </div>
              <VendorStatusBadge status={vendor.status} />
            </div>
            <dl className='grid gap-x-6 gap-y-5 px-5 py-5 sm:grid-cols-2 lg:grid-cols-3'>
              <Field label='Category'>{vendor.category}</Field>
              <Field label='Region'>{vendor.region}</Field>
              <Field label='Criticality'>{CRITICALITY_LABELS[vendor.criticality]}</Field>
              <Field label='Data access'>{DATA_ACCESS_LABELS[vendor.dataAccess]}</Field>
              <Field label='Website'>
                <a href={vendor.website} target='_blank' rel='noreferrer noopener' className='inline-flex max-w-full items-center gap-1 text-primary underline-offset-4 hover:underline'>
                  <span className='truncate'>{hostName(vendor.website)}</span>
                  <ExternalLinkIcon className='size-3 shrink-0' />
                </a>
              </Field>
              <Field label='Contact'>
                <span className='block truncate'>{vendor.contactName}</span>
                <a href={`mailto:${vendor.contactEmail}`} className='mt-1 inline-flex max-w-full items-center gap-1 text-xs text-primary underline-offset-4 hover:underline'>
                  <MailIcon className='size-3 shrink-0' />
                  <span className='truncate'>{vendor.contactEmail}</span>
                </a>
              </Field>
              <div className='sm:col-span-2 lg:col-span-3'>
                <dt className='text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground'>Notes</dt>
                <dd className='mt-1 max-w-3xl text-sm leading-6 text-muted-foreground'>{vendor.notes || 'No notes recorded.'}</dd>
              </div>
            </dl>
            <div className='flex flex-wrap gap-x-6 gap-y-2 border-t px-5 py-3 text-[11px] text-muted-foreground'>
              <span>Added {formatDate(vendor.createdAt)}</span>
              <span>Last updated {formatDate(vendor.updatedAt)}</span>
              <span className='inline-flex items-center gap-1'>
                <CalendarClockIcon className='size-3' />
                {scheduled.length} {scheduled.length === 1 ? 'scheduled review' : 'scheduled reviews'}
              </span>
            </div>
          </section>

          <section className='min-w-0 overflow-hidden rounded-xl border bg-card shadow-xs'>
            <div className='flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4'>
              <div>
                <h2 className='text-sm font-semibold'>Assessment history</h2>
                <p className='mt-0.5 text-xs text-muted-foreground'>
                  {assessments.length} {assessments.length === 1 ? 'review' : 'reviews'} on record. Ratings are simulated.
                </p>
              </div>
              <Button type='button' variant='outline' size='sm' onClick={() => setFormState({ mode: 'create' })}>
                <PlusIcon />
                Add review
              </Button>
            </div>
            {assessments.length === 0 ? (
              <div className='px-5 py-10 text-center'>
                <p className='text-sm font-medium'>No assessments recorded</p>
                <p className='mt-1 text-xs text-muted-foreground'>Record a review to establish an assessment history.</p>
              </div>
            ) : (
              <>
              <div className='hidden overflow-x-auto md:block'>
                <table className='w-full text-sm'>
                  <caption className='sr-only'>Assessment history with date, assessor, rating, status and management actions.</caption>
                  <thead className='border-b bg-muted/40 text-left'>
                    <tr className='text-[10px] uppercase tracking-[0.12em] text-muted-foreground'>
                      <th scope='col' className='px-5 py-3 font-medium'>Date</th>
                      <th scope='col' className='px-4 py-3 font-medium'>Assessor</th>
                      <th scope='col' className='px-4 py-3 font-medium'>Rating</th>
                      <th scope='col' className='px-4 py-3 font-medium'>Status</th>
                      <th scope='col' className='px-4 py-3 font-medium'>Findings</th>
                      <th scope='col' className='px-5 py-3 text-right font-medium'>Actions</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y'>
                    {assessments.map((assessment) => (
                      <tr key={assessment.id} className='align-top'>
                        <td className='whitespace-nowrap px-5 py-3.5 text-xs tabular-nums'>{formatDate(assessment.assessedAt)}</td>
                        <td className='px-4 py-3.5 text-xs'>{assessment.assessor}</td>
                        <td className='px-4 py-3.5 text-xs font-medium tabular-nums'>{assessment.rating}</td>
                        <td className='px-4 py-3.5 text-xs'>{ASSESSMENT_STATUS_LABELS[assessment.status]}</td>
                        <td className='max-w-[340px] px-4 py-3.5 text-xs leading-5 text-muted-foreground'>
                          <p className='line-clamp-2' title={assessment.findings}>{assessment.findings}</p>
                        </td>
                        <td className='px-5 py-3.5'>
                          <div className='flex justify-end gap-1'>
                            <Button type='button' variant='ghost' size='icon-sm' onClick={() => setFormState({ mode: 'edit', assessment })} aria-label={`Edit assessment from ${assessment.assessedAt}`}>
                              <PencilIcon />
                            </Button>
                            <Button type='button' variant='ghost' size='icon-sm' onClick={() => setDeleteTarget(assessment)} aria-label={`Delete assessment from ${assessment.assessedAt}`} className='text-muted-foreground hover:text-destructive'>
                              <Trash2Icon />
                            </Button>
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
                        <p className='text-xs font-medium tabular-nums'>{formatDate(assessment.assessedAt)}</p>
                        <p className='mt-0.5 text-[11px] text-muted-foreground'>{assessment.assessor}</p>
                      </div>
                      <span className='rounded border bg-muted/30 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground'>
                        {ASSESSMENT_STATUS_LABELS[assessment.status]}
                      </span>
                    </div>
                    <p className='mt-3 line-clamp-2 text-xs leading-5 text-muted-foreground' title={assessment.findings}>{assessment.findings}</p>
                    <div className='mt-3 flex items-center justify-between gap-3 border-t pt-2'>
                      <p className='text-[11px] text-muted-foreground'>Simulated rating: <span className='font-medium tabular-nums text-foreground'>{assessment.rating}</span> / 100</p>
                      <div className='flex gap-1'>
                        <Button type='button' variant='ghost' size='icon-sm' onClick={() => setFormState({ mode: 'edit', assessment })} aria-label={`Edit mobile assessment from ${assessment.assessedAt}`}>
                          <PencilIcon />
                        </Button>
                        <Button type='button' variant='ghost' size='icon-sm' onClick={() => setDeleteTarget(assessment)} aria-label={`Delete mobile assessment from ${assessment.assessedAt}`} className='text-muted-foreground hover:text-destructive'>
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

        <aside className='min-w-0 space-y-6'>
          <section className='rounded-xl border bg-card p-5 shadow-xs'>
            <div className='flex items-center justify-between gap-2'>
              <h2 className='text-sm font-semibold'>Risk posture</h2>
              <span className='rounded border bg-muted/40 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.12em] text-muted-foreground'>Simulated</span>
            </div>
            <div className='mt-5 flex items-end justify-between gap-4'>
              <div>
                <p className='text-[10px] uppercase tracking-[0.14em] text-muted-foreground'>Calculated risk</p>
                <p className='mt-1 text-4xl font-semibold tracking-tight tabular-nums'>
                  {risk.riskScore}<span className='ml-1 text-sm font-normal text-muted-foreground'>/ 100</span>
                </p>
              </div>
              <RiskBadge tier={risk.riskTier} score={risk.riskScore} />
            </div>
            <div className='mt-5 space-y-3 border-t pt-4 text-xs'>
              <div className='flex items-center justify-between'>
                <span className='text-muted-foreground'>Current rating</span>
                <span data-testid='vendor-rating' className='font-medium tabular-nums'>{vendor.rating} / 100</span>
              </div>
              <div className='flex items-center justify-between'>
                <span className='text-muted-foreground'>Classification</span>
                <span className='font-medium'>{RISK_TIER_LABELS[risk.riskTier]}</span>
              </div>
            </div>
            <p className='mt-4 text-[11px] leading-5 text-muted-foreground'>
              Score combines the simulated rating with criticality and data access exposure. It updates when assessment history changes.
            </p>
            {latest ? (
              <div className='mt-4 rounded-lg border bg-muted/20 p-3'>
                <p className='text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground'>Latest effective review</p>
                <p className='mt-1 text-xs font-medium'>{latest.assessor} · {latest.rating} / 100</p>
                <p className='mt-0.5 text-[11px] text-muted-foreground'>{formatDate(latest.assessedAt)} · {ASSESSMENT_STATUS_LABELS[latest.status]}</p>
              </div>
            ) : (
              <p className='mt-4 rounded-lg border bg-muted/20 p-3 text-[11px] text-muted-foreground'>
                No completed review yet. The current rating remains a manual baseline.
              </p>
            )}
          </section>

          <section className='rounded-xl border bg-card p-5 shadow-xs'>
            <h2 className='text-sm font-semibold'>Scheduled follow-ups</h2>
            <p className='mt-0.5 text-xs text-muted-foreground'>Upcoming and overdue reviews for this vendor.</p>
            {scheduled.length === 0 ? (
              <p className='mt-4 rounded-lg border border-dashed px-3 py-4 text-xs text-muted-foreground'>No scheduled reviews.</p>
            ) : (
              <ul className='mt-4 divide-y'>
                {scheduled.map((assessment) => (
                  <li key={assessment.id} className='flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0'>
                    <div>
                      <p className='text-xs font-medium tabular-nums'>{formatDate(assessment.assessedAt)}</p>
                      <p className='mt-0.5 text-[11px] text-muted-foreground'>{assessment.assessor}</p>
                    </div>
                    <Button type='button' variant='ghost' size='icon-sm' onClick={() => setFormState({ mode: 'edit', assessment })} aria-label={`Edit scheduled review from ${assessment.assessedAt}`}>
                      <PencilIcon />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {editingVendor && (
        <VendorFormDialog vendor={vendor} hasAssessments={assessments.length > 0} onClose={() => setEditingVendor(false)} onSaved={setFeedback} />
      )}
      {formState && (
        <AssessmentFormDialog assessment={formState.mode === 'edit' ? formState.assessment : undefined} defaultVendorId={vendor.id} onClose={() => setFormState(null)} onSaved={setFeedback} />
      )}
      {deleteTarget && (
        <DeleteAssessmentDialog assessment={deleteTarget} vendorName={vendor.name} onClose={() => setDeleteTarget(null)} onDeleted={setFeedback} />
      )}
    </Page>
  );
}
