// Rep tool: report a problem. Screenshots and reports go only to private Supabase storage.
(()=>{
'use strict';
const base=document.currentScript?document.currentScript.src:location.href;
const $=id=>document.getElementById(id);
const LOGKEY='fpReportLogs',FALLBACK='fpReportQueueFallback',SENDKEY='fpReportLastSend';
const MAXLOG=30;
const timeout=(p,ms,label='timed out')=>{let t;return Promise.race([p,new Promise((_,rej)=>{t=setTimeout(()=>rej(new Error(label)),ms)})]).finally(()=>clearTimeout(t))};
const app=()=>window.FPReportApp||null;
const readLS=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??d}catch(e){return d}};
const writeLS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};

let logs=[],logOwner=null;
try{const old=JSON.parse(sessionStorage.getItem(LOGKEY)||'null');if(old&&Array.isArray(old.logs)){logs=old.logs.slice(-MAXLOG);logOwner=old.owner||null}}catch(e){}

function current(){try{const a=app();return a?a.read():null}catch(e){return null}}
function redact(value,secrets,max=500){
 let s=String(value??'');
 const c=current(),rep=c&&c.user?String(c.user.email||'').toLowerCase():'';
 secrets=[...new Set(secrets.filter(x=>typeof x==='string'&&x.trim().length>=3).map(x=>x.trim()))].sort((a,b)=>b.length-a.length);
 s=s.replace(/\b(?:https?|blob):\/\/[^\s"'<>]+/gi,u=>{
   try{const x=new URL(u);return x.protocol==='blob:'?'[local file]':x.origin+x.pathname}catch(e){return '[link]'}
 })
 .replace(/data:[^\s"'<>]+/gi,'[embedded data]')
 .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,'[secret removed]')
 .replace(/\bsb_(?:publishable|secret)_[A-Za-z0-9_-]+\b/g,'[secret removed]')
 .replace(/\bBearer\s+\S+/gi,'Bearer [secret removed]')
 .replace(/\b(access_token|refresh_token|token|password|apikey|api_key|authorization)\b\s*[:=]\s*[^,;\s}]+/gi,'$1=[secret removed]')
 .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,m=>m.toLowerCase()===rep?m:'[email removed]')
 .replace(/\+?1?[\s.-]?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g,'[phone removed]')
 .replace(/\b\d{10,11}\b/g,'[number removed]');
 for(const x of secrets){
   if(x.toLowerCase()===rep)continue;
   const pattern=[...x].map(ch=>/[a-zA-Z0-9\s]/.test(ch)?ch:'\\'+ch).join('');
   s=s.replace(new RegExp(pattern,'gi'),()=>'[customer info removed]');
 }
 return s.slice(0,max);
}
function privateList(){try{const a=app();return a?a.privateText():[]}catch(e){return []}}
const sanitize=(v,max=500)=>redact(v,privateList(),max);
function describe(v){
 if(v instanceof Error)return (v.name||'Error')+': '+v.message;
 if(typeof v==='string')return v;
 if(v&&typeof v==='object'){
   try{
     const o={};
     for(const k of ['name','message','code','status','statusCode'])if(v[k]!=null&&['string','number'].includes(typeof v[k]))o[k]=v[k];
     return Object.keys(o).length?JSON.stringify(o):'[object]';
   }catch(e){return '[object]'}
 }
 return String(v);
}
function persistLogs(){try{sessionStorage.setItem(LOGKEY,JSON.stringify({owner:logOwner,logs}))}catch(e){}}
function syncLogOwner(){
 const c=current(),id=c&&c.user?c.user.id:null;
 if(id&&logOwner!==id){if(logOwner)logs=[];logOwner=id;persistLogs()}
}
function addLog(level,message){
 try{
   syncLogOwner();
   logs.push({at:new Date().toISOString(),level,message:sanitize(message)});
   if(logs.length>MAXLOG)logs=logs.slice(-MAXLOG);
   persistLogs();
 }catch(e){}
}
for(const level of ['error','warn']){
 const original=console[level];
 console[level]=function(...args){
   try{addLog(level==='warn'?'warning':'error',args.map(describe).join(' '))}catch(e){}
   return original.apply(this,args);
 };
}
addEventListener('error',e=>{
 if(e&&e.target&&e.target!==window&&e.target.tagName){
   const el=e.target;
   if(el.tagName==='SCRIPT'||el.tagName==='LINK')addLog('error','Could not load '+el.tagName.toLowerCase()+' '+(el.src||el.href||''));
   return;
 }
 if(e)addLog('error',String(e.message||describe(e.error)||'Unknown error')+(e.filename?' ('+e.filename+':'+(e.lineno||0)+')':''));
},true);
addEventListener('unhandledrejection',e=>addLog('error','Unhandled promise: '+describe(e.reason)));

