import { latestEffectiveAssessment } from '@/lib/assessments';
import {
  type AppData,
  type Assessment,
  type CriticalityTier,
  type DataAccessLevel,
  type Region,
  type Vendor,
  type VendorCategory,
  type VendorStatus,
} from './types';

export const SEED_VERSION = 1;

type VendorRow = {
  name: string;
  category: VendorCategory;
  region: Region;
  criticality: CriticalityTier;
  dataAccess: DataAccessLevel;
  status: VendorStatus;
  rating: number;
  contactName: string;
  notes: string;
};

const VENDOR_ROWS: readonly VendorRow[] = [
  { name: 'Aster Cloud', category: 'Cloud Infrastructure', region: 'North America', criticality: 'tier-1', dataAccess: 'sensitive', status: 'active', rating: 68, contactName: 'Priya Nair', notes: 'Core compute platform supporting production workloads.' },
  { name: 'Northstar Payments', category: 'Payments', region: 'Europe', criticality: 'tier-1', dataAccess: 'sensitive', status: 'active', rating: 82, contactName: 'Tomas Keller', notes: 'Card processing and settlement services for European operations.' },
  { name: 'Meridian Identity', category: 'Identity', region: 'North America', criticality: 'tier-1', dataAccess: 'sensitive', status: 'active', rating: 74, contactName: 'Dana Whitfield', notes: 'Workforce single sign-on and privileged access management.' },
  { name: 'Caldera Analytics', category: 'Analytics', region: 'Asia Pacific', criticality: 'tier-2', dataAccess: 'internal', status: 'active', rating: 61, contactName: 'Hana Sato', notes: 'Product usage analytics and operational reporting.' },
  { name: 'Harborline Logistics', category: 'Logistics', region: 'Europe', criticality: 'tier-2', dataAccess: 'internal', status: 'under-review', rating: 57, contactName: 'Marta Nowak', notes: 'Regional fulfillment tracking and carrier coordination.' },
  { name: 'Lumen Workspace', category: 'Productivity', region: 'North America', criticality: 'tier-2', dataAccess: 'internal', status: 'active', rating: 88, contactName: 'Evan Brooks', notes: 'Document collaboration for internal project teams.' },
  { name: 'Fieldstone CRM', category: 'CRM', region: 'Latin America', criticality: 'tier-2', dataAccess: 'sensitive', status: 'active', rating: 64, contactName: 'Camila Duarte', notes: 'Customer relationship management for commercial teams.' },
  { name: 'Kestrel Data Labs', category: 'Data Platform', region: 'Europe', criticality: 'tier-1', dataAccess: 'sensitive', status: 'active', rating: 71, contactName: 'Jonas Berg', notes: 'Managed data warehouse and transformation pipelines.' },
  { name: 'Silverpine Health', category: 'Healthcare', region: 'North America', criticality: 'tier-1', dataAccess: 'sensitive', status: 'under-review', rating: 52, contactName: 'Alicia Grant', notes: 'Benefits administration and occupational health records.' },
  { name: 'Orchard Legal', category: 'Legal', region: 'Europe', criticality: 'tier-3', dataAccess: 'internal', status: 'active', rating: 79, contactName: 'Rafael Costa', notes: 'Contract lifecycle management and legal research.' },
  { name: 'Titan Network', category: 'Network', region: 'Asia Pacific', criticality: 'tier-1', dataAccess: 'sensitive', status: 'active', rating: 66, contactName: 'Mei Lin', notes: 'Edge networking and traffic inspection for regional services.' },
  { name: 'Bluewake Security', category: 'Security', region: 'North America', criticality: 'tier-2', dataAccess: 'sensitive', status: 'active', rating: 91, contactName: 'Noah Bennett', notes: 'Managed detection and response for corporate endpoints.' },
  { name: 'Copperfield HR', category: 'HR', region: 'Europe', criticality: 'tier-2', dataAccess: 'sensitive', status: 'active', rating: 73, contactName: 'Sofia Lind', notes: 'Payroll, benefits and employee records for EU staff.' },
  { name: 'Vantage Billing', category: 'Billing', region: 'North America', criticality: 'tier-2', dataAccess: 'sensitive', status: 'active', rating: 69, contactName: 'Marcus Reed', notes: 'Subscription billing and invoice reconciliation.' },
  { name: 'Redwood Support', category: 'Support', region: 'Latin America', criticality: 'tier-3', dataAccess: 'internal', status: 'active', rating: 84, contactName: 'Lucia Mendez', notes: 'Tier-one customer support and knowledge base operations.' },
  { name: 'Nimbus Storage', category: 'Storage', region: 'Asia Pacific', criticality: 'tier-1', dataAccess: 'sensitive', status: 'active', rating: 76, contactName: 'Arjun Mehta', notes: 'Object storage for backups and analytics archives.' },
  { name: 'Pinecrest AI', category: 'AI/ML', region: 'North America', criticality: 'tier-2', dataAccess: 'sensitive', status: 'under-review', rating: 48, contactName: 'Elena Park', notes: 'Document summarization service processing internal records.' },
  { name: 'Solstice Media', category: 'Media', region: 'Europe', criticality: 'tier-3', dataAccess: 'none', status: 'active', rating: 87, contactName: 'Ines Laurent', notes: 'Brand asset management and campaign media hosting.' },
  { name: 'Atlas Procurement', category: 'Procurement', region: 'Latin America', criticality: 'tier-2', dataAccess: 'internal', status: 'active', rating: 72, contactName: 'Diego Alvarez', notes: 'Supplier onboarding and purchase order workflows.' },
  { name: 'Emberline Communications', category: 'Communications', region: 'North America', criticality: 'tier-2', dataAccess: 'internal', status: 'active', rating: 81, contactName: 'Grace Lee', notes: 'Transactional email and customer notification delivery.' },
  { name: 'Granite Backup', category: 'Backup', region: 'Europe', criticality: 'tier-1', dataAccess: 'sensitive', status: 'active', rating: 59, contactName: 'Henrik Dahl', notes: 'Offsite backup and disaster recovery for business systems.' },
  { name: 'Willow Finance', category: 'Finance', region: 'Asia Pacific', criticality: 'tier-1', dataAccess: 'sensitive', status: 'active', rating: 78, contactName: 'Aisha Rahman', notes: 'Financial planning and consolidation platform.' },
  { name: 'Beacon Learning', category: 'Education', region: 'North America', criticality: 'tier-3', dataAccess: 'none', status: 'inactive', rating: 90, contactName: 'Owen Carter', notes: 'Legacy learning portal retained for records only.' },
  { name: 'Ironclad Devices', category: 'Hardware', region: 'Europe', criticality: 'tier-2', dataAccess: 'internal', status: 'active', rating: 63, contactName: 'Petra Vogel', notes: 'Managed endpoint hardware and device lifecycle support.' },
];

