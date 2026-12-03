import { useMemo } from 'react';
import { KIND_ACCESSORS } from '../utils/browseKinds';

/**
 * Apply search + filters to a list of items (software, repos, or bundles).
 *
 * @param {Array} items - The list to filter.
 * @param {Object} options
 * @param {'software'|'repo'|'bundle'} options.kind - Determines per-kind matching rules.
 * @param {string} options.searchQuery - Free-text search.
 * @param {Object} options.filters - { topics, appType, implementation, tags, organizations }, each an array of names.
 * @param {Array} [options.repos] - Optional repos list. Used by the
 *   software-kind organization filter to join through app.repoId so a
 *   software item matches when any of its apps' parent Repo carries the
 *   selected organization (per spec §4 — Repos are the authoritative
 *   org-bearer once they exist).
 * @returns {Array} Filtered, alphabetically sorted items.
 */
export function useBrowseFilters(items, { kind, searchQuery, filters, repos = [], software = [] }) {
  return useMemo(
    () => applyBrowseFilters(items, { kind, searchQuery, filters, repos, software }),
    [items, kind, searchQuery, filters, repos, software]
  );
}

/**
 * Pure filter transform extracted from the hook so it can be unit-tested
 * without a React render. Same behavior; the hook just memoizes this.
 */
export function applyBrowseFilters(items, { kind, searchQuery, filters, repos = [], software = [] }) {
  if (!items || items.length === 0) return [];
  let working = [...items];

  if (searchQuery && searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    working = working.filter(item => matchesSearch(item, q, kind));
  }

  if (filters.topics?.length) {
    const topicsBySoftwareId = {};
    for (const sw of software) {
      if (sw?.id) topicsBySoftwareId[sw.id] = sw.topics || [];
    }
    working = working.filter(item => itemMatchesTopics(item, filters.topics, kind, topicsBySoftwareId));
  }
  if (filters.appType?.length || filters.implementation?.length) {
    working = working.filter(item =>
      itemMatchesAppFacets(item, filters.appType, filters.implementation, kind)
    );
  }
  if (filters.tags?.length) {
    const tagsBySoftwareId = {};
    for (const sw of software) {
      if (sw?.id) tagsBySoftwareId[sw.id] = sw.tags || [];
    }
    working = working.filter(item => itemMatchesTags(item, filters.tags, kind, tagsBySoftwareId));
  }
  if (filters.organizations?.length) {
    const repoOrgByRepoId = buildRepoOrgByRepoId(repos);
    working = working.filter(item =>
      itemMatchesOrganization(item, filters.organizations, kind, repoOrgByRepoId)
    );
  }

  working.sort((a, b) => (a.title || '').toLowerCase().localeCompare((b.title || '').toLowerCase()));
  return working;
}

function matchesSearch(item, q, kind) {
  const haystack = [];
  haystack.push(item.title || '');
  // Software items have `body` (HTML); repo/bundle items have `description` (plain).
  // Read whichever exists; strip HTML defensively from body content.
  if (item.body) {
    haystack.push(stripHtml(item.body));
  }
  if (item.description) {
    haystack.push(item.description);
  }
  if (kind === 'software') {
    // Software-level topics + tags belong in the search haystack too —
    // the old useSoftwareSearch matched on these, so dropping them would
    // regress the ability to find software by typing a topic or a
    // software-only tag.
    for (const t of (item.topics || [])) haystack.push(t.name);
    for (const t of (item.tags || [])) haystack.push(t.name);
    for (const app of (item.apps || [])) {
      haystack.push(app.title || '');
      for (const t of (app.tags || [])) haystack.push(t.name);
    }
  }
  if (kind === 'repo') {
    haystack.push(item.maintainer?.name || '');
    haystack.push(item.organization?.name || '');
    for (const app of (item.apps || [])) {
      haystack.push(app.title || '');
      for (const t of (app.tags || [])) haystack.push(t.name);
    }
  }
  if (kind === 'bundle') {
    haystack.push(item.curator?.name || '');
    haystack.push(item.organization?.name || '');
    for (const m of (item.members || [])) {
      haystack.push(m.cached?.appTitle || '');
    }
  }
  return haystack.some(s => s.toLowerCase().includes(q));
}

function itemMatchesTopics(item, topicNames, kind, topicsBySoftwareId = {}) {
  const accessors = KIND_ACCESSORS[kind];
  if (!accessors) return false;
  if (accessors.ownTopics(item).some(t => topicNames.includes(t.name))) {
    return true;
  }
  return accessors.memberApps(item).some(app => {
    if (!app.softwareId) return false;
    const swTopics = topicsBySoftwareId[app.softwareId] || [];
    return swTopics.some(t => topicNames.includes(t.name));
  });
}

/**
 * App Type + Implementation facets as ONE per-app predicate. When both are
 * selected a SINGLE member app must satisfy both (one of the app types AND one
 * of the implementation tags); when only one is selected it is the any-app
 * check for that facet.
 *
 * @param {Object} item - Item to test.
 * @param {string[]} [appTypeNames] - Selected app type names.
 * @param {string[]} [implementationNames] - Selected implementation tag names.
 * @param {string} kind - Browse kind.
 * @returns {boolean} True when some member app meets every set facet.
 */
function itemMatchesAppFacets(item, appTypeNames, implementationNames, kind) {
  const accessors = KIND_ACCESSORS[kind];
  if (!accessors) return false;
  const hasType = !!appTypeNames?.length;
  const hasImpl = !!implementationNames?.length;
  return accessors.memberApps(item).some(app =>
    (!hasType || appMatchesAppType(app, appTypeNames)) &&
    (!hasImpl || appMatchesImplementation(app, implementationNames))
  );
}

