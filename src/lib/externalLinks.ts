import { isTauriDesktop } from './platform';

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/**
 * Open a link outside the application shell.
 *
 * Web builds keep their normal browser behaviour. Tauri builds hand the URL to
 * the operating system's default browser through the scoped opener plugin, so
 * remote pages can never navigate or take over the application webview.
 */
export async function openExternalUrl(rawUrl: string): Promise<boolean> {
  let url: URL;
  try {
    url = new URL(rawUrl, window.location.href);
  } catch {
    return false;
  }

  if (!ALLOWED_EXTERNAL_PROTOCOLS.has(url.protocol)) return false;

  if (isTauriDesktop) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url.toString());
    return true;
  }

  window.open(url.toString(), '_blank', 'noopener,noreferrer');
  return true;
}

/**
 * In the desktop shell, intercept external anchors instead of letting the
 * webview navigate away from the application. Returns a disposer for tests.
 */
export function installExternalLinkHandler(): () => void {
  if (!isTauriDesktop || typeof document === 'undefined') return () => {};

  const handleClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;

    const target = event.target;
    if (!(target instanceof Element)) return;

    const anchor = target.closest('a[href]');
    if (!(anchor instanceof HTMLAnchorElement)) return;

    let url: URL;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch {
      return;
    }

    const external = url.origin !== window.location.origin;
    const opensNewWindow = anchor.target === '_blank';

    if (!external && !opensNewWindow) return;
    if (!ALLOWED_EXTERNAL_PROTOCOLS.has(url.protocol)) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    void openExternalUrl(url.toString()).catch((error) => {
      console.error('Unable to open external link:', error);
    });
  };

  document.addEventListener('click', handleClick);
  return () => document.removeEventListener('click', handleClick);
}