// Persistent queue: IndexedDB, with localStorage and then memory as fallbacks.
let dbp=null;
function db(){
 if(!dbp)dbp=new Promise((res,rej)=>{
   try{
     const r=indexedDB.open('fpProblemReports',1);
     r.onupgradeneeded=()=>r.result.createObjectStore('reports',{keyPath:'id'});
     r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();dbp=null};res(d)};
     r.onerror=()=>{dbp=null;rej(r.error)};
     r.onblocked=()=>{dbp=null;rej(new Error('queue blocked'))};
   }catch(e){dbp=null;rej(e)}
 });
 return dbp;
}
async function idb(mode,fn){
 const d=await db();
 return new Promise((res,rej)=>{
   const t=d.transaction('reports',mode),q=fn(t.objectStore('reports'));
   t.oncomplete=()=>res(q?q.result:undefined);
   t.onerror=t.onabort=()=>rej(t.error||new Error('queue failed'));
 });
}
const memory=new Map();
async function allReports(){
 const m=new Map();
 try{for(const r of await idb('readonly',s=>s.getAll()))m.set(r.id,r)}catch(e){}
 for(const r of readLS(FALLBACK,[]))m.set(r.id,r);
 for(const r of memory.values())m.set(r.id,r);
 return [...m.values()].sort((a,b)=>a.row.captured_at.localeCompare(b.row.captured_at));
}
async function storeReport(r){
 const fallback=readLS(FALLBACK,[]);
 if(!fallback.some(x=>x.id===r.id)&&!memory.has(r.id)){
   try{await idb('readwrite',s=>s.put(r));return 'saved'}catch(e){}
 }
 const next=fallback.filter(x=>x.id!==r.id).concat(r);
 if(writeLS(FALLBACK,next)){memory.delete(r.id);return 'saved'}
 memory.set(r.id,r);
 return 'memory';
}
async function removeReport(id){
 await idb('readwrite',s=>s.delete(id)).catch(()=>{});
 const f=readLS(FALLBACK,[]);
 if(f.some(x=>x.id===id))writeLS(FALLBACK,f.filter(x=>x.id!==id));
 memory.delete(id);
}

function uuid(){
 if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();
 const b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
function dataBlob(data){
 const [head,body]=data.split(','),type=(head.match(/data:([^;]+)/)||[])[1]||'image/jpeg';
 const raw=atob(body),a=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);
 return new Blob([a],{type});
}
function visible(el){
 if(!el||!el.isConnected)return false;
 const cs=getComputedStyle(el);
 return cs.display!=='none'&&cs.visibility!=='hidden'&&el.getClientRects().length>0;
}
function overlay(){
 const list=[...document.querySelectorAll('.over,.yv,.modal')].filter(el=>!el.closest('[data-fp-report]')&&visible(el));
 list.sort((a,b)=>{
   const z=(parseInt(getComputedStyle(a).zIndex,10)||0)-(parseInt(getComputedStyle(b).zIndex,10)||0);
   if(z)return z;
   return a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1;
 });
 return list[list.length-1]||null;
}
function screenName(c){
 const step=['','House','Draw','Finish'][c&&c.step]||'Unknown';
 const o=overlay();if(!o)return step;
 const names={jobs:'Sketches',prod:'Production sheet',meas:'Edit length',pinM:'Flag',inst:'Install check',histv:'History'};
 return step+' / '+(names[o.id]||(o.classList.contains('yv')?'3D view':'Overlay'));
}

// Record each Send to ServiceTitan attempt so a later report can include the latest one.
function cleanSend(s){
 if(!s)return null;
 return {sketch_id:s.sketch_id||null,status:s.status,requested_at:s.requested_at||null,sent_at:s.sent_at||null,detail:sanitize(s.detail||'',120)};
}
let currentAttempt=null;
function recordAttempt(){
 try{
   const c=current();if(!c||!c.user)return;
   const all=readLS(SENDKEY,{});
   all[c.user.id]={...cleanSend(c.currentSend),attempted_at:currentAttempt||new Date().toISOString()};
   writeLS(SENDKEY,all);
 }catch(e){}
}
function startAttempt(){currentAttempt=new Date().toISOString();recordAttempt()}
function lastSend(){
 const c=current();if(!c||!c.user)return null;
 const rec=readLS(SENDKEY,{})[c.user.id];
 const derived=c.latestSend;
 if(rec){
   const recTime=Date.parse(rec.attempted_at||'')||0;
   const derTime=derived?(Date.parse(derived.requested_at||derived.sent_at||'')||0):0;
   if(!derived||derTime<=recTime+2000||derived.sketch_id===rec.sketch_id){
     if(c.currentSend&&c.currentSend.sketch_id===rec.sketch_id&&c.currentSend.status!=='not_sent')return cleanSend(c.currentSend);
     if(derived&&derived.sketch_id===rec.sketch_id)return cleanSend(derived);
     return cleanSend(rec);
   }
 }
 return cleanSend(derived)||{status:'not_sent',sketch_id:null,requested_at:null,sent_at:null,detail:''};
}
window.FPReportTrack={start:startAttempt,end:recordAttempt};

