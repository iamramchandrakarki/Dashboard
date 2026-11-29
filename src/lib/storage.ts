import { createSeedData } from '@/data/seed';
import {
  ASSESSMENT_STATUSES,
  CRITICALITY_TIERS,
  DATA_ACCESS_LEVELS,
  DENSITY_OPTIONS,
  REGIONS,
  VENDOR_CATEGORIES,
  VENDOR_STATUSES,
  type AppData,
  type Assessment,
  type Preferences,
  type Vendor,
} from '@/data/types';
import { synchronizeVendorRatings } from '@/lib/assessments';
import { isValidIsoDate } from '@/lib/dates';
import { isValidEmail } from '@/lib/email';
import { isSafeExternalUrl } from '@/lib/url';

export const DATA_STORAGE_KEY = 'vrc:data:v1';
export const PREFERENCES_STORAGE_KEY = 'vrc:prefs:v1';
export const CORRUPT_STORAGE_PREFIX = 'vrc:data:corrupt:';
export const STORAGE_SCHEMA_VERSION = 1;

const MIN_ISO_DATE = '2000-01-01';
const MAX_ISO_DATE = '2100-12-31';

const FORBIDDEN_IDS = new Set([
  '__proto__',
  'prototype',
  ...Object.getOwnPropertyNames(Object.prototype).map((name) =>
    name.toLowerCase(),
  ),
]);

export type LoadSource = 'seed' | 'storage';

export type LoadResult = {
  data: AppData;
  source: LoadSource;
  warning: string | null;
  recovered: boolean;
  quarantinedKey: string | null;
};

export type SaveResult = { ok: true } | { ok: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(record: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function isOneOf<T extends string>(
  options: readonly T[],
  value: unknown,
): value is T {
  return (
    typeof value === 'string' && (options as readonly string[]).includes(value)
  );
}

function isSafeId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[a-z0-9][a-z0-9-]{0,63}$/i.test(value) &&
    !FORBIDDEN_IDS.has(value.toLowerCase())
  );
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isBoundedIsoDate(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    isValidIsoDate(value) &&
    value >= MIN_ISO_DATE &&
    value <= MAX_ISO_DATE
  );
}

function isRating(value: unknown): value is number {
  return (
    isFiniteNumber(value) &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100
  );
}

