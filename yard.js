// Fence Panda "see it in the yard": puts the drawn fence into a photo of the yard, to scale.
// 1) The person taps the fence corners they can see. 2) solve() finds where the camera stood, which way it pointed and how it tilted.
// 3) render() draws the fence as real 3D parts (feet) through that same camera. No drawing? They can tap the ground by hand instead.
(function(){
const EYE=5.2,R2=Math.PI/180;
const STYLES=[
 {id:'cedar',name:'Cedar',hs:[6],kind:'board',c:[178,126,80],gap:8},
 {id:'whitevinyl',name:'White vinyl',hs:[6],kind:'vinyl',c:[222,223,221],gap:8},
 // Homeland Vinyl colors, read from their printed color chart
 {id:'adobevinyl',name:'Adobe vinyl',hs:[6],kind:'vinyl',c:[158,144,108],gap:8},
 {id:'darkgrayvinyl',name:'Dark gray vinyl',hs:[6],kind:'vinyl',c:[98,101,101],gap:8},
 {id:'grainvinyl',name:'Mocha walnut vinyl',hs:[6],kind:'vinyl',c:[121,86,66],grain:1,gap:8},
 {id:'aspenvinyl',name:'Aspen latte vinyl',hs:[6],kind:'vinyl',c:[192,183,176],grain:1,gap:8},
 {id:'teakvinyl',name:'Green teak vinyl',hs:[6],kind:'vinyl',c:[117,100,78],grain:1,gap:8},
 {id:'chaivinyl',name:'Chai gray vinyl',hs:[6],kind:'vinyl',c:[150,146,148],grain:1,gap:8},
 {id:'aluminum',name:'Black aluminum',hs:[4,5],kind:'rail',c:[30,31,33],gap:6},
 {id:'blackchain',name:'Black chain link',hs:[4,5],kind:'mesh',c:[32,33,35],gap:10},
 {id:'chain',name:'Galvanized chain link',hs:[4,5],kind:'mesh',c:[172,177,181],gap:10}];
const styleOf=id=>STYLES.find(s=>s.id===id)||STYLES[0];
const rnd=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const focal=(W,H,f35)=>(f35||26)/43.27*Math.hypot(W,H);
// ---- camera. World: X right, Y up, Z forward from the spot the camera stands on (feet). cam={f,pitch(down +),roll,C,W,H}
function toCam(k,X,Y,Z){const s=Math.sin(k.pitch),c=Math.cos(k.pitch),y=Y-k.C;return[X,y*c+Z*s,Z*c-y*s]}
function toPix(k,q){const u=k.f*q[0]/q[2],v=-k.f*q[1]/q[2],s=Math.sin(k.roll||0),c=Math.cos(k.roll||0);return[k.W/2+u*c-v*s,k.H/2+u*s+v*c]}
const ray=(k,p)=>{const a=p[0]-k.W/2,b=p[1]-k.H/2,s=Math.sin(k.roll||0),c=Math.cos(k.roll||0);return[(a*c+b*s)/k.f,-(-a*s+b*c)/k.f,1]};
// where a photo spot sits on flat ground; null when it is above the horizon
function toGround(k,p){const r=ray(k,p),s=Math.sin(k.pitch),c=Math.cos(k.pitch),dy=r[1]*c-s,dz=r[1]*s+c;if(dy>-0.004)return null;const t=-k.C/dy;return[r[0]*t,dz*t]}
const place=(P,p)=>{const dx=p[0]-P.x,dy=p[1]-P.y,s=Math.sin(P.yaw),c=Math.cos(P.yaw);return[dx*c-dy*s,dx*s+dy*c]};
// ---- find the camera from tapped corners (marks: {p:[east,north] ft, uv}) and tapped spots along a section ({a,b,uv})
function solve(marks,W,H,f35,start){
  const f0=focal(W,H,f35),sg=Math.max(W,H)*.004,pts=marks.filter(m=>m.p),lns=marks.filter(m=>m.a);
  const un=v=>({x:v[0],y:v[1],yaw:v[2],pitch:v[3],roll:v[4],C:v[5],f:f0*Math.exp(v[6]),W,H});
  const res=v=>{const P=un(v),o=[(P.C-EYE)/.45,P.roll/(1.5*R2),v[6]/(f35?.015:.07),P.pitch/(18*R2)];
    pts.forEach(m=>{const g=place(P,m.p),q=toCam(P,g[0],0,g[1]);if(q[2]<.5){o.push(400+60*(.5-q[2]),400);return}const s=toPix(P,q);o.push((s[0]-m.uv[0]*W)/sg,(s[1]-m.uv[1]*H)/sg)});
    lns.forEach(m=>{const A=place(P,m.a),B=place(P,m.b),a=toCam(P,A[0],0,A[1]),b=toCam(P,B[0],0,B[1]),n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],r=ray(P,[m.uv[0]*W,m.uv[1]*H]);
      o.push((n[0]*r[0]+n[1]*r[1]+n[2])/(Math.hypot(n[0],n[1])||1e-9)*P.f/sg);
      const g=toGround(P,[m.uv[0]*W,m.uv[1]*H]);if(!g){o.push(300);return}const L2=(B[0]-A[0])**2+(B[1]-A[1])**2,t=((g[0]-A[0])*(B[0]-A[0])+(g[1]-A[1])*(B[1]-A[1]))/L2;o.push(t<-.05?(-.05-t)*60:t>1.05?(t-1.05)*60:0)});
    return o};
  const cost=r=>r.reduce((s,x)=>s+x*x,0),N=7,D=[.01,.01,1e-4,1e-4,1e-4,1e-3,1e-4];
  const lm=(v,it)=>{let r=res(v),c=cost(r),la=.01;for(let n=0;n<it;n++){const J=[];for(let j=0;j<N;j++){const w=v.slice();w[j]+=D[j];const q=res(w);J.push(q.map((x,i)=>(x-r[i])/D[j]))}
      const A=J.map(a=>J.map(b=>a.reduce((s,x,i)=>s+x*b[i],0))),g=J.map(a=>a.reduce((s,x,i)=>s+x*r[i],0));let ok=false;
      for(let t=0;t<7;t++){const M=A.map((a,i)=>a.map((x,j)=>i===j?x*(1+la)+1e-9:x).concat(-g[i]));
        for(let i=0;i<N;i++){let p=i;for(let q=i+1;q<N;q++)if(Math.abs(M[q][i])>Math.abs(M[p][i]))p=q;[M[i],M[p]]=[M[p],M[i]];if(Math.abs(M[i][i])<1e-14)M[i][i]=1e-14;for(let q=0;q<N;q++)if(q!==i){const k=M[q][i]/M[i][i];for(let j=i;j<=N;j++)M[q][j]-=k*M[i][j]}}
        const w=v.map((x,i)=>x+M[i][N]/M[i][i]);w[3]=Math.max(-.7,Math.min(1.2,w[3]));const q=res(w),d=cost(q);if(d<c&&isFinite(d)){const gain=(c-d)/c;v=w;r=q;c=d;la=Math.max(1e-7,la/5);ok=gain>1e-9;break}la*=6}
      if(!ok)break}return{v,c}};
  if(pts.length*2+lns.length<5||pts.length<2)return null;
  let best=null;if(start)best=lm([start.x,start.y,start.yaw,start.pitch,start.roll,start.C,Math.log(start.f/f0)],25);
  else{const mx=pts.reduce((s,m)=>s+m.p[0],0)/pts.length,my=pts.reduce((s,m)=>s+m.p[1],0)/pts.length,all=[];
    for(let i=0;i<16;i++)for(const d of[15,40,90]){const y=i*Math.PI/8;all.push(lm([mx-Math.sin(y)*d,my-Math.cos(y)*d,y,.12,0,EYE,0],12))}
    all.sort((a,b)=>a.c-b.c);best=all.slice(0,5).map(a=>lm(a.v,60)).sort((a,b)=>a.c-b.c)[0]}
  const P=un(best.v),r=res(best.v).slice(4);P.err=Math.sqrt(cost(r)/Math.max(1,r.length))*sg/Math.max(W,H);return P}
// ---- the fence as 3D sections. sec={a:[X,Z],b:[X,Z],gates:[{c,w}],knots:[[t,groundY]]}
function render(x,W,H,o){
  const s=styleOf(o.style),h=o.h||s.hs[0],k=o.cam,gain=o.gain||1,items=[];
  const poly=(P,fill)=>{const q=P.map(p=>toCam(k,p[0],p[1],p[2])),n=.4,c=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if(a[2]>=n)c.push(a);if((a[2]>=n)!==(b[2]>=n)){const t=(n-a[2])/(b[2]-a[2]);c.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,n])}}
    if(c.length<3)return;x.beginPath();c.forEach((v,i)=>{const p=toPix(k,v);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.closePath();x.fillStyle=fill;x.fill()};
  const seg3=(A,B,w,col)=>{let a=toCam(k,...A),b=toCam(k,...B);if(a[2]<.4&&b[2]<.4)return;if(a[2]<.4||b[2]<.4){const t=(.4-a[2])/(b[2]-a[2]),m=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.4];if(a[2]<.4)a=m;else b=m}const p=toPix(k,a),q=toPix(k,b);x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.lineWidth=Math.max(.45,w*k.f/((a[2]+b[2])/2));x.strokeStyle=col;x.stroke()};
  const col=(m,al,c)=>'rgba('+(c||s.c).map(v=>Math.max(0,Math.min(255,Math.round(v*m*gain)))).join(',')+','+(al==null?1:al)+')';
  const posts=new Map();
  o.secs.forEach((g,gi)=>{const [a,b]=[g.a,g.b],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)return;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
    let nx=-uz,nz=ux;const side=nx*-a[0]+nz*-a[1]>=0?1:-1;nx*=side;nz*=side;           // normal points at the camera
    const kn=(g.knots&&g.knots.length?g.knots:[[0,0]]).slice().sort((p,q)=>p[0]-q[0]);
    const gy=d=>{const t=d/L;if(t<=kn[0][0])return kn[0][1];for(let i=1;i<kn.length;i++)if(t<=kn[i][0]){const u=(t-kn[i-1][0])/((kn[i][0]-kn[i-1][0])||1);return kn[i-1][1]+(kn[i][1]-kn[i-1][1])*u}return kn[kn.length-1][1]};
    const at=(d,v,n)=>[a[0]+ux*d+nx*n,gy(d)+v,a[1]+uz*d+nz*n];
    // sun from the upper left behind the camera: sections facing it are brighter
    const lit=.80+.24*Math.max(0,(nx*-.45+nz*-.89));
    const box=(d0,d1,v0,v1,n0,n1,m,al)=>{const mid=(d0+d1)/2,e=-(a[0]+ux*mid)*ux-(a[1]+uz*mid)*uz;   // where the camera sits along the section
      const E=e>0?d1:d0;poly([at(E,v0,n0),at(E,v0,n1),at(E,v1,n1),at(E,v1,n0)],col(lit*m*.78,al));
      if(gy(mid)+v1<k.C)poly([at(d0,v1,n0),at(d1,v1,n0),at(d1,v1,n1),at(d0,v1,n1)],col(lit*m*1.12,al));
      poly([at(d0,v0,n1),at(d1,v0,n1),at(d1,v1,n1),at(d0,v1,n1)],col(lit*m,al))};
    const dist=d=>Math.hypot(a[0]+ux*d,a[1]+uz*d);
    const post=(d,w,top,m,cap,n0,n1,c)=>{if(s.kind==='board'&&!o.rails)return;if(n0==null){n0=-w/2;n1=w/2}const q=at(d,0,0),key=Math.round(q[0]*2)+','+Math.round(q[2]*2);if(posts.has(key))return;posts.set(key,1);items.push({z:dist(d)+(n1<0?.3:-.08),fn(){if(c){poly([at(d-w/2,0,n1),at(d+w/2,0,n1),at(d+w/2,top,n1),at(d-w/2,top,n1)],col(lit,1,c))}else box(d-w/2,d+w/2,0,top,n0,n1,m);if(cap)box(d-w/2-.04,d+w/2+.04,top,top+.12,-w/2-.04,w/2+.04,m*.95)}})};
    const P={board:[.42,h-.1,.9,0,-.05,.36],vinyl:[.42,h+.1,1,1],rail:[.17,h+.08,1,1],mesh:[.17,h+.06,1,0]}[s.kind];
    const panel=(d0,d1,gate)=>{const l=d1-d0,sd=gi*977+Math.round(d0*13),lo=gate?.2:.08;items.push({z:dist((d0+d1)/2),fn(){
      const front=!o.rails;
      if(s.kind==='board'){const m=Math.max(1,Math.round(l/.458)),rails=n=>[.75,h/2,h-.75].forEach(v=>box(d0,d1,v-.15,v+.15,n,n+.125,.82));
        if(front)rails(-.125);
        poly([at(d0,lo,0),at(d1,lo,0),at(d1,h-.14,0),at(d0,h-.14,0)],col(lit*.55));
        for(let i=0;i<m;i++){const p=d0+l*i/m,q=d0+l*(i+1)/m-.02,t=.9+.2*rnd(i+sd),c=s.c.map((v,z)=>v*(1+(rnd(i*3+z+sd)-.5)*.05));{const e=(q-p)*.24;poly([at(p,lo,.05),at(q,lo,.05),at(q,h-.12,.05),at(q-e,h,.05),at(p+e,h,.05),at(p,h-.12,.05)],col(lit*t,1,c))}
          const wpx=.45*k.f/Math.max(1,dist((p+q)/2));if(wpx>9)for(let z=0;z<3;z++){const e=p+(q-p)*(.15+.7*rnd(i*7+z+sd));seg3(at(e,lo,.055),at(e+.03*(rnd(i+z)-.5),h-.12,.055),.012,col(lit*t*.78,.5))}}
        if(!front)rails(.055);
        if(gate){const n=front?.055:.19;if(!front)seg3(at(d0+.15,.75,n),at(d1-.15,h-.75,n),.28,col(lit*.8))}}
      if(s.kind==='vinyl'){const T=.07,m=Math.max(1,Math.round(l/.94));poly([at(d0,lo+.1,T),at(d1,lo+.1,T),at(d1,h-.1,T),at(d0,h-.1,T)],col(lit*.97));
        for(let i=0;i<m;i++){const p=d0+l*i/m,q=d0+l*(i+1)/m;if(s.grain)poly([at(p,lo+.1,T),at(q,lo+.1,T),at(q,h-.1,T),at(p,h-.1,T)],col(lit*(.93+.12*rnd(i+sd))));if(s.grain&&.94*k.f/Math.max(1,dist((p+q)/2))>11)for(let z=0;z<4;z++){const e=p+(q-p)*(.1+.8*rnd(i*11+z*3+sd)),w=.03*(rnd(i+z*5)-.5);seg3(at(e,lo+.15,T+.005),at(e+w,h-.15,T+.005),.02+.03*rnd(z+i*2+sd),col(lit*(z%2?.72:1.16),.38))}if(i)seg3(at(p,lo+.1,T),at(p,h-.1,T),.03,col(lit*.76,.8))}
        box(d0,d1,lo,lo+.46,-.08,.13,1);box(d0,d1,h-.46,h,-.08,.13,1.02);seg3(at(d0,h-.48,.1),at(d1,h-.48,.1),.05,'rgba(0,0,0,.22)')
        if(gate){box(d0,d0+.3,lo,h,-.08,.14,1.01);box(d1-.3,d1,lo,h,-.08,.14,1.01)}}
      if(s.kind==='rail'){const m=Math.max(1,Math.round(l/.37));for(let i=1;i<m;i++){const p=d0+l*i/m;box(p-.026,p+.026,lo+.08,h-.04,-.026,.026,1.05)}[lo+.35,h-.62,h-.05].forEach(v=>box(d0,d1,v-.05,v+.05,-.045,.045,1.2));if(gate){box(d0,d0+.12,lo,h,-.05,.05,1.2);box(d1-.12,d1,lo,h,-.05,.05,1.2)}}
      if(s.kind==='mesh'){const st=.236,near=dist((d0+d1)/2),fine=k.f*st/near;
        if(fine<3.2)poly([at(d0,.05,0),at(d1,.05,0),at(d1,h,0),at(d0,h,0)],col(lit*1.05,.26));
        else for(let u=-h;u<l;u+=st)[1,-1].forEach(q=>{let A=Math.max(0,u),B=Math.min(l,u+h);if(B<=A)return;const y=e=>.05+(e-u)*(h-.05)/h,v=e=>q>0?y(e):h+.05-y(e);seg3(at(d0+A,v(A),0),at(d0+B,v(B),0),.013,col(lit*1.1,.9))});
        box(d0,d1,h-.06,h+.055,-.057,.057,1.15);if(gate){box(d0,d1,.12,.23,-.057,.057,1.15);box(d0,d0+.12,.12,h,-.057,.057,1.15);box(d1-.12,d1,.12,h,-.057,.057,1.15)}}
      if(gate){const e=gate>0?d1-.35:d0+.35,c=[34,34,36];poly([at(e-.12,h*.56,.2),at(e+.12,h*.56,.2),at(e+.12,h*.56+.3,.2),at(e-.12,h*.56+.3,.2)],col(1,1,c));const hg=gate>0?d0:d1,di=gate>0?1:-1;[.9,h-.9].forEach(v=>poly([at(hg-.1*di,v-.1,.2),at(hg+.55*di,v-.05,.2),at(hg+.55*di,v+.05,.2),at(hg-.1*di,v+.1,.2)],col(1,1,c)))}
    }})};
    // soft shadow where the fence meets the grass
    const sh=(d0,d1)=>items.push({z:1e6+dist((d0+d1)/2),fn(){poly([at(d0,0,-.12),at(d1,0,-.12),at(d1,0,.55),at(d0,0,.55)],'rgba(8,16,4,.16)');poly([at(d0,0,-.12),at(d1,0,-.12),at(d1,0,.22),at(d0,0,.22)],'rgba(8,16,4,.26)')}});
    let d=0;const gp=s.kind==='board'?.05:s.kind==='vinyl'?.27:.13,G=(g.gates||[]).map(q=>[Math.max(0,q.c-q.w/2),Math.min(L,q.c+q.w/2),q.w]).sort((p,q)=>p[0]-q[0]);
    const run=(p,q)=>{const n=Math.max(1,Math.ceil((q-p)/s.gap-.02));if(q-p<.1)return;for(let i=0;i<n;i++)panel(p+(q-p)*i/n,p+(q-p)*(i+1)/n,0);for(let i=0;i<=n;i++)post(p+(q-p)*i/n,...P);for(let i=0;i<Math.max(1,(q-p)/8);i++){const st=(q-p)/Math.max(1,Math.ceil((q-p)/8));if(i*st<q-p-.01)sh(p+i*st,p+(i+1)*st)}};
    G.forEach(q=>{run(d,q[0]);post(q[0],...P);post(q[1],...P);if(q[2]>=8){const m=(q[0]+q[1])/2;panel(q[0]+gp,m-.03,1);panel(m+.03,q[1]-gp,-1)}else panel(q[0]+gp,q[1]-gp,1);d=q[1]});run(d,L)});
  items.sort((p,q)=>q.z-p.z).forEach(i=>i.fn())}
