-- Product catalog. Apply after 047/048. Does not publish products or alter existing salon data.
BEGIN;
INSERT INTO public.admin_nav_items(nav_key,href,label,icon,description,sort_order,is_active,is_locked)
VALUES('products','/admin/products','商品管理','◇','商品・ブランド・カテゴリの下書きと公開',7,true,true)
ON CONFLICT(nav_key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.product_catalog_access(p_edit boolean) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public AS $$
 SELECT EXISTS(SELECT 1 FROM public.admin_user_profiles p WHERE p.user_id=auth.uid() AND p.is_active AND
 (p.is_admin OR EXISTS(SELECT 1 FROM public.admin_permissions a WHERE a.user_id=p.user_id AND a.nav_key='products' AND a.can_view AND (NOT p_edit OR a.can_edit))))
$$;
REVOKE ALL ON FUNCTION public.product_catalog_access(boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.product_catalog_access(boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.valid_product_catalog(c jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog,public AS $$
DECLARE k text; x jsonb; field text; allowed text[]; ids text[]; max_n integer;
BEGIN
 IF jsonb_typeof(c) IS DISTINCT FROM 'object' OR c->'version' IS DISTINCT FROM '1'::jsonb OR
   (SELECT array_agg(key ORDER BY key) FROM jsonb_object_keys(c) key) IS DISTINCT FROM ARRAY['categories','groups','products','version'] OR octet_length(c::text)>900000 THEN RETURN false; END IF;
 FOREACH k IN ARRAY ARRAY['categories','groups','products'] LOOP
  IF jsonb_typeof(c->k) IS DISTINCT FROM 'array' THEN RETURN false; END IF;
  max_n:=CASE k WHEN 'categories' THEN 40 WHEN 'groups' THEN 160 ELSE 500 END;
  IF jsonb_array_length(c->k)>max_n THEN RETURN false; END IF;
  allowed:=CASE k WHEN 'categories' THEN ARRAY['id','name','short','english','description','visible']
   WHEN 'groups' THEN ARRAY['id','categoryId','name','description','kind','visible']
   ELSE ARRAY['id','groupId','name','description','usage','capacity','price','priceNote','imageUrl','imageAlt','imagePermission','visible'] END;
  ids:=ARRAY[]::text[];
  FOR x IN SELECT value FROM jsonb_array_elements(c->k) LOOP
   IF jsonb_typeof(x) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
   IF (SELECT array_agg(key ORDER BY key) FROM jsonb_object_keys(x) key) IS DISTINCT FROM (SELECT array_agg(v ORDER BY v) FROM unnest(allowed) v) THEN RETURN false; END IF;
   IF jsonb_typeof(x->'visible') IS DISTINCT FROM 'boolean' THEN RETURN false; END IF;
   FOREACH field IN ARRAY allowed LOOP
    IF field IN ('visible','imagePermission') THEN CONTINUE; END IF;
    IF jsonb_typeof(x->field) IS DISTINCT FROM 'string' OR length(x->>field)>(CASE field WHEN 'description' THEN 5000 WHEN 'usage' THEN 5000 WHEN 'priceNote' THEN 500 WHEN 'imageUrl' THEN 2048 WHEN 'imageAlt' THEN 200 WHEN 'short' THEN 100 WHEN 'english' THEN 80 ELSE 120 END) THEN RETURN false; END IF;
   END LOOP;
   IF (x->>'id') !~ '^[a-z0-9][a-z0-9-]{0,79}$' OR (x->>'id')=ANY(ids) OR btrim(x->>'name')='' THEN RETURN false; END IF;
   ids:=array_append(ids,x->>'id');
   IF k='groups' AND ((x->>'kind') NOT IN ('brand','type') OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(c->'categories') p WHERE p->>'id'=x->>'categoryId')) THEN RETURN false; END IF;
   IF k='products' THEN
    IF jsonb_typeof(x->'imagePermission') IS DISTINCT FROM 'boolean' OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(c->'groups') p WHERE p->>'id'=x->>'groupId') OR (x->>'price'<>'' AND x->>'price' !~ '^[0-9]{1,8}$') THEN RETURN false; END IF;
    IF x->>'imageUrl'<>'' AND x->>'imageUrl' !~ '^/api/products/media/[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$' AND x->>'imageUrl' !~ '^https://[^/[:space:]@\\?#<>"`]+(/[^[:space:]\\<>"`]*)?$' THEN RETURN false; END IF;
   END IF;
  END LOOP;
 END LOOP;
 RETURN true;
EXCEPTION WHEN OTHERS THEN RETURN false;
END; $$;

CREATE TABLE IF NOT EXISTS public.product_catalog_draft(
 id integer PRIMARY KEY CHECK(id=1), content jsonb NOT NULL CHECK(public.valid_product_catalog(content)),
 revision integer NOT NULL CHECK(revision>0), updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS public.product_catalog_publication(
 id integer PRIMARY KEY CHECK(id=1), content jsonb,
 draft_revision integer, version integer NOT NULL CHECK(version>0), updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.product_catalog_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_catalog_publication ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_catalog_draft,public.product_catalog_publication FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.product_catalog_draft TO authenticated;
GRANT SELECT ON public.product_catalog_publication TO anon,authenticated;
GRANT ALL ON public.product_catalog_draft,public.product_catalog_publication TO service_role;
DROP POLICY IF EXISTS product_draft_read ON public.product_catalog_draft;
CREATE POLICY product_draft_read ON public.product_catalog_draft FOR SELECT TO authenticated USING(public.product_catalog_access(false));
DROP POLICY IF EXISTS product_public_read ON public.product_catalog_publication;
CREATE POLICY product_public_read ON public.product_catalog_publication FOR SELECT TO anon,authenticated USING(true);

CREATE OR REPLACE FUNCTION public.save_product_catalog(p_revision integer,p_content jsonb) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE old_revision integer;
BEGIN
 IF NOT public.product_catalog_access(true) THEN RAISE EXCEPTION 'Product edit permission required' USING ERRCODE='42501'; END IF;
 IF NOT public.valid_product_catalog(p_content) OR p_revision IS NULL OR p_revision<0 OR p_revision>=2147483647 THEN RAISE EXCEPTION 'Invalid catalog' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(5420261230);
 SELECT revision INTO old_revision FROM public.product_catalog_draft WHERE id=1 FOR UPDATE;
 IF coalesce(old_revision,0) IS DISTINCT FROM p_revision THEN RAISE EXCEPTION 'Draft changed' USING ERRCODE='40001'; END IF;
 INSERT INTO public.product_catalog_draft(id,content,revision) VALUES(1,p_content,p_revision+1)
 ON CONFLICT(id) DO UPDATE SET content=EXCLUDED.content,revision=EXCLUDED.revision,updated_at=clock_timestamp();
 RETURN p_revision+1;
END; $$;
REVOKE ALL ON FUNCTION public.save_product_catalog(integer,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_product_catalog(integer,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.publish_product_catalog(p_revision integer,p_expected_version integer,p_publish boolean) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE d public.product_catalog_draft%ROWTYPE; old_version integer; cats jsonb; groups_list jsonb; items jsonb; x jsonb; new_content jsonb;
BEGIN
 IF NOT public.product_catalog_access(true) THEN RAISE EXCEPTION 'Product edit permission required' USING ERRCODE='42501'; END IF;
 IF p_publish IS NULL OR p_expected_version IS NULL OR p_expected_version<0 OR p_expected_version>=2147483647 THEN RAISE EXCEPTION 'Invalid publication' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(5420261230);
 SELECT * INTO d FROM public.product_catalog_draft WHERE id=1 FOR UPDATE;
 IF NOT FOUND OR d.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION 'Draft changed' USING ERRCODE='40001'; END IF;
 SELECT version INTO old_version FROM public.product_catalog_publication WHERE id=1 FOR UPDATE;
 IF coalesce(old_version,0) IS DISTINCT FROM p_expected_version THEN RAISE EXCEPTION 'Publication changed' USING ERRCODE='40001'; END IF;
 IF p_publish THEN
  IF NOT public.valid_product_catalog(d.content) THEN RAISE EXCEPTION 'Invalid saved catalog' USING ERRCODE='23514'; END IF;
  SELECT coalesce(jsonb_agg(value ORDER BY ord),'[]'::jsonb) INTO cats FROM jsonb_array_elements(d.content->'categories') WITH ORDINALITY a(value,ord) WHERE value->>'visible'='true';
  SELECT coalesce(jsonb_agg(value ORDER BY ord),'[]'::jsonb) INTO groups_list FROM jsonb_array_elements(d.content->'groups') WITH ORDINALITY a(value,ord) WHERE value->>'visible'='true' AND EXISTS(SELECT 1 FROM jsonb_array_elements(cats) c WHERE c->>'id'=a.value->>'categoryId');
  items:='[]'::jsonb;
  FOR x IN SELECT a.value FROM jsonb_array_elements(d.content->'products') a(value) WHERE a.value->>'visible'='true' AND EXISTS(SELECT 1 FROM jsonb_array_elements(groups_list) g WHERE g->>'id'=a.value->>'groupId') LOOP
   IF btrim(x->>'description')='' OR btrim(x->>'imageUrl')='' OR btrim(x->>'imageAlt')='' OR x->>'imagePermission' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Product publication requirements not met' USING ERRCODE='23514'; END IF;
   IF x->>'imageUrl' LIKE '/api/products/media/%' AND NOT EXISTS(SELECT 1 FROM storage.objects o WHERE o.bucket_id='product-media' AND o.name=substring(x->>'imageUrl' FROM 21)) THEN RAISE EXCEPTION 'Uploaded image missing' USING ERRCODE='23514'; END IF;
   items:=items||jsonb_build_array(x-'imagePermission');
  END LOOP;
  new_content:=jsonb_build_object('version',1,'categories',cats,'groups',groups_list,'products',items);
 ELSE new_content:=NULL; END IF;
 INSERT INTO public.product_catalog_publication(id,content,draft_revision,version) VALUES(1,new_content,CASE WHEN p_publish THEN p_revision ELSE NULL END,p_expected_version+1)
 ON CONFLICT(id) DO UPDATE SET content=EXCLUDED.content,draft_revision=EXCLUDED.draft_revision,version=EXCLUDED.version,updated_at=clock_timestamp();
 RETURN p_expected_version+1;
END; $$;
REVOKE ALL ON FUNCTION public.publish_product_catalog(integer,integer,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.publish_product_catalog(integer,integer,boolean) TO authenticated;

-- Files are private until the exact file is referenced by a published product.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('product-media','product-media',false,5242880,ARRAY['image/png','image/jpeg','image/webp']) ON CONFLICT(id) DO NOTHING;
DROP POLICY IF EXISTS product_media_public_read ON storage.objects;
CREATE POLICY product_media_public_read ON storage.objects FOR SELECT TO anon,authenticated USING(
 bucket_id='product-media' AND EXISTS(SELECT 1 FROM public.product_catalog_publication p,
 jsonb_array_elements(p.content->'products') item WHERE item->>'imageUrl'='/api/products/media/'||storage.objects.name)
);
DROP POLICY IF EXISTS product_media_admin_read ON storage.objects;
CREATE POLICY product_media_admin_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='product-media' AND public.product_catalog_access(false));
DROP POLICY IF EXISTS product_media_insert ON storage.objects;
CREATE POLICY product_media_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(
 bucket_id='product-media' AND public.product_catalog_access(true) AND split_part(name,'/',1)=auth.uid()::text AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
);
-- No overwrite/delete policy: a new upload cannot change an existing published image.
COMMIT;
