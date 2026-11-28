import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { useStableSearchParams } from './use-stable-search-params';

function Probe() {
  const location = useLocation();
  const [, setSearchParams] = useStableSearchParams();

  return (
    <>
      <button
        type='button'
        onClick={() => {
          setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.set('status', 'follow-up');
            return next;
          });
          setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.set('vendor', 'ven-008');
            return next;
          });
        }}
      >
        Apply filters
      </button>
      <output data-testid='search'>{location.search}</output>
    </>
  );
}

describe('useStableSearchParams', () => {
  it('composes consecutive updates made in the same tick', () => {
    render(
      <MemoryRouter initialEntries={['/assessments']}>
        <Probe />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));

    const search = screen.getByTestId('search').textContent ?? '';
    expect(search).toContain('status=follow-up');
    expect(search).toContain('vendor=ven-008');
  });
});