async function appVersion(){
 try{
   if(navigator.serviceWorker){
     const reg=await navigator.serviceWorker.getRegistration();
     const sw=reg&&(reg.active||reg.waiting||reg.installing);
     if(sw){
       const v=await timeout(new Promise(res=>{
         const ch=new MessageChannel();
         ch.port1.onmessage=e=>{ch.port1.close();res(e.data&&e.data.version||null)};
         sw.postMessage({type:'fp-report-version'},[ch.port2]);
       }),700).catch(()=>null);
       if(v)return v;
     }
   }
 }catch(e){}
 try{if(window.caches){const k=(await caches.keys()).filter(x=>x.startsWith('fp-sketch-'));if(k.length)return k[k.length-1]}}catch(e){}
 return 'unknown';
}

// Screenshot
let libp=null;
function loadLib(){
 if(window.html2canvas)return Promise.resolve(window.html2canvas);
 if(libp)return libp;
 libp=new Promise((res,rej)=>{
   const s=document.createElement('script');
   s.src=new URL('vendor/html2canvas.min.js',base).href;
   s.onload=()=>window.html2canvas?res(window.html2canvas):rej(new Error('screenshot library missing'));
   s.onerror=()=>{s.remove();rej(new Error('screenshot library failed'))};
   document.head.appendChild(s);
 }).catch(e=>{libp=null;throw e});
 return libp;
}
const imageCache=new Map();
const blobData=b=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=()=>rej(f.error);f.readAsDataURL(b)});
async function inlineImage(src){
 if(!src||src.startsWith('data:'))return src;
 if(imageCache.has(src))return imageCache.get(src);
 if(!navigator.onLine)throw new Error('offline');
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),2500);
 try{
   const r=await fetch(src,{mode:'cors',credentials:'same-origin',signal:ctl.signal});
   if(!r.ok)throw new Error('image unavailable');
   const d=await blobData(await r.blob());
   if(imageCache.size>100)imageCache.delete(imageCache.keys().next().value);
   if(!src.startsWith('blob:'))imageCache.set(src,d);
   return d;
 }finally{clearTimeout(t)}
}
function inView(el){
 const r=el.getBoundingClientRect();
 return r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;
}
function compress(canvas){
 let c=canvas;
 const max=1600;
 if(Math.max(c.width,c.height)>max){
   const k=max/Math.max(c.width,c.height),n=document.createElement('canvas');
   n.width=Math.round(c.width*k);n.height=Math.round(c.height*k);
   n.getContext('2d').drawImage(c,0,0,n.width,n.height);c=n;
 }
 let q=.78,d=c.toDataURL('image/jpeg',q);
 while(d.length>2800000&&q>.3){q-=.15;d=c.toDataURL('image/jpeg',q)}
 return d;
}
async function capture(){
 const W=innerWidth,H=innerHeight,marked=[],replacements=new Map(),tempStyles=[],ignoredLinks=new Set();
 let missing=0;
 try{
   const lib=await timeout(loadLib(),4000);
   let index=0;
   for(const cv of document.querySelectorAll('canvas')){
     if(!inView(cv)||!visible(cv)||!cv.width||!cv.height)continue;
     const id='c'+String(++index);
     cv.setAttribute('data-fp-cap',id);marked.push(cv);
     try{replacements.set(id,cv.toDataURL('image/png'))}catch(e){replacements.set(id,null);missing++}
   }
   await Promise.all([...document.images].map(async im=>{
     const src=im.currentSrc||im.src;if(!src)return;
     const id=String(++index);
     im.setAttribute('data-fp-cap',id);marked.push(im);
     let data=null;
     if(inView(im)&&visible(im)){
       try{data=await inlineImage(src)}catch(e){
         try{
           const t=document.createElement('canvas');t.width=im.naturalWidth;t.height=im.naturalHeight;
           if(t.width&&t.height){t.getContext('2d').drawImage(im,0,0);data=t.toDataURL('image/jpeg',.8)}
         }catch(_){}
         if(!data)missing++;
       }
     }
     replacements.set(id,data);
   }));
   // Rasterize Leaflet's vector overlays; html2canvas can shift these transformed SVG layers.
   await Promise.all([...document.querySelectorAll('#map svg.leaflet-zoom-animated, #map .leaflet-overlay-pane svg')].filter((el,i,a)=>a.indexOf(el)===i).map(async svg=>{
     const w=parseFloat(svg.getAttribute('width'))||svg.clientWidth;
     const h=parseFloat(svg.getAttribute('height'))||svg.clientHeight;
     if(!w||!h)return;
     const id='s'+String(++index);
     svg.setAttribute('data-fp-cap',id);marked.push(svg);
     try{
       const copy=svg.cloneNode(true);
       copy.removeAttribute('style');copy.removeAttribute('class');copy.removeAttribute('data-fp-cap');
       copy.setAttribute('xmlns','http://www.w3.org/2000/svg');
       copy.setAttribute('width',String(w));copy.setAttribute('height',String(h));
       if(!copy.getAttribute('viewBox'))copy.setAttribute('viewBox','0 0 '+w+' '+h);
       const originalNodes=[svg,...svg.querySelectorAll('*')],copyNodes=[copy,...copy.querySelectorAll('*')];
       originalNodes.forEach((node,i)=>{
         if(i===0)return;
         const cs=getComputedStyle(node);
         for(const prop of ['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin','stroke-dasharray','opacity']){
           const v=cs.getPropertyValue(prop);
           if(v)copyNodes[i].style.setProperty(prop,v);
         }
       });
       const im=new Image();
       im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
       await timeout(im.decode(),2500);
       const c=document.createElement('canvas');
       const k=Math.min(2,4096/Math.max(w,h));
       c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
       c.getContext('2d').drawImage(im,0,0,c.width,c.height);
       replacements.set(id,{svg:c.toDataURL('image/png'),w,h});
     }catch(e){}
   }));
   const scale=Math.min(window.devicePixelRatio||1,1.5,1600/Math.max(W,H));
   // The cloned page would otherwise reload stylesheets, which fails without a connection.
   for(const link of document.querySelectorAll('link[rel="stylesheet"]')){
     try{
       if(!link.sheet||link.disabled)continue;
       let text;
       try{text=[...link.sheet.cssRules].map(r=>r.cssText).join('\n')}
       catch(e){if(!navigator.onLine)ignoredLinks.add(link);continue}
       text=text.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/g,(m,q,u)=>{
         if(!u||u.startsWith('data:')||u.startsWith('#')||u.startsWith('blob:'))return m;
         try{return 'url("'+new URL(u,link.href).href+'")'}catch(e){return m}
       });
       const st=document.createElement('style');st.textContent=text;
       if(link.media)st.media=link.media;
       st.setAttribute('data-fp-report-style','');
       link.after(st);tempStyles.push(st);ignoredLinks.add(link);
     }catch(e){}
   }
   const canvas=await timeout(lib(document.body,{
     x:window.scrollX,y:window.scrollY,width:W,height:H,
     windowWidth:document.documentElement.clientWidth,windowHeight:document.documentElement.clientHeight,
     scrollX:window.scrollX,scrollY:window.scrollY,
     scale,useCORS:true,allowTaint:false,logging:false,backgroundColor:'#ffffff',
     ignoreElements:el=>ignoredLinks.has(el),
     onclone:doc=>{
       doc.querySelectorAll('input[type=password]').forEach(el=>{el.value='';el.removeAttribute('value')});
       doc.querySelectorAll('#auth').forEach(el=>el.remove());
       doc.querySelectorAll('[data-fp-report]').forEach(el=>el.style.setProperty('visibility','hidden','important'));
       doc.querySelectorAll('[data-fp-cap]').forEach(el=>{
         const d=replacements.get(el.getAttribute('data-fp-cap'));
         if(el.tagName.toLowerCase()==='svg'){
           if(d&&d.svg){
             const img=doc.createElement('img');
             for(const at of [...el.attributes])if(!['width','height','viewBox','data-fp-cap','xmlns'].includes(at.name))img.setAttribute(at.name,at.value);
             img.style.width=d.w+'px';img.style.height=d.h+'px';img.style.maxWidth='none';
             img.src=d.svg;el.replaceWith(img);
           }
         }else if(el.tagName==='IMG'){
           el.removeAttribute('srcset');el.removeAttribute('crossorigin');
           el.src=d||'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
           if(!d){el.style.backgroundColor='#dcdcdc';el.alt=''}
         }else if(el.tagName==='CANVAS'&&d){
           const img=doc.createElement('img');
           for(const at of [...el.attributes])if(at.name!=='width'&&at.name!=='height'&&at.name!=='data-fp-cap')img.setAttribute(at.name,at.value);
           const cs=doc.defaultView.getComputedStyle(el);
           img.style.width=cs.width;img.style.height=cs.height;
           img.src=d;el.replaceWith(img);
         }
       });
     }
   }),10000);
   return {data:compress(canvas),status:missing?'partial':'captured'};
 }catch(e){
   return fallbackCapture(W,H);
 }finally{
   tempStyles.forEach(el=>el.remove());
   marked.forEach(el=>el.removeAttribute('data-fp-cap'));
   replacements.clear();
 }
}
function fallbackCapture(W,H){
 try{
   const c=document.createElement('canvas');c.width=W;c.height=H;
   const x=c.getContext('2d');x.fillStyle='#f5f5f3';x.fillRect(0,0,W,H);
   let drawn=0;
   for(const el of document.querySelectorAll('#map img.leaflet-tile,canvas')){
     if(!inView(el)||!visible(el))continue;
     const r=el.getBoundingClientRect();
     try{
       const t=document.createElement('canvas');t.width=Math.max(1,Math.round(r.width));t.height=Math.max(1,Math.round(r.height));
       const tx=t.getContext('2d');tx.drawImage(el,0,0,t.width,t.height);
       t.toDataURL();
       x.drawImage(t,r.left,r.top,r.width,r.height);drawn++;
     }catch(e){}
   }
   return drawn?{data:compress(c),status:'fallback'}:{data:null,status:'unavailable'};
 }catch(e){return {data:null,status:'unavailable'}}
}

