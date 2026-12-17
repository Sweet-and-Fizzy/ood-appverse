/**
 * CatalogCard Component
 * The card every catalog tab uses: a picture, a name, an app count, and during
 * a search why it matched (D8-3198).
 *
 * The title link is the card's main link; its ::after overlay stretches over
 * the whole card. Links that must stay clickable on their own sit above the
 * overlay with `relative z-10`. Links can't be nested, so the card itself is
 * not wrapped in a <Link>.
 *
 * Props:
 * @param {string} to - Where the card goes
 * @param {string} title
 * @param {number} appCount
 * @param {React.ReactNode} picture - Logo or icon, at most 60px high
 * @param {Function} [onClick] - Called when the main link is followed
 * @param {React.ReactNode} [children] - Shown under the count
 */
import { Link } from 'react-router-dom';
import { useCameFrom } from '../../utils/backLink';

const CARD_CLASS = 'border border-[#1a1a1a] rounded-xl bg-white px-5 py-6 min-h-[180px]';

export default function CatalogCard({ to, title, appCount, picture, onClick, children, ...rest }) {
  const cameFrom = useCameFrom();
  return (
    <div
      {...rest}
      className={`${CARD_CLASS} relative flex flex-col items-center gap-3 transition duration-200 hover:shadow-[0_6px_18px_rgba(16,24,40,.08)] focus-within:shadow-[0_6px_18px_rgba(16,24,40,.08)] motion-safe:hover:-translate-y-0.5 motion-safe:focus-within:-translate-y-0.5`}
    >
      <div className="h-[60px] w-full flex items-center justify-center">{picture}</div>
      <h3 className="text-lg leading-snug font-sans font-bold text-center text-appverse-black line-clamp-2">
        <Link to={to} state={cameFrom} className="no-underline after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-appverse-blue" onClick={onClick}>
          {title}
        </Link>
      </h3>
      <p className="text-sm font-sans text-gray-600">{`${appCount} ${appCount === 1 ? 'app' : 'apps'}`}</p>
      {children}
    </div>
  );
}
