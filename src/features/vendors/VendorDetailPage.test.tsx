import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createSeedData } from '@/data/seed';
import { loadAppData } from '@/lib/storage';
import { AppStoreProvider } from '@/store/AppStoreProvider';
import { latestEffectiveAssessment } from '@/lib/assessments';
import VendorDetailPage from './VendorDetailPage';

function renderPage(vendorId = 'ven-01') {
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter initialEntries={[`/vendors/${vendorId}`]}>
        <AppStoreProvider>
          <Routes>
            <Route path='/vendors/:id' element={<VendorDetailPage />} />
            <Route path='/vendors' element={<p>Vendor directory</p>} />
          </Routes>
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

describe('vendor detail workspace', () => {
  it('renders identity, risk, contact and assessment history from the URL id', () => {
    const vendor = seed.vendors[0];
    renderPage(vendor.id);

    expect(
      screen.getByRole('heading', { level: 1, name: vendor.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(vendor.category)).toBeInTheDocument();
    expect(screen.getByText(vendor.region)).toBeInTheDocument();
    expect(screen.getByText('Assessment history')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to vendors/i })).toHaveAttribute(
      'href',
      '/vendors',
    );
    expect(screen.getByTestId('vendor-rating')).toHaveTextContent(
      `${vendor.rating} / 100`,
    );
    expect(
      screen.getAllByRole('row').length,
    ).toBeGreaterThan(
      seed.assessments.filter((item) => item.vendorId === vendor.id).length,
    );
  });

  it('shows a graceful missing state for unknown and deleted vendors', async () => {
    const { user } = renderPage('ven-missing');

    expect(
      screen.getByRole('heading', { name: 'Vendor not found' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Back to vendors/i }));
    expect(screen.getByText('Vendor directory')).toBeInTheDocument();
  });

  it('edits the vendor record from the detail page', async () => {
    const vendor = seed.vendors[1];
    const { user } = renderPage(vendor.id);

    await user.click(screen.getByRole('button', { name: 'Edit vendor' }));
    const dialog = screen.getByRole('dialog');
    const name = within(dialog).getByLabelText('Vendor name');
    await user.clear(name);
    await user.type(name, `${vendor.name} Europe`);
    expect(within(dialog).getByLabelText('Simulated rating')).toBeDisabled();
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Vendor updated.')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: `${vendor.name} Europe` }),
    ).toBeInTheDocument();
    expect(
      loadAppData().data.vendors.find((item) => item.id === vendor.id)?.name,
    ).toBe(`${vendor.name} Europe`);
  });

  it('records a review, updates the rating and falls back after deleting it', async () => {
    const vendor = seed.vendors[2];
    const { user } = renderPage(vendor.id);
    const date = '2026-11-20';

    await user.click(screen.getByRole('button', { name: 'Record assessment' }));
    const form = screen.getByRole('dialog');
    await user.clear(within(form).getByLabelText('Review date'));
    await user.type(within(form).getByLabelText('Review date'), date);
    await user.type(within(form).getByLabelText('Assessor'), 'Morgan Lee');
    await user.clear(within(form).getByLabelText('Simulated rating'));
    await user.type(within(form).getByLabelText('Simulated rating'), '33');
    await user.type(
      within(form).getByLabelText('Findings'),
      'Encryption evidence confirmed and access review completed.',
    );
    await user.click(
      within(form).getByRole('button', { name: 'Record assessment' }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(
      screen.getByText(`Assessment for ${vendor.name} recorded.`),
    ).toBeInTheDocument();
    expect(screen.getByTestId('vendor-rating')).toHaveTextContent('33 / 100');

    const saved = loadAppData().data;
    const latest = latestEffectiveAssessment(saved.assessments, vendor.id);
    expect(latest?.rating).toBe(33);

    await user.click(
      screen.getByRole('button', {
        name: `Delete assessment from ${date}`,
      }),
    );
    const confirm = screen.getByRole('dialog');
    await user.click(
      within(confirm).getByRole('button', { name: 'Delete assessment' }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByTestId('vendor-rating')).toHaveTextContent(
      `${vendor.rating} / 100`,
    );
  });
});
