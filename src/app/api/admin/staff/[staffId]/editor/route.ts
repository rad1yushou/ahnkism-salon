import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSameOriginRequest } from '@/lib/admin/request-origin';
import { emptyContent, isObject, MAX_REQUEST_BYTES, UUID, validateContent } from '@/lib/admin/staff-editor';

type Context = { params: Promise<{ staffId: string }> };
const reply = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store, max-age=0', 'Vary': 'Cookie' },
});
const problem = (message: string, status: number) => reply({ error: message }, status);
const dbFailure = () => problem('保存先に接続できません。管理者に保存用データベースの準備と接続を確認してください。入力はそのまま残してください。', 503);

async function authorize(edit: boolean) {
  const db = await createSupabaseServerClient();
  if (!db) throw dbFailure();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) throw problem('ログインし直してください。', 401);
  const { data: profile, error } = await db.from('admin_user_profiles')
    .select('is_admin, is_active').eq('user_id', user.id).maybeSingle();
  if (error) throw dbFailure();
  if (!profile?.is_active) throw problem('スタッフ管理の権限がありません。', 403);
  let canView = profile.is_admin === true;
  let canEdit = canView;
  if (!canView) {
    const permission = await db.from('admin_permissions').select('can_view, can_edit')
      .eq('user_id', user.id).eq('nav_key', 'staff').maybeSingle();
    if (permission.error) throw dbFailure();
    canView = permission.data?.can_view === true;
    canEdit = canView && permission.data?.can_edit === true;
  }
  if (!canView || (edit && !canEdit)) throw problem('この内容を編集する権限がありません。', 403);
  return { db, canEdit };
}

async function getStaff(db: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>, id: string) {
  if (!UUID.test(id)) throw problem('スタッフの識別情報が不正です。', 400);
  const { data, error } = await db.from('staff').select('id, slug').eq('id', id).maybeSingle();
  if (error) throw dbFailure();
  if (!data) throw problem('スタッフが見つかりません。入力を控えて管理者に確認してください。', 404);
  return data;
}

export async function GET(_request: Request, context: Context) {
  try {
    const { db, canEdit } = await authorize(false);
    const { staffId } = await context.params;
    const staff = await getStaff(db, staffId);
    const { data, error } = await db.from('staff_editor_drafts').select('content, revision, updated_at')
      .eq('staff_id', staffId).maybeSingle();
    if (error) return dbFailure();
    const content = data?.content ?? emptyContent();
    if (validateContent(content, staffId)) return problem('保存済み資料の形式を確認する必要があります。空欄で上書きせず管理者に連絡してください。', 500);
    const media = await db.from('staff_media').select('media_url, media_type, alt').eq('staff_slug', staff.slug).eq('is_active', true);
    return reply({ content, revision: data?.revision ?? 0, updatedAt: data?.updated_at ?? null, canEdit,
      media: media.error ? [] : (media.data ?? []), mediaUnavailable: !!media.error });
  } catch (error) { return error instanceof Response ? error : dbFailure(); }
}

async function readBody(request: Request): Promise<unknown> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) throw problem('JSON形式で送信してください。', 415);
  if (!request.body) throw problem('保存内容がありません。', 400);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_REQUEST_BYTES) {
        await reader.cancel();
        throw problem('保存できるデータ量を超えています。長い資料は参照URLにまとめてください。', 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const all = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) { all.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(all)); }
  catch { throw problem('保存内容の読み取りに失敗しました。', 400); }
}

export async function PATCH(request: Request, context: Context) {
  try {
    if (!isSameOriginRequest(request)) return problem('同じ管理画面から保存してください。', 403);
    const { db, canEdit } = await authorize(true);
    const { staffId } = await context.params;
    await getStaff(db, staffId);
    const body = await readBody(request);
    if (!isObject(body) || Object.keys(body).length !== 2 || !Object.hasOwn(body, 'content') ||
      !Number.isInteger(body.revision) || (body.revision as number) < 0 || (body.revision as number) >= 2147483647) return problem('保存する版の情報が不正です。', 400);
    const validation = validateContent(body.content, staffId);
    if (validation) return problem(validation, 400);
    const content = body.content as ReturnType<typeof emptyContent>;
    for (const id of content.profile.alternativeStaffIds) {
      const alternative = await db.from('staff').select('id').eq('id', id).maybeSingle();
      if (alternative.error) return dbFailure();
      if (!alternative.data) return problem('紹介先のスタッフが見つかりません。選び直してください。', 400);
    }
    const revision = body.revision as number;
    const payload = { content, revision: revision + 1 };
    // Compare-and-swap prevents stale editors from overwriting a newer saved version.
    const result = revision === 0
      ? await db.from('staff_editor_drafts').insert({ staff_id: staffId, ...payload }).select('content, revision, updated_at').single()
      : await db.from('staff_editor_drafts').update(payload).eq('staff_id', staffId).eq('revision', revision)
        .select('content, revision, updated_at').maybeSingle();
    if (result.error?.code === '23505' || (!result.error && !result.data)) return problem('別の編集内容が先に保存されています。今の入力を控えてから「保存済みを再読込」で確認してください。', 409);
    if (result.error?.code === '23503') return problem('スタッフ情報が変更されています。入力を控えて管理者に確認してください。', 409);
    if (result.error?.code === '23514') return problem('保存内容が保存先の条件を満たしません。文字量と内容を確認してください。', 400);
    if (result.error || !result.data) return dbFailure();
    return reply({ content: result.data.content, revision: result.data.revision, updatedAt: result.data.updated_at, canEdit });
  } catch (error) { return error instanceof Response ? error : dbFailure(); }
}
