/**
 * CatalogHome Page
 * The catalog: one page for the Apps, Monorepos and Classroom tabs, which
 * share a search, filters and layout (D8-3198).
 *
 * Props:
 * @param {'apps'|'repos'|'classroom'} tab - Which tab is open
 */
import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { useAppverseData } from '../hooks/useAppverseData';
import { appMatchesFilters, buildRepoOrgByRepoId } from '../hooks/useBrowseFilters';
import { useTracking } from '../hooks/useTracking';
import { catalogItems, catalogTabs, knownFilters, tabCounts, usefulOptions, withSelected } from '../utils/catalogTabs';
import { deriveAvailableOptions } from '../utils/deriveFilterOptions';
import { getMatchReasons } from '../utils/matchedApps';
import ErrorMessage from '../components/common/ErrorMessage';
import SearchBar from '../components/home/SearchBar';
import FilterSidebar from '../components/home/FilterSidebar';
import FilterDrawer from '../components/home/FilterDrawer';
import CatalogGrid from '../components/home/CatalogGrid';
import BrowseTabs from '../components/common/BrowseTabs';
import { Filter } from 'react-bootstrap-icons';

// What differs between the tabs. `scope` is what search tracking reports.
const TABS = {
  apps: { kind: 'software', scope: 'software', noun: 'apps', placeholder: 'Search apps' },
  repos: { kind: 'repo', scope: 'repos', noun: 'monorepos', placeholder: 'Search monorepos' },
  classroom: { kind: 'software', scope: 'classrooms', noun: 'classroom apps', placeholder: 'Search classroom apps' },
};

const FILTER_KEYS = ['topics', 'appType', 'implementation', 'tags', 'organizations'];

