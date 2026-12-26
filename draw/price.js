// Fence Panda: adds "See it in your yard" under the price on the Get My Price page.
// The price form is not changed. This watches for the finished form, then offers the drawing.
// Add data-test to the script tag for a draft: nothing is sent anywhere.
(()=>{
const me=document.currentScript,TEST=me.hasAttribute('data-test'),HERE=new URL('.',me.src),APP=HERE.origin;
const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(36).padStart(2,'0')).join('').slice(0,20);
let info=null,lead=fresh(),done=null;
const read=b=>{const o={};try{if(typeof b==='string'){try{return JSON.parse(b)}catch(e){b=new URLSearchParams(b)}}if(b&&b.forEach)b.forEach((v,k)=>o[k]=v)}catch(e){}return o};
const tag=b=>{try{if(typeof b==='string'){if(/^\s*\{/.test(b)){const o=JSON.parse(b);o.lead=lead;return JSON.stringify(o)}const u=new URLSearchParams(b);u.set('lead',lead);return u.toString()}if(b instanceof FormData||b instanceof URLSearchParams)b.set('lead',lead)}catch(e){}return b};
const hook=u=>/hooks\.zapier\.com/.test(String(u&&u.url||u));
const F=window.fetch;window.fetch=function(u,o){
  // draft only: no real text codes, any code works
  if(TEST&&/\/fp\/v1\//.test(String(u&&u.url||u)))return Promise.resolve(new Response('{"ok":true,"success":true,"sent":true,"valid":true,"verified":true,"approved":true,"status":"approved"}',{status:200,headers:{'Content-Type':'application/json'}}));
  if(!hook(u)||!o||!o.body)return F.apply(this,arguments);info=read(o.body);lead=fresh();done=null;if(TEST)return Promise.resolve(new Response('{"status":"success"}',{status:200}));return F.call(this,u,Object.assign({},o,{body:tag(o.body)}))};
const B=navigator.sendBeacon&&navigator.sendBeacon.bind(navigator);if(B)navigator.sendBeacon=(u,b)=>{if(!hook(u))return B(u,b);lead=fresh();done=null;if(b instanceof Blob){b.text().then(t=>{info=read(t)});return TEST?true:B(u,b)}info=read(b);return TEST?true:B(u,tag(b))};
if(TEST){let q=window.fbq;const quiet=()=>{};try{Object.defineProperty(window,'fbq',{configurable:true,get:()=>quiet,set:v=>{q=v}})}catch(e){window.fbq=quiet}}
// their answer on the price form -> the matching fence in the drawing
const FENCE=[[/grain/i,'grainvinyl',6],[/vinyl/i,'whitevinyl',6],[/cedar/i,'cedar',6],[/alum[^,;]*5/i,'aluminum',5],[/alum/i,'aluminum',4],[/chain/i,'chain',4]];
const pick=t=>{const first=String(t||'').split(/[;|]|,(?!\s*\d)/)[0],m=FENCE.find(f=>f[0].test(first));return m?{mat:m[1],h:m[2]}:null};
const css=document.createElement('style');css.textContent=`
#fp-yard{margin:18px 0;padding:18px;border:2px solid #EAA222;border-radius:8px;background:#fffaf0;color:#14211d}
#fp-calc #fp-yard h3{font-size:22px;font-weight:600;margin:0 0 4px}
#fp-calc #fp-yard p{font-size:15px;line-height:1.45;margin:0 0 14px;color:#4d5b56}
#fp-calc #fp-yard .btn{width:100%}
#fp-yard.done{border-color:#2b8a3e;background:#f1f8f2}
#fp-ov{position:fixed;inset:0;z-index:2147483000;background:#fff;display:flex;flex-direction:column;height:100vh;height:100dvh}
#fp-ov .t{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#282F21;color:#fff;padding:7px 10px;flex:none;font:600 15px/1.2 Inter,system-ui,sans-serif}
#fp-ov .t button,#fp-ov .t a{font:inherit;letter-spacing:0;text-transform:none;min-height:46px;padding:0 14px;border-radius:6px;border:1px solid #ffffff59;background:transparent;color:#fff;text-decoration:none;display:inline-flex;align-items:center;cursor:pointer;white-space:nowrap}
#fp-ov .t a{background:#EAA222;border-color:#EAA222;color:#17121D}
#fp-ov iframe{border:0;width:100%;flex:1;min-height:0;display:block}`;document.head.append(css);
let ov=null;
function close(){if(!ov)return;ov.remove();ov=null;document.documentElement.style.overflow='';panel();const b=document.querySelector('#fp-yard .btn');if(b)b.focus()}
function open(){if(ov)return;ov=document.createElement('div');ov.id='fp-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','See your fence in your yard');
  const tel=document.querySelector('#fp-app a.call[href^="tel:"]'),num=tel&&(tel.textContent.match(/\(\d{3}\) \d{3}-\d{4}/)||[])[0];
  ov.innerHTML='<div class="t"><button type="button">Back to my price</button><a href="'+(num?tel.getAttribute('href').replace(/[^\w:+-]/g,''):'tel:+12603307770')+'">Call '+(num||'(260) 330-7770')+'</a></div><iframe title="Draw your fence" allow="camera"></iframe>';
  ov.querySelector('button').onclick=()=>history.back();ov.querySelector('iframe').src=new URL('./?from=price',HERE);document.body.append(ov);document.documentElement.style.overflow='hidden';history.pushState({fpYard:1},'');ov.querySelector('button').focus();
  if(!TEST&&typeof window.fbq==='function')window.fbq('trackCustom','OpenedYardDrawing')}
addEventListener('popstate',close);addEventListener('keydown',e=>{if(e.key==='Escape'&&ov)history.back()});
addEventListener('message',e=>{if(e.origin!==APP||!ov||e.source!==ov.querySelector('iframe').contentWindow)return;const t=e.data&&e.data.type;
  if(t==='fence-panda-sketch-ready'){const i=info||{};e.source.postMessage({type:'fence-panda-price-lead',test:TEST,lead,name:i.name||'',phone:i.phone||'',email:i.email||'',consent:/yes|true|1|on/i.test(String(i.consent))?'yes':'no',source:String(i.source||''),pick:pick(i.fence)},APP)}
  if(t==='fence-panda-sketch-sent')done={ft:+e.data.ft||0};
  if(t==='fence-panda-sketch-close')history.back()});
function panel(){const app=document.getElementById('fp-app');if(!app||!info)return;const at=app.querySelector('.range,.mo,.tot');if(!at)return;let p=document.getElementById('fp-yard');
  if(!p){p=document.createElement('div');p.id='fp-yard';const n=app.querySelector('.call')||[...app.querySelectorAll('a.btn,button.btn')].find(b=>!b.closest('#fp-yard'));let x=n;while(x&&x.parentElement!==app)x=x.parentElement;x?x.after(p):app.append(p)}
  const k=done?'d':'n';if(p.dataset.k===k)return;p.dataset.k=k;p.className=done?'done':'';
  p.innerHTML=done?'<h3>Your drawing is saved.</h3><p>'+(done.ft?done.ft+' ft of fence. ':'')+'We added it to your estimate.</p><button type="button" class="btn alt">Draw it again</button>':'<h3>Now see it in your yard</h3><p>Type your address, tap your back yard, and see your fence in 3D. It takes about a minute.</p><button type="button" class="btn">See it in my yard</button>';
  p.querySelector('.btn').onclick=open}
const go=()=>{const app=document.getElementById('fp-app');if(!app)return;new MutationObserver(panel).observe(app,{childList:true,subtree:true});
  if(TEST){const b=document.createElement('div');b.style.cssText='background:#EAA222;color:#17121D;font:600 15px/1.35 Inter,system-ui,sans-serif;padding:10px 14px;text-align:center';b.textContent='DRAFT. Nothing is sent. When it asks for a code, type 123456.';document.getElementById('fp-calc').prepend(b)}};
document.readyState==='loading'?addEventListener('DOMContentLoaded',go):go();
})();
