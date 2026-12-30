import {requireViewPermission} from '@/lib/admin/permissions';
import {authorizeProducts,productSnapshot} from '@/lib/products/admin';
import {CatalogView,type Filters} from '@/components/products/CatalogView';
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 await requireViewPermission('products');const {db,canEdit}=await authorizeProducts(false),snapshot=await productSnapshot(db,canEdit),q=await searchParams;const filters:Filters={};for(const k of ['category','group','q','type'] as const)if(typeof q[k]==='string')filters[k]=q[k];return <CatalogView catalog={snapshot.content} filters={filters} base="/admin/products/preview" preview/>;
}
