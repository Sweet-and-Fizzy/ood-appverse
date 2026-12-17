import { useLocation } from 'react-router-dom';

/**
 * The detail pages' Back link returns to the tab the visitor came from, with
 * its search and filters (D8-3198). The catalog's links carry that place in
 * the router's state, so it never shows in an address people share.
 */

const TAB_LABELS = {
  '/': 'Apps',
  '/repos': 'Monorepos',
  '/for-classrooms': 'Classroom',
};

/**
 * State for a catalog link that opens a detail page.
 *
 * @returns {{from: {pathname: string, search: string}}}
 */
export function useCameFrom() {
  const { pathname, search } = useLocation();
  return { from: { pathname, search } };
}

/**
 * @param {Object|null} state - The detail page's location state.
 * @param {string} fallback - The tab to use when the page was opened directly.
 * @returns {{to: {pathname: string, search: string}, label: string}}
 */
export function backLink(state, fallback) {
  const from = state?.from;
  const known = Object.hasOwn(TAB_LABELS, from?.pathname ?? '');
  const pathname = known ? from.pathname : fallback;
  return {
    to: { pathname, search: (known && from.search) || '' },
    label: `Back to ${TAB_LABELS[pathname]}`,
  };
}
