-- Run after 052. Adds optional presentation fields; does not publish or rewrite any content.
BEGIN;
CREATE OR REPLACE FUNCTION public.set_staff_page_publication(
  p_staff_id uuid, p_revision integer, p_case_ids uuid[], p_publish boolean, p_expected_updated_at timestamptz
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  draft public.staff_editor_drafts%ROWTYPE;
  v_publication_time timestamptz;
  published_time timestamptz;
  v_staff_slug text;
  profile jsonb := '{}'::jsonb;
  stories jsonb := '[]'::jsonb;
  story jsonb;
  projected jsonb;
  key text;
  v_media_url text;
  before_url text;
  after_url text;
  case_id uuid;
  profile_keys text[] := ARRAY['concerns','strengths','serviceScope','consultation','limitations','homeCare','menuUrls','priceSource','priceCheckedOn','priceConditions','availability','bookingAdvice','firstVisit','faq'];
  case_keys text[] := ARRAY['title','performedOn','concern','hairCondition','history','menu','reason','result','finishing','homeCare','historicalPrice','duration','mediaUrls','blogUrl'];
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.admin_user_profiles p WHERE p.user_id = auth.uid() AND p.is_active AND
      (p.is_admin OR EXISTS (SELECT 1 FROM public.admin_permissions a WHERE a.user_id=p.user_id AND a.nav_key='staff' AND a.can_view AND a.can_edit))
  ) THEN RAISE EXCEPTION 'Staff edit permission required' USING ERRCODE='42501'; END IF;
  SELECT * INTO draft FROM public.staff_editor_drafts WHERE staff_id=p_staff_id FOR UPDATE;
  IF NOT FOUND OR draft.revision IS DISTINCT FROM p_revision THEN
    RAISE EXCEPTION 'Draft changed; reload before publication' USING ERRCODE='40001';
  END IF;
  SELECT updated_at INTO v_publication_time FROM public.staff_page_publications WHERE staff_id=p_staff_id;
  IF v_publication_time IS DISTINCT FROM p_expected_updated_at THEN
    RAISE EXCEPTION 'Publication changed; reload' USING ERRCODE='40001';
  END IF;
  IF p_publish IS NOT TRUE THEN
    DELETE FROM public.staff_page_publications WHERE staff_id=p_staff_id;
    RETURN jsonb_build_object('published',false,'updatedAt',NULL);
  END IF;
  SELECT slug INTO v_staff_slug FROM public.staff WHERE id=p_staff_id AND is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Staff is not active' USING ERRCODE='23514'; END IF;
  IF p_case_ids IS NULL OR cardinality(p_case_ids)>50 OR EXISTS(SELECT 1 FROM unnest(p_case_ids) v GROUP BY v HAVING count(*)>1) THEN
    RAISE EXCEPTION 'Invalid case selection' USING ERRCODE='23514';
  END IF;
  FOREACH key IN ARRAY profile_keys LOOP
    IF jsonb_typeof(draft.content->'profile'->key) IS DISTINCT FROM 'string' THEN
      RAISE EXCEPTION 'Invalid profile' USING ERRCODE='23514';
    END IF;
    profile := profile || jsonb_build_object(key, btrim(draft.content->'profile'->>key));
  END LOOP;
  FOREACH key IN ARRAY ARRAY['heroTitle','heroLead'] LOOP
    IF (draft.content->'profile') ? key AND (jsonb_typeof(draft.content->'profile'->key) IS DISTINCT FROM 'string' OR length(draft.content->'profile'->>key) > CASE WHEN key='heroTitle' THEN 140 ELSE 500 END) THEN
      RAISE EXCEPTION 'Invalid hero field' USING ERRCODE='23514';
    END IF;
    profile := profile || jsonb_build_object(key,btrim(coalesce(draft.content->'profile'->>key,'')));
  END LOOP;
  IF coalesce(profile->>'concerns','')='' OR coalesce(profile->>'strengths','')='' THEN
    RAISE EXCEPTION 'Concerns and strengths are required' USING ERRCODE='23514';
  END IF;
  profile := profile || jsonb_build_object('alternativeStaffIds', coalesce((
    SELECT jsonb_agg(s.id ORDER BY s.id) FROM public.staff s
    WHERE s.is_active AND s.id<>p_staff_id AND s.id::text IN (
      SELECT jsonb_array_elements_text(draft.content->'profile'->'alternativeStaffIds')
    )
  ),'[]'::jsonb));
  -- Selection order follows the saved draft, not an arbitrary client payload.
  FOR story IN SELECT value FROM jsonb_array_elements(draft.content->'cases') LOOP
    case_id := (story->>'id')::uuid;
    IF NOT case_id=ANY(p_case_ids) THEN CONTINUE; END IF;
    IF story->>'consent' IS DISTINCT FROM 'confirmed' OR coalesce(story->>'consentDate','')='' OR
      btrim(coalesce(story->>'consentBy',''))='' OR btrim(coalesce(story->>'consentScope',''))='' THEN
      RAISE EXCEPTION 'Case permission is not confirmed' USING ERRCODE='23514';
    END IF;
    FOREACH key IN ARRAY ARRAY['title','concern','hairCondition','menu','reason','result','finishing','mediaUrls'] LOOP
      IF btrim(coalesce(story->>key,''))='' THEN RAISE EXCEPTION 'Case is incomplete' USING ERRCODE='23514'; END IF;
    END LOOP;
    FOR v_media_url IN SELECT btrim(v) FROM regexp_split_to_table(story->>'mediaUrls', E'\n') v WHERE btrim(v)<>'' LOOP
      IF NOT EXISTS (SELECT 1 FROM public.staff_media m WHERE m.staff_slug=v_staff_slug AND m.is_active AND m.media_url=v_media_url) THEN
        RAISE EXCEPTION 'Use active gallery media belonging to this staff' USING ERRCODE='23514';
      END IF;
    END LOOP;
    projected := jsonb_build_object('id',case_id);
    FOREACH key IN ARRAY case_keys LOOP
      IF jsonb_typeof(story->key) IS DISTINCT FROM 'string' THEN RAISE EXCEPTION 'Invalid case field' USING ERRCODE='23514'; END IF;
      projected := projected || jsonb_build_object(key,btrim(story->>key));
    END LOOP;
    FOREACH key IN ARRAY ARRAY['beforeImageUrl','afterImageUrl'] LOOP
      IF story ? key AND (jsonb_typeof(story->key) IS DISTINCT FROM 'string' OR length(story->>key)>3000) THEN
        RAISE EXCEPTION 'Invalid photo role' USING ERRCODE='23514';
      END IF;
      projected := projected || jsonb_build_object(key,btrim(coalesce(story->>key,'')));
    END LOOP;
    before_url := projected->>'beforeImageUrl';
    after_url := projected->>'afterImageUrl';
    IF before_url<>'' OR after_url<>'' THEN
      IF before_url='' OR after_url='' OR before_url=after_url THEN
        RAISE EXCEPTION 'Choose two different before and after photos' USING ERRCODE='23514';
      END IF;
      FOREACH v_media_url IN ARRAY ARRAY[before_url,after_url] LOOP
        IF NOT EXISTS (SELECT 1 FROM regexp_split_to_table(story->>'mediaUrls', E'\n') v WHERE btrim(v)=v_media_url)
          OR NOT EXISTS (SELECT 1 FROM public.staff_media m WHERE m.staff_slug=v_staff_slug AND m.is_active AND m.media_type='image' AND m.media_url=v_media_url) THEN
          RAISE EXCEPTION 'Photo roles must use this case and staff active images' USING ERRCODE='23514';
        END IF;
      END LOOP;
    END IF;
    stories := stories || jsonb_build_array(projected);
  END LOOP;
  IF jsonb_array_length(stories)<>cardinality(p_case_ids) THEN RAISE EXCEPTION 'Case selection changed' USING ERRCODE='23514'; END IF;
  INSERT INTO public.staff_page_publications(staff_id,content,draft_revision,updated_at)
    VALUES(p_staff_id,jsonb_build_object('version',1,'profile',profile,'cases',stories),p_revision,clock_timestamp())
    ON CONFLICT(staff_id) DO UPDATE SET content=EXCLUDED.content,draft_revision=EXCLUDED.draft_revision,updated_at=EXCLUDED.updated_at
    RETURNING updated_at INTO published_time;
  RETURN jsonb_build_object('published',true,'updatedAt',published_time,'revision',p_revision);
