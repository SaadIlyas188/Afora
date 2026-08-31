import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

// Very small, dependency-free bot filter — good enough to keep obvious
// crawlers out of view counts without any external service.
const BOT_UA_PATTERN = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|pingdom|uptimerobot|headlesschrome/i;

const PATH_PATTERN = /^\/[a-zA-Z0-9\-_/]*$/;
const MAX_PATH_LENGTH = 300;
const MAX_ID_LENGTH = 120;

function getDeviceType(userAgent: string): 'mobile' | 'tablet' | 'desktop' {
  if (/ipad|tablet|playbook|silk/i.test(userAgent)) return 'tablet';
  if (/mobile|iphone|ipod|android.*mobile|windows phone/i.test(userAgent)) return 'mobile';
  return 'desktop';
}

export async function POST(request: Request) {
  try {
    const userAgent = request.headers.get('user-agent') || '';
    if (BOT_UA_PATTERN.test(userAgent)) {
      return NextResponse.json({ ok: true, skipped: 'bot' });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
    }

    const { path, visitorId, sessionId, referrer } = body as {
      path?: unknown;
      visitorId?: unknown;
      sessionId?: unknown;
      referrer?: unknown;
    };

    if (
      typeof path !== 'string' ||
      typeof visitorId !== 'string' ||
      typeof sessionId !== 'string' ||
      path.length === 0 ||
      path.length > MAX_PATH_LENGTH ||
      visitorId.length === 0 ||
      visitorId.length > MAX_ID_LENGTH ||
      sessionId.length === 0 ||
      sessionId.length > MAX_ID_LENGTH ||
      !PATH_PATTERN.test(path)
    ) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Defense in depth — admin/api navigation should never be counted,
    // even if a client somehow sent it.
    if (path.startsWith('/admin') || path.startsWith('/api')) {
      return NextResponse.json({ ok: true, skipped: 'excluded-path' });
    }

    const safeReferrer = typeof referrer === 'string' ? referrer.slice(0, 500) : null;

    const supabase = await createAdminClient();
    const { error } = await supabase
      .from('page_views')
      .upsert(
        {
          path,
          visitor_id: visitorId,
          session_id: sessionId,
          referrer: safeReferrer,
          device_type: getDeviceType(userAgent),
        },
        { onConflict: 'session_id,path', ignoreDuplicates: true }
      );

    if (error) {
      console.error('Track view insert error:', error);
      return NextResponse.json({ error: 'Failed to record view' }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Track view error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
