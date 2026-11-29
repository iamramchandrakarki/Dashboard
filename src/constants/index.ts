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
