import { StrictMode, useEffect, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  MemoryRouter,
  NavigationType,
  Route,
  Router,
  Routes,
  useLocation,
  useNavigate,
  type Navigator,
} from 'react-router-dom';
import { useStableSearchParams } from './use-stable-search-params';

function Probe() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useStableSearchParams();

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
      <button
        type='button'
        onClick={() => {
          setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.set('q', 'follow-up');
            return next;
          });
        }}
      >
        Apply query
      </button>
      <button
        type='button'
        onClick={() => {
          setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.delete('status');
            next.delete('vendor');
            next.delete('q');
            return next;
          });
        }}
      >
        Clear filters
      </button>
      <button
        type='button'
        onClick={() => navigate(-1)}
      >
        Back
      </button>
      <button
        type='button'
        onClick={() => navigate('/assessments?external=1')}
      >
        External same route
      </button>
      <button
        type='button'
        onClick={() => navigate('/vendors?tab=all')}
      >
        Other route
      </button>
      <output data-testid='optimistic'>{searchParams.toString()}</output>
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

  it('ignores stale intermediate location commits while newer updates are pending', () => {
    const dispatches: Array<{ search: string; key: string }> = [];
    let currentLocation = {
      pathname: '/assessments',
      search: '',
      hash: '',
      state: null,
      key: 'init',
    };
    let setControlledLocation: (loc: typeof currentLocation) => void = () => {};

    const delayedNavigator: Navigator = {
      createHref: (to) =>
        typeof to === 'string'
          ? to
          : `${to.pathname ?? ''}${to.search ?? ''}${to.hash ?? ''}`,
      push: (to) => {
        const search =
          typeof to === 'string'
            ? to.includes('?')
              ? to.slice(to.indexOf('?'))
              : ''
            : (to.search ?? '');
        const key = `k${dispatches.length + 1}`;
        currentLocation = {
          pathname: '/assessments',
          search,
          hash: '',
          state: null,
          key,
        };
        dispatches.push({ search, key });
      },
      replace: () => {},
      go: () => {},
    };
    Object.defineProperty(delayedNavigator, 'location', {
      get: () => currentLocation,
    });

    function DelayedHarness() {
      const [location, setLocation] = useState(currentLocation);
      useEffect(() => {
        setControlledLocation = setLocation;
        return () => {
          setControlledLocation = () => {};
        };
      }, []);
      return (
        <Router
          location={location}
          navigationType={
            location.key === 'init' ? NavigationType.Pop : NavigationType.Push
          }
          navigator={delayedNavigator}
        >
          <Probe />
        </Router>
      );
    }

    render(
      <StrictMode>
        <DelayedHarness />
      </StrictMode>,
    );

    // Dispatch 1: status=follow-up (not committed to React Router location yet)
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(dispatches).toHaveLength(2);
    expect(screen.getByTestId('optimistic')).toHaveTextContent(
      'status=follow-up&vendor=ven-008',
    );

    // Stale commit #1 arrives BEFORE commit #2: must NOT wipe vendor=ven-008
    act(() => {
      setControlledLocation({
        pathname: '/assessments',
        search: dispatches[0].search,
        hash: '',
        state: null,
        key: dispatches[0].key,
      });
    });

    expect(screen.getByTestId('optimistic')).toHaveTextContent(
      'status=follow-up&vendor=ven-008',
    );

    // Dispatch 3: q=follow-up must compose on top of status=follow-up&vendor=ven-008
    fireEvent.click(screen.getByRole('button', { name: 'Apply query' }));
    expect(screen.getByTestId('optimistic')).toHaveTextContent(
      'status=follow-up&vendor=ven-008&q=follow-up',
    );
    expect(dispatches[2].search).toContain('vendor=ven-008');
    expect(dispatches[2].search).toContain('q=follow-up');

    // Final commit arrives: state converges cleanly
    act(() => {
      setControlledLocation({
        pathname: '/assessments',
        search: dispatches[2].search,
        hash: '',
        state: null,
        key: dispatches[2].key,
      });
    });

    expect(screen.getByTestId('optimistic')).toHaveTextContent(
      'status=follow-up&vendor=ven-008&q=follow-up',
    );
  });

  it('preserves unrelated URL parameters and adopts history and external navigation', () => {
    render(
      <StrictMode>
        <MemoryRouter
          initialEntries={['/assessments?utm=campaign&view=compact']}
        >
          <Routes>
            <Route
              path='/assessments'
              element={<Probe />}
            />
            <Route
              path='/vendors'
              element={<Probe />}
            />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(screen.getByTestId('search').textContent).toBe(
      '?utm=campaign&view=compact&status=follow-up&vendor=ven-008',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByTestId('search').textContent).toBe(
      '?utm=campaign&view=compact',
    );

    // Browser history Back restores previous filter entry
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByTestId('optimistic').textContent).toBe(
      'utm=campaign&view=compact&status=follow-up&vendor=ven-008',
    );

    // External navigation on same route replaces managed params
    fireEvent.click(
      screen.getByRole('button', { name: 'External same route' }),
    );
    expect(screen.getByTestId('optimistic').textContent).toBe('external=1');

    // Navigation to another route adopts new route search
    fireEvent.click(screen.getByRole('button', { name: 'Other route' }));
    expect(screen.getByTestId('optimistic').textContent).toBe('tab=all');
  });
});
