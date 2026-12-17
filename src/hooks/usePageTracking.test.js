import { describe, it, expect } from 'vitest';
import { pageView } from './usePageTracking';

describe('pageView', () => {
  it('names each kind of page', () => {
    expect(pageView('/')).toEqual({ page_type: 'home', page_path: '/' });
    expect(pageView('/repos')).toEqual({ page_type: 'repos', page_path: '/repos' });
    expect(pageView('/for-classrooms')).toEqual({ page_type: 'classroom', page_path: '/for-classrooms' });
    expect(pageView('/bundles')).toEqual({ page_type: 'bundles', page_path: '/bundles' });
    expect(pageView('/jupyter')).toEqual({ page_type: 'software_detail', page_path: '/jupyter', software_slug: 'jupyter' });
    expect(pageView('/repo/eessi')).toEqual({ page_type: 'repo_detail', page_path: '/repo/eessi', repo_slug: 'eessi' });
  });

  it('does not count an address that only redirects', () => {
    expect(pageView('/appverse')).toBeNull();
    expect(pageView('/appverse/jupyter')).toBeNull();
    expect(pageView('/software/097bde81')).toBeNull();
  });
});