function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function parseVendor(value: unknown): Vendor | null {
  if (!isRecord(value)) return null;

  if (
    !hasOwn(value, 'id') ||
    !hasOwn(value, 'name') ||
    !hasOwn(value, 'website') ||
    !hasOwn(value, 'category') ||
    !hasOwn(value, 'region') ||
    !hasOwn(value, 'criticality') ||
    !hasOwn(value, 'dataAccess') ||
    !hasOwn(value, 'status') ||
    !hasOwn(value, 'rating') ||
    !hasOwn(value, 'contactName') ||
    !hasOwn(value, 'contactEmail') ||
    !hasOwn(value, 'notes') ||
    !hasOwn(value, 'createdAt') ||
    !hasOwn(value, 'updatedAt')
  ) {
    return null;
  }

  if (
    !isSafeId(value.id) ||
    typeof value.name !== 'string' ||
    typeof value.website !== 'string' ||
    !isOneOf(VENDOR_CATEGORIES, value.category) ||
    !isOneOf(REGIONS, value.region) ||
    !isOneOf(CRITICALITY_TIERS, value.criticality) ||
    !isOneOf(DATA_ACCESS_LEVELS, value.dataAccess) ||
    !isOneOf(VENDOR_STATUSES, value.status) ||
    !isRating(value.rating) ||
    typeof value.contactName !== 'string' ||
    typeof value.contactEmail !== 'string' ||
    typeof value.notes !== 'string' ||
    !isBoundedIsoDate(value.createdAt) ||
    !isBoundedIsoDate(value.updatedAt) ||
    value.createdAt > value.updatedAt
  ) {
    return null;
  }

  const name = collapseWhitespace(value.name);
  const website = value.website.trim();
  const contactName = collapseWhitespace(value.contactName);
  const contactEmail = value.contactEmail.trim();
  const notes = value.notes.trim();

  if (
    name.length < 2 ||
    name.length > 80 ||
    !isSafeExternalUrl(website) ||
    contactName.length < 2 ||
    contactName.length > 80 ||
    !isValidEmail(contactEmail) ||
    notes.length > 500
  ) {
    return null;
  }

  return {
    id: value.id,
    name,
    website,
    category: value.category,
    region: value.region,
    criticality: value.criticality,
    dataAccess: value.dataAccess,
    status: value.status,
    rating: value.rating,
    contactName,
    contactEmail,
    notes,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

function parseAssessment(value: unknown): Assessment | null {
  if (!isRecord(value)) return null;

  if (
    !hasOwn(value, 'id') ||
    !hasOwn(value, 'vendorId') ||
    !hasOwn(value, 'assessedAt') ||
    !hasOwn(value, 'assessor') ||
    !hasOwn(value, 'rating') ||
    !hasOwn(value, 'findings') ||
    !hasOwn(value, 'status') ||
    !hasOwn(value, 'createdAt')
  ) {
    return null;
  }

  if (
    !isSafeId(value.id) ||
    !isSafeId(value.vendorId) ||
    !isBoundedIsoDate(value.assessedAt) ||
    typeof value.assessor !== 'string' ||
    !isRating(value.rating) ||
    typeof value.findings !== 'string' ||
    !isOneOf(ASSESSMENT_STATUSES, value.status) ||
    !isBoundedIsoDate(value.createdAt)
  ) {
    return null;
  }

  const assessor = collapseWhitespace(value.assessor);
  const findings = value.findings.trim();

  if (
    assessor.length < 2 ||
    assessor.length > 80 ||
    findings.length < 5 ||
    findings.length > 1000
  ) {
    return null;
  }

  return {
    id: value.id,
    vendorId: value.vendorId,
    assessedAt: value.assessedAt,
    assessor,
    rating: value.rating,
    findings,
    status: value.status,
    createdAt: value.createdAt,
  };
}

function projectVendor(vendor: Vendor): Vendor {
  return {
    id: vendor.id,
    name: vendor.name,
    website: vendor.website,
    category: vendor.category,
    region: vendor.region,
    criticality: vendor.criticality,
    dataAccess: vendor.dataAccess,
    status: vendor.status,
    rating: vendor.rating,
    contactName: vendor.contactName,
    contactEmail: vendor.contactEmail,
    notes: vendor.notes,
    createdAt: vendor.createdAt,
    updatedAt: vendor.updatedAt,
  };
}

function projectAssessment(assessment: Assessment): Assessment {
  return {
    id: assessment.id,
    vendorId: assessment.vendorId,
    assessedAt: assessment.assessedAt,
    assessor: assessment.assessor,
    rating: assessment.rating,
    findings: assessment.findings,
    status: assessment.status,
    createdAt: assessment.createdAt,
  };
}

function projectPreferences(preferences: Preferences): Preferences {
  return {
    pageSize: preferences.pageSize,
    defaultRegion: preferences.defaultRegion,
    defaultCriticality: preferences.defaultCriticality,
    defaultAssessmentStatus: preferences.defaultAssessmentStatus,
    density: preferences.density,
    monitoringCapacity: preferences.monitoringCapacity,
  };
}

function normalizePreferences(
  value: unknown,
  fallback: Preferences,
): Preferences | null {
  if (!isRecord(value)) return null;

  if (
    !hasOwn(value, 'pageSize') ||
    !hasOwn(value, 'defaultRegion') ||
    !hasOwn(value, 'defaultCriticality') ||
    !hasOwn(value, 'monitoringCapacity')
  ) {
    return null;
  }

  const pageSize = value.pageSize;
  const defaultRegion = value.defaultRegion;
  const defaultCriticality = value.defaultCriticality;
  const monitoringCapacity = value.monitoringCapacity;

  const hasBasePreferences =
    (pageSize === 10 || pageSize === 25 || pageSize === 50) &&
    (defaultRegion === 'all' || isOneOf(REGIONS, defaultRegion)) &&
    (defaultCriticality === 'all' ||
      isOneOf(CRITICALITY_TIERS, defaultCriticality)) &&
    isFiniteNumber(monitoringCapacity) &&
    Number.isInteger(monitoringCapacity) &&
    monitoringCapacity > 0 &&
    monitoringCapacity <= 100;

  if (!hasBasePreferences) return null;

  let defaultAssessmentStatus = fallback.defaultAssessmentStatus;
  if (
    hasOwn(value, 'defaultAssessmentStatus') &&
    value.defaultAssessmentStatus !== undefined
  ) {
    if (
      value.defaultAssessmentStatus !== 'all' &&
      !isOneOf(ASSESSMENT_STATUSES, value.defaultAssessmentStatus)
    ) {
      return null;
    }
    defaultAssessmentStatus = value.defaultAssessmentStatus;
  }

  let density = fallback.density;
  if (hasOwn(value, 'density') && value.density !== undefined) {
    if (!isOneOf(DENSITY_OPTIONS, value.density)) {
      return null;
    }
    density = value.density;
  }

  return {
    pageSize,
    defaultRegion,
    defaultCriticality,
    defaultAssessmentStatus,
    density,
    monitoringCapacity,
  };
}

function quarantine(raw: string): string | null {
  const key = `${CORRUPT_STORAGE_PREFIX}${Date.now()}`;

  try {
    window.localStorage.setItem(key, raw);
    return key;
  } catch {
    return null;
  }
}

function readPreferences(fallback: Preferences): {
  preferences: Preferences;
  warning: string | null;
} {
  let raw: string | null;

  try {
    raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
  } catch {
    return {
      preferences: fallback,
      warning: 'Preferences could not be read; defaults are in use.',
    };
  }

  if (raw === null) return { preferences: fallback, warning: null };

  try {
    const parsed: unknown = JSON.parse(raw);

    if (isRecord(parsed) && parsed.schemaVersion === STORAGE_SCHEMA_VERSION) {
      const preferences = normalizePreferences(parsed.preferences, fallback);
      if (preferences) return { preferences, warning: null };
    }
  } catch {
    // Fall through to the default preferences below.
  }

  return {
    preferences: fallback,
    warning: 'Preferences could not be read; defaults were restored.',
  };
}

function loadRawData(): LoadResult {
  const seed = createSeedData();

  if (typeof window === 'undefined') {
    return {
      data: seed,
      source: 'seed',
      warning: null,
      recovered: false,
      quarantinedKey: null,
    };
  }

  let raw: string | null;

  try {
    raw = window.localStorage.getItem(DATA_STORAGE_KEY);
  } catch {
    return {
      data: seed,
      source: 'seed',
      warning: 'Local storage is unavailable. Changes will not be saved.',
      recovered: false,
      quarantinedKey: null,
    };
  }

  if (raw === null) {
    const preferences = readPreferences(seed.preferences);
    return {
      data: { ...seed, preferences: preferences.preferences },
      source: 'seed',
      warning: preferences.warning,
      recovered: false,
      quarantinedKey: null,
    };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    const quarantinedKey = quarantine(raw);
    return {
      data: seed,
      source: 'seed',
      warning:
        'Saved data was unreadable. A fresh demonstration dataset was restored.',
      recovered: true,
      quarantinedKey,
    };
  }

  if (
    !isRecord(parsed) ||
    parsed.schemaVersion !== STORAGE_SCHEMA_VERSION ||
    !Array.isArray(parsed.vendors) ||
    !Array.isArray(parsed.assessments)
  ) {
    const quarantinedKey = quarantine(raw);
    return {
      data: seed,
      source: 'seed',
      warning:
        'Saved data had an unsupported format. A fresh demonstration dataset was restored.',
      recovered: true,
      quarantinedKey,
    };
  }

  const vendors: Vendor[] = [];
  const vendorIds = new Set<string>();
  const vendorNames = new Set<string>();

  for (const value of parsed.vendors) {
    const vendor = parseVendor(value);
    if (!vendor) continue;
    const nameKey = vendor.name.toLocaleLowerCase();
    if (vendorIds.has(vendor.id) || vendorNames.has(nameKey)) continue;
    vendorIds.add(vendor.id);
    vendorNames.add(nameKey);
    vendors.push(vendor);
  }

  const assessments: Assessment[] = [];
  const assessmentIds = new Set<string>();

  for (const value of parsed.assessments) {
    const assessment = parseAssessment(value);
    if (
      !assessment ||
      assessmentIds.has(assessment.id) ||
      !vendorIds.has(assessment.vendorId)
    ) {
      continue;
    }
    assessmentIds.add(assessment.id);
    assessments.push(assessment);
  }

  const synchronizedVendors = synchronizeVendorRatings(
    vendors,
    assessments,
    vendorIds,
  );

  const preferences = readPreferences(seed.preferences);
  const droppedVendors = parsed.vendors.length - vendors.length;
  const droppedAssessments = parsed.assessments.length - assessments.length;
  const warnings: string[] = [];

  if (preferences.warning) warnings.push(preferences.warning);
  if (droppedVendors > 0) {
    warnings.push('Some invalid or duplicate vendor records were omitted.');
  }
  if (droppedAssessments > 0) {
    warnings.push(
      'Some assessment records were invalid, duplicated or linked to a missing vendor and were omitted.',
    );
  }

  return {
    data: {
      vendors: synchronizedVendors,
      assessments,
      preferences: preferences.preferences,
    },
    source: 'storage',
    warning: warnings.length > 0 ? warnings.join(' ') : null,
    recovered: droppedVendors > 0 || droppedAssessments > 0,
    quarantinedKey: null,
  };
}

export function loadAppData(): LoadResult {
  return loadRawData();
}

export function saveAppData(data: AppData): SaveResult {
  if (typeof window === 'undefined') {
    return { ok: false, message: 'Local storage is unavailable.' };
  }

  try {
    window.localStorage.setItem(
      DATA_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: STORAGE_SCHEMA_VERSION,
        vendors: data.vendors.map(projectVendor),
        assessments: data.assessments.map(projectAssessment),
      }),
    );
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: STORAGE_SCHEMA_VERSION,
        preferences: projectPreferences(data.preferences),
      }),
    );

    return { ok: true };
  } catch {
    return {
      ok: false,
      message:
        'Changes could not be saved in this browser. They remain available until the page is closed.',
    };
  }
}

export function clearAppData(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    window.localStorage.removeItem(DATA_STORAGE_KEY);
    window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
