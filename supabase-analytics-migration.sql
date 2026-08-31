-- =====================================================
-- AFORA — Website Analytics (Page Views) Migration
-- Run this entire file in your Supabase SQL Editor
-- =====================================================

-- 1. PAGE VIEWS TABLE
CREATE TABLE public.page_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  path TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  referrer TEXT,
  device_type TEXT DEFAULT 'desktop' CHECK (device_type IN ('mobile', 'tablet', 'desktop')),
  created_at TIMESTAMPTZ DEFAULT now(),
  -- One row per page per session — reopening the same page in the same
  -- session (e.g. a refresh, or a duplicate request) never creates a
  -- second view. A genuinely new visit (new/expired session) always does.
  UNIQUE (session_id, path)
);

CREATE INDEX idx_page_views_created_at ON public.page_views (created_at DESC);
CREATE INDEX idx_page_views_path ON public.page_views (path);
CREATE INDEX idx_page_views_session_id ON public.page_views (session_id);
CREATE INDEX idx_page_views_visitor_id ON public.page_views (visitor_id);

ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;

-- Only admins can read analytics data. There is deliberately no public
-- INSERT policy — writes only happen server-side via the service-role
-- client in /api/track-view, which lets us validate/sanitize input.
CREATE POLICY "Admin can view page views" ON public.page_views FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
);

-- =====================================================
-- 2. AGGREGATION FUNCTIONS
-- Kept as SQL functions (SECURITY INVOKER by default) so the admin RLS
-- policy above still applies — they just let Postgres do the grouping
-- instead of shipping every row to the browser.
-- =====================================================

CREATE OR REPLACE FUNCTION public.analytics_summary(p_start TIMESTAMPTZ, p_end TIMESTAMPTZ)
RETURNS TABLE (total_views BIGINT, unique_visitors BIGINT, unique_sessions BIGINT)
LANGUAGE sql STABLE AS $$
  SELECT
    COUNT(*)::BIGINT AS total_views,
    COUNT(DISTINCT visitor_id)::BIGINT AS unique_visitors,
    COUNT(DISTINCT session_id)::BIGINT AS unique_sessions
  FROM public.page_views
  WHERE created_at >= p_start AND created_at < p_end;
$$;

CREATE OR REPLACE FUNCTION public.analytics_views_by_day(p_start TIMESTAMPTZ, p_end TIMESTAMPTZ)
RETURNS TABLE (day DATE, views BIGINT)
LANGUAGE sql STABLE AS $$
  SELECT date_trunc('day', created_at)::date AS day, COUNT(*)::BIGINT AS views
  FROM public.page_views
  WHERE created_at >= p_start AND created_at < p_end
  GROUP BY 1
  ORDER BY 1;
$$;

CREATE OR REPLACE FUNCTION public.analytics_views_by_page(p_start TIMESTAMPTZ, p_end TIMESTAMPTZ, p_limit INT DEFAULT 20)
RETURNS TABLE (path TEXT, views BIGINT)
LANGUAGE sql STABLE AS $$
  SELECT page_views.path, COUNT(*)::BIGINT AS views
  FROM public.page_views
  WHERE created_at >= p_start AND created_at < p_end
  GROUP BY page_views.path
  ORDER BY views DESC
  LIMIT p_limit;
$$;

CREATE OR REPLACE FUNCTION public.analytics_views_by_device(p_start TIMESTAMPTZ, p_end TIMESTAMPTZ)
RETURNS TABLE (device_type TEXT, views BIGINT)
LANGUAGE sql STABLE AS $$
  SELECT page_views.device_type, COUNT(*)::BIGINT AS views
  FROM public.page_views
  WHERE created_at >= p_start AND created_at < p_end
  GROUP BY page_views.device_type
  ORDER BY views DESC;
$$;

GRANT EXECUTE ON FUNCTION public.analytics_summary(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.analytics_views_by_day(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.analytics_views_by_page(TIMESTAMPTZ, TIMESTAMPTZ, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.analytics_views_by_device(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
