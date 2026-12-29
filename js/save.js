/* 存檔：IndexedDB，一個對話一份，綁定卡片；打不開時只留記憶體 */
const SV=(()=>{const mem={};let dbp=null,bad=false;
const db=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('rv-panel-save',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
const run=(m,f)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('kv',m),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)}));
const pipe=(u,T)=>new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer().then(b=>new Uint8Array(b));
return{get bad(){return bad},
put(k,v){mem[k]=v=JSON.parse(JSON.stringify(v));return Promise.resolve().then(()=>run('readwrite',s=>s.put(v,k))).catch(()=>{bad=true})},
get(k){return mem[k]?Promise.resolve(JSON.parse(JSON.stringify(mem[k]))):Promise.resolve().then(()=>run('readonly',s=>s.get(k))).catch(()=>{bad=true;return null})},
recent(role,not){return Promise.resolve().then(()=>run('readonly',s=>s.getAll())).catch(()=>Object.values(mem)).then(a=>(a||[]).filter(x=>x&&x.game=='rv'&&x.role==role&&x.conv!=not&&x.G&&!x.G.over).sort((a,b)=>b.at-a.at)[0]||null)},
encode(x){return pipe(new TextEncoder().encode(JSON.stringify(x)),CompressionStream).then(u=>{let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return'RV1.'+btoa(t)})},
decode(c){return Promise.resolve().then(()=>{c=String(c).replace(/\s+/g,'');if(!c.startsWith('RV1.'))throw Error('不是這款遊戲的存檔碼');return pipe(Uint8Array.from(atob(c.slice(4)),z=>z.charCodeAt(0)),DecompressionStream)}).then(u=>JSON.parse(new TextDecoder().decode(u)))}}})();
