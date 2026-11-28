import { PageHeader } from '@/components/Page';
import { AssessmentStatusBadge } from '@/components/StatusBadge';
import { formatDate } from '@/lib/format';
import { useAppStore } from '@/store/app-context';
import { selectAssessmentsWithVendors } from '@/store/selectors';

const RECENT_LIMIT = 12;

export default function AssessmentsPage() {
  const { state } = useAppStore();
  const allAssessments = selectAssessmentsWithVendors(state);
  const recent = allAssessments.slice(0, RECENT_LIMIT);

  return (
    <div className='space-y-6'>
      <PageHeader
        eyebrow='Programme'
        title='Assessments'
        description='Review activity recorded against vendors in the demonstration workspace. Findings and ratings are simulated.'
      />

      <div className='flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between'>
        <p className='text-xs text-muted-foreground'>
          Showing the latest <span className='font-medium text-foreground'>{recent.length}</span> of{' '}
          <span className='font-medium text-foreground'>{allAssessments.length}</span>{' '}
          assessments
        </p>
        <p className='text-[11px] text-muted-foreground'>
          Newest records first. Full history and filters are planned for the assessment workspace.
        </p>
      </div>

      {recent.length === 0 ? (
        <div className='rounded-xl border bg-card p-8 text-center'>
          <p className='text-sm font-medium'>No assessments recorded</p>
          <p className='mt-1 text-xs text-muted-foreground'>
            Reset the demonstration data from Settings to restore sample assessments.
          </p>
        </div>
      ) : (
        <>
          <div className='hidden overflow-hidden rounded-xl border bg-card shadow-xs md:block'>
            <div className='overflow-x-auto'>
              <table className='w-full min-w-[720px] text-sm'>
                <caption className='sr-only'>
                  Recent vendor assessments with dates, assessors, ratings and review status.
                </caption>
                <thead className='border-b bg-muted/40 text-left'>
                  <tr className='text-[10px] uppercase tracking-[0.12em] text-muted-foreground'>
                    <th scope='col' className='px-5 py-3 font-medium'>Vendor</th>
                    <th scope='col' className='px-4 py-3 font-medium'>Assessed</th>
                    <th scope='col' className='px-4 py-3 font-medium'>Assessor</th>
                    <th scope='col' className='px-4 py-3 text-right font-medium'>Rating</th>
                    <th scope='col' className='px-4 py-3 font-medium'>Status</th>
                  </tr>
                </thead>
                <tbody className='divide-y'>
                  {recent.map((assessment) => (
                    <tr key={assessment.id} className='transition-colors hover:bg-muted/30'>
                      <td className='max-w-[320px] px-5 py-3.5'>
                        <p className='font-medium'>{assessment.vendorName}</p>
                        <p className='mt-0.5 line-clamp-1 text-[11px] text-muted-foreground'>
                          {assessment.findings}
                        </p>
                      </td>
                      <td className='whitespace-nowrap px-4 py-3.5 text-xs text-muted-foreground'>
                        {formatDate(assessment.assessedAt)}
                      </td>
                      <td className='whitespace-nowrap px-4 py-3.5 text-xs'>{assessment.assessor}</td>
                      <td className='px-4 py-3.5 text-right text-xs font-medium tabular-nums'>
                        {assessment.rating}
                      </td>
                      <td className='px-4 py-3.5'>
                        <AssessmentStatusBadge status={assessment.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className='grid gap-3 md:hidden'>
            {recent.map((assessment) => (
              <article key={assessment.id} className='rounded-xl border bg-card p-4 shadow-xs'>
                <div className='flex items-start justify-between gap-3'>
                  <div className='min-w-0'>
                    <h2 className='truncate text-sm font-semibold'>{assessment.vendorName}</h2>
                    <p className='mt-0.5 text-[11px] text-muted-foreground'>
                      {formatDate(assessment.assessedAt)} · {assessment.assessor}
                    </p>
                  </div>
                  <AssessmentStatusBadge status={assessment.status} />
                </div>
                <p className='mt-3 line-clamp-2 border-t pt-3 text-xs leading-5 text-muted-foreground'>
                  {assessment.findings}
                </p>
                <p className='mt-2 text-[11px] text-muted-foreground'>
                  Simulated rating: <span className='font-medium tabular-nums text-foreground'>{assessment.rating}</span> / 100
                </p>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
