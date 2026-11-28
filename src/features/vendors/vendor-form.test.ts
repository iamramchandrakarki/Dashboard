import { describe, expect, it } from 'vitest';
import { createSeedData } from '@/data/seed';
import {
  emptyVendorFormValues,
  toVendorFormValues,
  validateVendorForm,
  type VendorFormValues,
} from './vendor-form';

const seed = createSeedData();

function validValues(overrides: Partial<VendorFormValues> = {}): VendorFormValues {
  return {
    name: 'Juniper Metrics',
    website: 'juniper.example',
    category: 'Analytics',
    region: 'Europe',
    criticality: 'tier-2',
    dataAccess: 'internal',
    status: 'active',
    rating: '72',
    contactName: 'Sam Rivera',
    contactEmail: 'sam@juniper.example',
    notes: 'Product analytics vendor.',
    ...overrides,
  };
}

describe('vendor form validation', () => {
  it('accepts a valid vendor and normalizes its website', () => {
    const result = validateVendorForm(validValues(), seed.vendors);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.draft).toMatchObject({
      name: 'Juniper Metrics',
      website: 'https://juniper.example',
      rating: 72,
      category: 'Analytics',
      region: 'Europe',
    });
  });

  it('trims names and rejects case-insensitive duplicates', () => {
    const result = validateVendorForm(
      validValues({ name: '  aster   cloud  ' }),
      seed.vendors,
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.name).toBe('A vendor with this name already exists.');
  });

  it('allows an existing vendor to keep its own name', () => {
    const vendor = seed.vendors[0];
    const result = validateVendorForm(
      toVendorFormValues(vendor),
      seed.vendors,
      vendor.id,
    );

    expect(result.ok).toBe(true);
  });

  it('rejects unsafe URL schemes and credentials', () => {
    for (const website of [
      'javascript:alert(1)',
      'data:text/html,hello',
      'https://user:secret@example.com',
      'not a url',
    ]) {
      const result = validateVendorForm(
        validValues({ name: 'Unique Vendor', website }),
        seed.vendors,
      );

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.website).toBe('Enter a valid http or https website.');
      }
    }
  });

  it('reports invalid required fields and rating bounds', () => {
    const result = validateVendorForm(
      validValues({
        name: 'A',
        category: '',
        region: '',
        criticality: '',
        dataAccess: '',
        status: '',
        rating: '101',
        contactName: '',
        contactEmail: 'sam@example.com?bcc=attacker',
        notes: 'x'.repeat(501),
      }),
      seed.vendors,
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(
      [
        'category',
        'contactEmail',
        'contactName',
        'criticality',
        'dataAccess',
        'name',
        'notes',
        'rating',
        'region',
        'status',
      ].sort(),
    );
  });

  it('rejects decimal and missing ratings', () => {
    expect(
      validateVendorForm(validValues({ rating: '72.5' }), seed.vendors).ok,
    ).toBe(false);
    expect(
      validateVendorForm(validValues({ rating: '' }), seed.vendors).ok,
    ).toBe(false);
  });

  it('returns empty values for a create form', () => {
    expect(emptyVendorFormValues()).toMatchObject({
      name: '',
      status: 'active',
      rating: '',
    });
  });
});