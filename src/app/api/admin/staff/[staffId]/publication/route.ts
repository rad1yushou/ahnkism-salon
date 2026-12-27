import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSameOriginRequest } from '@/lib/admin/request-origin';
import { isObject, UUID, validateContent, type StaffEditorContent } from '@/lib/admin/staff-editor';
import { caseReadiness, readPublication, type StaffMedia } from '@/lib/staff-publication';
import { staffFromRow, STAFF_COLUMNS } from '@/lib/staff-page';

type Context = { params: Promise<{ staffId: string }> };
const ADMIN_STAFF_COLUMNS = `${STAFF_COLUMNS}, is_active` as const;
const reply = (body: unknown, status = 200) => Response.json(body,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie'}});
const problem = (error: string,status:number) => reply({error},status);
const failure = () => problem('公開用の保存先に接続できません。管理者にデータベースの準備と接続を確認してください。',503);
async function authorize(edit:boolean) {
  const db=await createSupabaseServerClient();
  if (!db) throw failure();
  const auth=await db.auth.getUser();
  if (auth.error || !auth.data.user) throw problem('ログインし直してください。',401);
  const profile=await db.from('admin_user_profiles').select('is_active, is_admin').eq('user_id',auth.data.user.id).maybeSingle();
  if (profile.error) throw failure();
  if (!profile.data?.is_active) throw problem('スタッフ管理の権限がありません。',403);
  let canView=profile.data.is_admin===true, canEdit=canView;
  if (!canView) {
    const permission=await db.from('admin_permissions').select('can_view, can_edit').eq('user_id',auth.data.user.id).eq('nav_key','staff').maybeSingle();
    if (permission.error) throw failure();
    canView=permission.data?.can_view===true; canEdit=canView && permission.data?.can_edit===true;
  }
  if (!canView || (edit && !canEdit)) throw problem('公開内容を変更する権限がありません。',403);
  return { db,canEdit };
}
async function getSaved(db:NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,staffId:string) {
  if (!UUID.test(staffId)) throw problem('スタッフの識別情報が不正です。',400);
  const staff=await db.from('staff').select(ADMIN_STAFF_COLUMNS).eq('id',staffId).maybeSingle();
  if (staff.error) throw failure();
  if (!staff.data) throw problem('スタッフが見つかりません。',404);
  const [draft,publication,media]=await Promise.all([
    db.from('staff_editor_drafts').select('content, revision').eq('staff_id',staffId).maybeSingle(),
    db.from('staff_page_publications').select('content, updated_at, draft_revision').eq('staff_id',staffId).maybeSingle(),
    db.from('staff_media').select('media_url, media_type, alt').eq('staff_slug',staff.data.slug).eq('is_active',true),
  ]);
  if (draft.error || publication.error || media.error) throw failure();
  if (!draft.data) throw problem('先に専門ページの下書きを保存してください。',409);
  if (validateContent(draft.data.content,staffId)) throw problem('下書きの内容を確認してください。',400);
  return { staff:staff.data, draft:draft.data as {content:StaffEditorContent;revision:number}, publication:publication.data, media:(media.data??[]) as StaffMedia[] };
}
export async function GET(_request:Request,context:Context) {
  try {
    const {db,canEdit}=await authorize(false);
    const {staffId}=await context.params;
    const saved=await getSaved(db,staffId);
    let alternatives:ReturnType<typeof staffFromRow>[]=[];
    if (saved.draft.content.profile.alternativeStaffIds.length) {
      const result=await db.from('staff').select(STAFF_COLUMNS).in('id',saved.draft.content.profile.alternativeStaffIds).eq('is_active',true);
      if (result.error) throw failure();
      alternatives=(result.data??[]).map(staffFromRow);
    }
    const published=readPublication(saved.publication?.content);
    return reply({ member:staffFromRow(saved.staff),media:saved.media,alternatives,canEdit,active:saved.staff.is_active,
      revision:saved.draft.revision,publishedRevision:saved.publication?.draft_revision??null,updatedAt:saved.publication?.updated_at??null,
      selectedIds:published?.cases.map(c=>c.id)??[] });
  } catch(e) { return e instanceof Response ? e : failure(); }
}
async function readRequest(request:Request) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) throw problem('JSON形式で送信してください。',415);
  if (!request.body) throw problem('操作内容がありません。',400);
  const reader=request.body.getReader(); const chunks:Uint8Array[]=[]; let length=0;
  try { while(true) { const next=await reader.read(); if(next.done)break; length+=next.value.byteLength;
    if(length>8192){await reader.cancel();throw problem('データ量が大きすぎます。',413);}chunks.push(next.value);
  } } finally { reader.releaseLock(); }
  const bytes=new Uint8Array(length);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  try {return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw problem('操作内容が不正です。',400);}
}
export async function POST(request:Request,context:Context) {
  try {
    if(!isSameOriginRequest(request)) return problem('同じ管理画面から操作してください。',403);
    const {db}=await authorize(true);
    const {staffId}=await context.params;
    const body:unknown=await readRequest(request);
    if(!isObject(body) || Object.keys(body).sort().join(',')!=='action,caseIds,confirmed,expectedUpdatedAt,revision' ||
      !['publish','unpublish'].includes(String(body.action)) || body.confirmed!==true || !Number.isInteger(body.revision) || (body.revision as number)<1 ||
      !Array.isArray(body.caseIds) || body.caseIds.length>50 || body.caseIds.some(id=>typeof id!=='string'||!UUID.test(id)) || new Set(body.caseIds).size!==body.caseIds.length ||
      !(body.expectedUpdatedAt===null || (typeof body.expectedUpdatedAt==='string' && Number.isFinite(Date.parse(body.expectedUpdatedAt))))) return problem('操作内容を確認してください。',400);
    const saved=await getSaved(db,staffId);
    if(saved.draft.revision!==body.revision) return problem('下書きが更新されています。再読込してから確認してください。',409);
    if(body.action==='publish') {
      if(!saved.staff.is_active) return problem('非公開のスタッフは反映できません。',400);
      if(!saved.draft.content.profile.concerns.trim() || !saved.draft.content.profile.strengths.trim()) return problem('得意な悩みと強みを入力して保存してください。',400);
      for(const id of body.caseIds) {
        const item=saved.draft.content.cases.find(c=>c.id===id);
        if(!item || caseReadiness(item,saved.media).length) return problem('選択した実例の必須項目・掲載許可・公開ギャラリーを確認してください。',400);
      }
    }
    const result=await db.rpc('set_staff_page_publication',{p_staff_id:staffId,p_revision:body.revision,p_case_ids:body.caseIds,p_publish:body.action==='publish',p_expected_updated_at:body.expectedUpdatedAt});
    if(result.error?.code==='40001') return problem('別の編集・公開操作が先に反映されています。再読込して確認してください。',409);
    if(result.error?.code==='42501') return problem('公開内容を変更する権限がありません。',403);
    if(result.error?.code==='23514') return problem('掲載条件が変わりました。下書き・素材・掲載許可を再確認してください。',400);
    if(result.error) return failure();
    return reply(result.data);
  } catch(e) {return e instanceof Response?e:failure();}
}
