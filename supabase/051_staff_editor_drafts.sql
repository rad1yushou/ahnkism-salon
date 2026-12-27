-- Private staff-page preparation only. Apply after 047/048 and before deploying the editor.
-- Existing public staff, media, prices and blog content are not modified.
BEGIN;
CREATE TABLE IF NOT EXISTS public.staff_editor_drafts (
  staff_id uuid PRIMARY KEY REFERENCES public.staff(id) ON DELETE RESTRICT,
  content jsonb NOT NULL CHECK (jsonb_typeof(content) = 'object' AND octet_length(content::text) <= 200000),
  revision integer NOT NULL CHECK (revision > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.staff_editor_drafts IS '非公開の専門ページ資料・施術実例。公開・予約投稿には使用しない。';

CREATE OR REPLACE FUNCTION public.touch_staff_editor_draft() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF NEW.staff_id IS DISTINCT FROM OLD.staff_id THEN
    RAISE EXCEPTION 'Cannot reassign staff history' USING ERRCODE = '23514';
  END IF;
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS touch_staff_editor_draft ON public.staff_editor_drafts;
CREATE TRIGGER touch_staff_editor_draft BEFORE UPDATE ON public.staff_editor_drafts
  FOR EACH ROW EXECUTE FUNCTION public.touch_staff_editor_draft();

ALTER TABLE public.staff_editor_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.staff_editor_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.staff_editor_drafts TO authenticated;
GRANT ALL ON public.staff_editor_drafts TO service_role;

DROP POLICY IF EXISTS staff_editor_read ON public.staff_editor_drafts;
CREATE POLICY staff_editor_read ON public.staff_editor_drafts FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.admin_user_profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.is_active AND
    (p.is_admin OR EXISTS (SELECT 1 FROM public.admin_permissions a WHERE a.user_id = p.user_id AND a.nav_key = 'staff' AND a.can_view)))
);
DROP POLICY IF EXISTS staff_editor_insert ON public.staff_editor_drafts;
CREATE POLICY staff_editor_insert ON public.staff_editor_drafts FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_user_profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.is_active AND
    (p.is_admin OR EXISTS (SELECT 1 FROM public.admin_permissions a WHERE a.user_id = p.user_id AND a.nav_key = 'staff' AND a.can_view AND a.can_edit)))
);
DROP POLICY IF EXISTS staff_editor_update ON public.staff_editor_drafts;
CREATE POLICY staff_editor_update ON public.staff_editor_drafts FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.admin_user_profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.is_active AND
    (p.is_admin OR EXISTS (SELECT 1 FROM public.admin_permissions a WHERE a.user_id = p.user_id AND a.nav_key = 'staff' AND a.can_view AND a.can_edit)))
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.admin_user_profiles p WHERE p.user_id = (SELECT auth.uid()) AND p.is_active AND
    (p.is_admin OR EXISTS (SELECT 1 FROM public.admin_permissions a WHERE a.user_id = p.user_id AND a.nav_key = 'staff' AND a.can_view AND a.can_edit)))
);
COMMIT;