// Sending
let flushing=null,flushAgain=false;
const delivered=new Set();
async function request(url,opts,session){
 const a=app(),ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),15000);
 try{
   const r=await fetch(url,{...opts,signal:ctl.signal,headers:{apikey:a.key,Authorization:'Bearer '+session.access_token,...(opts.headers||{})}});
   let body=null;const txt=await r.text();
   try{body=txt?JSON.parse(txt):null}catch(e){body={message:txt}}
   return {ok:r.ok,status:r.status,body:body||{}};
 }finally{clearTimeout(t)}
}
function isDuplicate(r,kind){
 if(r.ok)return false;
 const b=r.body||{};
 if(kind==='row')return b.code==='23505'&&/problem_reports_pkey/.test(String(b.message||'')+' '+String(b.details||''));
 return [400,409].includes(r.status)&&(String(b.statusCode)==='409'||String(b.error||'').toLowerCase()==='duplicate'||/already exists|duplicate/i.test(String(b.message||'')));
}
async function getSession(){
 const a=app(),c=current();
 if(!a||!c||!c.user||!a.sb)return null;
 const result=await timeout(a.sb.auth.getSession(),6000);
 const s=result&&result.data&&result.data.session;
 const now=current();
 if(!s||!s.user||!s.access_token||!now||!now.user||s.user.id!==now.user.id)return null;
 return s;
}
async function sendOne(r){
 const session=await getSession();
 if(!session||session.user.id!==r.row.user_id)throw new Error('sign in required');
 const a=app();
 if(r.screenshot&&!r.uploaded){
   const path=r.row.screenshot_path.split('/').map(encodeURIComponent).join('/');
   const up=await request(a.url+'/storage/v1/object/problem-reports/'+path,{
     method:'POST',headers:{'Content-Type':'image/jpeg','x-upsert':'false','cache-control':'max-age=3600'},
     body:dataBlob(r.screenshot)
   },session);
   if(!up.ok&&!isDuplicate(up,'image'))throw new Error('screenshot not saved');
   r.uploaded=true;await storeReport(r);
 }
 const c=current();
 if(!c||!c.user||c.user.id!==r.row.user_id)throw new Error('account changed');
 const ins=await request(a.url+'/rest/v1/problem_reports',{
   method:'POST',headers:{'Content-Type':'application/json','Prefer':'return=minimal'},
   body:JSON.stringify(r.row)
 },session);
 if(!ins.ok&&!isDuplicate(ins,'row'))throw new Error('report not saved');
 await removeReport(r.id);
 delivered.add(r.id);
}
async function drain(){
 if(!navigator.onLine)return;
 const c=current();if(!c||!c.user)return;
 const list=(await allReports()).filter(r=>r.row.user_id===c.user.id);
 for(const r of list){
   if(!navigator.onLine)break;
   const now=current();if(!now||!now.user||now.user.id!==r.row.user_id)break;
   try{await sendOne(r)}catch(e){break}
 }
}
function flush(){
 if(flushing){flushAgain=true;return flushing}
 flushing=(async()=>{
   do{
     flushAgain=false;
     try{
       if(navigator.locks&&navigator.locks.request)await navigator.locks.request('fp-problem-reports',drain);
       else await drain();
     }catch(e){}
   }while(flushAgain&&navigator.onLine);
 })().finally(()=>{flushing=null;updateConfirmation()});
 return flushing;
}

