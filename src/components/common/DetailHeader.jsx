import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Link45deg, Check2 } from 'react-bootstrap-icons';

/**
 * Copy a share link to the clipboard.
 *
 * Mirrors SoftwareDetail's Share button: copy, then show "Copied!". The
 * native share sheet (navigator.share) is not used: on desktop browsers it
 * often shows nothing, which left the button looking dead.
 *
 * @param {string|undefined} shareUrl - the canonical URL to share
 * @returns {Promise<string>} resolves with the copied URL
 */
export function copyShareLink(shareUrl) {
  const url = shareUrl || window.location.href;
  if (!navigator.clipboard?.writeText) {
    return Promise.reject(new Error('Clipboard API unavailable'));
  }
  return navigator.clipboard.writeText(url).then(() => url);
}

export default function DetailHeader({ backTo, backLabel, usingButtonLabel, usingButtonUrl, shareUrl, onShare }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleShare = useCallback(() => {
    copyShareLink(shareUrl)
      .then((url) => {
        setCopied(true);
        onShare?.(url);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  }, [shareUrl, onShare]);

  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <Link to={backTo} className="inline-flex items-center text-appverse-red font-sans font-medium hover:underline">
        <ChevronLeft className="w-4 h-4" />
        {backLabel}
      </Link>
      <div className="flex items-center gap-3">
        <button
          onClick={handleShare}
          className="inline-flex items-center gap-2 px-4 py-2 border border-appverse-red text-appverse-red font-sans font-medium rounded-appverse hover:bg-appverse-red hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <Check2 className="w-4 h-4" />
              Copied!
            </>
          ) : (
            <>
              <Link45deg className="w-4 h-4" />
              Share
            </>
          )}
        </button>
        {usingButtonLabel && usingButtonUrl && (
          <a
            href={usingButtonUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-appverse-red text-white font-sans font-medium rounded-appverse hover:bg-red-700 transition-colors"
          >
            {usingButtonLabel}
          </a>
        )}
      </div>
    </div>
  );
}
