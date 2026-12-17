import { beforeEach, describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import SoftwareTile from './home/SoftwareTile';
import RepoTile from './home/RepoTile';
import FlagButton from './common/FlagButton';
import AppRow from './detail/AppRow';

const track = vi.hoisted(() => vi.fn());
vi.mock('../hooks/useTracking', () => ({ useTracking: () => track }));
vi.mock('../contexts/FlagContext', () => ({
  useFlag: () => ({ authenticated: true, isFlagged: () => false, isPending: () => false, toggleFlag: () => {} }),
}));

const event = { preventDefault() {}, stopPropagation() {} };

// Without a DOM there is nothing to click, so find the handler in what the
// component returns.
function firstClick(node) {
  if (!node || typeof node !== 'object') return undefined;
  if (Array.isArray(node)) return node.map(firstClick).find(Boolean);
  return node.props?.onClick || firstClick(node.props?.children);
}

describe('click tracking', () => {
  beforeEach(() => track.mockClear());

  it('reports the search that led to a software click', () => {
    const software = { title: 'Jupyter', appCount: 2 };
    firstClick(SoftwareTile({ software, searchQuery: 'jup' }))(event);
    expect(track).toHaveBeenLastCalledWith('software_click', {
      software_title: 'Jupyter', software_slug: 'jupyter', app_count: 2, search_query: 'jup',
    });
    firstClick(SoftwareTile({ software }))(event);
    expect(track.mock.lastCall[1].search_query).toBeUndefined();
  });

  it('reports the search that led to a monorepo click', () => {
    firstClick(RepoTile({ repo: { id: 'r1', slug: 'eessi', title: 'EESSI', apps: [] }, searchQuery: 'ees' }))(event);
    expect(track).toHaveBeenLastCalledWith('repo_click', expect.objectContaining({ repo_slug: 'eessi', search_query: 'ees' }));
  });

  it('names the app on a "We use this app" click', () => {
    const trackContext = { app_title: 'BC Jupyter', software_title: 'Jupyter' };
    firstClick(FlagButton({ appId: 'a1', nid: 1, trackContext }))(event);
    expect(track).toHaveBeenLastCalledWith('flag_app', { ...trackContext, app_id: 'a1', action: 'flag' });
  });
});