// Interface
let mainBtn=null,overBtn=null,dialog=null,opening=false,draft=null,previousFocus=null;
const css=[
'#fpReportBtn,#fpReportOverlayBtn{display:inline-flex;align-items:center;justify-content:center;flex:0 0 44px;width:44px;min-width:44px;max-width:44px;height:44px;min-height:44px;padding:0;margin:0;border-radius:50%;border:1px solid transparent;box-shadow:none;background:transparent;touch-action:manipulation}',
'#fpReportBtn{color:#ddd}',
'#fpReportBtn .fpRing,#fpReportOverlayBtn .fpRing{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border:1.5px solid currentColor;border-radius:50%;font:700 17px/1 system-ui,sans-serif;pointer-events:none}',
'#fpReportOverlayBtn{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:3450;background:#fff;color:#333;border-color:#d5d5d5;box-shadow:0 2px 10px #0002}',
'#fpReportOverlayBtn.fpDocked{position:static;right:auto;bottom:auto;align-self:center;box-shadow:none;background:transparent;border-color:transparent;pointer-events:auto}',
'.yv #fpReportOverlayBtn.fpDocked{background:rgba(255,255,255,.95);border-color:#ddd;margin:0 6px 0 auto;width:44px;height:44px;min-width:44px;flex:0 0 44px;padding:0;border-radius:50%}',
'.yv #fpReportOverlayBtn .fpRing{display:flex;flex:0 0 30px;min-width:30px;width:30px;height:30px;padding:0;margin:0}',
'@media(max-width:360px){#app>header{padding:0 8px;gap:4px}#app>header .brand{font-size:16px}#app>header #jobsBtn,#app>header #newBtn{padding:8px 8px}}',
'#fpReportBtn[hidden],#fpReportOverlayBtn[hidden],#fpReportDialog[hidden]{display:none!important}',
'#fpReportDialog{position:fixed;inset:0;z-index:3900;background:#0009;display:flex;align-items:center;justify-content:center;padding:16px;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))}',
'#fpReportDialog *{box-sizing:border-box}',
'#fpReportDialog .fpBox{width:100%;max-width:440px;max-height:100%;overflow:auto;overscroll-behavior:contain;background:#fff;color:#111;border-radius:18px;padding:22px;box-shadow:0 16px 50px #0005;text-align:left;outline:none}',
'#fpReportDialog h2{font-size:24px;line-height:1.2;margin:0 0 14px;letter-spacing:-.2px}',
'#fpReportDialog p{margin:0 0 14px;color:#555;font-size:16px;line-height:1.4}',
'#fpReportDialog .fpShot{display:flex;gap:12px;align-items:center;background:#f5f5f3;border-radius:12px;padding:10px;margin-bottom:18px}',
'#fpReportDialog .fpShot img{width:62px;height:82px;object-fit:contain;background:#e9e9e6;border-radius:6px;flex:0 0 62px}',
'#fpReportDialog .fpShot p{margin:0;font-size:14px}',
'#fpReportDialog label{display:block;color:#111;font-size:16px;font-weight:700;margin:0 0 7px}',
'#fpReportDialog label span{font-weight:400;color:#666}',
'#fpReportDialog textarea{display:block;width:100%;min-height:100px;max-height:180px;resize:vertical;font-family:inherit;font-size:16px;line-height:1.4;border:1.5px solid #cfcfcf;border-radius:10px;padding:12px}',
'#fpReportDialog button{width:100%;min-height:48px;margin-top:10px;border-radius:10px;font-size:16px}',
'#fpReportDialog #fpReportSend{min-height:56px;margin-top:18px;background:#2f9e44;border-color:#2f9e44;color:#fff;font-size:18px}',
'#fpReportDialog #fpReportCancel{background:#fff;border-color:#e6e6e6;color:#333}',
'#fpReportDialog #fpReportDone{min-height:56px;margin-top:20px;background:#111;border-color:#111;color:#fff;font-size:18px}',
'#fpReportDialog .fpCheck{width:52px;height:52px;border-radius:50%;background:#e7f5e9;color:#2b8a3e;display:flex;align-items:center;justify-content:center;font-size:29px;font-weight:800;margin-bottom:14px}',
'#fpReportNotice{position:fixed;z-index:3890;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));background:#111;color:#fff;padding:12px 16px;border-radius:10px;width:max-content;max-width:calc(100% - 32px);text-align:center;pointer-events:none}',
'@media(max-width:480px){#app>header{gap:6px}#fpReportDialog{padding:12px;align-items:flex-end}#fpReportDialog .fpBox{padding:20px}}',
'@media(max-height:600px){#fpReportDialog .fpShot img{height:48px}#fpReportDialog .fpBox{padding:14px}}',
'#prodHead .ph #fpReportOverlayBtn.fpDocked{align-self:flex-start}',
'@media print{#fpReportBtn,#fpReportOverlayBtn,#fpReportDialog,#fpReportNotice{display:none!important}}'
].join('\n');

