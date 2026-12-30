const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'../..');
function load(file,mocks={},cache=new Map()){
 const full=path.isAbsolute(file)?file:path.join(root,file);if(cache.has(full))return cache.get(full).exports;
 const mod={exports:{}};cache.set(full,mod);
 const js=ts.transpileModule(fs.readFileSync(full,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const local=name=>{if(Object.hasOwn(mocks,name))return mocks[name];if(name==='server-only')return {};if(name.startsWith('@/'))return load(path.join(root,'src',name.slice(2))+'.ts',mocks,cache);if(name.startsWith('.'))return load(path.resolve(path.dirname(full),name)+'.ts',mocks,cache);return require(name);};
 new Function('require','module','exports',js)(local,mod,mod.exports);return mod.exports;
}
module.exports={load,root};
