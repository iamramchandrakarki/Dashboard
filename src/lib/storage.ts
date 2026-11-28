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
import { isValidEmail } from '@/lib/email';
import { isSafeExternalUrl } from '@/lib/url';

export const DATA_STORAGE_KEY = 'vrc:data:v1';
export const PREFERENCES_STORAGE_KEY = 'vrc:prefs:v1';
export const CORRUPT_STORAGE_PREFIX = 'vrc:data:corrupt:';
export const STORAGE_SCHEMA_VERSION = 1;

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

function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

function isSafeId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/i.test(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isRating(value: unknown): value is number {
  return isFiniteNumber(value) && Number.isInteger(value) && value >= 0 && value <= 100;
}

function isVendor(value: unknown): value is Vendor {
  if (!isRecord(value)) return false;

  return (
    isSafeId(value.id) &&
    typeof value.name === 'string' &&
    value.name.length > 0 &&
    typeof value.website === 'string' &&
    isSafeExternalUrl(value.website) &&
    isOneOf(VENDOR_CATEGORIES, value.category) &&
    isOneOf(REGIONS, value.region) &&
    isOneOf(CRITICALITY_TIERS, value.criticality) &&
    isOneOf(DATA_ACCESS_LEVELS, value.dataAccess) &&
    isOneOf(VENDOR_STATUSES, value.status) &&
    isRating(value.rating) &&
    typeof value.contactName === 'string' &&
    value.contactName.trim().length > 0 &&
    typeof value.contactEmail === 'string' &&
    isValidEmail(value.contactEmail) &&
    typeof value.notes === 'string' &&
    isIsoDate(value.createdAt) &&
    isIsoDate(value.updatedAt)
  );
}

function isAssessment(value: unknown): value is Assessment {
  if (!isRecord(value)) return false;

  return (
    isSafeId(value.id) &&
    isSafeId(value.vendorId) &&
    isIsoDate(value.assessedAt) &&
    typeof value.assessor === 'string' &&
    isRating(value.rating) &&
    typeof value.findings === 'string' &&
    isOneOf(ASSESSMENT_STATUSES, value.status) &&
    isIsoDate(value.createdAt)
  );
}

function normalizePreferences(
  value: unknown,
  fallback: Preferences,
): Preferences | null {
  if (!isRecord(value)) return null;

  const hasBasePreferences =
    (value.pageSize === 10 || value.pageSize === 25 || value.pageSize === 50) &&
    (value.defaultRegion === 'all' || isOneOf(REGIONS, value.defaultRegion)) &&
    (value.defaultCriticality === 'all' || isOneOf(CRITICALITY_TIERS, value.defaultCriticality)) &&
    isFiniteNumber(value.monitoringCapacity) &&
    Number.isInteger(value.monitoringCapacity) &&
    value.monitoringCapacity > 0 &&
    value.monitoringCapacity <= 100;

  if (!hasBasePreferences) return null;

  return {
    pageSize: value.pageSize as Preferences['pageSize'],
    defaultRegion: value.defaultRegion as Preferences['defaultRegion'],
    defaultCriticality: value.defaultCriticality as Preferences['defaultCriticality'],
    defaultAssessmentStatus:
      value.defaultAssessmentStatus === 'all' ||
      isOneOf(ASSESSMENT_STATUSES, value.defaultAssessmentStatus)
        ? value.defaultAssessmentStatus
        : fallback.defaultAssessmentStatus,
    density: isOneOf(DENSITY_OPTIONS, value.density)
      ? value.density
      : fallback.density,
    monitoringCapacity: value.monitoringCapacity as number,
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

function readPreferences(fallback: Preferences): { preferences: Preferences; warning: string | null } {
  let raw: string | null;

  try {
    raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
  } catch {
    return { preferences: fallback, warning: 'Preferences could not be read; defaults are in use.' };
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

  return { preferences: fallback, warning: 'Preferences could not be read; defaults were restored.' };
}

function loadRawData(): LoadResult {
  const seed = createSeedData();

  if (typeof window === 'undefined') {
    return { data: seed, source: 'seed', warning: null, recovered: false, quarantinedKey: null };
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
      warning: 'Saved data was unreadable. A fresh demonstration dataset was restored.',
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
      warning: 'Saved data had an unsupported format. A fresh demonstration dataset was restored.',
      recovered: true,
      quarantinedKey,
    };
  }

  const vendors: Vendor[] = [];
  const vendorIds = new Set<string>();

  for (const value of parsed.vendors) {
    if (!isVendor(value) || vendorIds.has(value.id)) continue;
    vendorIds.add(value.id);
    vendors.push(value);
  }

  const assessments: Assessment[] = [];
  const assessmentIds = new Set<string>();

  for (const value of parsed.assessments) {
    if (
      !isAssessment(value) ||
      assessmentIds.has(value.id) ||
      !vendorIds.has(value.vendorId)
    ) {
      continue;
    }
    assessmentIds.add(value.id);
    assessments.push(value);
  }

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
    data: { vendors, assessments, preferences: preferences.preferences },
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
        vendors: data.vendors,
        assessments: data.assessments,
      }),
    );
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: STORAGE_SCHEMA_VERSION,
        preferences: data.preferences,
      }),
    );

    return { ok: true };
  } catch {
    return {
      ok: false,
      message: 'Changes could not be saved in this browser. They remain available until the page is closed.',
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
