import 'server-only';
import { cache } from 'react';
import { createPublicSupabaseClient } from '@/lib/supabase/public';
import { readPublished, seedCatalog, type Catalog } from './catalog';
export const getPublicCatalog=cache(async():Promise<{content:Catalog;updatedAt:string|null;available:boolean}>=>{
  const db=createPublicSupabaseClient();
  if(!db)return {content:seedCatalog(),updatedAt:null,available:false};
  const result=await db.from('product_catalog_publication').select('content, updated_at').eq('id',1).maybeSingle();
  if(result.error){console.error('[products] public catalog unavailable:',result.error.code);return {content:seedCatalog(),updatedAt:null,available:false};}
  if(!result.data?.content)return {content:seedCatalog(),updatedAt:null,available:true};
  const content=readPublished(result.data.content);
  if(!content){console.error('[products] published catalog format rejected');return {content:seedCatalog(),updatedAt:null,available:false};}
  return {content,updatedAt:result.data.updated_at,available:true};
});
