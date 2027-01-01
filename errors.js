// Fence Panda: private error reports. Only fixed diagnostic codes and code locations leave the browser.
// No raw error messages, form values, storage, photos, page URLs, cookies or user details are sent.
(()=>{
'use strict';
try{
 if(window.__fpErrorsLoaded)return;
 window.__fpErrorsLoaded=true;
 const me=document.currentScript;if(!me)return;
 const root=new URL('./',me.src);
 const ENDPOINT='https://xzkcfxxloyzxpvwepxai.supabase.co/rest/v1/rpc/report_client_error';
 const KEY='sb_publishable_RyoC2SOM9UWYyRj5phryRg_T3QTZnXv'; // public publishable key, same as the app
 const FILES=["index.html","draw/index.html","draw/price.js","yard.js","errors.js","sw.js","vendor/leaflet.js","vendor/leaflet.css","vendor/supabase.js","vendor/jspdf.umd.min.js","manifest.webmanifest"];
 const TYPES=['Error','TypeError','ReferenceError','SyntaxError','RangeError','URIError','EvalError','DOMException'];
 const exact={
 "Could not export": "export_failed",
 "That photo could not be opened": "photo_open_failed",
 "That photo could not be saved": "photo_failed",
 "could not load the PDF maker": "pdf_load_failed",
 "fence names": "fence_names",
 "no form": "no_form",
 "link failed": "link_failed",
 "upload failed": "upload_failed",
 "could not start send": "send_failed"
};
 const rules=[
  ['missing_property',/Cannot (read|set) propert(y|ies).*of (undefined|null)|is (undefined|null)|undefined is not an object|can't access property/i],
  ['undefined_variable',/is not defined|Can't find variable/i],
  ['not_function',/is not a function|is not a constructor/i],
  ['syntax_error',/Unexpected (token|end|identifier)|JSON\.parse|is not valid JSON|SyntaxError/i],
  ['network',/Failed to fetch|NetworkError|Load failed|Network request failed|network error/i],
  ['storage_full',/QuotaExceeded|quota.*exceeded|exceeded the quota/i],
  ['permission',/permission denied|row-level security|NotAllowedError|SecurityError/i],
  ['webgl',/WebGL|context lost/i],
  ['stack_overflow',/Maximum call stack|too much recursion/i],
  ['cross_origin',/^Script error\.?$/i],
  ['resize_observer',/^ResizeObserver loop/i]
 ];
 const embedded=parent!==window&&new URLSearchParams(location.search).get('from')==='price';
 let page=location.pathname===root.pathname||location.pathname===root.pathname+'index.html'?'rep':'draw';
 if(!/^\/.*\/draw\/(index\.html)?$/.test(location.pathname)&&page!=='rep')page=me.getAttribute('data-page')==='draw'?'draw':'rep';
 if(embedded)page='price';
 let gate=embedded?'waiting':'open';
 const waiting=[];
 const seen=new Set();
 let count=0;
 const num=n=>Number.isInteger(n)&&n>=0&&n<=10000000?n:0;
 const fileOf=value=>{
   try{
    if(!value)return 'unknown';
    const u=new URL(String(value),location.href);
    if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return 'external';
    let p=u.pathname.slice(root.pathname.length);
    if(p==='')p='index.html';
    if(p==='draw/')p='draw/index.html';
    return FILES.includes(p)?p:'unknown';
   }catch(e){return 'unknown'}
 };
 const locate=f=>{const x=(typeof f==='string'?f:'').match(/(https?:\/\/[^\s()]+?):(\d+):(\d+)\)?\s*$/);return x?{file:fileOf(x[1]),line:num(+x[2]),column:num(+x[3])}:null};
 const codeOf=(message,type)=>{
   if(Object.prototype.hasOwnProperty.call(exact,message))return exact[message];
   for(const [code,re] of rules)if(re.test(message))return code;
   if(type==='TypeError')return 'type_error';
   if(type==='ReferenceError')return 'undefined_variable';
   if(type==='SyntaxError')return 'syntax_error';
   if(type==='RangeError')return 'range_error';
   return 'unknown';
 };
 const device=()=>{
   try{const ua=navigator.userAgent||'';
    if(/iPad|Tablet/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1)||(/Android/i.test(ua)&&!/Mobile/i.test(ua)))return 'tablet';
    if(/Mobi|iPhone|Android/i.test(ua))return 'phone';
    return 'desktop';
   }catch(e){return 'unknown'}
 };
 const send=body=>{
   try{
    if(gate==='closed')return;
    if(navigator.onLine===false)return;
    Promise.resolve(window.fetch(ENDPOINT,{
      method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
      headers:{apikey:KEY,'Content-Type':'application/json'},
      body:JSON.stringify({p:body})
    })).catch(()=>{});
   }catch(e){}
 };
 const report=(kind,err,opt={})=>{
  try{
   if(gate==='closed'||count>=10)return;
   let message='',type='Other',stack='';
   if(typeof err==='string')message=err;
   else if(err&&typeof err==='object'){
     try{message=typeof err.message==='string'?err.message:''}catch(e){}
     try{type=TYPES.includes(err.name)?err.name:'Other'}catch(e){}
     try{stack=typeof err.stack==='string'?err.stack:''}catch(e){}
   }
   if(!message&&typeof opt.message==='string')message=opt.message;
   message=message.slice(0,2000);
   let frames=[];
   if(stack){
     // Remove the error message itself: custom messages can contain text that looks like a stack frame.
     let s=stack.slice(0,12000);
     if(message){const i=s.indexOf(message);if(i>=0&&i<40)s=s.slice(i+message.length)}
     for(const line of s.split('\n')){
       if(!/^\s*at\s/.test(line)&&!/^[^\s@]*@https?:\/\//.test(line))continue;
       const f=locate(line);
       if(f&&FILES.includes(f.file))frames.push(f.file+':'+f.line+':'+f.column);
       if(frames.length>=8)break;
     }
   }
   let source=opt.file?fileOf(opt.file):(frames.length?frames[0].split(':')[0]:'unknown');
   let line=num(opt.line),column=num(opt.column);
   if(!opt.file&&frames.length){const a=frames[0].split(':');line=num(+a[1]);column=num(+a[2])}
   const code=opt.code||codeOf(message,type);
   if(code==='resize_observer')return;
   const body={page,kind,type,code,source,line,column,frames,device:device()};
   const id=JSON.stringify([kind,type,code,source,line,column]);
   if(seen.has(id))return;
   seen.add(id);count++;
   if(gate==='waiting'){waiting.push(body);return}
   send(body);
  }catch(e){}
 };
 window.addEventListener('error',e=>{
  try{
   const t=e.target;
   if(t&&t!==window&&t.tagName){
     if(t.tagName==='SCRIPT'||t.tagName==='LINK'){
       const f=t.tagName==='SCRIPT'?t.src:t.href;
       const known=fileOf(f);
       if(FILES.includes(known)){
         // Use a synthetic report with normalized location.
         reportResource(known);
       }
     }
     return;
   }
   report('error',e.error||e.message||'',{message:e.message,file:e.filename,line:e.lineno,column:e.colno});
  }catch(x){}
 },true);
 function reportResource(file){
   report('resource',null,{code:'resource_load',file:new URL(file,root).href,line:0,column:0});
 }
 window.addEventListener('unhandledrejection',e=>{try{report('rejection',e.reason)}catch(x){}});
 if(embedded)window.addEventListener('message',e=>{
   try{
    const m=e.data;
    if(e.origin!=='https://fencepanda.com'||e.source!==parent||!m||m.type!=='fence-panda-price-lead'||gate!=='waiting')return;
    if(m.test===false){gate='open';waiting.splice(0).forEach(send)}
    else{gate='closed';waiting.length=0}
   }catch(x){}
 });
 const handled=['sync_failed','photo_failed'];
 Object.defineProperty(window,'fpReportError',{value:(code,err)=>{
   try{if(handled.includes(code))report('handled',err,{code})}catch(e){}
 }});
}catch(e){}
})();
