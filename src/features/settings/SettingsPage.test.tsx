import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@/components/ThemeProvider';
import { AppStoreProvider } from '@/store/AppStoreProvider';
import SettingsPage from './SettingsPage';

function renderPage() {
  return {
    user: userEvent.setup(),
    ...render(
      <ThemeProvider>
        <MemoryRouter>
          <AppStoreProvider>
            <SettingsPage />
          </AppStoreProvider>
        </MemoryRouter>
      </ThemeProvider>,
    ),
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.classList.remove('dark');
});

describe('settings workspace', () => {
  it('persists density, directory defaults, page size and capacity', async () => {
    const first = renderPage();
    const { user } = first;

    await user.click(screen.getByRole('button', { name: /Compact/ }));
    await user.selectOptions(screen.getByLabelText('Default vendor region'), 'Europe');
    await user.selectOptions(
      screen.getByLabelText('Default vendor criticality'),
      'tier-1',
    );
    await user.selectOptions(
      screen.getByLabelText('Default assessment outcome'),
      'follow-up',
    );
    await user.selectOptions(screen.getByLabelText('Rows per page'), '25');
    const capacity = screen.getByLabelText('Monitoring capacity');
    await user.clear(capacity);
    await user.type(capacity, '40');

    expect(screen.getByRole('button', { name: /Compact/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    first.unmount();

    renderPage();
    expect(screen.getByLabelText('Rows per page')).toHaveValue('25');
    expect(screen.getByLabelText('Default vendor region')).toHaveValue('Europe');
    expect(screen.getByLabelText('Default vendor criticality')).toHaveValue('tier-1');
    expect(screen.getByLabelText('Default assessment outcome')).toHaveValue('follow-up');
    expect(screen.getByLabelText('Monitoring capacity')).toHaveValue(40);
    expect(screen.getByRole('button', { name: /Compact/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('requires explicit confirmation before resetting demonstration data', async () => {
    const { user } = renderPage();
    await user.click(screen.getByRole('button', { name: /Dark/ }));
    await user.selectOptions(screen.getByLabelText('Default vendor region'), 'Europe');

    await user.click(screen.getByRole('button', { name: 'Reset demonstration data' }));
    expect(screen.getByRole('group', { name: 'Confirm demonstration data reset' })).toBeInTheDocument();
    expect(screen.getByLabelText('Default vendor region')).toHaveValue('Europe');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByLabelText('Default vendor region')).toHaveValue('Europe');

    await user.click(screen.getByRole('button', { name: 'Reset demonstration data' }));
    await user.click(screen.getByRole('button', { name: 'Yes, reset data' }));

    expect(screen.getByLabelText('Default vendor region')).toHaveValue('all');
    expect(screen.getByRole('button', { name: /System/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Demonstration data and workspace preferences were restored.',
    );
  });

  it('shows explicit feedback when preferences cannot be saved', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Changes could not be saved in this browser.',
      );
    });
    expect(screen.getByText('Storage unavailable')).toBeInTheDocument();
  });
});
