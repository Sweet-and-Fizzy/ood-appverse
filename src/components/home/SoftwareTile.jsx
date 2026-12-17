/**
 * SoftwareTile Component
 * The card for one software item and its apps
 *
 * Props:
 * @param {Object} software - Software object from API. During a search it may
 *   carry `matchReasons` (from utils/matchedApps getMatchReasons, D8-3117). On
 *   the Classroom tab it carries `listedApps`, the apps to name on the card.
 * @param {string} searchQuery - Current search text, used to highlight matches
 */
import { Link } from 'react-router-dom';
import { useCameFrom } from '../../utils/backLink';
import { slugify } from '../../utils/slugify';
import CatalogCard from './CatalogCard';
import MatchReasons from './MatchReasons';
import { useTracking } from '../../hooks/useTracking';

export default function SoftwareTile({ software, searchQuery = '' }) {
  const track = useTracking();
  const cameFrom = useCameFrom();
  const title = software.title || 'Untitled Software';
  const { logoUrl, matchReasons } = software;
  const appCount = software.appCount || 0;
  const slug = slugify(title);
  // The match reasons name the apps already.
  const listedApps = matchReasons?.apps?.length ? [] : (software.listedApps || []);

  return (
    <CatalogCard
      data-testid="software-tile"
      to={`/${slug}`}
      title={title}
      appCount={appCount}
      onClick={() => track('software_click', {
        software_title: title,
        software_slug: slug,
        app_count: appCount,
        search_query: searchQuery || undefined
      })}
      picture={logoUrl ? (
        <img
          src={logoUrl}
          alt={`${title} logo`}
          className="max-h-[60px] max-w-full object-contain"
          loading="lazy"
          onError={() => console.error(`Failed to load logo for ${title}:`, logoUrl)}
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid place-items-center w-14 h-14 rounded-lg bg-[#E5E7EB] text-2xl font-bold text-[#4D5562]"
        >{title.charAt(0).toUpperCase()}</span>
      )}
    >
      {listedApps.length > 0 && (
        <ul className="w-full border-t border-appverse-gray pt-3 text-center">
          {listedApps.map((app) => (
            <li key={app.id}>
              <Link
                to={`/${slug}?app=${encodeURIComponent(app.id)}`}
                state={cameFrom}
                onClick={() => track('software_click', {
                  software_title: title,
                  software_slug: slug,
                  app_count: appCount,
                  app_title: app.title,
                  search_query: searchQuery || undefined
                })}
                className="relative z-10 text-sm text-appverse-black underline break-words hover:text-appverse-red"
              >{app.title || 'Untitled App'}</Link>
            </li>
          ))}
        </ul>
      )}
      <MatchReasons
        reasons={matchReasons}
        searchQuery={searchQuery}
        appLinkBase={`/${slug}`}
        trackContext={{ software_title: title }}
        track={track}
      />
    </CatalogCard>
  );
}