// ---- photo helpers
const loadBlob=b=>new Promise((res,rej)=>{const u=URL.createObjectURL(b),i=new Image();i.onload=()=>res(i);i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('That photo could not be opened'))};i.src=u});
// shrink a phone photo to a sane size (also applies its rotation and drops its location data)
async function shrink(blob,max=1600,q=.82){const i=await loadBlob(blob),k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(i.src);
  return new Promise((r,j)=>c.toBlob(b=>b?r(b):j(new Error('That photo could not be saved')),'image/jpeg',q))}
// lens used (35 mm equivalent) from the phone's own photo data; 0 when missing
async function lens(blob){try{const d=new DataView(await blob.slice(0,262144).arrayBuffer());if(d.getUint16(0)!==0xFFD8)return 0;let o=2;while(o<d.byteLength-10){const m=d.getUint16(o),l=d.getUint16(o+2);if(m===0xFFE1&&d.getUint32(o+4)===0x45786966){const t=o+10,le=d.getUint16(t)===0x4949,u16=p=>d.getUint16(p,le),u32=p=>d.getUint32(p,le);
      const find=(p,tag)=>{const n=u16(p);for(let i=0;i<n;i++)if(u16(p+2+i*12)===tag)return p+2+i*12;return 0},e=find(t+u32(t+4),0x8769);if(!e)return 0;const f=find(t+u32(e+8),0xA405);const v=f?u16(f+8):0;return v>=10&&v<=300?v:0}if((m&0xFF00)!==0xFF00)return 0;o+=2+l}}catch(e){}return 0}
