import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { track } from './tracking';

describe('track', () => {
  beforeEach(() => vi.stubGlobal('window', { dataLayer: [] }));
  afterEach(() => vi.unstubAllGlobals());

  // Tag Manager keeps every value it has seen until something overwrites it.
  const model = () => Object.assign({}, ...window.dataLayer);

  it('does not let an event inherit details from an earlier one', () => {
    track('search', { search_query: 'jup', result_count: 3 });
    track('view_repo', { app_title: 'BC Jupyter', github_url: 'a' });
    track('view_repo', { repo_slug: 'eessi', github_url: 'b' });
    expect(model()).toMatchObject({ event: 'appverse_view_repo', repo_slug: 'eessi', github_url: 'b' });
    expect(model().app_title).toBeUndefined();
    expect(model().search_query).toBeUndefined();
    expect(model().result_count).toBeUndefined();
  });

  it('leaves values that are not ours alone', () => {
    window.dataLayer.push({ hashedUserId: 'x' });
    track('page_view', { page_type: 'home' });
    expect(model().hashedUserId).toBe('x');
  });
});
