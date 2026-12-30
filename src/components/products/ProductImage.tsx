'use client';
import {useState} from 'react';
export default function ProductImage({url,alt,preview=false,eager=false}:{url:string;alt:string;preview?:boolean;eager?:boolean}){
 const [failed,setFailed]=useState(false);
 const source=preview&&url.startsWith('/api/products/media/')?url.replace('/api/products/media/','/api/admin/products/media/'):url;
 if(!url||failed)return <span className="image-missing">商品画像を準備しています</span>;
 // Direct image loading supports approved manufacturer URLs without a server-side proxy.
 // eslint-disable-next-line @next/next/no-img-element
 return <img src={source} alt={alt} width={800} height={800} loading={eager?'eager':'lazy'} decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>;
}
