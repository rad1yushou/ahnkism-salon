import { validateCatalog, type Catalog } from './catalog';
const fields={categories:['id','name','short','english','description','visible'],groups:['id','categoryId','name','description','kind','visible']};
export function mergeCatalog(current:Catalog,incoming:unknown):Catalog {
  const oldError=validateCatalog(current),error=validateCatalog(incoming);
  if(oldError||error)throw Error(oldError||error||'商品データを確認してください。');
  const source=incoming as Catalog, next=structuredClone(current);
  for(const kind of ['categories','groups'] as const){
    for(const item of source[kind]){
      const existing=next[kind].find(x=>x.id===item.id);
      if(existing){
        const a=existing as unknown as Record<string,unknown>,b=item as unknown as Record<string,unknown>;
        if(!fields[kind].every(key=>a[key]===b[key]))throw Error(`「${item.name}」の分類が既存の内容と異なります。取込ファイルを確認してください。`);
      }else if(kind==='categories')next.categories.push(structuredClone(item as Catalog['categories'][number]));
      else next.groups.push(structuredClone(item as Catalog['groups'][number]));
    }
  }
  for(const item of source.products){
    if(next.products.some(p=>p.id===item.id))throw Error(`「${item.name}」は登録済みです。重複して取り込めません。`);
    next.products.push(structuredClone(item));
  }
  const mergedError=validateCatalog(next);if(mergedError)throw Error(mergedError);
  return next;
}
