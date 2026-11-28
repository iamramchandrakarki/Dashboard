import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSeedData } from '@/data/seed';
import {
  CORRUPT_STORAGE_PREFIX,
  DATA_STORAGE_KEY,
  PREFERENCES_STORAGE_KEY,
  clearAppData,
  loadAppData,
  saveAppData,
} from './storage';

describe('application storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the deterministic seed on first run', () => {
    const result = loadAppData();

    expect(result.source).toBe('seed');
    expect(result.warning).toBeNull();
    expect(result.data.vendors).toHaveLength(24);
    expect(result.data.assessments).toHaveLength(40);
  });

  it('round-trips data and preferences', () => {
    const data = createSeedData();
    data.vendors[0].name = 'Aster Cloud Updated';
    data.preferences.pageSize = 25;

    expect(saveAppData(data)).toEqual({ ok: true });

    const result = loadAppData();
    expect(result.source).toBe('storage');
    expect(result.warning).toBeNull();
    expect(result.data.vendors[0].name).toBe('Aster Cloud Updated');
    expect(result.data.preferences.pageSize).toBe(25);
  });

  it('normalizes preferences saved before density and assessment defaults existed', () => {
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        preferences: {
          pageSize: 25,
          defaultRegion: 'Europe',
          defaultCriticality: 'tier-1',
          monitoringCapacity: 12,
        },
      }),
    );

    const result = loadAppData();
    expect(result.warning).toBeNull();
    expect(result.data.preferences).toMatchObject({
      pageSize: 25,
      defaultRegion: 'Europe',
      defaultCriticality: 'tier-1',
      defaultAssessmentStatus: 'all',
      density: 'comfortable',
      monitoringCapacity: 12,
    });
  });

  it('quarantines malformed JSON and restores the seed', () => {
    window.localStorage.setItem(DATA_STORAGE_KEY, '{not-json');

    const result = loadAppData();
    expect(result.source).toBe('seed');
    expect(result.recovered).toBe(true);
    expect(result.quarantinedKey).toMatch(new RegExp(`^${CORRUPT_STORAGE_PREFIX}`));
    expect(window.localStorage.getItem(result.quarantinedKey ?? '')).toBe('{not-json');
  });

  it('rejects an unsupported schema version', () => {
    window.localStorage.setItem(
      DATA_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 99, vendors: [], assessments: [] }),
    );

    const result = loadAppData();
    expect(result.source).toBe('seed');
    expect(result.recovered).toBe(true);
  });

  it('drops invalid records and assessments for missing vendors', () => {
    const data = createSeedData();
    const invalidVendor = { ...data.vendors[0], rating: 200 };
    const invalidDate = {
      ...data.vendors[1],
      id: 'ven-invalid-date',
      updatedAt: '2026-02-30',
    };
    const orphan = { ...data.assessments[0], id: 'asm-orphan', vendorId: 'missing' };
    window.localStorage.setItem(
      DATA_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        vendors: [...data.vendors.slice(1), invalidVendor, invalidDate],
        assessments: [...data.assessments, orphan],
      }),
    );

    const result = loadAppData();
    expect(result.warning).toContain('omitted');
    expect(result.data.vendors.some((vendor) => vendor.id === invalidVendor.id)).toBe(false);
    expect(result.data.vendors.some((vendor) => vendor.id === invalidDate.id)).toBe(false);
    expect(result.data.assessments.some((assessment) => assessment.id === 'asm-orphan')).toBe(false);
  });

  it('drops duplicate ids and invalid contact emails', () => {
    const data = createSeedData();
    const duplicateVendor = {
      ...data.vendors[0],
      name: 'Duplicate Vendor Record',
    };
    const duplicateAssessment = { ...data.assessments[0] };
    const invalidEmail = {
      ...data.vendors[1],
      id: 'ven-invalid-email',
      name: 'Invalid Email Vendor',
      contactEmail: 'sam@example.com?bcc=attacker',
    };
    const invalidId = {
      ...data.vendors[2],
      id: '../../settings',
      name: 'Invalid Id Vendor',
    };
    const invalidRating = {
      ...data.vendors[3],
      id: 'ven-invalid-rating',
      name: 'Fractional Rating Vendor',
      rating: 80.5,
    };
    window.localStorage.setItem(
      DATA_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        vendors: [...data.vendors, duplicateVendor, invalidEmail, invalidId, invalidRating],
        assessments: [...data.assessments, duplicateAssessment],
      }),
    );

    const result = loadAppData();
    expect(result.source).toBe('storage');
    expect(result.data.vendors).toHaveLength(data.vendors.length);
    expect(result.data.assessments).toHaveLength(data.assessments.length);
    expect(
      result.data.vendors.filter((vendor) => vendor.id === data.vendors[0].id),
    ).toHaveLength(1);
    expect(result.data.vendors.some((vendor) => vendor.id === 'ven-invalid-email')).toBe(false);
    expect(result.data.vendors.some((vendor) => vendor.id === '../../settings')).toBe(false);
    expect(result.data.vendors.some((vendor) => vendor.id === 'ven-invalid-rating')).toBe(false);
    expect(result.warning).toContain('omitted');
  });

  it('falls back safely when reads fail', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked');
    });

    const result = loadAppData();
    expect(result.source).toBe('seed');
    expect(result.warning).toContain('unavailable');
  });

  it('reports write failures without throwing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota');
    });

    const result = saveAppData(createSeedData());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain('could not be saved');
  });

  it('clears both application keys', () => {
    saveAppData(createSeedData());
    expect(window.localStorage.getItem(DATA_STORAGE_KEY)).not.toBeNull();
    expect(window.localStorage.getItem(PREFERENCES_STORAGE_KEY)).not.toBeNull();

    expect(clearAppData()).toBe(true);
    expect(window.localStorage.getItem(DATA_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(PREFERENCES_STORAGE_KEY)).toBeNull();
  });
});