const ASSESSORS = [
  'Dana Whitfield',
  'Tomas Keller',
  'Priya Nair',
  'Jonas Berg',
  'Alicia Grant',
  'Noah Bennett',
] as const;

const FINDINGS = [
  'MFA is enforced for administrative access. Two low-severity configuration gaps remain open.',
  'Annual review completed. Evidence for backup restoration testing was incomplete.',
  'Access review completed with no exceptions. Data retention schedule was confirmed.',
  'Encryption at rest and in transit verified. Vendor to provide the updated subprocessor list.',
  'Incident response contacts confirmed. Tabletop exercise evidence is still outstanding.',
  'Security questionnaire reviewed. Two medium-severity findings require remediation evidence.',
  'Change management controls sampled without exceptions. Next review is scheduled annually.',
  'Data processing agreement is current. Logging coverage for privileged actions needs review.',
] as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function dateOffset(base: string, days: number): string {
  const date = new Date(`${base}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function createVendors(): Vendor[] {
  return VENDOR_ROWS.map((row, index) => {
    const slug = slugify(row.name);
    const id = `ven-${String(index + 1).padStart(3, '0')}`;

    return {
      id,
      name: row.name,
      website: `https://${slug}.example`,
      category: row.category,
      region: row.region,
      criticality: row.criticality,
      dataAccess: row.dataAccess,
      status: row.status,
      rating: row.rating,
      contactName: row.contactName,
      contactEmail: `security@${slug}.example`,
      notes: row.notes,
      createdAt: dateOffset('2024-10-01', index * 9),
      updatedAt: dateOffset('2026-10-01', index * 2),
    };
  });
}

function createAssessments(vendors: readonly Vendor[]): Assessment[] {
  const assessments = Array.from({ length: 40 }, (_, index) => {
    const vendor = vendors[index % vendors.length];
    const delta = ((index % 5) - 2) * 2;
    const rating = Math.min(98, Math.max(35, vendor.rating + delta));
    const status: Assessment['status'] =
      index % 11 === 0 ? 'scheduled' : index % 7 === 0 ? 'follow-up' : 'completed';
    const assessedAt = dateOffset('2026-01-12', index * 7);

    return {
      id: `asm-${String(index + 1).padStart(3, '0')}`,
      vendorId: vendor.id,
      assessedAt,
      assessor: ASSESSORS[index % ASSESSORS.length],
      rating,
      findings: FINDINGS[index % FINDINGS.length],
      status,
      createdAt: assessedAt,
    };
  });

  // The newest effective review is the source of truth for the current rating.
  for (const vendor of vendors) {
    const latest = latestEffectiveAssessment(assessments, vendor.id);
    if (latest) latest.rating = vendor.rating;
  }

  return assessments;
}

export function createSeedData(): AppData {
  const vendors = createVendors();

  return {
    vendors,
    assessments: createAssessments(vendors),
    preferences: {
      pageSize: 10,
      defaultRegion: 'all',
      defaultCriticality: 'all',
      defaultAssessmentStatus: 'all',
      density: 'comfortable',
      monitoringCapacity: 30,
    },
  };
}
