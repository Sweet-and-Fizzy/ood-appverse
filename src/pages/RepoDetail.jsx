import { useEffect, useState, useCallback, useRef } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Globe, Book } from 'react-bootstrap-icons';
import { useAppverseData } from '../hooks/useAppverseData';
import { useTracking } from '../hooks/useTracking';
import { useConfig } from '../contexts/ConfigContext';
import { fetchAppsByRepo } from '../utils/api';
import { backLink } from '../utils/backLink';
import { resolveRepoApps } from '../utils/resolveRepoApps';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingSpinner from '../components/common/LoadingSpinner';
import DetailHeader from '../components/common/DetailHeader';
import RepoIcon from '../components/common/RepoIcon';
import RepoTreeList from '../components/detail/RepoTreeList';

export default function RepoDetail() {
  const { slug } = useParams();
  const { repos, loading, error, refetch, getRepoBySlug } = useAppverseData();
  const [searchParams, setSearchParams] = useSearchParams();
  const { state } = useLocation();
  const back = backLink(state, '/repos');
  const expandedAppSlug = searchParams.get('app');
  const track = useTracking();
  // Page container; used to find app rows inside the shadow root (see the
  // deep-link scroll effect below).
  const pageRef = useRef(null);
  const config = useConfig();

  const repo = !loading ? getRepoBySlug(slug) : null;

  // Canonical Drupal path (not the SPA hash) so shared links get server-side previews.
  const shareUrl = slug
    ? `${window.location.origin}/appverse/repo/${encodeURIComponent(slug)}`
    : undefined;

  // Fetch apps via JSON:API so we have full README content (cache-nested apps
  // lack `readme`, so SHOW README is broken without this). Mirrors SoftwareDetail.
  const [apps, setApps] = useState([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [appsError, setAppsError] = useState(null);

  const loadApps = useCallback((repoId) => {
    if (!repoId) return;
    setAppsLoading(true);
    setAppsError(null);
    fetchAppsByRepo(repoId, config)
      .then(data => setApps(data))
      .catch(err => {
        console.error('Failed to fetch apps for repo:', err);
        setAppsError(err);
      })
      .finally(() => setAppsLoading(false));
  }, [config]);

  useEffect(() => {
    loadApps(repo?.id);
  }, [repo?.id, loadApps]);

  useEffect(() => {
    if (repo) {
      track('repo_view', { repo_title: repo.title, repo_slug: slug, repo_id: repo.id });
    }
  }, [repo, slug, track]);

  // When arriving via a deep link (?app=<slug>), scroll the matching app row
  // into view once the apps have loaded. The row carries id="app-<app.id>".
  useEffect(() => {
    if (appsLoading || !expandedAppSlug || !apps.length) return;
    const match = apps.find(a =>
      (a.slug && a.slug === expandedAppSlug) ||
      a.id === expandedAppSlug ||
      String(a.nid) === expandedAppSlug
    );
    if (!match) return;
    // Defer to the next frame so the expanded row has rendered before scrolling.
    // Look the row up from the page's own root node, not `document`: on the
    // Drupal site the app renders inside a shadow root.
    const id = requestAnimationFrame(() => {
      const root = pageRef.current?.getRootNode();
      root?.getElementById?.(`app-${match.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(id);
  }, [appsLoading, expandedAppSlug, apps]);

  if (error) return <ErrorMessage error={error} onRetry={refetch} />;
  if (loading) return <LoadingSpinner />;
  if (!repo) {
    return (
      <div className="mx-6 mt-6">
        <p className="text-appverse-black font-sans">
          No Monorepo found with slug “{slug}”.{' '}
          <a href="#/repos" className="text-appverse-red hover:underline">Back to Monorepos</a>.
        </p>
      </div>
    );
  }

  // Prefer the freshly-fetched (published-only, README-bearing) apps. Cache
  // apps are used only as an anti-flicker placeholder during the initial
  // load — never after the fetch fails (which would leak unpublished apps
  // with broken READMEs). See resolveRepoApps.
  const { apps: effectiveApps, showError: showAppsError, error: appsFetchError } =
    resolveRepoApps({ apps, appsLoading, appsError, cacheApps: repo.apps });

  if (showAppsError) {
    return <ErrorMessage error={appsFetchError} onRetry={() => loadApps(repo.id)} />;
  }

  const repoWithFullApps = { ...repo, apps: effectiveApps };

  // AppRow uses `isExpanded` keyed on app.id (not slug). RepoDetail
  // stores the expanded *app slug* in the URL for stable deep links;
  // resolve the slug back to an app.id when handing data to AppRow.
  const expandedApp = expandedAppSlug
    ? effectiveApps.find(a => {
        // Apps in the cache don't have a `slug` field today — fall back to
        // matching either a slug field if present or against app id.
        if (a.slug) return a.slug === expandedAppSlug;
        return a.id === expandedAppSlug || String(a.nid) === expandedAppSlug;
      })
    : null;
  const expandedAppId = expandedApp ? expandedApp.id : null;

  const handleToggleApp = (appId) => {
    const newParams = new URLSearchParams(searchParams);
    if (expandedAppId === appId) {
      newParams.delete('app');
    } else {
      // Find the toggled app to store its slug (or id as fallback) in the URL.
      const target = effectiveApps.find(a => a.id === appId);
      const key = target?.slug || target?.id || appId;
      newParams.set('app', key);
    }
    setSearchParams(newParams, { state });
  };

  // Hardcoded for now; can become a ConfigContext key in a follow-up
  // once site operators ask to override per-deployment.
  const usingDocsUrl = 'https://openondemand.connectci.org/appverse-contributor-documentation';

  return (
    <div ref={pageRef} className="mb-4 bg-white">
      <div className="mx-6 mt-6">
        <DetailHeader
          backTo={back.to}
          backLabel={back.label}
          usingButtonLabel="Using Monorepos"
          usingButtonUrl={usingDocsUrl}
          shareUrl={shareUrl}
          onShare={(url) => track('share_link_copy', { repo_slug: slug, share_url: url })}
        />

        <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-8">
          <aside>
            {/* Stacked-tree icon — same motif as RepoTile */}
            <div className="mb-4 flex justify-start">
              <RepoIcon size={72} />
            </div>

            <h1 className="text-3xl font-serif font-bold text-appverse-black mb-4">
              {repo.title}
            </h1>

            {/* WWW + DOCS icon-links */}
            {(repo.wwwUrl || repo.docsUrl) && (
              <div className="flex items-center gap-4 mb-4">
                {repo.wwwUrl && (
                  <a
                    href={repo.wwwUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-sans text-appverse-black hover:text-appverse-red transition-colors"
                  >
                    <Globe className="w-4 h-4" />
                    <span>WWW</span>
                  </a>
                )}
                {repo.docsUrl && (
                  <a
                    href={repo.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-sans text-appverse-black hover:text-appverse-red transition-colors"
                  >
                    <Book className="w-4 h-4" />
                    <span>DOCS</span>
                  </a>
                )}
              </div>
            )}

            {/* Repo-level tag chips */}
            {repo.tags && repo.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {repo.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="px-2.5 py-1 text-xs font-sans text-appverse-black border border-appverse-gray rounded"
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            )}

            {repo.description && (
              <p className="text-base font-sans text-appverse-black mb-4">
                {repo.description}
              </p>
            )}

            {/* CONFIGURATION — shared paths */}
            {repo.sharedPaths && repo.sharedPaths.length > 0 && (
              <div className="mt-6">
                <h3 className="inline-block bg-appverse-black text-white font-sans font-bold text-sm uppercase tracking-wide px-3 py-1 mb-2">
                  Configuration
                </h3>
                <ul className="list-none p-0 m-0 text-sm font-sans text-appverse-black">
                  {repo.sharedPaths.map((path, i) => (
                    <li key={i} className="font-mono text-xs mb-1">
                      {path}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {/* Maintainer/organization intentionally omitted — shown on Main Repo card */}
          </aside>

          <main>
            <RepoTreeList
              repo={repoWithFullApps}
              expandedAppId={expandedAppId}
              onToggleApp={handleToggleApp}
            />
          </main>
        </div>
      </div>
    </div>
  );
}
