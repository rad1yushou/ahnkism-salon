/** Match the browser's Origin to the requested host; never trust forwarded headers. */
export function isSameOriginRequest(request: Request): boolean {
  const value = request.headers.get('origin');
  if (!value || value === 'null') return false;
  try {
    const origin = new URL(value);
    const target = new URL(request.url);
    if (!['https:', 'http:'].includes(origin.protocol) || origin.origin !== value) return false;
    // Next's development server normalizes request.url to localhost even when
    // the browser uses 127.0.0.1. Host remains the browser's requested authority.
    const host = request.headers.get('host');
    return host ? origin.protocol === target.protocol && origin.host === host.toLowerCase()
      : origin.origin === target.origin;
  } catch { return false; }
}
