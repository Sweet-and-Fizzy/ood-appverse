// @vitest-environment jsdom
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import CatalogHome from './CatalogHome';
import SoftwareDetail from './SoftwareDetail';

const track = vi.fn();
const tag = (name) => ({ id: name, name });
const app = (title, softwareId, tags = []) => ({ id: title, title, softwareId, appTypes: [], tags: tags.map(tag) });
const jupyter = {
  id: 'sw1', title: 'Jupyter', appCount: 2, topics: [], tags: [tag('python')],
  apps: [app('Jupyter Lab', 'sw1'), app('Classroom Jupyter', 'sw1', ['classroom'])],
};
const abaqus = { id: 'sw2', title: 'Abaqus', appCount: 1, topics: [], tags: [tag('simulation')], apps: [app('Abaqus CAE', 'sw2')] };
const data = {
  software: [jupyter, abaqus],
  repos: [{ id: 'r1', slug: 'course', title: 'Course Apps', apps: [jupyter.apps[0], abaqus.apps[0]] }],
  loading: false, error: null, refetch: () => {}, reviewsByAppId: new Map(),
  getSoftwareBySlug: (slug) => [jupyter, abaqus].find((s) => s.title.toLowerCase() === slug),
};
vi.mock('../hooks/useAppverseData', () => ({ useAppverseData: () => data }));
vi.mock('../hooks/useTracking', () => ({ useTracking: () => track }));
vi.mock('../utils/api', () => ({ fetchAppsBySoftware: () => Promise.resolve([]) }));
// Not what is being tested, and it needs the flag service.
vi.mock('../components/detail/AppList', () => ({
  default: ({ onToggleApp }) => <button onClick={() => onToggleApp('Jupyter Lab')}>README</button>,
}));

let root; let box; let go; let where;
function Probe() { go = useNavigate(); where = useLocation(); return null; }

async function open(...entries) {
  await act(async () => root.render(
    <MemoryRouter initialEntries={entries}>
      <Probe />
      <Routes>
        <Route path="/" element={<CatalogHome tab="apps" />} />
        <Route path="/repos" element={<CatalogHome tab="repos" />} />
        <Route path="/for-classrooms" element={<CatalogHome tab="classroom" />} />
        <Route path="/:slug" element={<SoftwareDetail />} />
      </Routes>
    </MemoryRouter>
  ));
}
const cards = () => [...box.querySelectorAll('h3 a')].map((a) => a.textContent);
const find = (text) => [...box.querySelectorAll('a, button')].find((el) => el.textContent.includes(text));
const click = (el) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); });
const searchBox = () => box.querySelector('input[type="text"]');
const type = (text) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(searchBox(), text);
  searchBox().dispatchEvent(new Event('input', { bubbles: true }));
});
const counts = () => [...box.querySelectorAll('[data-testid="tab-count"]')].map((el) => Number(el.textContent));

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  window.innerWidth = 1280;
  track.mockClear();
  box = document.body.appendChild(document.createElement('div'));
  root = createRoot(box);
});
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.unstubAllGlobals(); });

describe('CatalogHome', () => {
  it('shows each tab its own cards', async () => {
    await open('/'); expect(cards()).toEqual(['Abaqus', 'Jupyter']);
    await click(find('Monorepos')); expect(cards()).toEqual(['Course Apps']);
    await click(find('Classroom')); expect(cards()).toEqual(['Jupyter']);
    expect(find('Classroom Jupyter').getAttribute('href')).toBe('/jupyter?app=Classroom%20Jupyter');
  });

  it('counts what the search and filters leave', async () => {
    await open('/'); expect(counts()).toEqual([3, 1, 1]);
    await type('abaqus'); expect(counts()).toEqual([1, 1, 0]);
  });

  it('empties the search box on Back to a page without a search', async () => {
    await open('/'); await click(find('Monorepos')); await type('course');
    expect(where.search).toBe('?search=course');
    await act(async () => go(-1));
    expect(where.pathname).toBe('/');
    expect(searchBox().value).toBe(''); expect(cards()).toHaveLength(2);
  });

  it('keeps the search when a filter changes, and other parameters too', async () => {
    await open('/?search=a&tags=python&utm_source=x');
    await click(box.querySelector('input[data-value="simulation"]'));
    const params = new URLSearchParams(where.search);
    expect(params.get('search')).toBe('a'); expect(params.get('utm_source')).toBe('x');
    expect(params.getAll('tags').sort()).toEqual(['python', 'simulation']);
  });

  it('goes back from a software page to the same tab and search, README toggled or not', async () => {
    await open('/for-classrooms?search=jup');
    await click(box.querySelector('h3 a')); expect(where.pathname).toBe('/jupyter');
    await click(find('README')); expect(where.search).toContain('app=');
    await click(find('Back to Classroom'));
    expect(where.pathname + where.search).toBe('/for-classrooms?search=jup');
    expect(searchBox().value).toBe('jup');
  });

  it('opens the filters for a filtered link, but not over the cards on a phone', async () => {
    await open('/?tags=python');
    expect(find('Filters').getAttribute('aria-expanded')).toBe('true');
    await act(async () => root.unmount()); root = createRoot(box);
    window.innerWidth = 390;
    await open('/?tags=python');
    expect(find('Filters').getAttribute('aria-expanded')).toBe('false');
  });

  it('tracks a click on a named classroom app', async () => {
    await open('/for-classrooms'); await click(find('Classroom Jupyter'));
    expect(track).toHaveBeenCalledWith('software_click', expect.objectContaining({ app_title: 'Classroom Jupyter', software_title: 'Jupyter' }));
  });
});
