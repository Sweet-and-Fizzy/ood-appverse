/**
 * SkeletonTile Component
 * Animated placeholder shaped like a CatalogCard, for the loading state
 */
export default function SkeletonTile() {
  return (
    <div className="flex flex-col items-center gap-3 border border-gray-200 rounded-xl px-5 py-6 bg-white min-h-[180px] motion-safe:animate-pulse">
      <div className="w-14 h-14 rounded-lg bg-gray-200" />
      <div className="w-3/4 h-5 bg-gray-200 rounded" />
      <div className="w-12 h-4 bg-gray-200 rounded" />
    </div>
  );
}