// drawn runs ([lat,lng] points) -> feet east/north. Typed measurements win over the satellite length.
function planFrom(runs,gates,widthOf){const all=runs.filter(r=>r.pts.length>1);if(!all.length)return null;const o=all[0].pts[0],k=364812.7,kx=k*Math.cos(o[0]*R2),xy=p=>[(p[1]-o[1])*kx,(p[0]-o[0])*k];
  return{runs:all.map(r=>{const q=r.pts.map(xy),p=[q[0]],g=[0];for(let i=1;i<q.length;i++){const dx=q[i][0]-q[i-1][0],dy=q[i][1]-q[i-1][1],l=Math.hypot(dx,dy)||1,m=r.meas&&r.meas[i]!=null?r.meas[i]:l;p.push([p[i-1][0]+dx/l*m,p[i-1][1]+dy/l*m]);g.push(g[i-1]+l)}
      const segs=p.slice(1).map((b,i)=>({a:p[i],b,gates:[]}));gates.filter(x=>x.runId===r.id).forEach(x=>{let i=1;while(i<g.length-1&&x.at>g[i])i++;const L=g[i]-g[i-1],S=segs[i-1],T=Math.hypot(S.b[0]-S.a[0],S.b[1]-S.a[1]);S.gates.push({c:(x.at-g[i-1])/L*T,w:widthOf(x.type)})});return{pts:p,segs}})}}
