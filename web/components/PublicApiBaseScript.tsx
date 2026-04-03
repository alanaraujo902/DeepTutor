/**
 * Injects the API base URL before client bundles run. NEXT_PUBLIC_* is normally
 * inlined at `next build`, which breaks Docker when the browser must use a
 * different host port than BACKEND_PORT. The server reads .env at `next start`.
 */
export default function PublicApiBaseScript() {
  const base = process.env.NEXT_PUBLIC_API_BASE ?? "";
  if (!base.trim()) {
    return null;
  }
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `window.__DEEPTUTOR_PUBLIC_API_BASE__=${JSON.stringify(base.trim())};`,
      }}
    />
  );
}
