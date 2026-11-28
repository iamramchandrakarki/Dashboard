import type { LucideIcon } from 'lucide-react';
import {
  Building2Icon,
  ClipboardCheckIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  SettingsIcon,
} from 'lucide-react';

export type NavItem = {
  title: string;
  url: string;
  Icon: LucideIcon;
};

export const APP_USER = {
  name: 'Salvador Pearson',
  email: 'salvador.pearson@vertex.example',
  role: 'Security & Risk Lead',
} as const;

export const PRIMARY_NAV: readonly NavItem[] = [
  { title: 'Overview', url: '/', Icon: LayoutDashboardIcon },
  { title: 'Vendors', url: '/vendors', Icon: Building2Icon },
  { title: 'Assessments', url: '/assessments', Icon: ClipboardCheckIcon },
  { title: 'Reports', url: '/reports', Icon: FileTextIcon },
];

export const SECONDARY_NAV: readonly NavItem[] = [
  { title: 'Settings', url: '/settings', Icon: SettingsIcon },
];

// Retained for the chart primitives that are replaced during the analytics milestone.
export const VENDOR_BREAKDOWN = [
  { month: 'January', eu: 42, us: 68, asia: 24 },
  { month: 'February', eu: 45, us: 72, asia: 26 },
  { month: 'March', eu: 48, us: 70, asia: 31 },
  { month: 'April', eu: 51, us: 76, asia: 34 },
  { month: 'May', eu: 49, us: 81, asia: 37 },
  { month: 'June', eu: 54, us: 84, asia: 39 },
];

export const VENDOR_MONITORED = [{ year: '2026', monitored: 24, limit: 6 }];
