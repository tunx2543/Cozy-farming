const DEFAULT_SERVER_URL = 'https://cozy-farming-l65c.onrender.com';

export const isNativeShell =
  typeof window !== 'undefined' &&
  window.location.protocol === 'https:' &&
  window.location.hostname === 'localhost';

export const gameServerOrigin = (
  import.meta.env.VITE_SERVER_URL || DEFAULT_SERVER_URL
).replace(/\/+$/, '');

export function getGameWebSocketUrl(): string {
  if (!isNativeShell) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }

  const url = new URL('/ws', gameServerOrigin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return url.toString();
}

/**
 * In the installed Android app, the game UI is served from Capacitor's local
 * origin while gameplay APIs and WebSockets remain on the existing Render
 * server. Keep ordinary local asset URLs untouched.
 */
export function resolveGameApiUrl(input: string): string {
  if (!isNativeShell) return input;

  try {
    const url = new URL(input, window.location.href);
    if (
      url.origin === window.location.origin &&
      (url.pathname === '/api' || url.pathname.startsWith('/api/'))
    ) {
      return new URL(`${url.pathname}${url.search}${url.hash}`, gameServerOrigin).toString();
    }
  } catch {
    // Leave malformed or non-URL inputs unchanged; the original request will
    // report the useful network error.
  }

  return input;
}

/** Route same-origin API fetch/XHR requests from the native shell to Render. */
export function installNativeApiBridge(): void {
  if (!isNativeShell) return;

  const originalFetch = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' || input instanceof URL) {
      return originalFetch(resolveGameApiUrl(input.toString()), init);
    }
    if (input instanceof Request) {
      const url = resolveGameApiUrl(input.url);
      if (url !== input.url) return originalFetch(new Request(url, input), init);
    }
    return originalFetch(input, init);
  }) as typeof window.fetch;

  const originalXhrOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (
    method: string,
    url: string | URL,
    async = true,
    username?: string | null,
    password?: string | null
  ) {
    return originalXhrOpen.call(
      this,
      method,
      resolveGameApiUrl(String(url)),
      async,
      username,
      password
    );
  } as typeof XMLHttpRequest.prototype.open;
}
