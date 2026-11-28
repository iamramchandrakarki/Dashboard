import type { AppData, Assessment, Preferences, Vendor } from '@/data/types';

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
      const vendors = exists
        ? state.vendors.map((vendor) =>
            vendor.id === action.vendor.id ? action.vendor : vendor,
          )
        : [...state.vendors, action.vendor];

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

      return { ...state, assessments: [...state.assessments, action.assessment] };
    }

    case 'assessment/delete': {
      return {
        ...state,
        assessments: state.assessments.filter(
          (assessment) => assessment.id !== action.assessmentId,
        ),
      };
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
