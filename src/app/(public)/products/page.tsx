import type {Metadata} from 'next';
import {getPublicCatalog} from '@/lib/products/server';
import {CatalogView,type Filters} from '@/components/products/CatalogView';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({searchParams}:Props):Promise<Metadata>{const q=await searchParams,{content}=await getPublicCatalog();return {title:'商品｜ヘアケア・美容機器・スタイリング',description:'AHNKISMのヘアケア・美容機器・スタイリング商品。ブランドやアイテムの種類から、毎日の髪に合う商品を探せます。',alternates:{canonical:'/products'},robots:{index:content.products.length>0&&Object.keys(q).length===0,follow:true}};}
export default async function ProductsPage({searchParams}:Props){const q=await searchParams,{content}=await getPublicCatalog();const filters:Filters={};for(const k of ['category','group','q','type'] as const)if(typeof q[k]==='string')filters[k]=q[k];return <CatalogView catalog={content} filters={filters}/>;}