function makeButton(id){
 const b=document.createElement('button');
 b.type='button';b.id=id;b.setAttribute('data-fp-report','');
 b.setAttribute('aria-label','Report a problem');b.title='Report a problem';
 b.setAttribute('aria-haspopup','dialog');
 b.innerHTML='<span class="fpRing" aria-hidden="true">?</span>';
 b.addEventListener('click',e=>{e.stopPropagation();openReport(b)});
 return b;
}
let noticeTimer=null;
function notice(text){
 let n=$('fpReportNotice');
 if(!n){n=document.createElement('div');n.id='fpReportNotice';n.setAttribute('data-fp-report','');n.setAttribute('role','status');document.body.appendChild(n)}
 n.textContent=text;n.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.hidden=true,4500);
}
function signedIn(){
 const c=current(),a=$('auth');
 return !!(c&&c.user&&(!a||getComputedStyle(a).display==='none'));
}
function updateUI(){
 if(!mainBtn)return;
 const ok=signedIn(),o=ok?overlay():null;
 if(mainBtn.hidden!==!ok)mainBtn.hidden=!ok;
 let target=null;
 if(o&&!o.classList.contains('modal')){
   if(o.classList.contains('yv'))target=o.querySelector('.t');
   else if(o.id==='prod')target=innerWidth<=520?$('prodBar'):(document.querySelector('#prodHead .ph')||$('prodBar'));
   else if(o.id==='jobs')target=o.querySelector('.bar');
 }
 if(target){
   if(overBtn.parentElement!==target){
     if(o.classList.contains('yv')){
       const close=target.querySelector('[data-y="x"]');
       if(close)close.before(overBtn);else target.appendChild(overBtn);
     }else target.appendChild(overBtn);
   }
   if(!overBtn.classList.contains('fpDocked'))overBtn.classList.add('fpDocked');
   if(overBtn.hidden)overBtn.hidden=false;
 }else{
   if(overBtn.parentElement!==document.body)document.body.appendChild(overBtn);
   if(overBtn.classList.contains('fpDocked'))overBtn.classList.remove('fpDocked');
   const hide=!o||!!(o&&o.classList.contains('modal'));
   if(overBtn.hidden!==hide)overBtn.hidden=hide;
 }
 if(!ok&&dialog&&!(draft&&draft.saving))closeReport();
}
function updateConfirmation(){
 if(dialog&&draft&&draft.confirmedQueued&&delivered.has(draft.row.id)){
   $('fpReportTitle').textContent='Thanks, Ivy got it';
   $('fpReportResult').textContent='You can go back to your sketch.';
   draft.confirmedQueued=false;
 }
}

