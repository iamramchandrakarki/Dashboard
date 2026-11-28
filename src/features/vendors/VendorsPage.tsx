import { PageHeader } from '@/components/Page';
import { RiskBadge } from '@/components/RiskBadge';
import { VendorStatusBadge } from '@/components/StatusBadge';
import { CRITICALITY_LABELS } from '@/data/types';
import { useAppStore } from '@/store/app-context';
import { selectVendorsByRisk } from '@/store/selectors';

const CRITICALITY_SHORT: Record<string, string> = {
  'tier-1': 'Tier 1',
  'tier-2': 'Tier 2',
  'tier-3': 'Tier 3',
};

export default function VendorsPage() {
  const { state } = useAppStore();
  const vendors = selectVendorsByRisk(state.vendors);

  return (
    <div className='space-y-6'>
      <PageHeader
        eyebrow='Portfolio'
        title='Vendors'
        description='The monitored vendor portfolio, ranked by simulated risk exposure. Ratings are demonstration values, not live assessments.'
      />

      <div className='flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between'>
        <p className='text-xs text-muted-foreground'>
          <span className='font-medium text-foreground'>{vendors.length}</span>{' '}
          {vendors.length === 1 ? 'vendor' : 'vendors'} in the demonstration portfolio
        </p>
        <p className='text-[11px] text-muted-foreground'>
          Risk score combines rating, criticality and sensitive-data handling.
        </p>
      </div>

      {vendors.length === 0 ? (
        <div className='rounded-xl border bg-card p-8 text-center'>
          <p className='text-sm font-medium'>No vendors in the portfolio</p>
          <p className='mt-1 text-xs text-muted-foreground'>
            Reset the demonstration data from Settings to restore the sample portfolio.
          </p>
        </div>
      ) : (
        <>
          <div className='hidden overflow-hidden rounded-xl border bg-card shadow-xs md:block'>
            <div className='overflow-x-auto'>
              <table className='w-full min-w-[760px] text-sm'>
                <caption className='sr-only'>
                  Vendor portfolio with criticality, rating, simulated risk tier and monitoring status.
                </caption>
                <thead className='border-b bg-muted/40 text-left'>
                  <tr className='text-[10px] uppercase tracking-[0.12em] text-muted-foreground'>
                    <th scope='col' className='px-5 py-3 font-medium'>Vendor</th>
                    <th scope='col' className='px-4 py-3 font-medium'>Region</th>
                    <th scope='col' className='px-4 py-3 font-medium'>Criticality</th>
                    <th scope='col' className='px-4 py-3 text-right font-medium'>Rating</th>
                    <th scope='col' className='px-4 py-3 font-medium'>Risk</th>
                    <th scope='col' className='px-4 py-3 font-medium'>Status</th>
                  </tr>
                </thead>
                <tbody className='divide-y'>
                  {vendors.map((vendor) => (
                    <tr key={vendor.id} className='transition-colors hover:bg-muted/30'>
                      <td className='px-5 py-3.5'>
                        <p className='font-medium'>{vendor.name}</p>
                        <p className='text-[11px] text-muted-foreground'>{vendor.category}</p>
                      </td>
                      <td className='whitespace-nowrap px-4 py-3.5 text-xs text-muted-foreground'>
                        {vendor.region}
                      </td>
                      <td className='whitespace-nowrap px-4 py-3.5 text-xs'>
                        {CRITICALITY_SHORT[vendor.criticality] ?? CRITICALITY_LABELS[vendor.criticality]}
                      </td>
                      <td className='px-4 py-3.5 text-right text-xs font-medium tabular-nums'>
                        {vendor.rating}
                      </td>
                      <td className='px-4 py-3.5'>
                        <RiskBadge tier={vendor.riskTier} score={vendor.riskScore} />
                      </td>
                      <td className='px-4 py-3.5'>
                        <VendorStatusBadge status={vendor.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className='grid gap-3 md:hidden'>
            {vendors.map((vendor) => (
              <article key={vendor.id} className='rounded-xl border bg-card p-4 shadow-xs'>
                <div className='flex items-start justify-between gap-3'>
                  <div className='min-w-0'>
                    <h2 className='truncate text-sm font-semibold'>{vendor.name}</h2>
                    <p className='mt-0.5 text-[11px] text-muted-foreground'>{vendor.category}</p>
                  </div>
                  <RiskBadge tier={vendor.riskTier} score={vendor.riskScore} />
                </div>
                <dl className='mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-3 text-xs'>
                  <div>
                    <dt className='text-[10px] uppercase tracking-wide text-muted-foreground'>Region</dt>
                    <dd className='mt-0.5'>{vendor.region}</dd>
                  </div>
                  <div>
                    <dt className='text-[10px] uppercase tracking-wide text-muted-foreground'>Criticality</dt>
                    <dd className='mt-0.5'>
                      {CRITICALITY_SHORT[vendor.criticality] ?? CRITICALITY_LABELS[vendor.criticality]}
                    </dd>
                  </div>
                  <div>
                    <dt className='text-[10px] uppercase tracking-wide text-muted-foreground'>Rating</dt>
                    <dd className='mt-0.5 tabular-nums'>{vendor.rating} / 100</dd>
                  </div>
                  <div>
                    <dt className='text-[10px] uppercase tracking-wide text-muted-foreground'>Status</dt>
                    <dd className='mt-1'><VendorStatusBadge status={vendor.status} /></dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
