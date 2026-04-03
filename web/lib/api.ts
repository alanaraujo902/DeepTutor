// API configuration and utility functions

declare global {
  interface Window {
    /** Set by PublicApiBaseScript from server env at runtime (see app/layout.tsx). */
    __DEEPTUTOR_PUBLIC_API_BASE__?: string;
  }
}

function normalizeBase(url: string): string {
  const t = url.trim();
  if (!t) return "";
  return t.endsWith("/") ? t.slice(0, -1) : t;
}

/**
 * Browser-reachable HTTP origin for the FastAPI app (used for WebSockets; may differ
 * from getApiBaseUrl when HTTP goes through Next.js rewrites).
 */
function getBrowserBackendHttpOrigin(): string | undefined {
  if (typeof window !== "undefined") {
    const w = window.__DEEPTUTOR_PUBLIC_API_BASE__?.trim();
    if (w) return normalizeBase(w);
  }
  const env = process.env.NEXT_PUBLIC_API_BASE?.trim();
  return env ? normalizeBase(env) : undefined;
}

/**
 * Base URL for HTTP fetch from the browser.
 * Uses same-origin + next.config rewrites to FastAPI when the configured API URL is
 * the frontend origin or unset (Docker all-in-one). Otherwise uses the absolute URL
 * (e.g. remote LAN or separate API host).
 */
export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const explicit = getBrowserBackendHttpOrigin();
    if (explicit) {
      try {
        const u = new URL(explicit, window.location.origin);
        if (u.origin === window.location.origin) {
          return "";
        }
        return explicit;
      } catch {
        return explicit;
      }
    }
    return "";
  }

  // SSR: talk to FastAPI inside the same container / local machine
  const port = process.env.BACKEND_PORT || "8001";
  return `http://127.0.0.1:${port}`;
}

/**
 * Construct a full API URL from a path
 * @param path - API path (e.g., '/api/v1/knowledge/list')
 * @returns Full URL (e.g., 'http://localhost:8005/api/v1/knowledge/list')
 */
export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = getApiBaseUrl();

  return `${base}${normalizedPath}`;
}

/**
 * Construct a WebSocket URL from a path
 * @param path - WebSocket path (e.g., '/api/v1/solve')
 */
export function wsUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (typeof window !== "undefined") {
    const httpOrigin = getBrowserBackendHttpOrigin();
    if (httpOrigin) {
      const wsBase = httpOrigin
        .replace(/^http:/, "ws:")
        .replace(/^https:/, "wss:");
      return `${wsBase.replace(/\/$/, "")}${normalizedPath}`;
    }
    const p = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${p}//${window.location.host}${normalizedPath}`;
  }

  const port = process.env.BACKEND_PORT || "8001";
  return `ws://127.0.0.1:${port}${normalizedPath}`;
}
