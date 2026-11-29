import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { createSeedData } from '@/data/seed';
import { loadAppData } from '@/lib/storage';
import { AppStoreProvider } from '@/store/AppStoreProvider';
import VendorsPage from './VendorsPage';

function LocationProbe() {
  const location = useLocation();
  return <output data-testid='location'>{location.search}</output>;
}

function renderPage(initialEntry = '/vendors') {
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppStoreProvider>
          <VendorsPage />
          <LocationProbe />
        </AppStoreProvider>
      </MemoryRouter>,
    ),
  };
}

function currentParams() {
  return new URLSearchParams(screen.getByTestId('location').textContent ?? '');
}

async function fillRequiredVendorFields(
  dialog: HTMLElement,
  user: ReturnType<typeof userEvent.setup>,
  values: { name: string; website: string; rating?: string },
) {
  const scope = within(dialog);
  await user.type(scope.getByLabelText('Vendor name'), values.name);
  await user.type(scope.getByLabelText('Website'), values.website);
  await user.selectOptions(scope.getByLabelText('Category'), 'Analytics');
  await user.selectOptions(scope.getByLabelText('Region'), 'Europe');
  await user.selectOptions(
    scope.getByLabelText('Criticality'),
    'Tier 2 · Important',
  );
  await user.selectOptions(
    scope.getByLabelText('Data access'),
    'Internal data',
  );
  await user.type(
    scope.getByLabelText('Simulated rating'),
    values.rating ?? '72',
  );
  await user.type(scope.getByLabelText('Contact name'), 'Sam Rivera');
  await user.type(scope.getByLabelText('Contact email'), 'sam@juniper.example');
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('vendor directory management', () => {
  it('creates a vendor, shows feedback and persists it', async () => {
    const { user } = renderPage();
    await user.click(screen.getByRole('button', { name: 'Add vendor' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Add vendor')).toBeInTheDocument();
    await fillRequiredVendorFields(dialog, user, {
      name: 'Juniper Metrics',
      website: 'juniper.example',
    });
    await user.click(
      within(dialog).getByRole('button', { name: 'Create vendor' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Vendor created.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Search vendors'), 'juniper');
    expect(
      within(screen.getByRole('table')).getByText('Juniper Metrics'),
    ).toBeInTheDocument();

    const saved = loadAppData();
    expect(saved.source).toBe('storage');
    expect(
      saved.data.vendors.some((vendor) => vendor.name === 'Juniper Metrics'),
    ).toBe(true);
  });

  it('edits a vendor while preserving its creation date', async () => {
    const { user } = renderPage('/vendors?q=northstar');
    const table = screen.getByRole('table');
    const original = createSeedData().vendors.find(
      (vendor) => vendor.name === 'Northstar Payments',
    );
    expect(original).toBeDefined();

    await user.click(
      within(table).getByRole('button', { name: 'Edit Northstar Payments' }),
    );
    const dialog = screen.getByRole('dialog');
    const name = within(dialog).getByLabelText('Vendor name');
    await user.clear(name);
    await user.type(name, 'Northstar Payments Europe');
    await user.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Vendor updated.')).toBeInTheDocument();
    expect(
      within(table).getByText('Northstar Payments Europe'),
    ).toBeInTheDocument();

    const saved = loadAppData().data.vendors.find(
      (vendor) => vendor.name === 'Northstar Payments Europe',
    );
    expect(saved?.createdAt).toBe(original?.createdAt);
  });

  it('deletes a vendor and its linked assessments after confirmation', async () => {
    const { user } = renderPage('/vendors?q=aster');
    const seed = createSeedData();
    const vendor = seed.vendors.find((item) => item.name === 'Aster Cloud');
    expect(vendor).toBeDefined();
    const linked = seed.assessments.filter(
      (assessment) => assessment.vendorId === vendor?.id,
    ).length;

    const table = screen.getByRole('table');
    await user.click(
      within(table).getByRole('button', { name: 'Delete Aster Cloud' }),
    );
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/linked assessment/)).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole('button', { name: 'Delete vendor' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      screen.getByText(
        new RegExp(`Aster Cloud and ${linked} linked assessments were deleted`),
      ),
    ).toBeInTheDocument();

    const saved = loadAppData().data;
    expect(saved.vendors.some((item) => item.id === vendor?.id)).toBe(false);
    expect(saved.assessments.some((item) => item.vendorId === vendor?.id)).toBe(
      false,
    );
  });

  it('rejects duplicate names, unsafe URLs and invalid ratings', async () => {
    const { user } = renderPage();
    await user.click(screen.getByRole('button', { name: 'Add vendor' }));
    const dialog = screen.getByRole('dialog');
    await fillRequiredVendorFields(dialog, user, {
      name: 'Aster Cloud',
      website: 'javascript:alert(1)',
      rating: '101',
    });
    await user.click(
      within(dialog).getByRole('button', { name: 'Create vendor' }),
    );

    expect(
      within(dialog).getByText('A vendor with this name already exists.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Enter a valid http or https website.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Enter a whole number from 0 to 100.'),
    ).toBeInTheDocument();

    const name = within(dialog).getByLabelText('Vendor name');
    const website = within(dialog).getByLabelText('Website');
    const rating = within(dialog).getByLabelText('Simulated rating');
    await user.clear(name);
    await user.type(name, 'Juniper Metrics');
    await user.clear(website);
    await user.type(website, 'https://juniper.example');
    await user.clear(rating);
    await user.type(rating, '72');
    await user.click(
      within(dialog).getByRole('button', { name: 'Create vendor' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(screen.getByText('Vendor created.')).toBeInTheDocument();
  });

  it('sorts, paginates and filters through URL state', async () => {
    const { user } = renderPage();
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(11);
    expect(screen.getByText('Showing 1–10 of 24')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(currentParams().get('page')).toBe('2');
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByText('Showing 11–20 of 24')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Rows per page'), '25');
    expect(currentParams().get('size')).toBe('25');
    expect(currentParams().has('page')).toBe(false);
    expect(screen.getByText('Showing 1–24 of 24')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Region'), 'Europe');
    expect(currentParams().get('region')).toBe('Europe');
    expect(currentParams().has('page')).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Vendor' }));
    expect(currentParams().get('sort')).toBe('name');
    expect(currentParams().has('dir')).toBe(false);
    const vendorHeader = screen.getByRole('columnheader', { name: /Vendor/ });
    expect(vendorHeader).toHaveAttribute('aria-sort', 'ascending');

    await user.type(screen.getByLabelText('Search vendors'), 'northstar');
    expect(currentParams().get('q')).toBe('northstar');
    expect(screen.getByText(/active filters/)).toHaveTextContent(
      '1 vendor match 2 active filters.',
    );
  });

  it('bounds pagination controls for large vendor datasets', async () => {
    const seed = createSeedData();
    const base = seed.vendors[0];
    const largeVendors = Array.from({ length: 120 }, (_, index) => ({
      ...base,
      id: `ven-bulk-${String(index + 1).padStart(3, '0')}`,
      name: `Bulk Vendor ${String(index + 1).padStart(3, '0')}`,
      contactEmail: `contact${index + 1}@bulk.example`,
      website: `https://bulk-${index + 1}.example`,
    }));

    window.localStorage.setItem(
      'vrc:data:v1',
      JSON.stringify({
        schemaVersion: 1,
        vendors: largeVendors,
        assessments: [],
      }),
    );

    const { user } = renderPage('/vendors?page=6');
    const nav = screen.getByRole('navigation', { name: 'Vendor pagination' });
    const pageButtons = within(nav).getAllByRole('button', {
      name: /^Page \d+$/,
    });

    expect(pageButtons.length).toBeLessThanOrEqual(5);
    expect(
      within(nav).getByRole('button', { name: 'Page 1' }),
    ).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Page 6' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(nav).getByRole('button', { name: 'Page 12' }),
    ).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Page 12' }));
    expect(currentParams().get('page')).toBe('12');
    expect(
      within(nav).getByRole('button', { name: 'Page 12' }),
    ).toHaveAttribute('aria-current', 'page');
  });
});
