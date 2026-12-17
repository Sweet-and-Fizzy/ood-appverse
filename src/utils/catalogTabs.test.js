import { describe, it, expect } from 'vitest';
import { catalogTabs, catalogItems, listedTerms, withSelected, tabCounts, usefulOptions } from './catalogTabs';

const tag = (name) => ({ id: name, name });
const app = (id, tags = [], more = {}) => ({ id, title: id, appTypes: [], tags: tags.map(tag), ...more });

const jupyter = {
  id: 'sw1', title: 'Jupyter', appCount: 2, topics: [tag('data science')], tags: [tag('python')],
  apps: [app('Jupyter Lab', ['docker'], { softwareId: 'sw1' }), app('Classroom Jupyter', ['classroom'], { softwareId: 'sw1' })],
};
const rstudio = {
  id: 'sw2', title: 'RStudio', appCount: 1, topics: [], tags: [tag('r')],
  apps: [app('RStudio for Classes', ['classrooms'], { softwareId: 'sw2' })],
};
const abaqus = { id: 'sw3', title: 'Abaqus', appCount: 1, topics: [], tags: [tag('simulation')], apps: [app('Abaqus CAE', ['docker'], { softwareId: 'sw3' })] };
const empty = { id: 'sw4', title: 'Ansys', appCount: 0, topics: [], tags: [tag('empty-only')], apps: [] };
const software = [rstudio, jupyter, abaqus, empty];

const mono = { id: 'r1', title: 'Course Apps', organization: null, apps: [...jupyter.apps, abaqus.apps[0]] };
const single = { id: 'r2', title: 'Abaqus Repo', organization: null, apps: [abaqus.apps[0]] };
const repos = [mono, single];

const none = { topics: [], appType: [], implementation: [], tags: [], organizations: [] };
const run = (options = {}) => catalogTabs(catalogItems({ software, repos }), { software, repos, searchQuery: '', filters: none, ...options });
const titles = (items) => items.map((i) => i.title);

describe('catalogTabs', () => {
  it('lists software with at least one app under Apps', () => {
    expect(titles(run().apps)).toEqual(['Abaqus', 'Jupyter', 'RStudio']);
  });

  it('lists repos with more than one app under Monorepos', () => {
    expect(titles(run().repos)).toEqual(['Course Apps']);
  });

  it('lists software with an app tagged classroom or classrooms under Classroom', () => {
    expect(titles(run().classroom)).toEqual(['Jupyter', 'RStudio']);
  });

  it('keeps only the classroom apps on a Classroom card, and counts them', () => {
    const [card] = run().classroom;
    expect(titles(card.apps)).toEqual(['Classroom Jupyter']);
    expect(card.appCount).toBe(1);
    expect(jupyter.apps).toHaveLength(2);
  });

  it('matches the classroom tag whatever its case, and no tag that only contains it', () => {
    const items = catalogItems({
      software: [
        { ...abaqus, id: 'a', title: 'Upper', apps: [app('x', ['Classroom'])] },
        { ...abaqus, id: 'b', title: 'Other', apps: [app('y', ['classroom-management'])] },
      ],
      repos: [],
    });
    expect(titles(items.classroom)).toEqual(['Upper']);
  });

  it('applies the search to every tab', () => {
    const out = run({ searchQuery: 'abaqus' });
    expect([out.apps.length, out.repos.length, out.classroom.length]).toEqual([1, 1, 0]);
  });

  it('applies the filters to every tab', () => {
    const out = run({ filters: { ...none, tags: ['python'] } });
    expect([titles(out.apps), titles(out.repos), titles(out.classroom)]).toEqual([['Jupyter'], ['Course Apps'], ['Jupyter']]);
  });

  it('filters a Classroom card on its classroom apps alone', () => {
    const out = run({ filters: { ...none, implementation: ['docker'] } });
    expect(titles(out.apps)).toEqual(['Abaqus', 'Jupyter']);
    expect(out.classroom).toEqual([]);
  });

  it('counts a tag that one tab has no match for as no match there', () => {
    expect(run({ filters: { ...none, tags: ['r'] } }).repos).toEqual([]);
  });

  it('ignores a tag that no listed app has, such as one from an old link', () => {
    expect(run({ filters: { ...none, tags: ['gone'] } }).apps).toHaveLength(3);
    expect(run({ filters: { ...none, tags: ['empty-only'] } }).apps).toHaveLength(3);
  });

  it('takes a catalog that has not loaded', () => {
    const out = catalogTabs(catalogItems({}), {});
    expect(out).toEqual({ apps: [], repos: [], classroom: [] });
  });
});

describe('withSelected', () => {
  it('keeps a filter carried from another tab in the list, so it can be cleared', () => {
    const options = { ...none, tags: [{ id: '1', name: 'r' }] };
    const out = withSelected(options, { ...none, tags: ['python', 'r'] });
    expect(out.tags.map((t) => t.name)).toEqual(['python', 'r']);
    expect(options.tags).toHaveLength(1);
  });
});

describe('usefulOptions', () => {
  const term = (name) => ({ id: name, name });
  const cards = [
    { id: 'a', title: 'A', topics: [term('python'), term('teaching')], apps: [{ id: '1', tags: [term('classroom')] }] },
    { id: 'b', title: 'B', topics: [term('teaching')], apps: [{ id: '2', tags: [term('classroom')] }] },
  ];
  const options = { topics: [term('python'), term('teaching')], implementation: [term('classroom')] };

  it('leaves out options every card has, which would change nothing', () => {
    expect(usefulOptions(options, cards, 'software')).toEqual({ topics: [term('python')], implementation: [] });
  });
});

describe('tabCounts', () => {
  it('counts apps under Apps and Classroom, as their cards do, and repos under Monorepos', () => {
    expect(tabCounts(run())).toEqual({ apps: 4, repos: 1, classroom: 2 });
  });

  it('adds up the cards a search leaves', () => {
    expect(tabCounts(run({ searchQuery: 'jupyter' })).apps).toBe(2);
    expect(tabCounts(run({ searchQuery: 'nothing like it' }))).toEqual({ apps: 0, repos: 0, classroom: 0 });
  });
});

describe('listedTerms', () => {
  it('has the topics and tags a listed app can be found by, and no others', () => {
    const terms = listedTerms(software);
    expect([...terms.topics]).toEqual(['data science']);
    expect([...terms.tags].sort()).toEqual(['python', 'r', 'simulation']);
    expect(listedTerms(undefined).tags.size).toBe(0);
  });
});
