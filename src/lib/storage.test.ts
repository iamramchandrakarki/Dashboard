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
    expect(result.quarantinedKey).toMatch(
      new RegExp(`^${CORRUPT_STORAGE_PREFIX}`),
    );
    expect(window.localStorage.getItem(result.quarantinedKey ?? '')).toBe(
      '{not-json',
    );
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
    const orphan = {
      ...data.assessments[0],
      id: 'asm-orphan',
      vendorId: 'missing',
    };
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
    expect(
      result.data.vendors.some((vendor) => vendor.id === invalidVendor.id),
    ).toBe(false);
    expect(
      result.data.vendors.some((vendor) => vendor.id === invalidDate.id),
    ).toBe(false);
    expect(
      result.data.assessments.some(
        (assessment) => assessment.id === 'asm-orphan',
      ),
    ).toBe(false);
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
        vendors: [
          ...data.vendors,
          duplicateVendor,
          invalidEmail,
          invalidId,
          invalidRating,
        ],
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
    expect(
      result.data.vendors.some((vendor) => vendor.id === 'ven-invalid-email'),
    ).toBe(false);
    expect(
      result.data.vendors.some((vendor) => vendor.id === '../../settings'),
    ).toBe(false);
    expect(
      result.data.vendors.some((vendor) => vendor.id === 'ven-invalid-rating'),
    ).toBe(false);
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

  it('strips unknown properties on load and save while preserving valid records', () => {
    const data = createSeedData();
    const vendorWithExtras = {
      ...data.vendors[0],
      notes: '  Line 1\nLine 2  ',
      riskScore: 999,
      unexpectedFlag: true,
    };
    const assessmentWithExtras = {
      ...data.assessments[0],
      findings: '  Finding 1\nFinding 2  ',
      vendorName: 'Injected Name',
      extraMeta: 'ignored',
    };

    window.localStorage.setItem(
      DATA_STORAGE_KEY,
      `{"schemaVersion":1,"extraEnvelope":true,"vendors":[${JSON.stringify(vendorWithExtras).slice(0, -1)},"__proto__":{"polluted":true}}],"assessments":[${JSON.stringify(assessmentWithExtras)}]}`,
    );
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        extraRoot: 1,
        preferences: { ...data.preferences, unknownPref: 'drop-me' },
      }),
    );

    const loaded = loadAppData();
    expect(loaded.warning).toBeNull();
    expect(loaded.recovered).toBe(false);
    expect(Object.keys(loaded.data.vendors[0]).sort()).toEqual(
      Object.keys(data.vendors[0]).sort(),
    );
    expect(Object.keys(loaded.data.assessments[0]).sort()).toEqual(
      Object.keys(data.assessments[0]).sort(),
    );
    expect(Object.keys(loaded.data.preferences).sort()).toEqual(
      Object.keys(data.preferences).sort(),
    );
    expect(loaded.data.vendors[0].notes).toBe('Line 1\nLine 2');
    expect(loaded.data.assessments[0].findings).toBe('Finding 1\nFinding 2');
    expect(
      Object.prototype.hasOwnProperty.call(loaded.data.vendors[0], 'riskScore'),
    ).toBe(false);

    // Verify saveAppData also strips unknown properties
    const dirtySave = {
      ...loaded.data,
      vendors: [
        {
          ...loaded.data.vendors[0],
          derived: 123,
        } as (typeof loaded.data.vendors)[0],
      ],
    };
    expect(saveAppData(dirtySave)).toEqual({ ok: true });
    const rawSaved = JSON.parse(
      window.localStorage.getItem(DATA_STORAGE_KEY) ?? '{}',
    ) as {
      vendors: Array<Record<string, unknown>>;
    };
    expect(
      Object.prototype.hasOwnProperty.call(rawSaved.vendors[0], 'derived'),
    ).toBe(false);
  });

  it('enforces domain bounds, prototype-safe IDs, and case-insensitive vendor name uniqueness', () => {
    const data = createSeedData();
    const baseVendor = data.vendors[0];
    const baseAssessment = data.assessments[0];

    const badVendors = [
      { ...baseVendor, id: 'constructor', name: 'Prototype Key Vendor' },
      { ...baseVendor, id: 'ven-short', name: 'A' },
      { ...baseVendor, id: 'ven-dup-name', name: '  aster   cloud  ' },
      {
        ...baseVendor,
        id: 'ven-bad-order',
        name: 'Bad Order',
        createdAt: '2026-10-05',
        updatedAt: '2026-10-01',
      },
      {
        ...baseVendor,
        id: 'ven-old-date',
        name: 'Old Date',
        createdAt: '1999-12-31',
      },
      {
        ...baseVendor,
        id: 'ven-long-notes',
        name: 'Long Notes',
        notes: 'x'.repeat(501),
      },
    ];
    const badAssessments = [
      { ...baseAssessment, id: 'toString' },
      { ...baseAssessment, id: 'asm-short-assessor', assessor: 'A' },
      { ...baseAssessment, id: 'asm-short-findings', findings: '1234' },
      { ...baseAssessment, id: 'asm-future-bound', assessedAt: '2101-01-01' },
    ];
    const validFutureAssessment = {
      ...baseAssessment,
      id: 'asm-valid-2027',
      assessedAt: '2027-01-01',
      createdAt: '2026-11-01',
      rating: 55,
      status: 'completed' as const,
    };

    window.localStorage.setItem(
      DATA_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        vendors: [baseVendor, ...badVendors],
        assessments: [validFutureAssessment, ...badAssessments],
      }),
    );

    const loaded = loadAppData();
    expect(loaded.recovered).toBe(true);
    expect(loaded.data.vendors).toHaveLength(1);
    expect(loaded.data.assessments.map((a) => a.id)).toEqual([
      'asm-valid-2027',
    ]);
    expect(loaded.warning).toContain('omitted');
  });

  it('rejects explicitly invalid optional preference fields with a warning', () => {
    const data = createSeedData();
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        preferences: {
          ...data.preferences,
          density: null,
        },
      }),
    );

    const loaded = loadAppData();
    expect(loaded.warning).toContain('Preferences could not be read');
    expect(loaded.data.preferences).toEqual(data.preferences);
  });

  it('synchronizes vendor ratings with effective assessments during storage loading', () => {
    const data = createSeedData();
    const target = { ...data.vendors[0], rating: 12 };
    const olderEffective = {
      ...data.assessments[0],
      id: 'asm-older',
      vendorId: target.id,
      assessedAt: '2026-01-10',
      createdAt: '2026-01-10',
      rating: 41,
      status: 'completed' as const,
    };
    const newerEffective = {
      ...data.assessments[0],
      id: 'asm-newer',
      vendorId: target.id,
      assessedAt: '2026-05-10',
      createdAt: '2026-05-10',
      rating: 79,
      status: 'follow-up' as const,
    };
    const newestScheduled = {
      ...data.assessments[0],
      id: 'asm-scheduled',
      vendorId: target.id,
      assessedAt: '2027-01-10',
      createdAt: '2026-06-10',
      rating: 99,
      status: 'scheduled' as const,
    };

    window.localStorage.setItem(
      DATA_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        vendors: [target],
        assessments: [olderEffective, newerEffective, newestScheduled],
      }),
    );

    const loaded = loadAppData();
    expect(loaded.warning).toBeNull();
    expect(loaded.recovered).toBe(false);
    expect(loaded.data.vendors[0].rating).toBe(79);

    // When only scheduled assessments remain after an invalid effective review is dropped
    window.localStorage.setItem(
      DATA_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        vendors: [{ ...target, rating: 64 }],
        assessments: [{ ...newerEffective, rating: 999 }, newestScheduled],
      }),
    );
    const fallbackLoaded = loadAppData();
    expect(fallbackLoaded.recovered).toBe(true);
    expect(fallbackLoaded.data.vendors[0].rating).toBe(64);
  });
});
