import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createSeedData } from '@/data/seed';
import { DATA_STORAGE_KEY, loadAppData } from '@/lib/storage';
import { useAppStore } from '@/store/app-context';
import { AppStoreProvider } from './AppStoreProvider';

const testVendor = {
  ...createSeedData().vendors[0],
  id: 'ven-storage-failure',
  name: 'Storage Failure Vendor',
};

function StorageProbe() {
  const { state, dispatch, storageStatus, storageWarning } = useAppStore();

  return (
    <div>
      <p>Status: {storageStatus}</p>
      <p>Vendors: {state.vendors.length}</p>
      {storageWarning && <p role='alert'>{storageWarning}</p>}
      <button
        type='button'
        onClick={() => dispatch({ type: 'vendor/upsert', vendor: testVendor })}
      >
        Add test vendor
      </button>
    </div>
  );
}

describe('app store persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps in-memory changes but warns when storage writes fail', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota');
    });
    const user = userEvent.setup();

    render(
      <AppStoreProvider>
        <StorageProbe />
      </AppStoreProvider>,
    );

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(/could not be saved/),
    );
    expect(screen.getByText('Status: error')).toBeInTheDocument();
    expect(screen.getByText('Vendors: 24')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add test vendor' }));
    expect(screen.getByText('Vendors: 25')).toBeInTheDocument();
    expect(window.localStorage.getItem(DATA_STORAGE_KEY)).toBeNull();
    expect(
      loadAppData().data.vendors.some((vendor) => vendor.id === testVendor.id),
    ).toBe(false);
  });
});