async function openReport(trigger){
 if(opening||dialog||!signedIn())return;
 opening=true;previousFocus=trigger;
 try{
   const c=current();syncLogOwner();
   const snapshot={
     id:uuid(),user_id:c.user.id,rep_email:c.user.email||'',
     sketch_id:c.sketchId||null,screen:screenName(c),step:c.step,
     app_version:'unknown',
     device:navigator.userAgent.slice(0,600),
     screen_size:{width:screen.width,height:screen.height,viewport_width:innerWidth,viewport_height:innerHeight,pixel_ratio:window.devicePixelRatio||1},
     console_logs:logs.slice(-MAXLOG),
     last_send:lastSend(),
     online:navigator.onLine,
     captured_at:new Date().toISOString()
   };
   trigger.setAttribute('aria-busy','true');
   const [shot,version]=await Promise.all([capture(),appVersion()]);
   snapshot.app_version=version;
   const secrets=privateList();
   snapshot.console_logs=snapshot.console_logs.map(l=>({at:l.at,level:l.level,message:redact(l.message,secrets)}));
   snapshot.screenshot_status=shot.status;
   snapshot.screenshot_path=shot.data?c.user.id+'/'+snapshot.id+'.jpg':null;
   if(!signedIn()||current().user.id!==c.user.id)return;
   draft={row:snapshot,screenshot:shot.data,uploaded:false,saving:false};
   showForm();
 }catch(e){
   notice('Could not open the report. Please try again.');
 }finally{
   opening=false;trigger.removeAttribute('aria-busy');
 }
}
function showForm(){
 dialog=document.createElement('div');dialog.id='fpReportDialog';dialog.setAttribute('data-fp-report','');
 dialog.innerHTML='<div class="fpBox" role="dialog" aria-modal="true" aria-labelledby="fpReportTitle" tabindex="-1"><h2 id="fpReportTitle">Report a problem</h2><div class="fpShot"><img id="fpReportPreview" alt="Picture of the screen"><p id="fpReportShotText">A picture of your screen will be sent with this report.</p></div><label for="fpReportText">What happened? <span>(optional)</span></label><textarea id="fpReportText" maxlength="2000" rows="3" placeholder="Tell us what went wrong"></textarea><button type="button" id="fpReportSend">Send</button><button type="button" id="fpReportCancel">Cancel</button></div>';
 document.body.appendChild(dialog);
 const d=draft;
 if(d.screenshot){
   $('fpReportPreview').src=d.screenshot;
   if(d.row.screenshot_status!=='captured')$('fpReportShotText').textContent='Part of the screen could not be pictured. The available picture will be sent with this report.';
 }else{
   $('fpReportPreview').remove();
   $('fpReportShotText').textContent='The screen picture could not be taken. You can still send this report.';
 }
 $('fpReportCancel').onclick=()=>closeReport();
 $('fpReportSend').onclick=submit;
 for(const type of ['pointerdown','mousedown','touchstart','click','wheel'])dialog.addEventListener(type,e=>e.stopPropagation());
 dialog.querySelector('.fpBox').focus({preventScroll:true});
}
async function submit(){
 if(!draft||draft.saving)return;
 const d=draft;
 if(!signedIn()||current().user.id!==d.row.user_id){notice('Please sign in again to send this report.');return}
 d.saving=true;
 d.row.description=$('fpReportText').value.trim().slice(0,2000);
 $('fpReportSend').disabled=true;$('fpReportCancel').disabled=true;$('fpReportText').disabled=true;
 $('fpReportSend').textContent='Sending…';
 const report={id:d.row.id,row:d.row,screenshot:d.screenshot,uploaded:false};
 const saved=await storeReport(report);
 if(navigator.onLine){try{await timeout(flush(),12000)}catch(e){}}
 let still=false;
 try{still=(await allReports()).some(r=>r.id===report.id)}catch(e){still=!delivered.has(report.id)}
 const sent=delivered.has(report.id)||!still;
 d.saving=false;
 if(!dialog)return;
 const box=dialog.querySelector('.fpBox');
 box.innerHTML='<div class="fpCheck" aria-hidden="true">✓</div><h2 id="fpReportTitle"></h2><p id="fpReportResult" role="status"></p><button type="button" id="fpReportDone">Done</button>';
 if(sent){
   $('fpReportTitle').textContent='Thanks, Ivy got it';
   $('fpReportResult').textContent='You can go back to your sketch.';
 }else if(saved==='memory'){
   $('fpReportTitle').textContent='Report not sent yet';
   $('fpReportResult').textContent='This device could not save the report. Keep this page open; we will try to send it again automatically.';
 }else{
   $('fpReportTitle').textContent='Report saved';
   $('fpReportResult').textContent=navigator.onLine?'We could not send it right now. It is saved on this device and will send automatically later.':'You are offline. Your report is saved on this device and will send automatically when you are back online.';
 }
 d.confirmedQueued=!sent;
 $('fpReportDone').onclick=()=>closeReport();
 $('fpReportDone').focus({preventScroll:true});
 updateConfirmation();
}
function closeReport(){
 if(draft&&draft.saving)return;
 if(dialog)dialog.remove();
 dialog=null;draft=null;
 if(previousFocus&&previousFocus.isConnected&&visible(previousFocus))previousFocus.focus({preventScroll:true});
}
addEventListener('keydown',e=>{
 if(!dialog)return;
 e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();closeReport();return}
 if(e.key==='Tab'){
   const f=[...dialog.querySelectorAll('button,textarea,input,[tabindex="0"]')].filter(x=>!x.disabled&&visible(x));
   if(!f.length){e.preventDefault();return}
   const first=f[0],last=f[f.length-1];
   if(e.shiftKey&&(document.activeElement===first||!f.includes(document.activeElement))){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&(document.activeElement===last||!f.includes(document.activeElement))){e.preventDefault();first.focus()}
 }
},true);

