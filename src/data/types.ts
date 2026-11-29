export const REGIONS = [
  'North America',
  'Europe',
  'Asia Pacific',
  'Latin America',
] as const;
export type Region = (typeof REGIONS)[number];

export const VENDOR_CATEGORIES = [
  'Cloud Infrastructure',
  'Payments',
  'Identity',
  'Analytics',
  'Logistics',
  'Productivity',
  'CRM',
  'Data Platform',
  'Healthcare',
  'Legal',
  'Network',
  'Security',
  'HR',
  'Billing',
  'Support',
  'Storage',
  'AI/ML',
  'Media',
  'Procurement',
  'Communications',
  'Backup',
  'Finance',
  'Education',
  'Hardware',
] as const;
export type VendorCategory = (typeof VENDOR_CATEGORIES)[number];

export const CRITICALITY_TIERS = ['tier-1', 'tier-2', 'tier-3'] as const;
export type CriticalityTier = (typeof CRITICALITY_TIERS)[number];

export const DATA_ACCESS_LEVELS = ['sensitive', 'internal', 'none'] as const;
export type DataAccessLevel = (typeof DATA_ACCESS_LEVELS)[number];

export const VENDOR_STATUSES = ['active', 'under-review', 'inactive'] as const;
export type VendorStatus = (typeof VENDOR_STATUSES)[number];

export const ASSESSMENT_STATUSES = ['completed', 'follow-up', 'scheduled'] as const;
export type AssessmentStatus = (typeof ASSESSMENT_STATUSES)[number];

export const DENSITY_OPTIONS = ['comfortable', 'compact'] as const;
export type Density = (typeof DENSITY_OPTIONS)[number];

export type Vendor = {
  id: string;
  name: string;
  website: string;
  category: VendorCategory;
  region: Region;
  criticality: CriticalityTier;
  dataAccess: DataAccessLevel;
  status: VendorStatus;
  rating: number;
  contactName: string;
  contactEmail: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type Assessment = {
  id: string;
  vendorId: string;
  assessedAt: string;
  assessor: string;
  rating: number;
  findings: string;
  status: AssessmentStatus;
  createdAt: string;
};

export type PageSize = 10 | 25 | 50;

export type Preferences = {
  pageSize: PageSize;
  defaultRegion: Region | 'all';
  defaultCriticality: CriticalityTier | 'all';
  defaultAssessmentStatus: AssessmentStatus | 'all';
  density: Density;
  monitoringCapacity: number;
};

export type AppData = {
  vendors: Vendor[];
  assessments: Assessment[];
  preferences: Preferences;
};

export const CRITICALITY_LABELS: Record<CriticalityTier, string> = {
  'tier-1': 'Tier 1 · Business critical',
  'tier-2': 'Tier 2 · Important',
  'tier-3': 'Tier 3 · Standard',
};

export const VENDOR_STATUS_LABELS: Record<VendorStatus, string> = {
  active: 'Active',
  'under-review': 'Under review',
  inactive: 'Inactive',
};

export const ASSESSMENT_STATUS_LABELS: Record<AssessmentStatus, string> = {
  completed: 'Completed',
  'follow-up': 'Follow-up required',
  scheduled: 'Scheduled',
};

export const DATA_ACCESS_LABELS: Record<DataAccessLevel, string> = {
  sensitive: 'Sensitive data',
  internal: 'Internal data',
  none: 'No data access',
};