const CSS='.yv{position:fixed;inset:0;z-index:3400;background:#111;color:#fff;display:flex;flex-direction:column;font:16px/1.35 "Hanken Grotesk",system-ui,sans-serif}.yv *{box-sizing:border-box}.yv button{font:inherit;font-weight:700;min-height:46px;padding:8px 14px;border-radius:10px;border:1.5px solid #555;background:#1d1d1d;color:#fff;cursor:pointer}.yv button:disabled{opacity:.35}.yv button.on{background:#fff;color:#111;border-color:#fff}.yv .g{background:#2f9e44;border-color:#2f9e44}.yv .t{display:flex;gap:8px;align-items:center;padding:8px 12px}.yv .t b{flex:1;font-size:18px;line-height:1.1}.yv .c{flex:1;min-height:0;position:relative;display:grid;place-items:center;overflow:hidden;grid-template:minmax(0,1fr)/minmax(0,1fr)}.yv .c>canvas.p{max-width:100%;max-height:100%;touch-action:none;display:block;cursor:crosshair}.yv .h{padding:8px 14px;text-align:center;font-weight:600;min-height:58px;display:flex;align-items:center;justify-content:center;gap:12px;text-align:left}.yv .h canvas{width:104px;height:84px;background:#fff;border-radius:8px;flex:none}.yv .r{display:flex;gap:8px;padding:6px 12px;overflow-x:auto;align-items:center}.yv .r:empty{display:none}.yv .r button{white-space:nowrap;flex:none}.yv input[type=range]{flex:1;min-width:110px;accent-color:#2f9e44;height:36px}.yv .f{font-size:13px;color:#bbb;padding:2px 12px 10px}.yv .e{text-align:center;padding:24px;max-width:440px}.yv .e h3{font-size:24px;margin:0 0 6px}.yv .e p{color:#ccc;margin:0 0 18px}.yv span.l{font-size:14px;color:#ccc;font-weight:600}';
// open({photo,state,plan,onSave(state,photoBlob,pictureBlob),saveText})
function open(o){
  if(!document.getElementById('yvcss')){const s=document.createElement('style');s.id='yvcss';s.textContent=CSS;document.head.appendChild(s)}
  const st=Object.assign({mode:'free',f35:0,pitch:null,marks:[],skip:[],lines:[[]],style:'cedar',h:6,rails:false,hide:[],pose:null},JSON.parse(JSON.stringify(o.state||{}))),plan=o.plan||null;
  let photo=o.photo||null,img=null,W=0,H=0,cv=null,hint=null,layer=null,cur=st.lines.length-1,tool='',drag=null,hist=[],ask=null,ref=null,gain=1,big=1;
  const el=document.createElement('div');el.className='yv';el.setAttribute('role','dialog');el.setAttribute('aria-label','See it in the yard');
  el.innerHTML='<div class="t"><b>See it in the yard</b><button data-y="x">Close</button><button class="g" data-y="save" disabled>'+(o.saveText||'Save')+'</button></div><div class="h" role="status"></div><div class="c"></div><div class="r" data-r="st"></div><div class="r" data-r="tl"></div><div class="r" data-r="sl"></div><div class="f">Illustration only. Color, height and exact placement can differ from the finished fence.</div><input type="file" accept="image/*" hidden>';
  document.body.appendChild(el);const box=el.querySelector('.c'),file=el.querySelector('input[type=file]'),row=k=>el.querySelector('[data-r='+k+']');hint=el.querySelector('.h');
  const close=()=>{el.remove();if(img)URL.revokeObjectURL(img.src)},key=(r,i)=>r+':'+i;
  // corners and sections to ask about
  const corners=()=>{const a=[];plan.runs.forEach((r,ri)=>r.pts.forEach((p,i)=>{if(!a.some(c=>Math.hypot(c.p[0]-p[0],c.p[1]-p[1])<1))a.push({id:'c'+key(ri,i),p})}));return a};
  const near=(m,p)=>m.p&&Math.hypot(m.p[0]-p[0],m.p[1]-p[1])<1;
  const nextAsk=()=>{const cs=corners(),done=id=>st.marks.some(m=>m.id===id)||st.skip.includes(id),got=st.marks.filter(m=>m.p).length;
    if(got<6)for(const c of cs)if(!done(c.id))return c;
    if(got<4)for(let r=0;r<plan.runs.length;r++)for(let i=0;i<plan.runs[r].segs.length;i++){const s=plan.runs[r].segs[i],id='s'+key(r,i),n=[s.a,s.b].filter(p=>st.marks.some(m=>near(m,p))).length;if(n===1&&!done(id))return{id,a:s.a,b:s.b}}return null};
  const count=()=>st.marks.reduce((n,m)=>n+(m.p?2:1),0),ready=()=>st.mode==='plan'?!!st.pose:st.lines.some(l=>l.length>1);
  const camFree=()=>({f:focal(W,H,st.f35),pitch:st.pitch,roll:0,C:EYE,W,H});
  const camera=()=>st.mode==='plan'?{...st.pose,W,H,f:st.pose.f*W/st.pose.W}:camFree();
  function sections(k){if(st.mode!=='plan'){const out=[];st.lines.forEach(l=>{const g=l.map(p=>toGround(k,[p[0]*W,p[1]*H]));for(let i=1;i<g.length;i++)if(g[i-1]&&g[i])out.push({a:g[i-1],b:g[i]})});return out}
    // sloped yards: lift or drop the ground at each tapped spot so the fence meets the grass where it was tapped
    const lift=(X,Z,uv)=>{let lo=-8,hi=8;const f=y=>{const q=toCam(k,X,y,Z);return q[2]<.4?0:toPix(k,q)[1]-uv[1]*H};for(let i=0;i<30;i++){const m=(lo+hi)/2;f(m)>0?lo=m:hi=m}const y=(lo+hi)/2;return Math.abs(y)>7.9?0:y};
    const out=[];plan.runs.forEach((r,ri)=>r.segs.forEach((s,i)=>{const a=place(k,s.a),b=place(k,s.b),kn=[];st.marks.forEach(m=>{if(near(m,s.a))kn.push([0,lift(a[0],a[1],m.uv)]);if(near(m,s.b))kn.push([1,lift(b[0],b[1],m.uv)])});out.push({a,b,gates:s.gates,knots:kn})}));return out}
  function refit(cold){if(st.mode!=='plan')return;const P=solve(st.marks,W,H,st.f35,cold?null:st.pose);st.pose=P}
  function paint(x,edit){x.drawImage(img,0,0,W,H);if(!ready())return;const k=camera();if(!layer){layer=document.createElement('canvas')}layer.width=W;layer.height=H;const y=layer.getContext('2d'),S=sections(k);render(y,W,H,{cam:k,secs:S,style:st.style,h:st.h,rails:st.rails,gain});
    y.globalCompositeOperation='destination-out';y.lineCap=y.lineJoin='round';st.hide.forEach(s=>{y.lineWidth=s.w*Math.max(W,H);y.beginPath();s.p.forEach((p,i)=>i?y.lineTo(p[0]*W,p[1]*H):y.moveTo(p[0]*W,p[1]*H));if(s.p.length===1)y.lineTo(s.p[0][0]*W+.1,s.p[0][1]*H);y.stroke()});
    x.drawImage(layer,0,0);if(edit&&st.mode==='free'&&tool!=='hide')S.forEach(s=>{const m=toCam(k,(s.a[0]+s.b[0])/2,0,(s.a[1]+s.b[1])/2);if(m[2]<.5)return;const p=toPix(k,m),t=Math.round(Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]))+' ft';x.font='800 '+Math.round(15*big)+'px Helvetica, Arial, sans-serif';const w=x.measureText(t).width+12*big;x.fillStyle='#fff';x.fillRect(p[0]-w/2,p[1]+8*big,w,22*big);x.fillStyle='#111';x.textAlign='center';x.textBaseline='middle';x.fillText(t,p[0],p[1]+19*big)})}
  const dots=x=>{const R=9*big,put=(p,c,n)=>{x.beginPath();x.arc(p[0]*W,p[1]*H,R,0,7);x.fillStyle=c;x.fill();x.lineWidth=3.5*big;x.strokeStyle='#111';x.stroke()};if(tool==='hide')return;(st.mode==='plan'?st.marks.map(m=>[m.uv,m.p?'#fff':'#ffd43b']):st.lines.flat().map(p=>[p,'#fff'])).forEach(q=>put(...q));if(ref)ref.p.forEach(p=>put(p,'#74c0fc'))};
  function mini(){const c=document.createElement('canvas');c.width=208;c.height=168;const x=c.getContext('2d'),a=plan.runs.flatMap(r=>r.pts),X=a.map(p=>p[0]),Y=a.map(p=>p[1]),k=Math.min(150/((Math.max(...X)-Math.min(...X))||1),112/((Math.max(...Y)-Math.min(...Y))||1)),T=p=>[104+(p[0]-(Math.min(...X)+Math.max(...X))/2)*k,84-(p[1]-(Math.min(...Y)+Math.max(...Y))/2)*k];
    x.lineJoin='round';x.lineCap='round';plan.runs.forEach(r=>{x.beginPath();r.pts.forEach((p,i)=>i?x.lineTo(...T(p)):x.moveTo(...T(p)));x.lineWidth=7;x.strokeStyle='#111';x.stroke();r.segs.forEach(s=>s.gates.forEach(g=>{const L=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]),e=t=>T([s.a[0]+(s.b[0]-s.a[0])*t/L,s.a[1]+(s.b[1]-s.a[1])*t/L]);x.beginPath();x.moveTo(...e(g.c-g.w/2));x.lineTo(...e(g.c+g.w/2));x.lineWidth=9;x.strokeStyle='#ff922b';x.stroke()}))});
    st.marks.forEach(m=>{if(m.p){x.beginPath();x.arc(...T(m.p),8,0,7);x.fillStyle='#2f9e44';x.fill()}});if(ask){if(ask.p){x.beginPath();x.arc(...T(ask.p),15,0,7);x.fillStyle='#e03131';x.fill();x.lineWidth=4;x.strokeStyle='#fff';x.stroke()}else{x.beginPath();x.moveTo(...T(ask.a));x.lineTo(...T(ask.b));x.lineWidth=13;x.strokeStyle='#e03131';x.stroke()}}return c}
  function draw(){if(!cv)return;const r=cv.getBoundingClientRect();big=r.width?W/r.width:1;const x=cv.getContext('2d');paint(x,true);dots(x);el.querySelector('[data-y=save]').disabled=!ready()||!!ask;say()}
  function say(t){hint.innerHTML='';let m=t;if(!m){if(tool==='hide')m='Rub over anything that stands in front of the fence, like a tree or the house.';else if(ref)m=ref.p.length?'Now tap the top of it.':'Tap the bottom of it, where it meets the ground.';
      else if(st.mode==='plan'){if(ask){hint.appendChild(mini());m=ask.p?'Press the ground where the red corner is. Slide to line it up, then let go.':'Press the ground anywhere along the red line. Farther from the corner is better.'}else if(!st.pose)m='Not enough of the fence is in this photo to match your drawing. Try a photo that shows more corners, or draw it by hand.';else m=st.pose.err>.012?'The corners do not quite match your drawing. Drag a dot to fix it. A steep slope can also cause this.':'Matched to your drawing. Drag a dot if a corner is off.'}
      else m=!st.lines.some(l=>l.length>1)?(st.lines[cur]&&st.lines[cur].length?'Tap the ground at the next corner.':'Tap the ground where the fence starts.'):'Check the feet on each section. If they are off, use Set the size.'}
    const d=document.createElement('span');d.textContent=m;hint.appendChild(d)}
  function bars(){const s=styleOf(st.style),b=(y,t,on,dis)=>'<button data-y="'+y+'" class="'+(on?'on':'')+'"'+(dis?' disabled':'')+'>'+t+'</button>';
    if(!img){row('st').innerHTML=row('tl').innerHTML=row('sl').innerHTML='';return}
    if(ref&&!ref.h){row('st').innerHTML='<span class="l">What can you measure against?</span>';row('tl').innerHTML=[['Door',6.67],['Person, 5 ft 6',5.5],['Person, 6 ft',6],['4 ft fence',4],['6 ft fence',6]].map(q=>'<button data-ref="'+q[1]+'">'+q[0]+'</button>').join('')+b('refx','Cancel');row('sl').innerHTML='';return}
    if(ref){row('st').innerHTML=b('refx','Cancel');row('tl').innerHTML=row('sl').innerHTML='';return}
    if(ask){row('st').innerHTML=b('skip',ask.p?'I can\'t see that corner':'I can\'t see that line')+b('undo','Undo',0,!hist.length);row('tl').innerHTML=b('free','Draw it by hand instead')+b('ph','Change photo');row('sl').innerHTML='';return}
    row('st').innerHTML=STYLES.map(q=>'<button data-s="'+q.id+'" class="'+(q.id===st.style?'on':'')+'">'+q.name+'</button>').join('');
    row('tl').innerHTML=(s.hs.length>1?s.hs.map(v=>'<button data-h="'+v+'" class="'+(v===st.h?'on':'')+'">'+v+' ft</button>').join(''):'')+(s.kind==='board'?b('rails',st.rails?'Show board side':'Show rail side'):'')+b('hide',tool==='hide'?'Done hiding':'Hide behind things',tool==='hide')+b('undo','Undo',0,!hist.length)+(st.mode==='plan'?b('again','Start over'):b('nl','New line')+b('ref','Set the size')+(plan?b('match','Match my drawing'):''))+b('ph','Change photo');
    row('sl').innerHTML=st.mode==='free'?'<span class="l">Shorter</span><input type="range" aria-label="Fence size" min="-10" max="30" step="0.25" value="'+st.pitch/R2+'"><span class="l">Taller</span>':''}
  const snap=()=>{hist.push(JSON.stringify([st.lines,st.marks,st.skip,st.pose,st.hide,st.pitch]));if(hist.length>60)hist.shift()};
  const step=()=>{ask=st.mode==='plan'?nextAsk():null;if(st.mode==='plan'&&!ask&&!st.pose)refit(true);bars();draw()};
  const oops=()=>{cv=null;img=null;hint.innerHTML='';box.innerHTML='<div class="e"><h3>That photo would not open</h3><p>Try another one.</p><button class="g" data-y="ph">Pick a photo</button></div>';bars()};
  async function setPhoto(b,keep){try{img=await loadBlob(b)}catch(e){oops();return}photo=b;W=img.naturalWidth;H=img.naturalHeight;
    if(!keep){st.lines=[[]];st.marks=[];st.skip=[];st.hide=[];st.pose=null;st.pitch=null;st.mode=plan?'plan':'free';hist=[]}tool='';ref=null;cur=st.lines.length-1;if(st.pitch==null)st.pitch=4*R2;
    // if the drawing changed since the picture was made, line the tapped corners up again
    if(keep&&st.mode==='plan'){if(!plan){st.mode='free'}else{const cs=corners();const before=JSON.stringify(st.marks.map(m=>m.p||m.a));st.marks=st.marks.map(m=>{if(m.p){const c=cs.find(c=>c.id===m.id);return c?{...m,p:c.p}:null}const q=m.id.slice(1).split(':'),s=plan.runs[q[0]]&&plan.runs[q[0]].segs[q[1]];return s?{...m,a:s.a,b:s.b}:null}).filter(Boolean);if(before!==JSON.stringify(st.marks.map(m=>m.p||m.a)))refit(true)}}
    // match the fence's brightness to the photo
    const t=document.createElement('canvas');t.width=t.height=24;const tx=t.getContext('2d');tx.drawImage(img,0,H*.35,W,H*.65,0,0,24,24);const D=tx.getImageData(0,0,24,24).data;let l=0;for(let i=0;i<D.length;i+=4)l+=.3*D[i]+.59*D[i+1]+.11*D[i+2];gain=Math.max(.5,Math.min(1.08,Math.pow(l/576/105,.55)));
    box.innerHTML='<canvas class="p" width="'+W+'" height="'+H+'"></canvas>';cv=box.querySelector('canvas');step();
    const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,r]};
    const drop=(u,v,r)=>{
      if(ref){ref.p.push([u,v]);if(ref.p.length===2){const h=ref.h,[A,B]=ref.p[0][1]>ref.p[1][1]?ref.p:[ref.p[1],ref.p[0]];ref=null;const f=pi=>{const k={...camFree(),pitch:pi},g=toGround(k,[A[0]*W,A[1]*H]);if(!g)return 1e9;const q=toCam(k,g[0],h,g[1]);return toPix(k,q)[1]-B[1]*H};
          let best=null;for(let p=-25;p<45;p+=.1){const y=Math.abs(f(p*R2));if(!best||y<best[1])best=[p,y]}if(best[1]<H*.01){snap();st.pitch=best[0]*R2;bars();draw()}else{bars();draw();say('That did not work out. Pick something standing on the same ground as the fence and try again.')}return}bars();draw();return}
      if(st.mode==='plan'){if(!ask)return;snap();st.marks.push(ask.p?{id:ask.id,p:ask.p,uv:[u,v]}:{id:ask.id,a:ask.a,b:ask.b,uv:[u,v]});st.pose=null;step();return}
      const g=toGround(camFree(),[u*W,v*H]);if(!g||Math.hypot(...g)>400){say('Tap lower, on the ground.');return}snap();(st.lines[cur]=st.lines[cur]||[]).push([u,v]);bars();draw()};
    cv.onpointerdown=e=>{e.preventDefault();const [u,v,r]=at(e);
      if(tool==='hide'){snap();const s={w:26/Math.max(r.width,r.height),p:[[u,v]]};st.hide.push(s);drag={s};cv.setPointerCapture(e.pointerId);draw();return}
      const set=st.mode==='plan'?st.marks.map(m=>({q:m.uv,m})):st.lines.flatMap((l,i)=>l.map((q,j)=>({q,i,j})));let hit=null;if(!ref)set.forEach(c=>{const d=Math.hypot((c.q[0]-u)*r.width,(c.q[1]-v)*r.height);if(d<22&&(!hit||d<hit.d))hit={...c,d}});
      if(hit&&!(ask&&hit.d>12)){snap();drag=hit;cv.setPointerCapture(e.pointerId);return}
      if(st.mode==='plan'&&!ask&&!ref)return;drag={drop:1,u,v,r};cv.setPointerCapture(e.pointerId);loupe(e,u,v)};
    let raf=0;cv.onpointermove=e=>{if(!drag)return;const [u,v]=at(e),q=[Math.max(0,Math.min(1,u)),Math.max(0,Math.min(1,v))];if(!drag.s)loupe(e,q[0],q[1]);if(drag.drop){drag.u=q[0];drag.v=q[1];return}if(drag.s)drag.s.p.push(q);else if(drag.m){drag.m.uv=q;if(st.pose)refit(false)}else if(toGround(camFree(),[q[0]*W,q[1]*H]))st.lines[drag.i][drag.j]=q;if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})};
    cv.onpointerup=cv.onpointercancel=e=>{loupe();if(drag){const m=drag.m,d=drag;drag=null;if(d.drop){if(e.type==='pointerup')drop(d.u,d.v,d.r);return}if(m&&st.pose)refit(true);bars();draw()}}}
  file.onchange=async()=>{const f=file.files[0];file.value='';if(!f)return;try{const a=await lens(f),b=await shrink(f);st.f35=a;await setPhoto(b)}catch(e){oops()}};
  el.addEventListener('input',e=>{if(e.target.type==='range'){st.pitch=e.target.value*R2;draw()}});
  el.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const y=b.dataset.y;
    if(b.dataset.s){st.style=b.dataset.s;const hs=styleOf(st.style).hs;if(!hs.includes(st.h))st.h=hs[0];bars();draw()}
    else if(b.dataset.h){st.h=+b.dataset.h;bars();draw()}
    else if(b.dataset.ref){ref={h:+b.dataset.ref,p:[]};bars();draw()}
    else if(y==='x')close();else if(y==='ph')file.click();
    else if(y==='skip'){snap();st.skip.push(ask.id);step()}
    else if(y==='free'){snap();if(st.pose)st.pitch=st.pose.pitch;st.mode='free';ask=null;st.lines=[[]];cur=0;hist=[];bars();draw()}
    else if(y==='match'||y==='again'){st.mode='plan';st.marks=[];st.skip=[];st.pose=null;st.hide=[];hist=[];tool='';step()}
    else if(y==='rails'){st.rails=!st.rails;bars();draw()}
    else if(y==='hide'){tool=tool==='hide'?'':'hide';bars();draw()}
    else if(y==='ref'){ref={h:0,p:[]};tool='';bars();draw();say('Pick something in the photo that stands on the ground.')}
    else if(y==='refx'){ref=null;bars();draw()}
    else if(y==='undo'&&hist.length){[st.lines,st.marks,st.skip,st.pose,st.hide,st.pitch]=JSON.parse(hist.pop());cur=st.lines.length-1;step()}
    else if(y==='nl'){if(st.lines[cur]&&st.lines[cur].length){snap();st.lines.push([]);cur=st.lines.length-1;bars();draw();say('Tap the ground where the next line starts.')}}
    else if(y==='save'){b.disabled=true;st.lines=st.lines.filter(l=>l.length>1);const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');paint(x,false);
      const fs=Math.round(Math.max(W,H)*.017);x.font='600 '+fs+'px Helvetica, Arial, sans-serif';x.textAlign='left';const t='Illustration only  \u00b7  Fence Panda  \u00b7  (260) 330-7770',w=x.measureText(t).width;x.fillStyle='rgba(0,0,0,.62)';x.fillRect(W-w-fs*1.4,H-fs*2,w+fs*1.4,fs*2);x.fillStyle='#fff';x.textBaseline='middle';x.fillText(t,W-w-fs*.7,H-fs);
      c.toBlob(async pic=>{try{await o.onSave(st,photo,pic);close()}catch(err){b.disabled=false;say('Could not save. Try again.')}},'image/jpeg',.85)}});
  const lp=document.createElement('canvas');lp.width=lp.height=260;lp.style.cssText='position:absolute;width:130px;height:130px;border-radius:50%;border:3px solid #fff;box-shadow:0 4px 18px #000a;pointer-events:none;display:none;z-index:5';
  function loupe(e,u,v){if(!e){lp.style.display='none';return}if(!lp.parentNode)box.appendChild(lp);const b=box.getBoundingClientRect(),c=cv.getBoundingClientRect(),x=lp.getContext('2d'),k=W/c.width*130/3.2;x.fillStyle='#111';x.fillRect(0,0,260,260);x.drawImage(img,u*W-k/2,v*H-k/2,k,k,0,0,260,260);x.strokeStyle='#e03131';x.lineWidth=3;x.beginPath();x.moveTo(130,84);x.lineTo(130,122);x.moveTo(130,138);x.lineTo(130,176);x.moveTo(84,130);x.lineTo(122,130);x.moveTo(138,130);x.lineTo(176,130);x.stroke();
    let X=e.clientX-b.left-65,Y=e.clientY-b.top-165;if(Y<4){Y=Math.max(4,Y);X=e.clientX-b.left+(e.clientX-b.left>b.width/2?-175:45)}lp.style.left=Math.max(4,Math.min(b.width-134,X))+'px';lp.style.top=Y+'px';lp.style.display='block'}
  if(photo)setPhoto(photo,true);else{box.innerHTML='<div class="e"><h3>Take a photo of the yard</h3><p>Stand back so you can see as many fence corners as possible. Hold the phone at eye height and do not zoom.</p><button class="g" data-y="ph">Take or pick a photo</button></div>'}}
