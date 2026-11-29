import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { createSeedData } from '@/data/seed';
import { loadAppData } from '@/lib/storage';
import { latestEffectiveAssessment } from '@/lib/assessments';
import { AppStoreProvider } from '@/store/AppStoreProvider';
import AssessmentsPage from './AssessmentsPage';

function LocationProbe() {
  const location = useLocation();
  return <output data-testid='location'>{location.search}</output>;
}

function renderPage(initialEntry = '/assessments') {
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppStoreProvider>
          <Routes>
            <Route
              path='/assessments'
              element={<AssessmentsPage />}
            />
            <Route
              path='/vendors/:id'
              element={<p>Vendor detail</p>}
            />
          </Routes>
          <LocationProbe />
        </AppStoreProvider>
      </MemoryRouter>,
    ),
  };
}

const seed = createSeedData();

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('assessment workspace', () => {
  it('creates, edits and deletes a review while keeping vendor ratings consistent', async () => {
    const vendor = seed.vendors[3];
    const date = '2026-11-21';
    const { user } = renderPage();

    await user.click(screen.getByRole('button', { name: 'Record assessment' }));
    const form = screen.getByRole('dialog');
    await user.selectOptions(within(form).getByLabelText('Vendor'), vendor.id);
    await user.clear(within(form).getByLabelText('Review date'));
    await user.type(within(form).getByLabelText('Review date'), date);
    await user.type(within(form).getByLabelText('Assessor'), 'Casey Morgan');
    await user.clear(within(form).getByLabelText('Simulated rating'));
    await user.type(within(form).getByLabelText('Simulated rating'), '44');
    await user.type(
      within(form).getByLabelText('Findings'),
      'Access review completed with two minor evidence gaps.',
    );
    await user.click(
      within(form).getByRole('button', { name: 'Record assessment' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      screen.getByText(`Assessment for ${vendor.name} recorded.`),
    ).toBeInTheDocument();
    const table = screen.getByRole('table');
    expect(within(table).getByText('Casey Morgan')).toBeInTheDocument();
    expect(
      latestEffectiveAssessment(loadAppData().data.assessments, vendor.id)
        ?.rating,
    ).toBe(44);

    await user.click(
      within(table).getByRole('button', {
        name: `Edit assessment from ${date}`,
      }),
    );
    const edit = screen.getByRole('dialog');
    await user.clear(within(edit).getByLabelText('Simulated rating'));
    await user.type(within(edit).getByLabelText('Simulated rating'), '22');
    await user.click(
      within(edit).getByRole('button', { name: 'Save assessment' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      latestEffectiveAssessment(loadAppData().data.assessments, vendor.id)
        ?.rating,
    ).toBe(22);

    await user.click(
      within(table).getByRole('button', {
        name: `Delete assessment from ${date}`,
      }),
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Delete assessment',
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      loadAppData().data.assessments.some(
        (assessment) => assessment.assessor === 'Casey Morgan',
      ),
    ).toBe(false);
  });

  it('filters by vendor, status and search terms through the URL', async () => {
    const { user } = renderPage();
    const vendor = seed.vendors[7];

    await user.selectOptions(screen.getByLabelText('Status'), 'follow-up');
    await user.selectOptions(screen.getByLabelText('Vendor'), vendor.id);
    await user.type(screen.getByLabelText('Search assessments'), 'follow-up');

    const params = new URLSearchParams(
      screen.getByTestId('location').textContent ?? '',
    );
    expect(params.get('status')).toBe('follow-up');
    expect(params.get('vendor')).toBe(vendor.id);
    expect(params.get('q')).toBe('follow-up');
    expect(
      within(screen.getByRole('table')).queryAllByText('Completed'),
    ).toHaveLength(0);
  });

  it('links a row to its vendor and shows a no-match state', async () => {
    const { user } = renderPage('/assessments?q=not-a-real-assessment');

    expect(
      screen.getByText('No assessments match these filters'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
    const vendorLink = within(screen.getByRole('table')).getAllByRole(
      'link',
    )[0];
    expect(vendorLink.getAttribute('href')).toMatch(/^\/vendors\/ven-/);
  });

  it('bounds pagination controls for large assessment datasets', async () => {
    const baseVendor = seed.vendors[0];
    const baseAssessment = seed.assessments[0];
    const largeAssessments = Array.from({ length: 125 }, (_, index) => ({
      ...baseAssessment,
      id: `asm-bulk-${String(index + 1).padStart(3, '0')}`,
      vendorId: baseVendor.id,
      findings: `Review finding number ${index + 1} recorded.`,
    }));

    window.localStorage.setItem(
      'vrc:data:v1',
      JSON.stringify({
        schemaVersion: 1,
        vendors: [baseVendor],
        assessments: largeAssessments,
      }),
    );

    const { user } = renderPage('/assessments?page=7');
    const nav = screen.getAllByRole('navigation', {
      name: 'Assessment pagination',
    })[0];
    const pageButtons = within(nav).getAllByRole('button', {
      name: /^Page \d+$/,
    });

    expect(pageButtons.length).toBeLessThanOrEqual(5);
    expect(
      within(nav).getByRole('button', { name: 'Page 1' }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Page 7' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(nav).getByRole('button', { name: 'Page 13' }),
    ).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Page 13' }));
    const params = new URLSearchParams(
      screen.getByTestId('location').textContent ?? '',
    );
    expect(params.get('page')).toBe('13');
    expect(
      within(nav).getByRole('button', { name: 'Page 13' }),
    ).toHaveAttribute('aria-current', 'page');
  });
});
