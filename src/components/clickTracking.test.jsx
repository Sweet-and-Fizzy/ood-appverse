// @vitest-environment jsdom
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import SoftwareTile from './home/SoftwareTile';
import RepoTile from './home/RepoTile';
import FlagButton from './common/FlagButton';

const track = vi.hoisted(() => vi.fn());
vi.mock('../hooks/useTracking', () => ({ useTracking: () => track }));
vi.mock('../contexts/FlagContext', () => ({
  useFlag: () => ({ authenticated: true, isFlagged: () => false, isPending: () => false, toggleFlag: () => {} }),
}));

let root; let box;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  track.mockClear();
  box = document.body.appendChild(document.createElement('div'));
  root = createRoot(box);
});
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.unstubAllGlobals(); });

async function click(element, text) {
  await act(async () => root.render(<MemoryRouter>{element}</MemoryRouter>));
  const target = [...box.querySelectorAll('a, button')].find((el) => !text || el.textContent.includes(text));
  await act(async () => { target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })); });
}

describe('click tracking', () => {
  const software = { title: 'Jupyter', appCount: 2, listedApps: [{ id: 'a1', title: 'Classroom Jupyter' }] };

  it('reports the search that led to a software click', async () => {
    await click(<SoftwareTile software={software} searchQuery="jup" />);
    expect(track).toHaveBeenLastCalledWith('software_click', {
      software_title: 'Jupyter', software_slug: 'jupyter', app_count: 2, search_query: 'jup',
    });
    await click(<SoftwareTile software={software} />);
    expect(track.mock.lastCall[1].search_query).toBeUndefined();
  });

  it('reports the search that led to a click on a named app', async () => {
    await click(<SoftwareTile software={software} searchQuery="jup" />, 'Classroom Jupyter');
    expect(track).toHaveBeenLastCalledWith('software_click', expect.objectContaining({ app_title: 'Classroom Jupyter', search_query: 'jup' }));
  });

  it('reports the search that led to a monorepo click', async () => {
    await click(<RepoTile repo={{ id: 'r1', slug: 'eessi', title: 'EESSI', apps: [] }} searchQuery="ees" />);
    expect(track).toHaveBeenLastCalledWith('repo_click', expect.objectContaining({ repo_slug: 'eessi', search_query: 'ees' }));
  });

  it('names the app on a "We use this app" click', async () => {
    const trackContext = { app_title: 'BC Jupyter', software_title: 'Jupyter' };
    await click(<FlagButton appId="a1" nid={1} trackContext={trackContext} />);
    expect(track).toHaveBeenLastCalledWith('flag_app', { ...trackContext, app_id: 'a1', action: 'flag' });
  });
});
