// Fence Panda: adds "See it in your yard" under the price on the Get My Price page.
// The price form is not changed. This watches for the finished form, then offers the drawing.
// Add data-test to the script tag for a draft: nothing is sent anywhere.
(()=>{
const me=document.currentScript,TEST=me.hasAttribute('data-test'),HERE=new URL('.',me.src),APP=HERE.origin;
const fp=(s,d)=>{window.FPAnalytics?FPAnalytics.track(s,d,'get_my_price'):(window.__fpq=window.__fpq||[]).push([s,d,'get_my_price'])};(()=>{const a=document.createElement('script');a.async=true;a.src=new URL('../analytics.js',me.src).href;a.dataset.fpPage='get_my_price';document.head.appendChild(a)})();
const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(36).padStart(2,'0')).join('').slice(0,20);
let info=null,lead=fresh(),done=null,next=null,made=0,who=null,sent='',addr='',priced=false;
const read=b=>{const o={};try{if(typeof b==='string'){try{return JSON.parse(b)}catch(e){b=new URLSearchParams(b)}}if(b&&b.forEach)b.forEach((v,k)=>o[k]=v)}catch(e){}return o};
const tag=b=>{try{if(typeof b==='string'){if(/^\s*\{/.test(b)){const o=JSON.parse(b);o.lead=lead;if(sent)o.update='yes';o.fence=named(o.fence);if(pre)o.footage=o.footage+' ('+pre.d.ft+' ft from their drawing)';return JSON.stringify(o)}const u=new URLSearchParams(b);u.set('lead',lead);if(sent)u.set('update','yes');u.set('fence',named(u.get('fence')));if(pre)u.set('footage',u.get('footage')+' ('+pre.d.ft+' ft from their drawing)');return u.toString()}if(b instanceof FormData||b instanceof URLSearchParams){b.set('lead',lead);if(sent)b.set('update','yes');b.set('fence',named(b.get('fence')));if(pre)b.set('footage',b.get('footage')+' ('+pre.d.ft+' ft from their drawing)')}}catch(e){}return b};
const hook=u=>/hooks\.zapier\.com/.test(String(u&&u.url||u));
const F=window.fetch;window.fetch=function(u,o){
  if(/\/fp\/v1\/send-code/.test(String(u&&u.url||u)))try{const g=k=>(document.getElementById('fp-'+k)||{}).value||'',w={first:g('first').trim(),last:g('last').trim(),phone:g('phone'),email:g('email').trim(),zip:g('zip').trim(),ok:!!(document.getElementById('fp-ok')||{}).checked};if(goodPhone(w.phone)&&w.first){who=w;early1('Asked for a price but has not entered the text code yet')}}catch(e){}
  // draft only: no real text codes, any code works
  if(TEST&&/\/fp\/v1\//.test(String(u&&u.url||u)))return Promise.resolve(new Response('{"ok":true,"success":true,"sent":true,"valid":true,"verified":true,"approved":true,"status":"approved"}',{status:200,headers:{'Content-Type':'application/json'}}));
  if(!hook(u)||!o||!o.body)return F.apply(this,arguments);info=read(o.body);fp('lead_submitted',{stage:'price_lead',has_drawing:!!pre,test:TEST});if(priced){lead=fresh();sent=''}priced=true;done=null;if(pre)setTimeout(savePre,0);if(TEST)return Promise.resolve(new Response('{"status":"success"}',{status:200}));return F.call(this,u,Object.assign({},o,{body:tag(o.body)}))};
const B=navigator.sendBeacon&&navigator.sendBeacon.bind(navigator);if(B)navigator.sendBeacon=(u,b)=>{if(!hook(u))return B(u,b);fp('lead_submitted',{stage:'price_lead',has_drawing:!!pre,test:TEST});if(priced){lead=fresh();sent=''}priced=true;done=null;if(b instanceof Blob){b.text().then(t=>{info=read(t)});return TEST?true:B(u,b)}info=read(b);return TEST?true:B(u,tag(b))};
if(TEST){let q=window.fbq;const quiet=()=>{};try{Object.defineProperty(window,'fbq',{configurable:true,get:()=>quiet,set:v=>{q=v}})}catch(e){window.fbq=quiet}}
// their answer on the price form -> the matching fence in the drawing
// (vinyl and woodgrain use the color they chose)
const FENCE=[[/grain/i,'grainvinyl',6],[/vinyl/i,'whitevinyl',6],[/cedar/i,'cedar',6],[/alum[^,;]*5/i,'aluminum',5],[/alum/i,'aluminum',4],[/chain/i,'chain',4]];
const pick=t=>{const first=String(t||'').split(/\s\+\s|;/)[0],m=FENCE.find(f=>f[0].test(first));return m?{mat:m[1]==='grainvinyl'?COL.g.c[chosen.g][1]:m[1]==='whitevinyl'?COL.v.c[chosen.v][1]:m[1],h:m[2]}:null};
const css=document.createElement('style');css.textContent=`
#fp-yard{margin:18px 0;padding:18px;border:2px solid #EAA222;border-radius:8px;background:#fffaf0;color:#14211d}
#fp-calc #fp-yard h3{font-size:22px;font-weight:600;margin:0 0 4px}
#fp-calc #fp-yard p{font-size:15px;line-height:1.45;margin:0 0 14px;color:#4d5b56}
#fp-calc #fp-yard .btn{width:100%}
#fp-yard.done{border-color:#2b8a3e;background:#f1f8f2}
#fp-calc .fp-col{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:14px;box-sizing:border-box;max-width:100%;min-width:0}
@media(max-width:480px){#fp-calc .fp-col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}#fp-calc .fp-col>span{grid-column:1/-1}}
#fp-calc .fp-col span{flex-basis:100%;font-weight:600;font-size:15px}
#fp-calc .fp-c{box-sizing:border-box;max-width:100%;min-width:0;display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:6px 12px 6px 8px;border:2px solid #dde4e1;border-radius:6px;background:#fff;color:#14211d;font-size:15px;font-weight:500;cursor:pointer}
#fp-calc .fp-c i{flex:none;width:26px;height:26px;border-radius:5px;border:1px solid #0003}
#fp-calc .fp-c[aria-pressed="true"]{border-color:#282F21;background:#F1EFE6;font-weight:600}
#fp-calc #fp-len{display:block;width:100%;text-align:left;padding:16px;border:2px solid #EAA222;border-radius:8px;background:#fffaf0;color:#14211d;cursor:pointer}
#fp-calc #fp-len b{display:block;font-size:18px;font-weight:600}#fp-calc #fp-len small{font-size:15px;color:#4d5b56}
#fp-calc .fp-or{margin:16px 0 8px;font-weight:500}
#fp-calc .fp-white{font-size:15px;margin:0 0 14px}
#fp-calc .fp-c:focus-visible,#fp-calc #fp-len:focus-visible{outline:3px solid #EAA222;outline-offset:2px}
#fp-ov{position:fixed;inset:0;box-sizing:border-box;width:100%;max-width:100%;overflow:hidden;z-index:2147483000;background:#fff;display:flex;flex-direction:column;height:100vh;height:100dvh}
#fp-ov .t{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#282F21;color:#fff;padding:7px 10px;flex:none;font:600 15px/1.2 Inter,system-ui,sans-serif}
#fp-ov .t button,#fp-ov .t a{font:inherit;letter-spacing:0;text-transform:none;min-height:46px;padding:0 14px;border-radius:6px;border:1px solid #ffffff59;background:transparent;color:#fff;text-decoration:none;display:inline-flex;align-items:center;cursor:pointer;white-space:nowrap}
#fp-ov .t a{background:#EAA222;border-color:#EAA222;color:#17121D}
#fp-ov iframe{box-sizing:border-box;border:0;width:100%;max-width:100%;flex:1;min-height:0;display:block}`;document.head.append(css);
// ---- make the price match the drawing: run the same price form out of sight with the drawn footage.
// No prices live in this file, so changing the price form changes both.
const MAX=400; // past this the online ranges run too low, so we do not show one
const NAMES={cedar:h=>'Cedar privacy, 6 ft tall',whitevinyl:h=>'White vinyl privacy, 6 ft tall',grainvinyl:h=>'Wood-grain vinyl, 6 ft tall',aspenvinyl:h=>'Wood-grain vinyl, 6 ft tall',teakvinyl:h=>'Wood-grain vinyl, 6 ft tall',chaivinyl:h=>'Wood-grain vinyl, 6 ft tall',aluminum:h=>'Black aluminum, '+h+' ft tall',chain:h=>h===4?'Chain link, 4 ft, galvanized':''};
const wait=(fn,ms=4000)=>new Promise((ok,no)=>{const t=Date.now(),i=setInterval(()=>{let v;try{v=fn()}catch(e){}if(v){clearInterval(i);ok(v)}else if(Date.now()-t>ms){clearInterval(i);no(new Error('price form'))}},25)});
async function reprice(d){const code=[...document.scripts].find(x=>!x.src&&x.textContent.includes('fp-app')&&x.textContent.includes('fp-first')),i=info||{};if(!code)throw new Error('no form');
  const f=document.createElement('iframe');f.title='Price check';f.inert=true;f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='position:fixed;left:-9999px;top:0;width:600px;height:800px;border:0';document.body.append(f);
  try{const w=f.contentWindow,D=w.document;let got=null;w.fbq=()=>{};w.HTMLElement.prototype.focus=()=>{};w.Element.prototype.scrollIntoView=()=>{};w.scrollTo=()=>{};
    w.fetch=(u,o)=>{if(hook(u)){got=read(o&&o.body);return Promise.resolve(new w.Response('{"status":"success"}'))}return Promise.resolve(new w.Response('{"ok":true,"success":true,"sent":true,"valid":true,"verified":true,"approved":true,"status":"approved"}',{headers:{'Content-Type':'application/json'}}))};
    D.body.innerHTML='<div id="fp-calc"><div id="fp-app"></div></div>';const x=D.createElement('script');x.textContent=code.textContent;D.body.append(x);
    const A=D.getElementById('fp-app'),btn=t=>[...A.querySelectorAll('button')].find(b=>t.test(b.textContent.trim())),opt=()=>[...A.querySelectorAll('.opt')],press=async t=>{const b=await wait(()=>{const q=btn(t);return q&&!q.disabled&&q});b.click()};
    const drawn=NAMES[d.mat]?NAMES[d.mat](d.h):'',want=[...new Set(String(i.fence||'').split(' + ').concat(drawn||[]))].filter(Boolean),name=b=>{const q=b.querySelector('b'),m=b.querySelector('small');return(q?q.textContent:'')+(m?', '+m.textContent:'')};
    await wait(()=>opt().length>3);let n=0;for(const k of want){const b=opt().find(o=>name(o)===k);if(b){b.click();n++}}if(n!==want.length)throw new Error('fence names');
    await press(/^next/i);await press(d.ft<=100?/^Up to 100/:d.ft<=200?/^100 to 200/:d.ft<=300?/^200 to 300/:/^Over 300/);await press(/^next/i);await press(d.gates>2?/^3/:d.gates>0?new RegExp('^'+d.gates+'$'):/^None/);await press(/^yes/i.test(i.old_fence||'')?/^Yes/:/^No old/);await press(/^next/i);
    await wait(()=>D.getElementById('fp-first'));const nm=String(i.name||'').trim().split(/\s+/),put=(k,v)=>{const e=D.getElementById(k);e.value=v;e.dispatchEvent(new w.Event('input',{bubbles:true}))};
    put('fp-first',nm[0]||'Friend');put('fp-last',nm.slice(1).join(' ')||'.');put('fp-phone',i.phone||'');put('fp-email',i.email||'');put('fp-zip',i.zip||'');const c=D.getElementById('fp-ok');if(!c.checked)c.click();
    await press(/see my price/i);await wait(()=>got||!D.getElementById('fp-first')&&A.querySelector('input'));if(!got){const q=A.querySelector('input');q.value='123456';q.dispatchEvent(new w.Event('input',{bubbles:true}));await press(/see my price/i)}
    await wait(()=>got&&A.querySelector('.mo'));return{range:String(got.range||''),monthly:String(got.monthly||''),footage:String(got.footage||''),kids:[...A.children].filter(k=>/^(P|DIV|UL)$/.test(k.tagName)&&!/nav/.test(k.className)).map(k=>document.importNode(k,true)),drawn}}
  finally{f.remove()}}
// put the matching price on the page in place of the first one
function show(d,p){const app=document.getElementById('fp-app'),call=app.querySelector('a.call');if(!call)return false;const big=d.ft>MAX,kids=[...app.children].filter(k=>k!==call&&k.id!=='fp-yard'&&!/nav/.test(k.className)&&!k.querySelector('.btn'));
  if(!big&&!p)return false;const nw=p?p.kids:[];kids.forEach(k=>{if(!big||/\b(aslow|mo|dn|tot|fine|fp-white)\b/.test(k.className))k.remove()});
  if(big){const t=document.createElement('p');t.className='tot';t.textContent='Your yard needs more fence than our online prices cover. We will give you an exact price at your free on-site measure.';(app.querySelector('.sub')||app.firstChild).after(t)}
  else{nw.filter(k=>!/\bfine\b/.test(k.className)).forEach(k=>call.before(k));let at=document.getElementById('fp-yard')||call;nw.filter(k=>/\bfine\b/.test(k.className)).forEach(k=>{at.after(k);at=k})}
  const sub=app.querySelector('.sub');if(sub){const t=sub.textContent.replace(/,?\s*(up to 100|100 to 200|200 to 300|over 300) ft.*$/i,'').replace(/,?\s*\d+ ft from your drawing$/,'');sub.textContent=t+', '+d.ft+' ft from your drawing'}
  return true}
const NOTE=d=>{const o=[];if(d.ft<=MAX&&!(/^(tan|sand|adobe|lightgray|ashgray|darkgray)vinyl$/.test(d.mat)&&/White vinyl/.test(info&&info.fence||''))&&!(NAMES[d.mat]&&NAMES[d.mat](d.h)))o.push('You picked '+d.label+'. That can change the price, so we confirm it at your free measure.');if(d.ft<=MAX&&(d.gates>1||d.wide))o.push('The price includes one walk gate. Extra or wider gates are added at your free measure.');return o};
// ---- save the lead early, so we still have it if they quit
const goodPhone=p=>/^[2-9]\d{2}[2-9]\d{6}$/.test(String(p||'').replace(/\D/g,'').replace(/^1(?=\d{10}$)/,''));
const from=(()=>{const q=new URLSearchParams(location.search),r=document.referrer;return q.get('utm_source')||(q.get('fbclid')?'facebook':/facebook|instagram/.test(r)?'facebook (referrer)':'')})();
let kinds='';
function early1(stage){if(!who||priced)return;const key=[stage,who.phone,addr].join('|');if(key===sent)return;const upd=!!sent;sent=key;fp('lead_submitted',{stage:'early_lead',has_drawing:!!pre,test:TEST});if(TEST)return;const hookUrl=me.dataset.hook||HOOK();if(!hookUrl)return;
  F.call(window,hookUrl,{method:'POST',keepalive:true,body:new URLSearchParams({name:(who.first+' '+who.last).trim(),phone:who.phone,email:who.email||'',zip:who.zip||'',fence:named(kinds),footage:pre?pre.d.ft+' ft from their drawing':'',consent:who.ok?'yes':'no',source:from,lead,stage,address:addr,update:upd?'yes':''})}).catch(()=>{})}
const HOOK=()=>{const s=[...document.scripts].find(x=>!x.src&&x.textContent.includes('fp-first'));return s&&(s.textContent.match(/https:\/\/hooks\.zapier\.com\/hooks\/catch\/[\w/]+/)||[])[0]};
// one screen: name, phone and address open the yard. So after they draw, the contact step is already done and goes straight to the text code.
let auto=false;
const AGREE=b=>'By tapping '+b+', you agree Fence Panda can call and text you about your fence at this number, including automated calls and texts. Agreeing is not required to buy. Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help.';
function fill(app){const a=document.getElementById('fp-first');if(!a||a.dataset.f)return;a.dataset.f=1;const c=document.getElementById('fp-ok');
  if(c){const l=c.closest('label');if(!c.checked)c.click();if(l){l.style.display='none';const p=document.createElement('p');p.className='fine fp-agree';p.innerHTML=AGREE('See my price');l.after(p)}}
  if(!who)return;['first','last','phone','email','zip'].forEach(k=>{const e=document.getElementById('fp-'+k);if(e&&!e.value&&who[k]){e.value=who[k];e.dispatchEvent(new Event('input',{bubbles:true}))}});
  if(!auto&&pre&&who.last&&who.zip&&goodPhone(who.phone)){auto=true;const b=[...app.querySelectorAll('button')].find(q=>/see my price/i.test(q.textContent));if(b)setTimeout(()=>b.click(),0)}}
// ---- colors on the first question. Pictures are Fence Panda's own, tinted to Homeland's colors.
const COL={v:{t:'Vinyl color',on:/^White vinyl/,c:[['White','whitevinyl','#f1f0eb'],['Tan','tanvinyl','#cbb495',225],['Sand','sandvinyl','#e4d5b7',225],['Adobe','adobevinyl','#9e906c',225],['Light gray','lightgrayvinyl','#9c9c9c',225],['Ash gray','ashgrayvinyl','#897575',225],['Dark gray','darkgrayvinyl','#626565',225]]},g:{t:'Woodgrain color',on:/^Wood-grain/,c:[['Mocha walnut','grainvinyl','#795642'],['Aspen latte','aspenvinyl','#c0b7b0',150],['Green teak','teakvinyl','#75644e',112],['Chai gray','chaivinyl','#969294',138]]}};
const chosen={v:0,g:0},cache={};
const tint=(img,c,done)=>{const k=c[1];if(!c[3])return done(null);if(cache[k])return done(cache[k]);const i=new Image();i.onload=()=>{try{const v=document.createElement('canvas');v.width=i.naturalWidth;v.height=i.naturalHeight;const x=v.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,v.width,v.height),p=d.data,h=[1,3,5].map(n=>parseInt(c[2].slice(n,n+2),16));for(let n=0;n<p.length;n+=4){const l=(p[n]*.3+p[n+1]*.59+p[n+2]*.11)/c[3];for(let q=0;q<3;q++)p[n+q]=Math.min(255,h[q]*l)}x.putImageData(d,0,0);done(cache[k]=v.toDataURL())}catch(e){done(null)}};i.src=img.dataset.o};
const label=b=>{const q=b.querySelector('b');return q?q.dataset.o||q.textContent:''};
function colors(app){const cards=[...app.querySelectorAll('.opt[data-k="fences"]')];if(!cards.length)return;Object.keys(COL).forEach(k=>{const C=COL[k],card=cards.find(b=>C.on.test(label(b)));if(!card)return;const c=C.c[chosen[k]],img=card.querySelector('img'),b=card.querySelector('b'),on=card.getAttribute('aria-pressed')==='true';
    if(k==='v'&&!b.dataset.o){b.dataset.o=b.textContent;b.textContent='Vinyl privacy'}
    if(img&&img.dataset.k!==c[1]){img.dataset.o=img.dataset.o||img.src;img.dataset.k=c[1];tint(img,c,u=>{if(img.dataset.k===c[1])img.src=u||img.dataset.o})}
    let row=app.querySelector('.fp-col[data-c="'+k+'"]');if(!on){if(row)row.remove();return}
    if(!row){row=document.createElement('div');row.className='fp-col';row.dataset.c=k;const grid=card.parentElement,prev=[...app.querySelectorAll('.fp-col')].pop();(prev||grid).after(row)}
    if(row.dataset.n===String(chosen[k]))return;row.dataset.n=chosen[k];row.innerHTML='<span>'+C.t+'</span>'+C.c.map((q,n)=>'<button type="button" class="fp-c" aria-pressed="'+(n===chosen[k])+'" data-n="'+n+'"><i style="background:'+q[2]+'"></i>'+q[0]+'</button>').join('');
    row.onclick=e=>{const q=e.target.closest('.fp-c');if(!q)return;chosen[k]=+q.dataset.n;colors(app);const f=row.querySelector('[data-n="'+chosen[k]+'"]');if(f)f.focus()}})}
// fence names with the chosen color, for the lead and the price screen
const named=t=>String(t||'').replace(/White vinyl privacy/g,'Vinyl privacy ('+COL.v.c[chosen.v][0]+')').replace(/Wood-grain vinyl(?! \()/g,'Wood-grain vinyl ('+COL.g.c[chosen.g][0]+')');
// ---- "About how long?": let them draw it instead of guessing
let pre=null;
const LEN=[[100,/^Up to 100/],[200,/^100 to 200/],[300,/^200 to 300/],[1e9,/^Over 300/]];
function lengthStep(app){if(document.getElementById('fp-len'))return;const o=[...app.querySelectorAll('.opt')].find(b=>/^Up to 100/.test(b.textContent.trim()));if(!o)return;const p=document.createElement('button');p.type='button';p.id='fp-len';
  p.innerHTML=pre?'<b>'+pre.d.ft+' ft from your drawing</b><small>Tap to draw it again</small>':'<b>Draw it on a map</b><small>Tap the corners on a map. See the footage and your fence in 3D.</small>';p.onclick=()=>open(true);const g=o.parentElement;g.before(p);if(!pre){const q=document.createElement('p');q.className='fp-or';q.textContent='Or take a guess:';g.before(q)}}
function matchFamily(){const app=document.getElementById('fp-app'),family=Object.keys(COL).find(k=>COL[k].c.some(c=>c[1]===pre.d.mat));if(!app||!family)return;
 const selected=kinds?kinds.split(' + '):[];if(selected.some(t=>COL[family].on.test(t))||!selected.some(t=>Object.keys(COL).some(k=>COL[k].on.test(t))))return;
 const goTo=d=>{const b=app.querySelector('[data-go="'+d+'"]');if(!b||b.disabled)return false;b.click();return true};
 if(!app.querySelector('#fp-len')&&![...app.querySelectorAll('.opt')].some(b=>/^Up to 100/.test(b.textContent.trim())))return;
 if(!goTo(-1))return;const cards=()=>[...app.querySelectorAll('.opt[data-k="fences"]')],target=cards().find(b=>COL[family].on.test(label(b)));
 if(target){if(target.getAttribute('aria-pressed')!=='true')target.click();for(const k of Object.keys(COL))if(k!==family){const b=cards().find(b=>COL[k].on.test(label(b))&&b.getAttribute('aria-pressed')==='true');if(b)b.click()}}
 goTo(1);panel()}
async function useDrawing(){matchFamily();const app=document.getElementById('fp-app'),btn=t=>[...app.querySelectorAll('button:not(#fp-len)')].find(b=>t.test(b.textContent.trim())),b=btn(LEN.find(l=>pre.d.ft<=l[0])[1]);if(!b)return;if(b.getAttribute('aria-pressed')!=='true')b.click();
  try{await wait(()=>{const n=btn(/^next/i);return n&&!n.disabled&&n});btn(/^next/i).click();await wait(()=>btn(/^None$/));const g=pre.d.gates,q=btn(g>2?/^3\+?$/:g>0?new RegExp('^'+g+'$'):/^None$/);if(q&&q.getAttribute('aria-pressed')!=='true')q.click()}catch(e){}
  app.scrollIntoView({block:'nearest',inline:'nearest'});steady()}
// the drawing they made before the price, saved with the contact info once the price form is sent
const API='https://xzkcfxxloyzxpvwepxai.supabase.co/rest/v1/rpc/submit_homeowner_sketch',KEY='sb_publishable_RyoC2SOM9UWYyRj5phryRg_T3QTZnXv',t0=Date.now();
const words=p=>p?p.footage+': '+named(p.range)+', as low as '+p.monthly+'/mo':'';
async function savePre(){const u=pre,i=info,id=lead;let p=null,over=u.d.ft>MAX;const nm=NAMES[u.d.mat]?NAMES[u.d.mat](u.d.h):'';u.need=!over&&nm&&!String(i.fence||'').includes(nm);
  if(u.need)try{p=await reprice(u.d)}catch(e){}
  if(!TEST){const src={lead:id,consent:/yes/i.test(String(i.consent))?'yes':'no'};if(i.source)src.utm_source=String(i.source).slice(0,200);if(over)src.price='No online price shown, over '+MAX+' ft';else if(p)src.price=words(p);
    const body=JSON.stringify({p:{...u.drawing,name:i.name,phone:i.phone,email:i.email||'',source:src,consent:'Get My Price form: '+(src.consent==='yes'?'YES':'NO')+' to calls and texts',website:'',secs:Math.round((Date.now()-t0)/1000)}});
    const post=()=>F.call(window,API,{method:'POST',keepalive:body.length<60000,headers:{apikey:KEY,'Content-Type':'application/json'},body}).then(x=>x.json()).then(x=>{if(!x.ok)throw 0});post().catch(()=>setTimeout(()=>post().catch(()=>{}),3000))}
  try{await wait(()=>document.querySelector('#fp-app a.call')&&document.querySelector('#fp-app .mo,#fp-app .tot'),15000)}catch(e){return}
  if(info!==i)return;done={ft:u.d.ft,big:over,ok:true,notes:[]};
  if(over||p)done.ok=show(u.d,p);else{const s=document.querySelector('#fp-app .sub');if(s)s.textContent=feet(s.textContent,u.d.ft);if(u.need)done.ok=false}
  done.notes=done.ok?NOTE(u.d):[];panel()}
const feet=(t,n)=>t.replace(/,?\s*(up to 100|100 to 200|200 to 300|over 300) ft.*$/i,'').replace(/,?\s*\d+ ft from your drawing$/,'')+', '+n+' ft from your drawing';
// price screen: say which color, and be honest that the vinyl range is for white
function priceNames(app){if(!app.querySelector('.mo,.tot'))return;const wn=app.querySelector('.fp-white');if(wn){if(!chosen.v||!/White vinyl/i.test(info&&info.fence||''))wn.remove();else{const txt='The vinyl price shown is for white. '+COL.v.c[chosen.v][0]+' can cost more, and we will give you that price at your free measure.';if(wn.textContent!==txt)wn.textContent=txt}}const w=document.createTreeWalker(app,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(/White vinyl privacy|Wood-grain vinyl(?! \()/.test(n.data)&&!n.parentElement.closest('#fp-yard'))n.data=named(n.data);
  if(chosen.v&&/White vinyl/i.test(info&&info.fence||'')&&!app.querySelector('.fp-white')&&app.querySelector('.mo')){const p=document.createElement('p');p.className='fp-white';p.textContent='The vinyl price shown is for white. '+COL.v.c[chosen.v][0]+' can cost more, and we will give you that price at your free measure.';const t=[...app.querySelectorAll('.tot')].pop()||app.querySelector('.mo');t.after(p)}}
let ov=null,savedOverflow='';
function steady(){if(window.scrollX||document.documentElement.scrollLeft||document.body.scrollLeft)window.scrollTo({left:0,top:window.scrollY,behavior:'instant'});window.dispatchEvent(new Event('resize'))}
function close(){if(!ov)return;ov.remove();ov=null;document.documentElement.style.overflow=savedOverflow;panel();const b=document.querySelector('#fp-yard .btn');if(b)b.focus({preventScroll:true});steady();requestAnimationFrame(()=>{if(!ov)steady()})}
let early=false;
function open(e){if(ov)return;early=e===true;ov=document.createElement('div');ov.id='fp-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','See your fence in your yard');
  const tel=document.querySelector('#fp-app a.call[href^="tel:"]'),num=tel&&(tel.textContent.match(/\(\d{3}\) \d{3}-\d{4}/)||[])[0];
  ov.innerHTML='<div class="t"><button type="button">'+(early?'Back':'Back to my price')+'</button><a href="'+(num?tel.getAttribute('href').replace(/[^\w:+-]/g,''):'tel:+12603307770')+'">Call '+(num||'(260) 330-7770')+'</a></div><iframe title="Draw your fence" allow="camera"></iframe>';
  ov.querySelector('button').onclick=()=>history.back();ov.querySelector('iframe').src=new URL('./?from=price'+(early?'&step=length':''),HERE);document.body.append(ov);savedOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';history.pushState({fpYard:1},'');ov.querySelector('button').focus({preventScroll:true});
  if(!TEST&&typeof window.fbq==='function')window.fbq('trackCustom','OpenedYardDrawing')}
addEventListener('popstate',close);addEventListener('keydown',e=>{if(e.key==='Escape'&&ov)history.back()});
addEventListener('message',e=>{if(e.origin!==APP||!ov||e.source!==ov.querySelector('iframe').contentWindow)return;const t=e.data&&e.data.type;
  if(t==='fence-panda-sketch-ready'){if(early){e.source.postMessage({type:'fence-panda-price-lead',pre:true,test:TEST,pick:pick(first),name:who?(who.first+' '+who.last).trim():'',phone:who?who.phone:''},APP);return}const i=info||{};e.source.postMessage({type:'fence-panda-price-lead',test:TEST,lead,name:i.name||'',phone:i.phone||'',email:i.email||'',consent:/yes|true|1|on/i.test(String(i.consent))?'yes':'no',source:String(i.source||''),pick:pick(i.fence)},APP)}
  if(t==='fence-panda-price-check'){const q=e.data,src=e.source,d={ft:Math.max(0,Math.round(+q.ft||0)),gates:+q.gates||0,wide:!!q.wide,mat:String(q.mat||''),h:+q.h||0,label:String(q.label||'').slice(0,60)};
    Object.keys(COL).forEach(k=>{const n=COL[k].c.findIndex(c=>c[1]===d.mat);if(n>=0)chosen[k]=n});
    const back=(p,x)=>{next={d,p};src.postMessage({type:'fence-panda-price-ready',price:x},APP)};
    if(d.ft>MAX)back(null,'No online price shown, over '+MAX+' ft');else reprice(d).then(p=>back(p,words(p)),()=>back(null,''))}
  if(t==='fence-panda-sketch-sent'){done={ft:+e.data.ft||0,notes:[],ok:false};if(next&&next.d.ft===done.ft){done.ok=show(next.d,next.p);done.big=next.d.ft>MAX;done.notes=done.ok?NOTE(next.d):[]}}
  if(t==='fence-panda-contact'&&early){const q=e.data,n=String(q.name||'').trim().replace(/\s+/g,' ').slice(0,100),i=n.indexOf(' ');if(n&&goodPhone(q.phone)){addr=String(q.address||'').slice(0,250);who={first:i<0?n:n.slice(0,i),last:i<0?'':n.slice(i+1),phone:String(q.phone),email:who?who.email:'',zip:(addr.match(/\b\d{5}\b(?!.*\b\d{5}\b)/)||[''])[0],ok:true};early1('Started drawing their fence')}}
  if(t==='fence-panda-drawing'&&early){const q=e.data,w=q.drawing||{},ft=Math.max(1,Math.round(+w.ft||0));pre={d:{ft,gates:(w.gates||[]).length,wide:!!q.wide,mat:String(q.mat||''),h:+q.h||0,label:String(q.label||'').slice(0,60)},drawing:w};Object.keys(COL).forEach(k=>{const n=COL[k].c.findIndex(c=>c[1]===pre.d.mat);if(n>=0)chosen[k]=n});early1('Drew their fence but has not asked for the price yet');history.back();setTimeout(()=>{const l=document.getElementById('fp-len');if(l)l.remove();const o=document.querySelector('.fp-or');if(o)o.remove();useDrawing()},60)}
  if(t==='fence-panda-sketch-close')history.back()});
let first='';
function panel(){const app=document.getElementById('fp-app');if(!app)return;const f1=app.querySelector('.opt[data-k="fences"]');if(f1){const on=app.querySelector('.opt[data-k="fences"][aria-pressed="true"]');first=on?label(on)+', '+(on.querySelector('small')||{}).textContent:'';kinds=[...app.querySelectorAll('.opt[data-k="fences"][aria-pressed="true"]')].map(q=>label(q)+', '+(q.querySelector('small')||{}).textContent).join(' + ');colors(app)}lengthStep(app);fill(app);if(!info)return;priceNames(app);const at=app.querySelector('.range,.mo,.tot');if(!at)return;let p=document.getElementById('fp-yard');
  if(!p){p=document.createElement('div');p.id='fp-yard';const n=app.querySelector('.call')||[...app.querySelectorAll('a.btn,button.btn')].find(b=>!b.closest('#fp-yard'));let x=n;while(x&&x.parentElement!==app)x=x.parentElement;x?x.after(p):app.append(p)}
  const k=done?'d'+(done.n=done.n||++made):'n';if(p.dataset.k===k)return;p.dataset.k=k;p.className=done?'done':'';fp('price_shown',{has_drawing:!!done,ft:done&&done.ft?done.ft:0,over_max:!!(done&&done.big)});
  p.innerHTML=done?'<h3>Your drawing is saved.</h3><p>'+(done.ft?done.ft+' ft of fence. ':'')+(done.big?'We added it to your estimate.':done.ok?'The price above now matches your drawing.':'We will confirm your price for that length at your free measure.')+'</p>'+done.notes.map(n=>'<p>'+n.replace(/[<>&]/g,'')+'</p>').join('')+'<button type="button" class="btn alt">Draw it again</button>':'<h3>Now see it in your yard</h3><p>Type your address, tap the corners of your fence, and see it in 3D.</p><button type="button" class="btn">See it in my yard</button>';
  p.querySelector('.btn').onclick=open}
const go=()=>{const app=document.getElementById('fp-app');if(!app)return;new MutationObserver(panel).observe(app,{childList:true,subtree:true});panel();
  if(TEST){const b=document.createElement('div');b.style.cssText='background:#EAA222;color:#17121D;font:600 15px/1.35 Inter,system-ui,sans-serif;padding:10px 14px;text-align:center';b.textContent='DRAFT. Nothing is sent. When it asks for a code, type 123456.';document.getElementById('fp-calc').prepend(b)}};
document.readyState==='loading'?addEventListener('DOMContentLoaded',go):go();
})();