function init(){
 const header=document.querySelector('#app>header');if(!header)return;
 const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
 mainBtn=makeButton('fpReportBtn');header.appendChild(mainBtn);
 overBtn=makeButton('fpReportOverlayBtn');overBtn.hidden=true;document.body.appendChild(overBtn);
 let scheduled=false,wasIn=false,lastUser=null;
 const refresh=()=>{
   scheduled=false;
   try{
     updateUI();updateConfirmation();
     const ok=signedIn(),c=current(),id=ok&&c.user?c.user.id:null;
     if(id)syncLogOwner();
     if(ok&&(!wasIn||id!==lastUser))setTimeout(flush,300);
     wasIn=ok;lastUser=id;
   }catch(e){}
 };
 const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(refresh)}};
 new MutationObserver(records=>{
   for(const r of records){
     const t=r.target.nodeType===1?r.target:r.target.parentElement;
     if(t&&t.closest('[data-fp-report]'))continue;
     if(r.type==='childList'||['jobs','prod','meas','pinM','inst','histv','auth'].includes(t&&t.id)||(t&&t.classList&&t.classList.contains('yv'))){schedule();break}
   }
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['style','hidden','class']});
 addEventListener('resize',schedule);
 addEventListener('online',()=>{flush()});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')flush()});
 setInterval(()=>{if(navigator.onLine&&signedIn())flush()},30000);
 refresh();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