/**
 * Whether a single app has at least one of the selected app types.
 *
 * @param {Object} app - App ({ appTypes: [{ name }] }).
 * @param {string[]} appTypeNames - Selected app type names.
 * @returns {boolean} True when any app type is selected.
 */
function appMatchesAppType(app, appTypeNames) {
  return (app?.appTypes || []).some(t => appTypeNames.includes(t.name));
}

/**
 * Whether a single app has at least one of the selected implementation tags
 * (app-level tags such as containerized, docker).
 *
 * @param {Object} app - App ({ tags: [{ name }] }).
 * @param {string[]} implementationNames - Selected implementation tag names.
 * @returns {boolean} True when any app tag is selected.
 */
function appMatchesImplementation(app, implementationNames) {
  return (app?.tags || []).some(t => implementationNames.includes(t.name));
}

function itemMatchesTags(item, tagNames, kind, tagsBySoftwareId = {}) {
  // AND logic across selected tags (matches the existing useSoftwareSearch
  // behavior). Every selected tag must appear in the item's software-level
  // subject tag set.
  const allTagNames = collectSubjectTagNames(item, kind, tagsBySoftwareId);
  return tagNames.every(name => allTagNames.has(name));
}

/**
 * Collect an item's software-level subject tag names. App (implementation)
 * tags never count. Repo kind reaches software tags through member apps'
 * softwareId.
 *
 * @param {Object} item - Item to read.
 * @param {string} kind - Browse kind.
 * @param {Object} [tagsBySoftwareId] - Map of software id to tag terms.
 * @returns {Set<string>} Subject tag names.
 */
function collectSubjectTagNames(item, kind, tagsBySoftwareId = {}) {
  const accessors = KIND_ACCESSORS[kind];
  const names = new Set();
  if (!accessors) return names;
  for (const t of accessors.ownTags(item)) names.add(t.name);
  for (const app of accessors.memberApps(item)) {
    if (!app.softwareId) continue;
    for (const t of (tagsBySoftwareId[app.softwareId] || [])) names.add(t.name);
  }
  return names;
}

function itemMatchesOrganization(item, orgNames, kind, repoOrgByRepoId = {}) {
  const accessors = KIND_ACCESSORS[kind];
  if (!accessors) return false;
  if (!accessors.orgThroughApps) {
    const own = accessors.ownOrg(item);
    return !!own && orgNames.includes(own.name);
  }
  return accessors.memberApps(item).some(app =>
    appMatchesOrganization(app, orgNames, repoOrgByRepoId)
  );
}

/**
 * Whether a single app belongs to one of the selected organizations, via its
 * parent Repo (app.repoId lookup) or its own app.organization.
 *
 * @param {Object} app - App ({ repoId, organization: { name } }).
 * @param {string[]} orgNames - Selected organization names.
 * @param {Object} [repoOrgByRepoId] - Map of repo id to organization name.
 * @returns {boolean} True when the app's organization is selected.
 */
function appMatchesOrganization(app, orgNames, repoOrgByRepoId = {}) {
  if (!app) return false;
  if (app.repoId && repoOrgByRepoId[app.repoId] && orgNames.includes(repoOrgByRepoId[app.repoId])) {
    return true;
  }
  return !!app.organization && orgNames.includes(app.organization.name);
}

/**
 * Map each repo id to its organization name.
 *
 * @param {Array} [repos] - Repos ({ id, organization: { name } }).
 * @returns {Object} Map of repo id to organization name.
 */
export function buildRepoOrgByRepoId(repos = []) {
  const repoOrgByRepoId = {};
  for (const c of repos || []) {
    if (c?.id && c.organization?.name) repoOrgByRepoId[c.id] = c.organization.name;
  }
  return repoOrgByRepoId;
}

/**
 * Whether one app of a software item satisfies the active sidebar filters.
 * Used to limit a card's "Matching app(s)" list to apps meeting every filter.
 *
 * - appType: the app has any selected app type.
 * - organizations: the app's repo org (via app.repoId) or app.organization is selected.
 * - implementation: the app has any selected implementation tag (app.tags).
 * - tags: every selected tag is on the software item itself (software-level
 *   subject tags; app tags are implementation tags and do not count).
 * - topics: no per-app effect (topics are software-level; the card already passed).
 * Empty or missing filter arrays impose no constraint.
 *
 * @param {Object} app - App to test.
 * @param {Object} item - Parent software item (its own tags are the tags facet).
 * @param {Object} filters - { topics, appType, implementation, tags, organizations }, arrays of names.
 * @param {Object} [repoOrgByRepoId] - Map from buildRepoOrgByRepoId.
 * @returns {boolean} True when the app meets every active filter.
 */
export function appMatchesFilters(app, item, filters, repoOrgByRepoId = {}) {
  if (!app) return false;
  const f = filters || {};
  if (f.appType?.length && !appMatchesAppType(app, f.appType)) return false;
  if (f.implementation?.length && !appMatchesImplementation(app, f.implementation)) return false;
  if (f.organizations?.length && !appMatchesOrganization(app, f.organizations, repoOrgByRepoId)) {
    return false;
  }
  if (f.tags?.length) {
    const names = new Set();
    for (const t of (item?.tags || [])) names.add(t?.name);
    if (!f.tags.every(name => names.has(name))) return false;
  }
  return true;
}

function stripHtml(html) {
  if (typeof html !== 'string') return '';
  // Strip tags. Defensive — html may be empty/null.
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
