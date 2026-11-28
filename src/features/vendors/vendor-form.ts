import {
  CRITICALITY_TIERS,
  DATA_ACCESS_LEVELS,
  REGIONS,
  VENDOR_CATEGORIES,
  VENDOR_STATUSES,
  type Vendor,
} from '@/data/types';
import { normalizeExternalUrl } from '@/lib/url';

export type VendorFormValues = {
  name: string;
  website: string;
  category: string;
  region: string;
  criticality: string;
  dataAccess: string;
  status: string;
  rating: string;
  contactName: string;
  contactEmail: string;
  notes: string;
};

export type VendorFormErrors = Partial<Record<keyof VendorFormValues, string>>;

export type VendorDraft = Omit<Vendor, 'id' | 'createdAt' | 'updatedAt'>;

export type VendorFormResult =
  | { ok: true; draft: VendorDraft }
  | { ok: false; errors: VendorFormErrors };

export function emptyVendorFormValues(): VendorFormValues {
  return {
    name: '',
    website: '',
    category: '',
    region: '',
    criticality: '',
    dataAccess: '',
    status: 'active',
    rating: '',
    contactName: '',
    contactEmail: '',
    notes: '',
  };
}

export function toVendorFormValues(vendor?: Vendor): VendorFormValues {
  if (!vendor) return emptyVendorFormValues();

  return {
    name: vendor.name,
    website: vendor.website,
    category: vendor.category,
    region: vendor.region,
    criticality: vendor.criticality,
    dataAccess: vendor.dataAccess,
    status: vendor.status,
    rating: String(vendor.rating),
    contactName: vendor.contactName,
    contactEmail: vendor.contactEmail,
    notes: vendor.notes,
  };
}

function isOneOf<T extends string>(
  options: readonly T[],
  value: string,
): value is T {
  return (options as readonly string[]).includes(value);
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function validateVendorForm(
  values: VendorFormValues,
  vendors: readonly Vendor[],
  editingId?: string,
): VendorFormResult {
  const errors: VendorFormErrors = {};
  const name = values.name.trim().replace(/\s+/g, ' ');
  const contactName = values.contactName.trim().replace(/\s+/g, ' ');
  const contactEmail = values.contactEmail.trim();
  const notes = values.notes.trim();
  const ratingText = values.rating.trim();
  const rating = Number(ratingText);
  const website = normalizeExternalUrl(values.website);
  const category = isOneOf(VENDOR_CATEGORIES, values.category)
    ? values.category
    : undefined;
  const region = isOneOf(REGIONS, values.region) ? values.region : undefined;
  const criticality = isOneOf(CRITICALITY_TIERS, values.criticality)
    ? values.criticality
    : undefined;
  const dataAccess = isOneOf(DATA_ACCESS_LEVELS, values.dataAccess)
    ? values.dataAccess
    : undefined;
  const status = isOneOf(VENDOR_STATUSES, values.status)
    ? values.status
    : undefined;

  if (name.length < 2 || name.length > 80) {
    errors.name = 'Enter a vendor name between 2 and 80 characters.';
  } else if (
    vendors.some(
      (vendor) =>
        vendor.id !== editingId &&
        vendor.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
    )
  ) {
    errors.name = 'A vendor with this name already exists.';
  }

  if (website === null) {
    errors.website = 'Enter a valid http or https website.';
  }

  if (category === undefined) {
    errors.category = 'Choose a vendor category.';
  }

  if (region === undefined) {
    errors.region = 'Choose a region.';
  }

  if (criticality === undefined) {
    errors.criticality = 'Choose a criticality tier.';
  }

  if (dataAccess === undefined) {
    errors.dataAccess = 'Choose a data access level.';
  }

  if (status === undefined) {
    errors.status = 'Choose a vendor status.';
  }

  if (
    ratingText.length === 0 ||
    !Number.isInteger(rating) ||
    rating < 0 ||
    rating > 100
  ) {
    errors.rating = 'Enter a whole number from 0 to 100.';
  }

  if (contactName.length < 2 || contactName.length > 80) {
    errors.contactName = 'Enter a contact name between 2 and 80 characters.';
  }

  if (!isValidEmail(contactEmail) || contactEmail.length > 120) {
    errors.contactEmail = 'Enter a valid contact email.';
  }

  if (notes.length > 500) {
    errors.notes = 'Keep notes to 500 characters or fewer.';
  }

  if (
    Object.keys(errors).length > 0 ||
    website === null ||
    category === undefined ||
    region === undefined ||
    criticality === undefined ||
    dataAccess === undefined ||
    status === undefined
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    draft: {
      name,
      website,
      category,
      region,
      criticality,
      dataAccess,
      status,
      rating,
      contactName,
      contactEmail,
      notes,
    },
  };
}