import { visibleCatalog, type Catalog, type Product } from './catalog';
export type DiscoveryFilters = { category?: string; group?: string; q?: string; type?: string };
export const deviceTypes = [
  { id: 'dryer', label: 'ドライヤー' },
  { id: 'iron', label: 'アイロンすべて' },
  { id: 'straight-iron', label: 'ストレートアイロン' },
  { id: 'curling-iron', label: 'コテ・カールアイロン' },
  { id: 'shower-head', label: 'シャワーヘッド' },
  { id: 'other', label: 'その他の機器' },
] as const;
export type DeviceType = Exclude<typeof deviceTypes[number]['id'], 'iron'>;
export function normalizeSearch(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0)-0x60));
}
const compact = (text:string) => normalizeSearch(text).replace(/[\s・_\-+()[\]]/g,'');
export function deviceType(item:Product,catalog:Catalog):DeviceType|null {
  if(catalog.groups.find(g=>g.id===item.groupId)?.categoryId!=='tools') return null;
  const n=compact(item.name);
  if(/あたっちめんと|のずる|けーす|すたんど|交換|かーとりっじ/.test(n)) return 'other';
  const dryer=/どらいやー|れぷろないざー|dryer/.test(n);
  const straight=/すとれーと|straight/.test(n);
  const curl=/かーる|こて|curl/.test(n);
  const shower=/しゃわーへっど|finebubble/.test(n);
  if([dryer,straight,curl,shower].filter(Boolean).length!==1) return 'other';
  return dryer?'dryer':straight?'straight-iron':curl?'curling-iron':'shower-head';
}
function typeMatches(actual:DeviceType|null, requested:string):boolean {
  return requested==='iron' ? actual==='straight-iron'||actual==='curling-iron' : actual===requested;
}
const aliases=[
  ['refa','りふぁ'],['kinujo','きぬーじょ','絹女'],['whelm','うぇるむ'],
  ['repronizer','れぷろないざー'],['hairbeauron','へあびゅーろん'],
];
const typeTerms:Record<string,string>={
  'どらいやー':'dryer','どらいや':'dryer','dryer':'dryer','どらいやあ':'dryer',
  'こて':'curling-iron','かーるあいろん':'curling-iron','かーる':'curling-iron','curlingiron':'curling-iron',
  'あいろん':'iron','へああいろん':'iron','iron':'iron',
  'すとれーとあいろん':'straight-iron','straightiron':'straight-iron',
  'しゃわーへっど':'shower-head','showerhead':'shower-head',
};
export function filterProducts(catalog:Catalog,filters:DiscoveryFilters={}):Product[]{
  const c=visibleCatalog(catalog), groups=new Map(c.groups.map(g=>[g.id,g]));
  const terms=normalizeSearch((filters.q||'').slice(0,120)).trim().split(/\s+/).filter(Boolean);
  return c.products.filter(item=>{
    const group=groups.get(item.groupId)!;
    if(filters.category&&group.categoryId!==filters.category)return false;
    if(filters.group&&item.groupId!==filters.group)return false;
    const type=deviceType(item,c);
    if(filters.type&&!typeMatches(type,filters.type))return false;
    const name=compact(item.name+' '+group.name), text=compact(item.name+' '+group.name+' '+item.description+' '+item.capacity);
    return terms.every(term=>{
      const q=compact(term), requestedType=typeTerms[q];
      if(requestedType)return typeMatches(type,requestedType);
      const family=aliases.find(a=>a.includes(q));
      if(family){
        if(family[0]==='whelm'&&/^(att|amélio|amelio|tsugami)/i.test(item.name))return true;
        return family.some(a=>name.includes(a));
      }
      return text.includes(q);
    });
  });
}
export function discoveryLink(filters:DiscoveryFilters={},base='/products'){
  const params=new URLSearchParams();
  for(const key of ['category','group','type','q'] as const)if(filters[key])params.set(key,filters[key]!);
  return base+(params.size?'?'+params.toString():'');
}
