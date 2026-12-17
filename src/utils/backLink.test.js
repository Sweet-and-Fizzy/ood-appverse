import { describe, it, expect } from 'vitest';
import { backLink } from './backLink';

describe('backLink', () => {
  it('goes back to the tab the visitor came from, with its search and filters', () => {
    expect(backLink({ from: { pathname: '/for-classrooms', search: '?search=jup&tags=python' } }, '/'))
      .toEqual({ to: { pathname: '/for-classrooms', search: '?search=jup&tags=python' }, label: 'Back to Classroom' });
    expect(backLink({ from: { pathname: '/repos', search: '' } }, '/').label).toBe('Back to Monorepos');
    expect(backLink({ from: { pathname: '/', search: '?search=x' } }, '/repos').label).toBe('Back to Apps');
  });

  it('goes to the usual tab when the page was opened from a link', () => {
    expect(backLink(null, '/')).toEqual({ to: { pathname: '/', search: '' }, label: 'Back to Apps' });
    expect(backLink(undefined, '/repos')).toEqual({ to: { pathname: '/repos', search: '' }, label: 'Back to Monorepos' });
  });

  it('ignores a place that is not a tab', () => {
    expect(backLink({ from: { pathname: '/jupyter', search: '' } }, '/').to.pathname).toBe('/');
    expect(backLink({ from: 'x' }, '/').to.pathname).toBe('/');
  });
});
