/**
 * FlagButton Component
 * Toggle button for flagging/unflagging apps
 *
 * Props:
 * @param {string} appId - App UUID (used for tracking flag state)
 * @param {number} nid - Drupal node ID (used by the flag endpoint)
 * @param {boolean} compact - If true, show only the icon (no text)
 * @param {string} className - Additional CSS classes
 */
import { Plus, FlagFill } from 'react-bootstrap-icons';
import { useFlag } from '../../contexts/FlagContext';
import { useTracking } from '../../hooks/useTracking';

export default function FlagButton({ appId, nid, compact = false, className = '', trackContext = {} }) {
  const { authenticated, loading, isFlagged, isPending, toggleFlag, siteBaseUrl } = useFlag();
  const track = useTracking();

  const flagged = authenticated ? isFlagged(appId) : false;
  const pending = authenticated ? isPending(appId) : false;

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!authenticated) {
      // Redirect anonymous users to Drupal login with redirect back to current page
      // The hash fragment should survive the redirect since Drupal ignores it
      const currentPath = window.location.pathname + window.location.hash;
      const loginUrl = `${siteBaseUrl}/user/login?redirect=${encodeURIComponent(currentPath)}`;
      window.location.href = loginUrl;
      return;
    }

    track('flag_app', { ...trackContext, app_id: appId, action: flagged ? 'unflag' : 'flag' });
    toggleFlag(appId, nid);
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading || pending}
      className={`inline-flex items-center gap-2 text-appverse-black hover:text-gray-600
        transition-colors font-sans font-semibold text-sm whitespace-nowrap
        focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      aria-label={!authenticated ? 'Login to say you use this app' : flagged ? 'Remove from my apps' : 'We use this App'}
      title={!authenticated ? 'Login to say you use this app' : flagged ? 'Remove from my apps' : 'We use this App'}
    >
      <span className={`grid place-items-center w-5 h-5 rounded transition-colors ${
        flagged ? 'bg-appverse-green' : 'bg-appverse-red'
      }`}>
        {pending ? (
          // Loading spinner
          <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : flagged ? (
          <FlagFill className="w-3 h-3 text-white" />
        ) : (
          <Plus className="w-3.5 h-3.5 text-white" style={{ stroke: 'white', strokeWidth: 1 }} />
        )}
      </span>
      {!compact && (flagged ? 'FLAGGED' : 'FLAG APP')}
    </button>
  );
}
