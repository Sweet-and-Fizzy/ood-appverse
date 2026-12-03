import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import DetailHeader from './DetailHeader';

// Node test environment (no DOM), so the component is invoked as a plain
// function and the Share button's onClick is pulled out of the element tree.
function findShareOnClick(element) {
  if (!element || typeof element !== 'object') return null;
  if (element.type === 'button' && element.props?.onClick) return element.props.onClick;
  const children = element.props?.children;
  for (const child of Array.isArray(children) ? children : [children]) {
    const found = findShareOnClick(child);
    if (found) return found;
  }
  return null;
}

const baseProps = { backTo: '/repos', backLabel: 'Back' };

describe('DetailHeader Share action', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { location: { href: 'https://host/appverse#/repo/foo' } });
    vi.stubGlobal('navigator', { share: vi.fn(() => Promise.resolve()) });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shares shareUrl instead of window.location.href when provided', () => {
    const onClick = findShareOnClick(
      DetailHeader({ ...baseProps, shareTitle: 'Foo', shareUrl: 'https://host/appverse/repo/foo' })
    );
    onClick();
    expect(navigator.share).toHaveBeenCalledWith({
      title: 'Foo',
      url: 'https://host/appverse/repo/foo',
    });
  });

  it('falls back to window.location.href when shareUrl is not provided', () => {
    const onClick = findShareOnClick(DetailHeader({ ...baseProps, shareTitle: 'Foo' }));
    onClick();
    expect(navigator.share).toHaveBeenCalledWith({
      title: 'Foo',
      url: 'https://host/appverse#/repo/foo',
    });
  });
});
