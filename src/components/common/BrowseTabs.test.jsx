import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import BrowseTabs from './BrowseTabs';

const render = (path, props = {}) => renderToStaticMarkup(
  <MemoryRouter initialEntries={[path]}><BrowseTabs {...props} /></MemoryRouter>
);
const link = (html, label) => html.match(/<a [^>]*>.*?<\/a>/g).find((a) => a.includes(label));

describe('BrowseTabs', () => {
  it('shows every tab, the open one included, and marks it', () => {
    const html = render('/repos');
    expect(link(html, 'Monorepos')).toContain('aria-current="page"');
    expect(link(html, 'Apps')).not.toContain('aria-current');
    expect(link(html, 'Classroom')).not.toContain('aria-current');
  });

  it('keeps the search and filters when changing tabs', () => {
    const html = render('/?search=jup&tags=python&tags=r');
    expect(link(html, 'Monorepos')).toContain('href="/repos?search=jup&amp;tags=python&amp;tags=r"');
    expect(link(html, 'Classroom')).toContain('href="/for-classrooms?search=jup&amp;tags=python&amp;tags=r"');
  });

  it('counts Apps and Monorepos, zero included', () => {
    const html = render('/', { counts: { apps: 79, repos: 0, classroom: 2 } });
    expect(link(html, 'Apps')).toContain('>79<');
    expect(link(html, 'Monorepos')).toContain('>0<');
    expect(link(html, 'Classroom')).not.toContain('>2<');
  });

  it('shows no counts before the catalog has loaded', () => {
    expect(render('/')).not.toContain('tab-count');
  });

  it('explains Monorepos in a tooltip its button points to', () => {
    const html = render('/');
    const id = html.match(/aria-describedby="([^"]+)"/)[1];
    expect(html).toContain(`id="${id}"`);
    expect(html).toContain('Monorepos are source repositories that ship more than one app from one place.');
  });
});
