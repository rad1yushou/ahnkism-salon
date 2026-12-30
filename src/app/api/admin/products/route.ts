import { isSameOriginRequest } from '@/lib/admin/request-origin';
import { authorizeProducts, productSnapshot, readJson, reply, problem, unavailable } from '@/lib/products/admin';
import { validateCatalog, publicationErrors } from '@/lib/products/catalog';
export async function GET(){try{const {db,canEdit}=await authorizeProducts(false);return reply(await productSnapshot(db,canEdit));}catch(e){return e instanceof Response?e:unavailable();}}
export async function POST(request:Request){try{
  if(!isSameOriginRequest(request))return problem('同じ管理画面から操作してください。',403);
  const {db,canEdit}=await authorizeProducts(true),body=await readJson(request);
  if(!body||typeof body!=='object'||Array.isArray(body)||!['save','publish','unpublish'].includes(body.action)||!Number.isInteger(body.revision)||body.revision<0||body.revision>=2147483647)return problem('操作内容が不正です。',400);
  if(body.action==='save'){
    if(Object.keys(body).sort().join(',')!=='action,content,revision')return problem('送信項目が不正です。',400);
    const error=validateCatalog(body.content);if(error)return problem(error,400);
    const r=await db.rpc('save_product_catalog',{p_revision:body.revision,p_content:body.content});
    if(r.error?.code==='40001')return problem('他の人が先に保存しました。入力を控えてから再読み込みしてください。',409);
    if(r.error?.code==='42501')return problem('編集権限がありません。',403);
    if(r.error?.code==='23514')return problem('保存する商品の形式を確認してください。',400);
    if(r.error)throw unavailable();
  }else{
    if(Object.keys(body).sort().join(',')!=='action,confirmed,publicationVersion,revision'||body.confirmed!==true||!Number.isInteger(body.publicationVersion)||body.publicationVersion<0||body.publicationVersion>=2147483647)return problem('公開内容の確認が必要です。',400);
    const saved=await productSnapshot(db,canEdit);if(saved.revision!==body.revision)return problem('下書きが更新されています。再読み込みして確認してください。',409);
    if(body.action==='publish'){const errors=publicationErrors(saved.content);if(errors.length)return problem(errors[0],400);}
    const r=await db.rpc('publish_product_catalog',{p_revision:body.revision,p_expected_version:body.publicationVersion,p_publish:body.action==='publish'});
    if(r.error?.code==='40001')return problem('下書きまたは公開内容が更新されました。再読み込みしてください。',409);
    if(r.error?.code==='42501')return problem('公開権限がありません。',403);
    if(r.error?.code==='23514')return problem('画像・掲載許可・商品説明などの公開条件を確認してください。',400);
    if(r.error)throw unavailable();
  }
  return reply(await productSnapshot(db,canEdit));
}catch(e){return e instanceof Response?e:unavailable();}}
