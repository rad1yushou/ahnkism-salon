import { authorizeProducts, unavailable } from '@/lib/products/admin';
import { BUCKET, MEDIA_PATH } from '@/lib/products/catalog';
export async function GET(_request:Request,{params}:{params:Promise<{path:string[]}>}){try{
  const {db}=await authorizeProducts(false),path=(await params).path.join('/');if(!MEDIA_PATH.test(path))return new Response(null,{status:404});
  const {data,error}=await db.storage.from(BUCKET).download(path);if(error||!data)return new Response(null,{status:404});
  if(!['image/png','image/jpeg','image/webp'].includes(data.type))return new Response(null,{status:415});
  return new Response(data,{headers:{'Content-Type':data.type,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Vary':'Cookie'}});
}catch(e){return e instanceof Response?e:unavailable();}}