END;
$$;
REVOKE ALL ON FUNCTION public.set_staff_page_publication(uuid,integer,uuid[],boolean,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_staff_page_publication(uuid,integer,uuid[],boolean,timestamptz) TO authenticated;

-- Permission withdrawal/removal takes effect on save, without requiring a second publish.
CREATE OR REPLACE FUNCTION public.prune_staff_publication_cases() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE kept jsonb; original jsonb;
BEGIN
  SELECT content->'cases' INTO original FROM public.staff_page_publications WHERE staff_id=NEW.staff_id FOR UPDATE;
  IF original IS NULL THEN RETURN NEW; END IF;
  SELECT coalesce(jsonb_agg(p.value ORDER BY p.n),'[]'::jsonb) INTO kept
  FROM jsonb_array_elements(original) WITH ORDINALITY p(value,n)
  WHERE EXISTS (
    SELECT 1 FROM jsonb_array_elements(NEW.content->'cases') c
    JOIN jsonb_array_elements(OLD.content->'cases') o ON o->>'id'=c->>'id'
    WHERE c->>'id'=p.value->>'id' AND c->>'consent'='confirmed'
      AND c->'consentDate'=o->'consentDate' AND c->'consentBy'=o->'consentBy' AND c->'consentScope'=o->'consentScope'
      AND c->'mediaUrls'=o->'mediaUrls'
      AND coalesce(c->>'beforeImageUrl','')=coalesce(o->>'beforeImageUrl','')
      AND coalesce(c->>'afterImageUrl','')=coalesce(o->>'afterImageUrl','')
  );
  IF kept IS DISTINCT FROM original THEN
    UPDATE public.staff_page_publications SET content=jsonb_set(content,'{cases}',kept),updated_at=clock_timestamp() WHERE staff_id=NEW.staff_id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.prune_staff_publication_cases() FROM PUBLIC, anon, authenticated;
COMMIT;
