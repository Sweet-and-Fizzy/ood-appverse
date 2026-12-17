import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import SoftwareTile from './SoftwareTile';

const render = (software) => renderToStaticMarkup(<MemoryRouter><SoftwareTile software={software} /></MemoryRouter>);

describe('SoftwareTile', () => {
  it('says how many apps there are', () => {
    expect(render({ title: 'Abaqus', appCount: 2 })).toContain('2 apps');
    expect(render({ title: 'Arm', appCount: 1 })).toMatch(/>1 app</);
  });

  it('shows the logo, or the first letter without one', () => {
    expect(render({ title: 'Abaqus', appCount: 1, logoUrl: '/a.png' })).toContain('src="/a.png"');
    expect(render({ title: 'abaqus', appCount: 1 })).toMatch(/>A</);
  });
  it('names the classroom apps it was given', () => {
    const html = render({ title: 'Jupyter', appCount: 1, listedApps: [{ id: 'x', title: 'Classroom Jupyter' }] });
    expect(html).toContain('Classroom Jupyter');
    expect(html).toContain('href="/jupyter?app=x"');
  });
});