// ---- instant 3D: the drawn fence standing on the satellite photo of the yard.
// sat=[{d:ImageData,ox,oy,s},...] sharpest first: pixel of the plan's zero point and pixels per foot
// fine grass texture, only used where the photo is stretched bigger than its own pixels
const GR=(()=>{const n=256,a=new Float32Array(n*n),R=(i=>()=>{i=(i*1664525+1013904223)>>>0;return i/4294967296})(7);for(let i=0;i<a.length;i++)a[i]=R()-.5;const b=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)b[y*n+x]=a[y*n+x]*1.1+(a[((y+1)&255)*n+x]+a[y*n+((x+1)&255)]+a[((y+1)&255)*n+((x+1)&255)])*.35;return b})(),gr=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=(j&255)*256,b=((j+1)&255)*256,p=i&255,q=(i+1)&255;return(GR[a+p]*(1-u)+GR[a+q]*u)*(1-v)+(GR[b+p]*(1-u)+GR[b+q]*u)*v};
function scene(x,W,H,o){
  const pts=o.plan.runs.flatMap(r=>r.pts),X=pts.map(p=>p[0]),Y=pts.map(p=>p[1]),mn=(a)=>Math.min(...a),mx=(a)=>Math.max(...a),cx=(mn(X)+mx(X))/2,cy=(mn(Y)+mx(Y))/2,ext=Math.max(24,Math.hypot(mx(X)-mn(X),mx(Y)-mn(Y))/2);
  const D=ext*2.15*(o.zoom||1),C=D*.46+4,k={x:cx-Math.sin(o.yaw)*D,y:cy-Math.cos(o.yaw)*D,yaw:o.yaw,pitch:Math.atan((C-2)/D),roll:0,C,f:Math.min(W,H*1.45)*.98,W,H};
  // Fit the homeowner's initial 3D view to the canvas, preserving manual zoom.
  if(o.fit){
    const D1=ext*2.15,C1=D1*.46+4,k1={...k,x:cx-Math.sin(o.yaw)*D1,y:cy-Math.cos(o.yaw)*D1,pitch:Math.atan((C1-2)/D1),C:C1};
    let scale=2.2;
    for(const p of pts){const q=place(k1,p);for(const h of [0,o.h||6]){
      const c=toCam(k1,q[0],h,q[1]);if(c[2]<=.5){scale=1;continue}
      const u=toPix(k1,c),dx=Math.abs(u[0]-W/2),dy=u[1]-H/2;
      if(dx>0)scale=Math.min(scale,(W*.45)/dx);
      if(dy<0)scale=Math.min(scale,(H*.34)/-dy);
      if(dy>0)scale=Math.min(scale,(H*.42)/dy);
    }}
    k.f*=Math.max(.5,scale);
  }
  const im=x.createImageData(W,H),d=im.data,LV=(o.sat?[].concat(o.sat):[]).map(l=>({p:l.d.data,w:l.d.width,h:l.d.height,ox:l.ox,oy:l.oy,s:l.s})),S=LV.length>0,sd=S&&LV[LV.length-1].p,sp=Math.sin(k.pitch),cp=Math.cos(k.pitch),sy=Math.sin(k.yaw),cyw=Math.cos(k.yaw),far=D*3.2;
  let AR=112,AG=128,AB=84;if(S){let a=0,b=0,c=0,m=0;for(let i=0;i<sd.length;i+=4*997){a+=sd[i];b+=sd[i+1];c+=sd[i+2];m++}AR=a/m;AG=b/m;AB=c/m}
  let q=0;for(let v=0;v<H;v++){const r1=-(v+.5-H/2)/k.f,dy=r1*cp-sp,dz=r1*sp+cp,t=dy<-.002?-C/dy:0,Z=dz*t,sky=!t||Z>far*4,hz=t?Math.max(0,Math.min(1,(Z-D*1.7)/far)):1,sk=Math.max(0,Math.min(1,v/(H*.35)));
    // per row: skip photos much finer than the screen here, and add grass where the photo is coarser than the screen
    const fpp=t/k.f,fine=k.f/9;let L0=0;while(L0<LV.length-1&&LV[L0].s*fpp>1.7&&LV[L0+1].s*fpp>.8)L0++;const g=S&&!sky?Math.max(0,Math.min(1,(1/(LV[0].s*fpp)-1.2)/3.5))*.3:0;
    for(let u=0;u<W;u++,q+=4){let a=150+sk*62,b=188+sk*36,c=222+sk*16;if(!sky){const GX=(u+.5-W/2)*fpp,e=k.x+GX*cyw+Z*sy,n=k.y-GX*sy+Z*cyw;let A=AR,B=AG,E=AB;
      for(let l=L0;l<LV.length;l++){const T=LV[l],fx=T.ox+e*T.s-.5,fy=T.oy-n*T.s-.5,ix=Math.floor(fx),iy=Math.floor(fy);if(ix<0||iy<0||ix>=T.w-1||iy>=T.h-1)continue;const p=T.p,wx=fx-ix,wy=fy-iy,i=(iy*T.w+ix)*4,j=i+T.w*4,w0=(1-wx)*(1-wy),w1=wx*(1-wy),w2=(1-wx)*wy,w3=wx*wy;A=p[i]*w0+p[i+4]*w1+p[j]*w2+p[j+4]*w3;B=p[i+1]*w0+p[i+5]*w1+p[j+1]*w2+p[j+5]*w3;E=p[i+2]*w0+p[i+6]*w1+p[j+2]*w2+p[j+6]*w3;break}
      if(g>.01){const lm=A*.3+B*.59+E*.11,vg=(lm<150?1:lm>195?0:(195-lm)/45)*(lm>112&&E>B-9?.25:1);if(vg>0){const m=1+g*vg*((t<fine?gr(e*11,n*11)*(1-t/fine)*1.1:0)+gr(e*4.3+37,n*4.3+91)*.8+gr(e*1.37+11,n*1.37+53)*.45);A*=m;B*=m;E*=m}}
      a=A+(206-A)*hz;b=B+(220-B)*hz;c=E+(230-E)*hz}d[q]=a;d[q+1]=b;d[q+2]=c;d[q+3]=255}}
  x.putImageData(im,0,0);
  render(x,W,H,{cam:k,secs:o.plan.runs.flatMap(r=>r.segs.map(g=>({a:place(k,g.a),b:place(k,g.b),gates:g.gates}))),style:o.style,h:o.h})}
// small product pictures for the fence picker
const sample=(x,W,H,style,h)=>render(x,W,H,{cam:{f:W*.9,pitch:.02,roll:0,C:EYE,W,H},secs:[{a:[-22,16],b:[26,13]}],style,h});
window.YardView={scene,styleOf,open,shrink,STYLES,render,sample,solve,planFrom,place,toCam,toPix,toGround,lens,focal};
})();
