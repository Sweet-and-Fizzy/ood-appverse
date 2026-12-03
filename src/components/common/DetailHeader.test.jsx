import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { copyShareLink } from './DetailHeader';

// Node test environment (no DOM), so the copy helper behind the Share button
// is tested directly.
describe('DetailHeader copyShareLink', () => {
  let writeText;

  beforeEach(() => {
    writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('window', { location: { href: 'https://host/appverse#/repo/foo' } });
    vi.stubGlobal('navigator', { clipboard: { writeText } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('copies shareUrl instead of window.location.href when provided', async () => {
    await expect(copyShareLink('https://host/appverse/repo/foo')).resolves.toBe('https://host/appverse/repo/foo');
    expect(writeText).toHaveBeenCalledWith('https://host/appverse/repo/foo');
  });

  it('falls back to window.location.href when shareUrl is not provided', async () => {
    await expect(copyShareLink(undefined)).resolves.toBe('https://host/appverse#/repo/foo');
    expect(writeText).toHaveBeenCalledWith('https://host/appverse#/repo/foo');
  });

  it('rejects when the clipboard API is unavailable, so "Copied!" is not shown', async () => {
    vi.stubGlobal('navigator', {});
    await expect(copyShareLink('https://host/appverse/repo/foo')).rejects.toThrow();
  });

  it('rejects when the clipboard write fails', async () => {
    writeText.mockImplementation(() => Promise.reject(new Error('denied')));
    await expect(copyShareLink('https://host/appverse/repo/foo')).rejects.toThrow('denied');
  });
});
