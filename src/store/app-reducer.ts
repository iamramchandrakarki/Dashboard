import type { AppData, Assessment, Preferences, Vendor } from '@/data/types';
import { synchronizeVendorRatings } from '@/lib/assessments';

export type AppAction =
  | { type: 'vendor/upsert'; vendor: Vendor }
  | { type: 'vendor/delete'; vendorId: string }
  | { type: 'assessment/add'; assessment: Assessment }
  | { type: 'assessment/delete'; assessmentId: string }
  | { type: 'preferences/update'; changes: Partial<Preferences> }
  | { type: 'data/reset'; data: AppData };

export function appReducer(state: AppData, action: AppAction): AppData {
  switch (action.type) {
    case 'vendor/upsert': {
      const exists = state.vendors.some((vendor) => vendor.id === action.vendor.id);
      const nextVendors = exists
        ? state.vendors.map((vendor) =>
            vendor.id === action.vendor.id ? action.vendor : vendor,
          )
        : [...state.vendors, action.vendor];
      const vendors = synchronizeVendorRatings(
        nextVendors,
        state.assessments,
        new Set([action.vendor.id]),
      );

      return { ...state, vendors };
    }

    case 'vendor/delete': {
      return {
        ...state,
        vendors: state.vendors.filter((vendor) => vendor.id !== action.vendorId),
        assessments: state.assessments.filter(
          (assessment) => assessment.vendorId !== action.vendorId,
        ),
      };
    }

    case 'assessment/add': {
      const vendorExists = state.vendors.some(
        (vendor) => vendor.id === action.assessment.vendorId,
      );

      if (!vendorExists) return state;

      const existing = state.assessments.find(
        (assessment) => assessment.id === action.assessment.id,
      );
      const affectedVendors = new Set([action.assessment.vendorId]);
      if (existing) affectedVendors.add(existing.vendorId);

      const assessments = existing
        ? state.assessments.map((assessment) =>
            assessment.id === action.assessment.id
              ? action.assessment
              : assessment,
          )
        : [...state.assessments, action.assessment];
      const vendors = synchronizeVendorRatings(
        state.vendors,
        assessments,
        affectedVendors,
      );

      return { ...state, assessments, vendors };
    }

    case 'assessment/delete': {
      const existing = state.assessments.find(
        (assessment) => assessment.id === action.assessmentId,
      );
      if (!existing) return state;

      const assessments = state.assessments.filter(
        (assessment) => assessment.id !== action.assessmentId,
      );
      const vendors = synchronizeVendorRatings(
        state.vendors,
        assessments,
        new Set([existing.vendorId]),
      );

      return { ...state, assessments, vendors };
    }

    case 'preferences/update': {
      return {
        ...state,
        preferences: { ...state.preferences, ...action.changes },
      };
    }

    case 'data/reset': {
      return action.data;
    }

    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}
