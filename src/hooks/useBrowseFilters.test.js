import { describe, it, expect } from 'vitest';
import { applyBrowseFilters, appMatchesFilters, buildRepoOrgByRepoId } from './useBrowseFilters';

const software = [
  { id: 'sw1', topics: [{ id: 't1', name: 'data science' }], tags: [{ id: 's1', name: 'genomics' }] },
  { id: 'sw2', topics: [{ id: 't2', name: 'statistics' }], tags: [{ id: 's2', name: 'plots' }] },
];

const repoWithDataApp = {
  id: 'r1', title: 'Has Data App', organization: { id: 'o1', name: 'OSC' },
  apps: [{ id: 'a1', softwareId: 'sw1', appTypes: [], tags: [] }],
};
const repoWithStatsApp = {
  id: 'r2', title: 'Has Stats App', organization: { id: 'o2', name: 'PSC' },
  apps: [{ id: 'a2', softwareId: 'sw2', appTypes: [], tags: [] }],
};

const base = { kind: 'repo', searchQuery: '', filters: { topics: [], appType: [], implementation: [], tags: [], organizations: [] }, repos: [], software };

describe('applyBrowseFilters — repo topics (via software join)', () => {
  it('returns a repo whose member app software has the selected topic', () => {
    const out = applyBrowseFilters([repoWithDataApp, repoWithStatsApp], {
      ...base, filters: { ...base.filters, topics: ['data science'] },
    });
    expect(out.map(r => r.id)).toEqual(['r1']);
  });

  it('excludes a repo with no member app matching the topic', () => {
    const out = applyBrowseFilters([repoWithStatsApp], {
      ...base, filters: { ...base.filters, topics: ['data science'] },
    });
    expect(out).toEqual([]);
  });

  it('ANY-match: a repo with two apps matches if EITHER app qualifies', () => {
    const mixed = {
      id: 'r3', title: 'Mixed', organization: null,
      apps: [
        { id: 'a1', softwareId: 'sw1', appTypes: [], tags: [] },
        { id: 'a2', softwareId: 'sw2', appTypes: [], tags: [] },
      ],
    };
    const out = applyBrowseFilters([mixed], {
      ...base, filters: { ...base.filters, topics: ['data science'] },
    });
    expect(out.map(r => r.id)).toEqual(['r3']);
  });

  it('skips empty softwareId (no bogus topic match)', () => {
    const blank = {
      id: 'r4', title: 'Blank', organization: null,
      apps: [{ id: 'a9', softwareId: '', appTypes: [], tags: [] }],
    };
    const out = applyBrowseFilters([blank], {
      ...base, filters: { ...base.filters, topics: ['data science'] },
    });
    expect(out).toEqual([]);
  });
});

describe('appMatchesFilters', () => {
  const none = { topics: [], appType: [], implementation: [], tags: [], organizations: [] };
  const item = { id: 'sw1', tags: [{ name: 'hpc' }] };
  const app = {
    id: 'a1',
    repoId: 'r1',
    appTypes: [{ name: 'Dashboard' }],
    tags: [{ name: 'gpu' }],
  };
  const repoOrg = buildRepoOrgByRepoId([{ id: 'r1', organization: { name: 'OSC' } }]);

  it('passes when no filters are active or filters are missing', () => {
    expect(appMatchesFilters(app, item, none, repoOrg)).toBe(true);
    expect(appMatchesFilters(app, item, undefined, repoOrg)).toBe(true);
    expect(appMatchesFilters({ id: 'bare' }, item, none)).toBe(true);
  });

  it('filters by app type', () => {
    expect(appMatchesFilters(app, item, { ...none, appType: ['Dashboard', 'Widget'] }, repoOrg)).toBe(true);
    expect(appMatchesFilters(app, item, { ...none, appType: ['Widget'] }, repoOrg)).toBe(false);
    expect(appMatchesFilters({ id: 'bare' }, item, { ...none, appType: ['Widget'] }, repoOrg)).toBe(false);
  });

  it('filters by organization via repoId', () => {
    expect(appMatchesFilters(app, item, { ...none, organizations: ['OSC'] }, repoOrg)).toBe(true);
    expect(appMatchesFilters(app, item, { ...none, organizations: ['PSC'] }, repoOrg)).toBe(false);
  });

  it('filters by organization via app.organization', () => {
    const direct = { id: 'a2', organization: { name: 'PSC' } };
    expect(appMatchesFilters(direct, item, { ...none, organizations: ['PSC'] }, {})).toBe(true);
    expect(appMatchesFilters(direct, item, { ...none, organizations: ['OSC'] }, {})).toBe(false);
  });

  it('requires every selected tag on the software item, not counting app tags', () => {
    expect(appMatchesFilters(app, item, { ...none, tags: ['hpc'] }, repoOrg)).toBe(true);
    expect(appMatchesFilters(app, item, { ...none, tags: ['gpu'] }, repoOrg)).toBe(false);
    expect(appMatchesFilters(app, item, { ...none, tags: ['hpc', 'missing'] }, repoOrg)).toBe(false);
  });

  it('filters by implementation tag on the app', () => {
    expect(appMatchesFilters(app, item, { ...none, implementation: ['gpu', 'docker'] }, repoOrg)).toBe(true);
    expect(appMatchesFilters(app, item, { ...none, implementation: ['docker'] }, repoOrg)).toBe(false);
    expect(appMatchesFilters({ id: 'bare' }, item, { ...none, implementation: ['gpu'] })).toBe(false);
  });

  it('ignores topics', () => {
    expect(appMatchesFilters(app, item, { ...none, topics: ['anything'] }, repoOrg)).toBe(true);
  });

  it('combines filter types with AND', () => {
    const f = { ...none, appType: ['Dashboard'], organizations: ['OSC'] };
    expect(appMatchesFilters(app, item, f, repoOrg)).toBe(true);
    expect(appMatchesFilters(app, item, { ...f, organizations: ['PSC'] }, repoOrg)).toBe(false);
    expect(appMatchesFilters(app, item, { ...f, appType: ['Widget'] }, repoOrg)).toBe(false);
  });
});

