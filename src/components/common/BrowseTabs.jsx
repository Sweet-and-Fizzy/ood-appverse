/**
 * BrowseTabs Component
 * The catalog's tabs: Apps, Monorepos and Classroom (D8-3198).
 *
 * They are links, so each tab has its own address. The search and filters in
 * the address are carried along, so a visitor can compare tabs.
 *
 * Props:
 * @param {{apps: number, repos: number, classroom: number}} [counts] - How many cards each tab
 *   shows now. Left out until the catalog has loaded.
 */
import { Link, useLocation } from 'react-router-dom';
import { GridFill, LayersFill, MortarboardFill } from 'react-bootstrap-icons';
import { useTracking } from '../../hooks/useTracking';

// `key` is what tracking reports, and stays the same when a label changes.
// Bundles (likely to become "Collections") is still in planning. Its
// placeholder page remains, but it has no tab until the feature ships.
const TABS = [
  { key: 'software', label: 'Apps', to: '/', Icon: GridFill, count: 'apps' },
  { key: 'repos', label: 'Monorepos', to: '/repos', Icon: LayersFill, count: 'repos' },
  { key: 'classrooms', label: 'Classroom', to: '/for-classrooms', Icon: MortarboardFill, count: 'classroom' },
];

function activeKey(pathname) {
  if (pathname.startsWith('/bundles')) return 'bundles';
  if (pathname.startsWith('/repos')) return 'repos';
  if (pathname.startsWith('/for-classrooms')) return 'classrooms';
  return 'software';
}

export default function BrowseTabs({ counts }) {
  const { pathname, search } = useLocation();
  const active = activeKey(pathname);
  const track = useTracking();

  return (
    <nav aria-label="Catalog" className="flex flex-wrap items-end gap-x-3 sm:gap-x-6">
      {TABS.map(({ key, label, to, Icon, count }) => {
        const current = key === active;
        const total = counts?.[count];
        return (
          <Link
            key={key}
            to={{ pathname: to, search }}
            aria-current={current ? 'page' : undefined}
            onClick={() => { if (!current) track('tab_switch', { from: active, to: key }); }}
            className={`inline-flex items-center gap-1 sm:gap-2 -mb-px py-3 border-b-[3px] font-sans text-sm sm:text-base font-semibold no-underline hover:text-appverse-black ${
              current ? 'border-appverse-red text-appverse-black' : 'border-transparent text-gray-600 hover:border-appverse-gray'
            }`}
          >
            <Icon className="hidden sm:block w-4 h-4" aria-hidden="true" />
            {label}
            {total !== undefined && (
              <span
                data-testid="tab-count"
                className={`sm:min-w-[1.5rem] px-1.5 sm:px-2 py-0.5 rounded-full text-center text-xs font-bold ${
                  current ? 'bg-appverse-black text-white' : 'bg-gray-200 text-appverse-black'
                }`}
              >{total}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
