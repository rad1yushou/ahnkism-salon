import {notFound} from 'next/navigation';
import {requireViewPermission} from '@/lib/admin/permissions';
import {authorizeProducts,productSnapshot} from '@/lib/products/admin';
import {visibleCatalog} from '@/lib/products/catalog';
import {ProductDetail} from '@/components/products/CatalogView';
export default async function Page({params}:{params:Promise<{productId:string}>}){
 await requireViewPermission('products');const {db,canEdit}=await authorizeProducts(false),snapshot=await productSnapshot(db,canEdit),content=visibleCatalog(snapshot.content),{productId}=await params;const item=content.products.find(p=>p.id===productId);if(!item)notFound();return <ProductDetail item={item} catalog={content} base="/admin/products/preview" preview/>;
}