export default function CatalogHome({ tab }) {
  const { kind, scope, noun, placeholder } = TABS[tab];

  // Get data from context
  const { software, repos, loading, error, refetch } = useAppverseData();

  // URL params for filter persistence
  const [searchParams, setSearchParams] = useSearchParams();

  // The search box keeps its own text so fast typing is never overwritten by
  // the slower address update. Any other navigation (Back, a tab, a link on the
  // page around the catalog) takes the search from the address. Typing is the
  // only thing here that replaces the current history entry.
  const location = useLocation();
  const navigationType = useNavigationType();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [seenLocation, setSeenLocation] = useState(location);
  if (location !== seenLocation) {
    setSeenLocation(location);
    if (navigationType !== 'REPLACE') setSearchQuery(searchParams.get('search') || '');
  }

  // Filters in the address: ?tags=docker&tags=gpu
  const filters = useMemo(
    () => Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.getAll(key)])),
    [searchParams]
  );

  const items = useMemo(() => catalogItems({ software, repos }), [software, repos]);
  const activeFilters = useMemo(() => knownFilters(items, filters), [items, filters]);

  // Tracking
  const track = useTracking();
  const searchTimerRef = useRef(null);
  const resultCountRef = useRef(0);

  // A search still waiting to be tracked belongs to the tab it was typed on.
  useEffect(() => () => clearTimeout(searchTimerRef.current), [tab]);
  useEffect(() => { if (tab === 'repos') track('repos_view'); }, [tab, track]);

  // The panel starts open when the address has filters. Below the lg breakpoint
  // it is a drawer over the cards, so there it waits to be asked for.
  const [showFilters, setShowFilters] = useState(() =>
    window.innerWidth >= 1024 && FILTER_KEYS.some((key) => searchParams.has(key)));

  // Handle search change
  const handleSearchChange = (query) => {
    setSearchQuery(query);

    // Update URL params
    const newParams = new URLSearchParams(searchParams);
    if (query) {
      newParams.set('search', query);
    } else {
      newParams.delete('search');
    }
    setSearchParams(newParams, { replace: true });

    // Debounced search tracking (500ms)
    clearTimeout(searchTimerRef.current);
    if (query) {
      searchTimerRef.current = setTimeout(() => {
        track('search', {
          search_query: query,
          result_count: resultCountRef.current,
          scope
        });
      }, 500);
    }
  };

  // Handle filter change
  const handleFilterChange = useCallback((newFilters) => {
    // Diff old vs new filters for tracking
    const oldHadValues = Object.values(activeFilters).some(v => v.length > 0);
    const newHasValues = Object.values(newFilters).some(v => Array.isArray(v) && v.length > 0);

    if (oldHadValues && !newHasValues) {
      // All filters cleared
      track('filter_clear_all');
    } else {
      // Find added/removed filter values
      const allKeys = new Set([...Object.keys(activeFilters), ...Object.keys(newFilters)]);
      for (const key of allKeys) {
        const oldVals = activeFilters[key] || [];
        const newVals = newFilters[key] || [];
        for (const v of newVals) {
          if (!oldVals.includes(v)) {
            track('filter_apply', { filter_type: key, filter_value: v });
          }
        }
        for (const v of oldVals) {
          if (!newVals.includes(v)) {
            track('filter_remove', { filter_type: key, filter_value: v });
          }
        }
      }
    }

    const newParams = new URLSearchParams(searchParams);
    FILTER_KEYS.forEach((key) => newParams.delete(key));
    if (searchQuery) {
      newParams.set('search', searchQuery);
    }

    // Add filter params
    Object.entries(newFilters).forEach(([key, values]) => {
      if (Array.isArray(values) && values.length > 0) {
        values.forEach(value => {
          newParams.append(key, value);
        });
      }
    });

    setSearchParams(newParams);
  }, [activeFilters, searchParams, searchQuery, setSearchParams, track]);

  // Every tab's cards for this search and these filters. The tab counts
  // come from these lists.
  const shown = useMemo(
    () => catalogTabs(items, { software, repos, searchQuery, filters }),
    [items, software, repos, searchQuery, filters]
  );

  // The filters on offer are those the open tab's cards can match, before any
  // search or filter, so the list stays put while filtering. One that every
  // card has is left out, as it would change nothing. A filter carried
  // from another tab is listed too, so it can be cleared.
  const tabOptions = useMemo(
    () => usefulOptions(deriveAvailableOptions(items[tab], kind, { software, repos }), items[tab], kind, { software, repos }),
    [items, tab, kind, software, repos]
  );
  const availableOptions = useMemo(() => withSelected(tabOptions, activeFilters), [tabOptions, activeFilters]);

  // When searching, note why each card matched (app title/tag, own tags,
  // topics, description; D8-3117) so the card can explain it. Software lists
  // only apps that also meet every active sidebar filter (D8-3116).
  const trimmedQuery = searchQuery.trim();
  const repoOrgByRepoId = useMemo(() => buildRepoOrgByRepoId(repos), [repos]);
  const cards = useMemo(() => {
    const list = tab === 'classroom' ? shown[tab].map((item) => ({ ...item, listedApps: item.apps })) : shown[tab];
    if (!trimmedQuery) return list;
    return list.map((item) => ({
      ...item,
      matchReasons: kind === 'repo'
        ? getMatchReasons(item, trimmedQuery, 'repo')
        : getMatchReasons(item, trimmedQuery, 'software', (app) => appMatchesFilters(app, item, activeFilters, repoOrgByRepoId)),
    }));
  }, [shown, tab, kind, trimmedQuery, activeFilters, repoOrgByRepoId]);

  // Keep result count ref in sync for debounced search tracking
  resultCountRef.current = cards.length;

  // Show error state
  if (error) {
    return <ErrorMessage error={error} onRetry={refetch} />;
  }

  return (
    <div className="mb-4 bg-white">
      {/* Header section */}
      <div className="mx-6 mt-6 mb-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 lg:gap-8">
          <div className="flex-1">
            <h2 className="text-3xl font-serif font-bold text-appverse-black mb-2">
              The Appverse has launched.
            </h2>
          {/*  <p className="text-base font-sans text-appverse-black max-w-2xl">
              The Open OnDemand Appverse is a community-driven catalog of scientific software, interactive applications, dashboards, and widgets with shared deployment configurations that HPC centers can use to extend their Open OnDemand portals.
            </p> */}
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <a
              href="https://openondemand.connectci.org/appverse-contributor-documentation#support"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto text-center lg:flex-shrink-0 px-4 py-2 border border-appverse-red text-appverse-red font-sans font-semibold rounded-appverse hover:bg-appverse-red hover:text-white transition-colors"
            >
              App Support
            </a>
            <a
              href="/appverse/add-repo"
              className="w-full sm:w-auto text-center lg:flex-shrink-0 px-4 py-2 border border-transparent bg-appverse-red text-white font-sans font-semibold rounded-appverse hover:bg-red-700 transition-colors"
            >
              Add an app
            </a>
          </div>
        </div>
      </div>

      {/* Tabs, filters and search */}
      <div className="mx-6 my-6 flex flex-wrap items-end justify-between gap-x-6 border-b border-appverse-gray">
        <BrowseTabs counts={loading ? undefined : tabCounts(shown)} />
        <div className="flex items-center gap-3 w-full sm:w-auto py-2">
          <button
            type="button"
            aria-expanded={showFilters}
            onClick={() => {
              track('filter_toggle', { action: showFilters ? 'close' : 'open' });
              setShowFilters(!showFilters);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 border border-gray-400 rounded-appverse bg-white text-appverse-black font-sans font-semibold hover:bg-gray-100 transition-colors"
          >
            <Filter className="w-4 h-4" aria-hidden="true" />
            Filters
          </button>
          <div className="flex-1 sm:flex-none sm:w-64">
            <SearchBar value={searchQuery} onChange={handleSearchChange} placeholder={placeholder} />
          </div>
        </div>
      </div>

      {tab === 'repos' && (
        <p role="note" className="mx-6 mb-6 bg-appverse-pink border-l-4 border-appverse-red rounded-appverse px-4 py-3 text-sm font-sans text-appverse-black">
          <span className="font-semibold">Monorepos are repositories that ship more than one app.</span>{' '}
          Browse them to install a related set of apps together. This is a new feature, and{' '}
          <a
            href="https://openondemand.connectci.org/affinity-groups/ood-appverse"
            target="_blank"
            rel="noopener noreferrer"
            className="text-appverse-red underline hover:no-underline"
          >
            we'd love your feedback
          </a>.
        </p>
      )}

      {/* Mobile filter drawer */}
      <FilterDrawer
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        filters={activeFilters}
        onFilterChange={handleFilterChange}
        filterOptions={availableOptions}
      />

      {/* Main content: Sidebar + Grid */}
      <div className="mx-6 mb-6">
        <div className="flex gap-8">
          {/* Filter sidebar - desktop only (hidden on mobile, drawer handles it) */}
          {showFilters && (
            <div className="hidden lg:block">
              <FilterSidebar
                filters={activeFilters}
                onFilterChange={handleFilterChange}
                filterOptions={availableOptions}
              />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <CatalogGrid
              items={cards}
              kind={kind}
              searchQuery={trimmedQuery}
              loading={loading}
              noun={noun}
              narrowed={trimmedQuery !== '' || Object.values(activeFilters).some((names) => names.length > 0)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
