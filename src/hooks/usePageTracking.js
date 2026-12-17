/**
 * Hook that fires appverse_page_view on every route change.
 */
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTracking } from './useTracking'

const PAGE_TYPES = {
  '/': 'home',
  '/repos': 'repos',
  '/for-classrooms': 'classroom',
  '/bundles': 'bundles'
}

/**
 * What to report for an address.
 *
 * @param {string} pathname
 * @returns {Object|null} Event parameters, or null for an address that only
 *   redirects, such as /appverse/jupyter. The page it leads to is counted.
 */
export function pageView(pathname) {
  if (Object.hasOwn(PAGE_TYPES, pathname)) {
    return { page_type: PAGE_TYPES[pathname], page_path: pathname }
  }
  const repo = pathname.match(/^\/repo\/([^/]+)\/?$/)
  if (repo) return { page_type: 'repo_detail', page_path: pathname, repo_slug: repo[1] }
  const software = pathname.match(/^\/([^/]+)\/?$/)
  if (software && software[1] !== 'appverse') {
    return { page_type: 'software_detail', page_path: pathname, software_slug: software[1] }
  }
  return null
}

export function usePageTracking() {
  const track = useTracking()
  const { pathname } = useLocation()

  useEffect(() => {
    const view = pageView(pathname)
    if (view) track('page_view', view)
  }, [pathname, track])
}