describe('applyBrowseFilters — implementation and tags facets', () => {
  const mk = (id, softwareId, apps) => ({ id, title: id, tags: [], apps: apps.map((a, i) => ({ id: `${id}-${i}`, softwareId, appTypes: [], tags: [], ...a })) });
  const t = (...names) => names.map(n => ({ id: n, name: n }));
  const sw = [
    { id: 'sw1', topics: t('data science'), tags: t('genomics') },
    { id: 'sw2', topics: t('statistics'), tags: t('plots') },
  ];
  const run = (items, filters, kind = 'software') => applyBrowseFilters(items, {
    kind, searchQuery: '', filters: { ...base.filters, ...filters }, repos: [], software: sw,
  }).map(i => i.id);

  const docker = { ...mk('docker', 'sw1', [{ tags: t('docker') }]), topics: t('data science'), tags: t('genomics') };
  const apptainer = { ...mk('apptainer', 'sw2', [{ tags: t('apptainer') }]), topics: t('statistics'), tags: t('plots') };
  const plain = { ...mk('plain', 'sw2', [{ tags: [] }]), topics: t('statistics'), tags: t('plots') };

  it('ORs within implementation', () => {
    expect(run([docker, apptainer, plain], { implementation: ['docker', 'apptainer'] })).toEqual(['apptainer', 'docker']);
    expect(run([docker, apptainer, plain], { implementation: ['docker'] })).toEqual(['docker']);
  });

  it('App Type + Implementation requires a single app with both', () => {
    const split = {
      ...mk('split', 'sw1', [{ appTypes: t('batch') }, { tags: t('docker') }]), topics: t('data science'), tags: [],
    };
    const both = {
      ...mk('both', 'sw1', [{ appTypes: t('batch'), tags: t('docker') }]), topics: t('data science'), tags: [],
    };
    expect(run([split, both], { appType: ['batch'], implementation: ['docker'] })).toEqual(['both']);
    // Either facet alone is an any-app check.
    expect(run([split, both], { appType: ['batch'] })).toEqual(['both', 'split']);
    expect(run([split, both], { implementation: ['docker'] })).toEqual(['both', 'split']);
  });

  it('ANDs implementation with topics, tags, and organizations', () => {
    expect(run([docker, apptainer], { implementation: ['docker'], topics: ['data science'], tags: ['genomics'] })).toEqual(['docker']);
    expect(run([docker, apptainer], { implementation: ['docker'], topics: ['statistics'] })).toEqual([]);
    expect(run([docker, apptainer], { implementation: ['docker'], tags: ['plots'] })).toEqual([]);
    const org = { ...docker, apps: [{ ...docker.apps[0], organization: { name: 'OSC' } }] };
    expect(run([org, apptainer], { implementation: ['docker'], organizations: ['OSC'] })).toEqual(['docker']);
    expect(run([org, apptainer], { implementation: ['docker'], organizations: ['PSC'] })).toEqual([]);
  });

  it('tags filter ignores app-level tags (software kind)', () => {
    expect(run([docker, apptainer], { tags: ['docker'] })).toEqual([]);
    expect(run([docker, apptainer], { tags: ['genomics'] })).toEqual(['docker']);
    expect(run([docker, apptainer], { tags: ['genomics', 'plots'] })).toEqual([]);
  });

  it('repo kind: tags filter joins software tags via softwareId, ignoring app tags', () => {
    const r1 = { id: 'r1', title: 'r1', organization: null, apps: [{ id: 'a1', softwareId: 'sw1', appTypes: [], tags: t('docker') }] };
    const r2 = { id: 'r2', title: 'r2', organization: null, apps: [{ id: 'a2', softwareId: 'sw2', appTypes: [], tags: t('genomics') }] };
    expect(run([r1, r2], { tags: ['genomics'] }, 'repo')).toEqual(['r1']);
    expect(run([r1, r2], { tags: ['docker'] }, 'repo')).toEqual([]);
    expect(run([r1, r2], { implementation: ['docker'] }, 'repo')).toEqual(['r1']);
  });
});
