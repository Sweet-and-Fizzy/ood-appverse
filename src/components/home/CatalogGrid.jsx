/**
 * CatalogGrid Component
 * One tab's cards, with placeholders while loading and a message when empty.
 *
 * Props:
 * @param {Array} items - Software or repos, each with optional `matchReasons`
 * @param {'software'|'repo'} kind - Which card to use
 * @param {boolean} loading
 * @param {string} searchQuery - Current search text, used to highlight matches
 * @param {string} noun - What the tab lists, for the empty message
 * @param {boolean} narrowed - Whether a search or filter is on
 */
import { Search } from 'react-bootstrap-icons';
import RepoTile from './RepoTile';
import SkeletonTile from './SkeletonTile';
import SoftwareTile from './SoftwareTile';

const GRID = { gridTemplateColumns: 'repeat(auto-fill, minmax(min(199px, 100%), 1fr))' };

export default function CatalogGrid({ items, kind, loading, searchQuery = '', noun, narrowed }) {
  if (!loading && items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="w-20 h-20 rounded-full bg-appverse-gray flex items-center justify-center mb-4">
          <Search className="w-10 h-10 text-gray-600" aria-hidden="true" />
        </div>
        <h3 className="text-xl font-serif font-bold text-appverse-black mb-2">No {noun} found</h3>
        <p className="text-gray-600 font-sans text-center max-w-md">
          {narrowed ? 'Try another search, or clear the filters.' : 'There are none in the catalog yet.'}
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-5" style={GRID}>
      {loading
        ? Array.from({ length: 10 }).map((_, i) => <SkeletonTile key={i} />)
        : items.map((item) => (kind === 'repo'
          ? <RepoTile key={item.id} repo={item} searchQuery={searchQuery} />
          : <SoftwareTile key={item.id} software={item} searchQuery={searchQuery} />))}
    </div>
  );
}
