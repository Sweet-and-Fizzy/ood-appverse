import { applyBrowseFilters } from '../hooks/useBrowseFilters';

/**
 * What each tab of the catalog lists: Apps, Monorepos and Classroom (D8-3198).
 *
 * The tab counts and the grids both come from here, so a count always agrees
 * with the cards its tab shows for the current search and filters.
 */

const CLASSROOM_TAGS = ['classroom', 'classrooms'];

function isClassroomApp(app) {
  return (app?.tags || []).some((t) => CLASSROOM_TAGS.includes((t?.name || '').trim().toLowerCase()));
}

/**
 * Each tab's items before any search or filter.
 *
 * Software with no apps is in no tab; its page still opens from a link. A
 * Classroom card carries its classroom apps alone, so its count, filters and
 * search matches are about those and not the software's other apps.
 *
 * @param {Object} catalog
 * @param {Array} [catalog.software] - Software with `apps`.
 * @param {Array} [catalog.repos] - Repos with `apps`.
 * @returns {{apps: Array, repos: Array, classroom: Array}} Items by tab.
 */
export function catalogItems({ software, repos }) {
  const apps = (software || []).filter((item) => item?.apps?.length > 0);
  return {
    apps,
    repos: (repos || []).filter((repo) => repo?.apps?.length > 1),
    classroom: apps
      .map((item) => ({ ...item, apps: item.apps.filter(isClassroomApp) }))
      .filter((item) => item.apps.length > 0)
      .map((item) => ({ ...item, appCount: item.apps.length })),
  };
}

/**
 * The filters with every list present, and without tags the catalog lacks.
 *
 * An old link can carry a tag that is gone or is now an implementation tag
 * (?tags=containerized). It is dropped so the page doesn't come up empty. A
 * tag that only another tab has is kept: this one has no match for it.
 *
 * @param {{apps: Array}} items - From catalogItems().
 * @param {Object} [filters] - Filter lists of names, by key.
 * @returns {{topics: string[], appType: string[], implementation: string[], tags: string[], organizations: string[]}}
 */
export function knownFilters(items, filters = {}) {
  const known = new Set(items.apps.flatMap((item) => (item.tags || []).map((t) => t.name)));
  return {
    topics: filters.topics || [],
    appType: filters.appType || [],
    implementation: filters.implementation || [],
    tags: (filters.tags || []).filter((name) => known.has(name)),
    organizations: filters.organizations || [],
  };
}

/**
 * Each tab's items for a search and filters.
 *
 * @param {{apps: Array, repos: Array, classroom: Array}} items - From catalogItems().
 * @param {Object} options
 * @param {Array} [options.software] - All software, for topics and tags by app.
 * @param {Array} [options.repos] - All repos, for organizations by app.
 * @param {string} [options.searchQuery]
 * @param {Object} [options.filters]
 * @returns {{apps: Array, repos: Array, classroom: Array}} Items by tab.
 */
export function catalogTabs(items, { software = [], repos = [], searchQuery = '', filters = {} } = {}) {
  const context = { searchQuery, filters: knownFilters(items, filters), software, repos };
  return {
    apps: applyBrowseFilters(items.apps, { ...context, kind: 'software' }),
    repos: applyBrowseFilters(items.repos, { ...context, kind: 'repo' }),
    classroom: applyBrowseFilters(items.classroom, { ...context, kind: 'software' }),
  };
}

/**
 * The topics and tags that find something on the Apps tab. Software with no
 * apps has its own page but is not listed, so its terms may find nothing.
 *
 * @param {Array} [software]
 * @returns {{topics: Set<string>, tags: Set<string>}} Term names.
 */
export function listedTerms(software) {
  const { apps } = catalogItems({ software });
  const names = (key) => new Set(apps.flatMap((item) => (item[key] || []).map((t) => t.name)));
  return { topics: names('topics'), tags: names('tags') };
}

/**
 * The number on each tab.
 *
 * Apps and Classroom add up the app counts on their cards, as each card is a
 * piece of software with one or more apps. Monorepos counts its cards.
 *
 * @param {{apps: Array, repos: Array, classroom: Array}} shown - From catalogTabs().
 * @returns {{apps: number, repos: number, classroom: number}}
 */
export function tabCounts(shown) {
  const appsOn = (cards) => cards.reduce((sum, card) => sum + (card.appCount || 0), 0);
  return { apps: appsOn(shown.apps), repos: shown.repos.length, classroom: appsOn(shown.classroom) };
}

/**
 * The filter options that can change what a tab lists.
 *
 * An option every card has changes nothing when it is ticked, which looks
 * broken. It happens on the small tabs: every Classroom card has some in common.
 *
 * @param {Object} options - From deriveAvailableOptions().
 * @param {Array} cards - The tab's items before any search or filter.
 * @param {'software'|'repo'} kind
 * @param {Object} [context]
 * @param {Array} [context.software] - As for catalogTabs().
 * @param {Array} [context.repos]
 * @returns {Object} Options by key.
 */
export function usefulOptions(options, cards, kind, { software = [], repos = [] } = {}) {
  return Object.fromEntries(Object.entries(options).map(([key, terms]) => [
    key,
    terms.filter(({ name }) => applyBrowseFilters(cards, { kind, software, repos, filters: { [key]: [name] } }).length < cards.length),
  ]));
}

/**
 * Filter options with every selected one present.
 *
 * @param {Object} options - From deriveAvailableOptions().
 * @param {Object} filters - From knownFilters().
 * @returns {Object} Options by key, sorted by name.
 */
export function withSelected(options, filters) {
  return Object.fromEntries(Object.entries(options).map(([key, terms]) => {
    const missing = (filters[key] || []).filter((name) => !terms.some((t) => t.name === name));
    if (missing.length === 0) return [key, terms];
    return [key, [...terms, ...missing.map((name) => ({ id: name, name }))]
      .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))];
  }));
}
