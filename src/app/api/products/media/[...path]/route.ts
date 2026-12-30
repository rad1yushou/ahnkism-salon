import { createPublicSupabaseClient } from '@/lib/supabase/public';
import { BUCKET, MEDIA_PATH } from '@/lib/products/catalog';
export async function GET(_request:Request,{params}:{params:Promise<{path:string[]}>}){
  const path=(await params).path.join('/');if(!MEDIA_PATH.test(path))return new Response(null,{status:404});
  const db=createPublicSupabaseClient();if(!db)return new Response(null,{status:503});
  const {data,error}=await db.storage.from(BUCKET).download(path);
  if(error||!data)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
  if(!['image/png','image/jpeg','image/webp'].includes(data.type))return new Response(null,{status:415});
  return new Response(data,{headers:{'Content-Type':data.type,'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=60, must-revalidate'}});
}
