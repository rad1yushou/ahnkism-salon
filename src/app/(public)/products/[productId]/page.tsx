import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {getPublicCatalog} from '@/lib/products/server';
import {ProductDetail} from '@/components/products/CatalogView';
import {SITE} from '@/constants/site';
export const dynamic='force-dynamic';
type Props={params:Promise<{productId:string}>};
async function getItem(props:Props){const {productId}=await props.params,{content}=await getPublicCatalog();const item=content.products.find(p=>p.id===productId);if(!item)notFound();return {item,content};}
export async function generateMetadata(props:Props):Promise<Metadata>{const {item}=await getItem(props);return {title:item.name,description:item.description.slice(0,160),alternates:{canonical:`/products/${item.id}`},openGraph:{title:item.name,description:item.description.slice(0,160),images:item.imageUrl?[new URL(item.imageUrl,SITE.url).href]:[]}};}
export default async function ProductPage(props:Props){const {item,content}=await getItem(props),group=content.groups.find(g=>g.id===item.groupId);const schema={'@context':'https://schema.org','@type':'Product',name:item.name,description:item.description,image:new URL(item.imageUrl,SITE.url).href,url:`${SITE.url}/products/${item.id}`,...(group?.kind==='brand'?{brand:{'@type':'Brand',name:group.name}}:{})};return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/><ProductDetail item={item} catalog={content}/></>;}
