// Lightweight client-side popup & redirect guard.
// Blocks unexpected scripted window.open popups while keeping deliberate anchor clicks
// (like "Open on YouTube" links with rel="noopener noreferrer") working normally.

const ALLOWED_EXTERNAL_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

let guardInstalled = false;
let originalWindowOpen: typeof window.open | null = null;
let blockedPopupCount = 0;

export function isAllowedExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (parsed.origin === window.location.origin) return true;
    return ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function installPopupGuard(onBlocked?: (count: number) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  if (guardInstalled) return () => {};

  originalWindowOpen = window.open.bind(window);
  guardInstalled = true;

  window.open = ((url?: string | URL, target?: string, features?: string): Window | null => {
    const href = typeof url === 'string' ? url : url?.toString() ?? '';
    if (!href || !isAllowedExternalUrl(href)) {
      blockedPopupCount += 1;
      onBlocked?.(blockedPopupCount);
      return null;
    }
    return originalWindowOpen ? originalWindowOpen(href, target, features) : null;
  }) as typeof window.open;

  return () => {
    if (originalWindowOpen) {
      window.open = originalWindowOpen;
      originalWindowOpen = null;
    }
    guardInstalled = false;
  };
}

export function getBlockedPopupCount(): number {
  return blockedPopupCount;
}

export function buildPrivacyEmbedUrl(videoId: string): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    iv_load_policy: '3',
    playsinline: '1',
    enablejsapi: '1',
  });
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}
