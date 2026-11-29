import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/app/AppLayout';
import { ThemeProvider } from '@/components/ThemeProvider';
import { AppStoreProvider } from '@/store/AppStoreProvider';

const OverviewPage = lazy(() => import('@/features/overview/OverviewPage'));
const VendorsPage = lazy(() => import('@/features/vendors/VendorsPage'));
const VendorDetailPage = lazy(() => import('@/features/vendors/VendorDetailPage'));
const AssessmentsPage = lazy(() => import('@/features/assessments/AssessmentsPage'));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const NotFoundPage = lazy(() => import('@/features/not-found/NotFoundPage'));

export default function App() {
  return (
    <ThemeProvider defaultTheme='system'>
      <AppStoreProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path='vendors' element={<VendorsPage />} />
              <Route path='vendors/:id' element={<VendorDetailPage />} />
              <Route path='assessments' element={<AssessmentsPage />} />
              <Route path='reports' element={<ReportsPage />} />
              <Route path='settings' element={<SettingsPage />} />
              <Route path='*' element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppStoreProvider>
    </ThemeProvider>
  );
}
