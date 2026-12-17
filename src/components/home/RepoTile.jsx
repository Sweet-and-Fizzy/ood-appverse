/**
 * RepoTile Component
 * The card for one monorepo
 *
 * Props:
 * @param {Object} repo - Repo object from cache contract
 *   - id: string
 *   - title: string
 *   - slug: string (derived from pathauto pattern /repo/[node:title])
 *   - apps: Array (list of app references; used for count)
 *   - matchReasons: optional, set during a search (utils/matchedApps getMatchReasons)
 * @param {string} searchQuery - Current search text, used to highlight matches
 */
import { useTracking } from '../../hooks/useTracking';
import RepoIcon from '../common/RepoIcon';
import CatalogCard from './CatalogCard';
import MatchReasons from './MatchReasons';
import { repoSlug } from '../../utils/slugify';

export default function RepoTile({ repo, searchQuery = '' }) {
  const track = useTracking();
  const slug = repoSlug(repo);
  return (
    <CatalogCard
      data-testid="repo-tile"
      to={`/repo/${slug}`}
      title={repo.title}
      appCount={(repo.apps || []).length}
      picture={<RepoIcon size={56} />}
      onClick={() => track('repo_click', {
        repo_title: repo.title,
        repo_slug: repo.slug,
        repo_id: repo.id,
        search_query: searchQuery || undefined,
      })}
    >
      <MatchReasons
        reasons={repo.matchReasons}
        searchQuery={searchQuery}
        appLinkBase={`/repo/${slug}`}
        trackContext={{ repo_title: repo.title }}
        track={track}
      />
    </CatalogCard>
  );
}
