import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { seedCatalog, validateCatalog, type Snapshot } from './catalog';
export const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export const problem=(error:string,status:number)=>reply({error},status);
export const unavailable=()=>problem('商品管理の保存先に接続できません。データベースの準備と接続を確認してください。入力内容はそのまま残してください。',503);
export async function authorizeProducts(edit:boolean){
  const db=await createSupabaseServerClient();if(!db)throw unavailable();
  const auth=await db.auth.getUser();if(auth.error||!auth.data.user)throw problem('ログインし直してください。',401);
  const profile=await db.from('admin_user_profiles').select('is_admin,is_active').eq('user_id',auth.data.user.id).maybeSingle();
  if(profile.error)throw unavailable();if(!profile.data?.is_active)throw problem('商品管理の権限がありません。',403);
  let canView=profile.data.is_admin===true,canEdit=canView;
  if(!canView){const r=await db.from('admin_permissions').select('can_view,can_edit').eq('user_id',auth.data.user.id).eq('nav_key','products').maybeSingle();if(r.error)throw unavailable();canView=r.data?.can_view===true;canEdit=canView&&r.data?.can_edit===true;}
  if(!canView||(edit&&!canEdit))throw problem('商品管理の編集権限がありません。',403);
  return {db,canEdit,userId:auth.data.user.id};
}
export async function productSnapshot(db:NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,canEdit:boolean):Promise<Snapshot>{
  const [draft,pub]=await Promise.all([db.from('product_catalog_draft').select('content,revision').eq('id',1).maybeSingle(),db.from('product_catalog_publication').select('draft_revision,version,updated_at').eq('id',1).maybeSingle()]);
  if(draft.error||pub.error)throw unavailable();
  const content=draft.data?.content??seedCatalog();if(validateCatalog(content))throw problem('保存済みの商品データを確認する必要があります。空欄で上書きせず管理者に連絡してください。',500);
  return {content,revision:draft.data?.revision??0,publishedRevision:pub.data?.draft_revision??null,publicationVersion:pub.data?.version??0,publishedAt:pub.data?.updated_at??null,canEdit};
}
export async function readBytes(request:Request,max:number){
  if(!request.body)throw problem('送信内容がありません。',400);const r=request.body.getReader(),chunks:Uint8Array[]=[];let n=0;
  try{while(true){const x=await r.read();if(x.done)break;n+=x.value.byteLength;if(n>max){await r.cancel();throw problem('送信できる容量を超えています。',413);}chunks.push(x.value);}}finally{r.releaseLock();}
  const bytes=new Uint8Array(n);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}return bytes;
}
export async function readJson(request:Request){if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw problem('JSON形式で送信してください。',415);const bytes=await readBytes(request,1_000_000);try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw problem('送信内容が不正です。',400);}}
