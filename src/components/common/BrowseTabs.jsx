/**
 * BrowseTabs Component
 * The catalog's tabs: Apps, Monorepos and Classroom (D8-3198).
 *
 * They are links, so each tab has its own address. The search and filters in
 * the address are carried along, so a visitor can compare tabs.
 *
 * Props:
 * @param {{apps: number, repos: number}} [counts] - How many cards each tab
 *   shows now. Left out until the catalog has loaded.
 */
import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { GridFill, InfoCircle, LayersFill, MortarboardFill } from 'react-bootstrap-icons';
import { useTracking } from '../../hooks/useTracking';

const MONOREPOS_HELP = 'Monorepos are source repositories that ship more than one app from one place. Browse them to install a related set of apps together.';

// `key` is what tracking reports, and stays the same when a label changes.
// Bundles (likely to become "Collections") is still in planning. Its
// placeholder page remains, but it has no tab until the feature ships.
const TABS = [
  { key: 'software', label: 'Apps', to: '/', Icon: GridFill, count: 'apps' },
  { key: 'repos', label: 'Monorepos', to: '/repos', Icon: LayersFill, count: 'repos', help: MONOREPOS_HELP },
  { key: 'classrooms', label: 'Classroom', to: '/for-classrooms', Icon: MortarboardFill },
];

function activeKey(pathname) {
  if (pathname.startsWith('/bundles')) return 'bundles';
  if (pathname.startsWith('/repos')) return 'repos';
  if (pathname.startsWith('/for-classrooms')) return 'classrooms';
  return 'software';
}

/**
 * An info button whose text shows on hover, focus or tap; Escape hides it.
 * On a phone the text lines up with the tabs, where it has room.
 */
function TabHelp({ label, text }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span
      className="inline-flex sm:relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-describedby={id}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
        className="p-1 sm:p-1.5 text-gray-600 hover:text-appverse-black rounded-full"
      >
        <InfoCircle className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <span
        role="tooltip"
        id={id}
        className={`absolute top-full left-0 sm:left-1/2 sm:-translate-x-1/2 z-30 w-64 rounded-appverse bg-appverse-black px-3 py-2 text-sm font-normal text-white shadow-lg ${open ? 'block' : 'hidden'}`}
      >
        {text}
      </span>
    </span>
  );
}

export default function BrowseTabs({ counts }) {
  const { pathname, search } = useLocation();
  const active = activeKey(pathname);
  const track = useTracking();

  return (
    <nav aria-label="Catalog" className="relative flex flex-wrap items-end gap-x-3 sm:gap-x-6">
      {TABS.map(({ key, label, to, Icon, count, help }) => {
        const current = key === active;
        const total = count ? counts?.[count] : undefined;
        return (
          <span key={key} className="inline-flex items-center">
            <Link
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
            {help && <TabHelp label={label} text={help} />}
          </span>
        );
      })}
    </nav>
  );
}
