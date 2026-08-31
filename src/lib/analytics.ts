// Client-side visitor/session identity + page view tracking.
//
// Two ids are used, both persisted in localStorage (not cookies, so no
// consent banner is needed and it works fully client-side):
//  - visitor_id: created once, kept forever, identifies "this browser".
//  - session_id: kept alive on a sliding 30 minute inactivity window, like
//    the industry-standard GA4 session definition. Revisiting the same
//    page while the session is still alive never creates a duplicate row
//    (enforced by a DB unique constraint), so quick reloads/re-opens don't
//    inflate view counts. Once the session expires, the next page load is
//    correctly counted as a new visit.
const VISITOR_KEY = 'afora_vid';
const SESSION_KEY = 'afora_sid';
const SESSION_EXPIRY_KEY = 'afora_sid_exp';
const SESSION_DURATION_MS = 30 * 60 * 1000; // 30 minutes

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getOrCreateVisitorId(): string {
  let id = localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = createId();
    localStorage.setItem(VISITOR_KEY, id);
  }
  return id;
}

function getOrCreateSessionId(): string {
  const now = Date.now();
  const expiresAt = Number(localStorage.getItem(SESSION_EXPIRY_KEY) || 0);
  let id = localStorage.getItem(SESSION_KEY);

  if (!id || now > expiresAt) {
    id = createId();
    localStorage.setItem(SESSION_KEY, id);
  }
  // Sliding window — every touch extends the session.
  localStorage.setItem(SESSION_EXPIRY_KEY, String(now + SESSION_DURATION_MS));
  return id;
}

// Paths we never want counted as a "website view".
function isTrackablePath(path: string): boolean {
  if (!path.startsWith('/')) return false;
  if (path.startsWith('/admin')) return false;
  if (path.startsWith('/api')) return false;
  return true;
}

export function trackPageView(path: string): void {
  if (typeof window === 'undefined') return;
  if (!isTrackablePath(path)) return;

  try {
    const visitorId = getOrCreateVisitorId();
    const sessionId = getOrCreateSessionId();

    const payload = JSON.stringify({
      path,
      visitorId,
      sessionId,
      referrer: document.referrer || null,
    });

    // Fire-and-forget: analytics must never block or break the UI.
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/track-view', blob);
    } else {
      fetch('/api/track-view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Never let analytics errors affect the site.
  }
}
