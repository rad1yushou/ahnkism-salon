export type Category = { id: string; name: string; short: string; english: string; description: string; visible: boolean };
export type Group = { id: string; categoryId: string; name: string; description: string; kind: 'brand' | 'type'; visible: boolean };
export type Product = { id: string; groupId: string; name: string; description: string; usage: string; capacity: string; price: string; priceNote: string; imageUrl: string; imageAlt: string; imagePermission: boolean; visible: boolean };
export type Catalog = { version: 1; categories: Category[]; groups: Group[]; products: Product[] };
export type Snapshot = { content: Catalog; revision: number; publishedRevision: number | null; publishedAt: string | null; publicationVersion: number; canEdit: boolean };
export type Kind = 'categories' | 'groups' | 'products';
export const MAX_BYTES = 900_000;
export const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
export const MEDIA_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg|webp)$/;
export const BUCKET = 'product-media';
export function seedCatalog(): Catalog {
  const categories: Category[] = [
    { id:'care', name:'シャンプー・トリートメント・ヘアケア類', short:'毎日のヘアケア', english:'HAIR CARE', description:'洗う、補う、整える。毎日触れるものから。', visible:true },
    { id:'tools', name:'機械類', short:'髪に触れる、道具', english:'BEAUTY TOOLS', description:'ドライヤーやアイロン。毎日の時間に合う一本を。', visible:true },
    { id:'styling', name:'スタイリング剤類', short:'仕上がりを、楽しむ', english:'STYLING', description:'質感や動きを選んで、自分らしい仕上がりへ。', visible:true },
  ];
  const names = { care:['WHELM','水素','Aujua','バイカルテ','つるりんちょ'], tools:['リファ','ヘアビューロン','クレイツ','ヤーマン'], styling:['ヘアオイル','ワックス','スタイリングスプレー','艶出しスプレー','アホ毛おさえ'] };
  return {version:1,categories,groups:Object.entries(names).flatMap(([categoryId,ns])=>ns.map((name,i)=>({id:`${categoryId}-${i}`,categoryId,name,description:'',kind:(categoryId==='styling'||name==='水素'?'type':'brand') as Group['kind'],visible:true}))),products:[]};
}
const object = (v: unknown): v is Record<string,unknown> => !!v && typeof v==='object' && !Array.isArray(v);
const exact = (v:Record<string,unknown>,keys:string[]) => Object.keys(v).sort().join(',')===keys.sort().join(',');
const str = (v:unknown,n:number,required=false) => typeof v==='string' && v.length<=n && (!required || v.trim().length>0) && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
export function validImageUrl(value:string):boolean {
  if(!value)return true;
  if(value.startsWith('/api/products/media/'))return MEDIA_PATH.test(value.slice('/api/products/media/'.length));
  if(value.length>2048||/[\s\\]/.test(value))return false;
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}
}
export function validateCatalog(value:unknown):string|null {
  if(!object(value)||!exact(value,['version','categories','groups','products'])||value.version!==1)return '商品データの形式が不正です。';
  const keys={categories:['id','name','short','english','description','visible'],groups:['id','categoryId','name','description','kind','visible'],products:['id','groupId','name','description','usage','capacity','price','priceNote','imageUrl','imageAlt','imagePermission','visible']};
  for(const kind of ['categories','groups','products'] as const){
    const items=value[kind];if(!Array.isArray(items)||items.length>({categories:40,groups:160,products:500}[kind]))return '項目数が上限を超えているか、形式が不正です。';
    const ids=new Set<string>();
    for(const x of items){
      if(!object(x)||!exact(x,keys[kind]))return '保存する項目の形式が不正です。';
      if(typeof x.id!=='string'||!ID.test(x.id)||ids.has(x.id))return '項目の識別情報が重複または不正です。';ids.add(x.id);
      if(!str(x.name,120,true)||!str(x.description,5000)||typeof x.visible!=='boolean')return '名称・説明・表示設定を確認してください。';
      if(kind==='categories'&&(!str(x.short,100)||!str(x.english,80)))return 'カテゴリの見出しを確認してください。';
      if(kind==='groups'&&(!['brand','type'].includes(String(x.kind))||!Array.isArray(value.categories)||!value.categories.some(c=>c.id===x.categoryId)))return 'ブランド・種類の所属カテゴリを選んでください。';
      if(kind==='products'){
        if(!Array.isArray(value.groups)||!value.groups.some(g=>g.id===x.groupId))return '商品のブランド・種類を選んでください。';
        if(!str(x.usage,5000)||!str(x.capacity,120)||!str(x.priceNote,500)||!str(x.imageAlt,200)||typeof x.imagePermission!=='boolean')return '商品情報を確認してください。';
        if(typeof x.price!=='string'||(x.price!==''&&!/^\d{1,8}$/.test(x.price)))return '税込価格は8桁以内の半角整数か空欄にしてください。';
        if(typeof x.imageUrl!=='string'||!validImageUrl(x.imageUrl))return '画像はアップロードした写真、またはhttpsの画像URLにしてください。';
      }
    }
  }
  if(new TextEncoder().encode(JSON.stringify(value)).byteLength>MAX_BYTES)return '保存できるデータ量を超えています。';
  return null;
}
export function visibleCatalog(c:Catalog):Catalog {
  const categories=c.categories.filter(x=>x.visible);
  const groups=c.groups.filter(x=>x.visible&&categories.some(y=>y.id===x.categoryId));
  return {version:1,categories,groups,products:c.products.filter(x=>x.visible&&groups.some(y=>y.id===x.groupId))};
}
export function publicationErrors(c:Catalog):string[]{return visibleCatalog(c).products.flatMap(p=>{const reasons=[];if(!p.description.trim())reasons.push('商品説明');if(!p.imageUrl)reasons.push('商品画像');if(!p.imageAlt.trim())reasons.push('画像の説明');if(!p.imagePermission)reasons.push('画像の掲載許可');return reasons.length?[`${p.name}：${reasons.join('・')}を確認してください。`]:[];});}
export function readPublished(value:unknown):Catalog|null {
  if(!object(value)||!Array.isArray(value.products))return null;
  const c={...value,products:value.products.map(p=>object(p)?{...p,imagePermission:true}:p)};
  if(validateCatalog(c))return null;
  const result=c as Catalog;
  return publicationErrors(result).length?null:visibleCatalog(result);
}
export function removeItem(c:Catalog,kind:Kind,id:string):Catalog {
  if(kind==='categories'&&c.groups.some(g=>g.categoryId===id))throw Error('ブランド・種類が残っています。先に移動・削除するか、カテゴリを非表示にしてください。');
  if(kind==='groups'&&c.products.some(p=>p.groupId===id))throw Error('商品が残っています。先に移動・削除するか、ブランドを非表示にしてください。');
  return {...c,[kind]:c[kind].filter(x=>x.id!==id)};
}
export function fileType(bytes:Uint8Array):'png'|'jpg'|'webp'|null {
  if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'png';
  if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpg';
  if(bytes.length>=12&&new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP')return 'webp';
  return null;
}
export function catalogLink(category='',group='',q='',base='/products'){const p=new URLSearchParams();if(category)p.set('category',category);if(group)p.set('group',group);if(q)p.set('q',q);return base+(p.size?'?'+p:'');}
