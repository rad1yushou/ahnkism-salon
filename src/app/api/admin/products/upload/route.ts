import { isSameOriginRequest } from '@/lib/admin/request-origin';
import { authorizeProducts, readBytes, reply, problem, unavailable } from '@/lib/products/admin';
import { BUCKET, fileType } from '@/lib/products/catalog';
export async function POST(request:Request){try{
  if(!isSameOriginRequest(request))return problem('同じ管理画面から操作してください。',403);
  const {db,userId}=await authorizeProducts(true);
  const bytes=await readBytes(request,5*1024*1024),ext=fileType(bytes);
  const mime=ext?{png:'image/png',jpg:'image/jpeg',webp:'image/webp'}[ext]:null;
  if(!ext||request.headers.get('content-type')!==mime)return problem('PNG・JPEG・WebPの写真を選んでください。',415);
  const path=`${userId}/${crypto.randomUUID()}.${ext}`;
  const result=await db.storage.from(BUCKET).upload(path,bytes,{contentType:mime!,upsert:false});
  if(result.error)throw unavailable();
  return reply({imageUrl:'/api/products/media/'+path});
}catch(e){return e instanceof Response?e:unavailable();}}
