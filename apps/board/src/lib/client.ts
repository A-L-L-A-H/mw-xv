import { MoonWitnessClient } from '@moonwitness/client';
import { CookieTokenStorage } from './cookie-token-storage';

interface ApiContext {
  baseUrl: string;
  sameOrigin: boolean;
}

function resolveDockUrl(): string | undefined {
  if (typeof process === 'undefined') return undefined;
  const dockUrl = process.env?.MW_DOCK_URL;
  if (dockUrl && dockUrl.trim().length > 0) return dockUrl.trim();
  const publicDockUrl = process.env?.NEXT_PUBLIC_MW_DOCK_URL;
  if (publicDockUrl && publicDockUrl.trim().length > 0) return publicDockUrl.trim();
  return undefined;
}

function resolveApiContext(): ApiContext {
  if (typeof window !== 'undefined') {
    const desktopApiUrl = (window as Window & { __MW_DESKTOP_API_URL__?: string })
      .__MW_DESKTOP_API_URL__;
    if (desktopApiUrl && desktopApiUrl.trim().length > 0) {
      return { baseUrl: desktopApiUrl.trim(), sameOrigin: false };
    }
  }
  const dockUrl = resolveDockUrl();
  if (dockUrl) {
    return { baseUrl: dockUrl, sameOrigin: false };
  }
  const envApiUrl = typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_API_URL : undefined;
  return {
    baseUrl:
      envApiUrl ?? (typeof window === 'undefined' ? 'http://localhost' : window.location.origin),
    sameOrigin: envApiUrl === undefined,
  };
}

const apiContext = resolveApiContext();

/**
 * Single SDK instance. Browser sessions live in an HttpOnly cookie via the
 * same-origin BFF; the desktop sidecar keeps its own explicit storage key.
 */
export const client = new MoonWitnessClient({
  baseUrl: apiContext.baseUrl,
  ...(apiContext.sameOrigin
    ? { storage: new CookieTokenStorage() }
    : { storageKey: 'mw-board-session' }),
});
