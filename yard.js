// Fence Panda "see it in your yard": puts a 3D fence into a photo of the yard, to scale.
// 1) Homeowner or rep takes/uploads a yard photo and taps 2+ points on the ground (or matches a map drawing).
// 2) render() draws the fence as real 3D parts (feet) through the camera.
// Photos stay on the device unless the caller's onSave() stores them (e.g. rep tool PDF).
(function(){
const EYE=5.2,R2=Math.PI/180;

// ============================================================================
// FENCE PACKAGES — single config list, in ServiceTitan order. No prices.
// Each entry is one fence package. All posts are no-dig.
// priceId is the matching fence sent to Get My Price; null means confirmed at the measure.
// ============================================================================
// Turn on unconfirmed vinyl colors everywhere by changing false to true.
const SHOW_UNCONFIRMED_COLORS=true;
const STYLES=[
 {pkg:1,id:'chain4',priceId:'chain',group:'Chain link',name:'4 ft galvanized chain link',short:'4 ft silver chain link',hs:[4],kind:'mesh',c:[172,177,181],swatch:'#b4b9bd',gap:10,lead:'Galvanized chain link'},
 {pkg:2,id:'chain5',priceId:'chain',group:'Chain link',name:'5 ft galvanized chain link',short:'5 ft silver chain link',hs:[5],kind:'mesh',c:[172,177,181],swatch:'#b4b9bd',gap:10,lead:'Galvanized chain link'},
 {pkg:3,id:'blackchain4',priceId:'blackchain',group:'Chain link',name:'4 ft black vinyl-coated chain link',short:'4 ft black chain link',hs:[4],kind:'mesh',c:[32,33,35],swatch:'#3a3c3e',gap:10,lead:'Black chain link'},
 {pkg:4,id:'blackchain5',priceId:'blackchain',group:'Chain link',name:'5 ft black chain link',short:'5 ft black chain link',hs:[5],kind:'mesh',c:[32,33,35],swatch:'#3a3c3e',gap:10,lead:'Black chain link'},
 {pkg:5,id:'cedar4',priceId:null,group:'Cedar',name:'4 ft cedar privacy',short:'4 ft cedar',hs:[4],kind:'board',c:[178,126,80],swatch:'#b27e50',gap:8,lead:'Cedar'},
 {pkg:6,id:'cedar6',priceId:'cedar',group:'Cedar',name:'6 ft cedar privacy',short:'6 ft cedar',hs:[6],kind:'board',c:[178,126,80],swatch:'#b27e50',gap:8,lead:'Cedar',info:'Steel posts boxed in cedar'},
 {pkg:7,id:'whitevinyl',priceId:'whitevinyl',group:'Vinyl',name:'6 ft white vinyl privacy',short:'6 ft white vinyl',hs:[6],kind:'vinyl',c:[232,229,221],swatch:'#e8e5dd',gap:8,lead:'White vinyl',brand:'Homeland Vinyl',colorName:'White'},
 {pkg:8,id:'aluminum4',priceId:'aluminum',group:'Metal',name:'4 ft black aluminum flat top',short:'4 ft aluminum flat top',hs:[4],kind:'rail',c:[30,31,33],swatch:'#1e1f21',gap:6,lead:'Black aluminum flat top'},
 // Package 9: 6 ft color vinyl privacy. Colors sampled from Homeland Vinyl and Tru Fence Supply swatches.
 {pkg:9,id:'tanvinyl',priceId:'tanvinyl',group:'Vinyl',name:'6 ft Tan color vinyl privacy',short:'6 ft Tan vinyl',hs:[6],kind:'vinyl',c:[203,180,149],swatch:'#cbb495',gap:8,lead:'Color vinyl (Tan)',brand:'Homeland Vinyl',confirmed:true,colorName:'Tan'},
 {pkg:9,id:'sandvinyl',priceId:'sandvinyl',group:'Vinyl',name:'6 ft Sand color vinyl privacy',short:'6 ft Sand vinyl',hs:[6],kind:'vinyl',c:[228,213,183],swatch:'#e4d5b7',gap:8,lead:'Color vinyl (Sand)',brand:'Homeland Vinyl',confirmed:true,colorName:'Sand'},
 {pkg:9,id:'adobevinyl',priceId:'adobevinyl',group:'Vinyl',name:'6 ft Adobe color vinyl privacy',short:'6 ft Adobe vinyl',hs:[6],kind:'vinyl',c:[156,140,105],swatch:'#9c8c69',gap:8,lead:'Color vinyl (Adobe)',brand:'Homeland Vinyl',confirmed:true,colorName:'Adobe'},
 {pkg:9,id:'lightgrayvinyl',priceId:'lightgrayvinyl',group:'Vinyl',name:'6 ft Light Gray color vinyl privacy',short:'6 ft Light Gray vinyl',hs:[6],kind:'vinyl',c:[156,156,156],swatch:'#9c9c9c',gap:8,lead:'Color vinyl (Light Gray)',brand:'Homeland Vinyl',confirmed:true,colorName:'Light Gray'},
 {pkg:9,id:'ashgrayvinyl',priceId:'ashgrayvinyl',group:'Vinyl',name:'6 ft Ash Gray color vinyl privacy',short:'6 ft Ash Gray vinyl',hs:[6],kind:'vinyl',c:[137,117,117],swatch:'#897575',gap:8,lead:'Color vinyl (Ash Gray)',brand:'Homeland Vinyl',confirmed:true,colorName:'Ash Gray'},
 {pkg:9,id:'darkgrayvinyl',priceId:'darkgrayvinyl',group:'Vinyl',name:'6 ft Dark Gray color vinyl privacy',short:'6 ft dark gray vinyl',hs:[6],kind:'vinyl',c:[120,121,123],swatch:'#78797b',gap:8,lead:'Color vinyl (Dark Gray)',brand:'Homeland Vinyl',confirmed:true,colorName:'Dark Gray'},
 {pkg:10,id:'aluminum5',priceId:'aluminum',group:'Metal',name:'5 ft black aluminum flat top',short:'5 ft aluminum flat top',hs:[5],kind:'rail',c:[30,31,33],swatch:'#1e1f21',gap:6,lead:'Black aluminum flat top'},
 {pkg:11,id:'puppy4',priceId:null,group:'Metal',name:'4 ft black aluminum puppy picket',short:'4 ft aluminum puppy picket',hs:[4],kind:'rail',puppy:true,c:[30,31,33],swatch:'#1e1f21',gap:6,lead:'Black aluminum puppy picket'},
 {pkg:12,id:'puppy5',priceId:null,group:'Metal',name:'5 ft black aluminum puppy picket',short:'5 ft aluminum puppy picket',hs:[5],kind:'rail',puppy:true,c:[30,31,33],swatch:'#1e1f21',gap:6,lead:'Black aluminum puppy picket (special order, 6-week lead)',info:'Special order, 6-week lead'},
 {pkg:13,id:'grainvinyl',priceId:'grainvinyl',group:'Woodgrain vinyl',name:'6 ft Mocha Walnut wood-grain vinyl privacy',short:'6 ft Mocha Walnut vinyl',hs:[6],kind:'vinyl',c:[118,85,66],swatch:'#765542',grain:1,gap:8,lead:'Wood-grain vinyl (Mocha Walnut)',brand:'Homeland Vinyl',confirmed:true,colorName:'Mocha Walnut',palette:[[101,64,46],[118,85,66],[144,115,99]]},
 {pkg:13,id:'aspenvinyl',priceId:'aspenvinyl',group:'Woodgrain vinyl',name:'6 ft Aspen Latte wood-grain vinyl privacy',short:'6 ft Aspen Latte vinyl',hs:[6],kind:'vinyl',c:[194,185,193],swatch:'#c2b9c1',grain:1,gap:8,lead:'Wood-grain vinyl (Aspen Latte)',brand:'Homeland Vinyl',confirmed:true,colorName:'Aspen Latte',palette:[[177,165,164],[194,185,193],[213,211,227]]},
 {pkg:13,id:'teakvinyl',priceId:'teakvinyl',group:'Woodgrain vinyl',name:'6 ft Green Teak wood-grain vinyl privacy',short:'6 ft Green Teak vinyl',hs:[6],kind:'vinyl',c:[116,99,78],swatch:'#74634e',grain:1,gap:8,lead:'Wood-grain vinyl (Green Teak)',brand:'Homeland Vinyl',confirmed:true,colorName:'Green Teak',palette:[[103,85,71],[116,99,78],[125,109,87]]},
 {pkg:13,id:'chaivinyl',priceId:'chaivinyl',group:'Woodgrain vinyl',name:'6 ft Chai Gray wood-grain vinyl privacy',short:'6 ft Chai Gray vinyl',hs:[6],kind:'vinyl',c:[157,154,172],swatch:'#9d9aac',grain:1,gap:8,lead:'Wood-grain vinyl (Chai Gray)',brand:'Homeland Vinyl',confirmed:true,colorName:'Chai Gray',palette:[[138,134,149],[157,154,172],[171,178,206]]}
];
STYLES.forEach(s=>{s.noDig=true});
const GATES=[
 {id:'w4',label:'4 ft walk',short:'walk',w:4,leaves:[4]},
 {id:'w5',label:'5 ft walk',short:'walk',w:5,leaves:[5]},
 {id:'d8',label:'8 ft double',short:'double',w:8,leaves:[4,4]},
 {id:'d10',label:'10 ft double',short:'double',w:10,leaves:[5,5]}
];
// Old saved sketches and Get My Price still use these ids.
const LEGACY={
 cedar:{4:'cedar4',6:'cedar6',default:'cedar6'},
 aluminum:{4:'aluminum4',5:'aluminum5',default:'aluminum4'},
 chain:{4:'chain4',5:'chain5',default:'chain4'},
 blackchain:{4:'blackchain4',5:'blackchain5',default:'blackchain4'}
};
const visible=s=>!!s&&(SHOW_UNCONFIRMED_COLORS||s.confirmed!==false);
const CHOICES=STYLES.filter(visible);
function findStyle(id,h){
 const direct=STYLES.find(s=>s.id===id);if(direct)return direct;
 const old=Object.prototype.hasOwnProperty.call(LEGACY,id)?LEGACY[id]:null;
 return old?STYLES.find(s=>s.id===(old[h]||old.default)):null;
}
const styleOf=(id,h)=>findStyle(id,h)||STYLES.find(s=>s.id==='cedar6');
const SOLID_VINYL=['whitevinyl','tanvinyl','sandvinyl','adobevinyl','lightgrayvinyl','ashgrayvinyl','darkgrayvinyl'];
const WOOD_VINYL=['grainvinyl','aspenvinyl','teakvinyl','chaivinyl'];
function vinylColors(id){const list=SOLID_VINYL.includes(id)?SOLID_VINYL:WOOD_VINYL.includes(id)?WOOD_VINYL:[];return list.map(k=>findStyle(k)).filter(visible)}
function colorSwatch(s){
 if(!s||!s.grain||!s.palette)return s?s.swatch:'';
 const h=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
 const [a,b,c]=s.palette.map(h);
 return 'linear-gradient(80deg,'+b+' 0%, '+a+' 12%, '+b+' 24%, '+c+' 38%, '+b+' 49%, '+a+' 60%, '+b+' 72%, '+c+' 86%, '+b+' 100%)';
}
const gateOf=id=>GATES.find(g=>g.id===id)||GATES[0];
const rnd=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const focal=(W,H,f35)=>(f35||26)/43.27*Math.hypot(W,H);

// ---- camera. World: X right, Y up, Z forward from the spot the camera stands on (feet). cam={f,pitch(down +),roll,C,W,H}
function toCam(k,X,Y,Z){const s=Math.sin(k.pitch),c=Math.cos(k.pitch),y=Y-k.C;return[X,y*c+Z*s,Z*c-y*s]}
function toPix(k,q){const u=k.f*q[0]/q[2],v=-k.f*q[1]/q[2],s=Math.sin(k.roll||0),c=Math.cos(k.roll||0);return[k.W/2+(k.sx||0)+u*c-v*s,k.H/2+(k.sy||0)+u*s+v*c]}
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
  const s=styleOf(o.style,o.h),h=o.h||s.hs[0],k=o.cam,gain=o.gain||1,items=[];
  const poly=(P,fill)=>{const q=P.map(p=>toCam(k,p[0],p[1],p[2])),n=.4,c=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if(a[2]>=n)c.push(a);if((a[2]>=n)!==(b[2]>=n)){const t=(n-a[2])/(b[2]-a[2]);c.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,n])}}
    if(c.length<3)return;x.beginPath();c.forEach((v,i)=>{const p=toPix(k,v);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.closePath();x.fillStyle=fill;x.fill()};
  const seg3=(A,B,w,col)=>{let a=toCam(k,...A),b=toCam(k,...B);if(a[2]<.4&&b[2]<.4)return;if(a[2]<.4||b[2]<.4){const t=(.4-a[2])/(b[2]-a[2]),m=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.4];if(a[2]<.4)a=m;else b=m}const p=toPix(k,a),q=toPix(k,b);x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.lineWidth=Math.max(.45,w*k.f/((a[2]+b[2])/2));x.strokeStyle=col;x.stroke()};
  const tint=o.tint||[1,1,1];
  const col=(m,al,c)=>'rgba('+(c||s.c).map((v,i)=>Math.max(0,Math.min(255,Math.round(v*m*gain*tint[i])))).join(',')+','+(al==null?1:al)+')';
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
    const post=(d,w,top,m,cap,n0,n1,c)=>{if(s.kind==='board'&&!o.rails&&!o.photo&&!o.phone)return;if(n0==null){n0=-w/2;n1=w/2}const q=at(d,0,0),key=Math.round(q[0]*2)+','+Math.round(q[2]*2);if(posts.has(key))return;posts.set(key,1);items.push({z:dist(d)+(n1<0?.3:-.08),fn(){if(c){poly([at(d-w/2,0,n1),at(d+w/2,0,n1),at(d+w/2,top,n1),at(d-w/2,top,n1)],col(lit,1,c))}else box(d-w/2,d+w/2,0,top,n0,n1,m);if(cap)box(d-w/2-.04,d+w/2+.04,top,top+.12,-w/2-.04,w/2+.04,m*.95)}})};
    const P={board:o.photo?[.40,h+.04,.86,1,.02,.40]:[.42,h-.1,.9,0,-.05,.36],vinyl:[.42,h+.1,1,1],rail:[.17,h+.08,1,1],mesh:[.17,h+.06,1,0]}[s.kind];
    const panel=(d0,d1,gate)=>{const l=d1-d0,sd=gi*977+Math.round(d0*13),lo=o.photo?(gate?.10:0):(gate?.2:.08);items.push({z:dist((d0+d1)/2),fn(){
      const front=!o.rails;
      if(s.kind==='board'){const m=Math.max(1,Math.round(l/.458)),rails=n=>[.75,h/2,h-.75].forEach(v=>box(d0,d1,v-.15,v+.15,n,n+.125,.82));
        if(front)rails(-.125);
        poly([at(d0,lo,0),at(d1,lo,0),at(d1,h-.14,0),at(d0,h-.14,0)],col(lit*.55));
        for(let i=0;i<m;i++){const p=d0+l*i/m,q=d0+l*(i+1)/m-.02,t=.9+.2*rnd(i+sd),c=s.c.map((v,z)=>v*(1+(rnd(i*3+z+sd)-.5)*.05));{const e=(q-p)*.24;poly([at(p,lo,.05),at(q,lo,.05),at(q,h-.12,.05),at(q-e,h,.05),at(p+e,h,.05),at(p,h-.12,.05)],col(lit*t,1,c))}
          const wpx=.45*k.f/Math.max(1,dist((p+q)/2));if(wpx>9)for(let z=0;z<3;z++){const e=p+(q-p)*(.15+.7*rnd(i*7+z+sd));seg3(at(e,lo,.055),at(e+.03*(rnd(i+z)-.5),h-.12,.055),.012,col(lit*t*.78,.5))}}
        if(!front)rails(.055);
        if(gate){const n=front?.055:.19;
          if(o.photo&&front){box(d0,d0+.16,lo,h-.12,.05,.12,.88);box(d1-.16,d1,lo,h-.12,.05,.12,.88);}
          if(!front)seg3(at(d0+.15,.75,n),at(d1-.15,h-.75,n),.28,col(lit*.8))}}
      if(s.kind==='vinyl'){const T=.07,m=Math.max(1,Math.round(l/.94)),vb=o.photo?lo:lo+.1;poly([at(d0,vb,T),at(d1,vb,T),at(d1,h-.1,T),at(d0,h-.1,T)],col(lit*.97));
        for(let i=0;i<m;i++){const p=d0+l*i/m,q=d0+l*(i+1)/m;if(s.grain){const pal=s.palette,v=rnd(i+sd),target=pal?(v<.5?pal[0]:pal[2]):s.c,f=pal?Math.abs(v-.5)*.8:0,bc=s.c.map((c,z)=>c+(target[z]-c)*f);poly([at(p,vb,T),at(q,vb,T),at(q,h-.1,T),at(p,h-.1,T)],col(lit*.97,1,bc))}if(s.grain&&.94*k.f/Math.max(1,dist((p+q)/2))>11)for(let z=0;z<4;z++){const e=p+(q-p)*(.1+.8*rnd(i*11+z*3+sd)),w=.03*(rnd(i+z*5)-.5);seg3(at(e,lo+.15,T+.005),at(e+w,h-.15,T+.005),.02+.03*rnd(z+i*2+sd),col(lit,s.palette?.65:.38,s.palette?s.palette[z%2?0:2]:s.c.map(c=>c*(z%2?.72:1.16))))}if(i)seg3(at(p,vb,T),at(p,h-.1,T),.03,col(lit*.76,.8))}
        box(d0,d1,lo,lo+.46,-.08,.13,1);box(d0,d1,h-.46,h,-.08,.13,1.02);seg3(at(d0,h-.48,.1),at(d1,h-.48,.1),.05,'rgba(0,0,0,.22)');seg3(at(d0,lo+.48,.1),at(d1,lo+.48,.1),.035,'rgba(0,0,0,.14)');
        if(gate){box(d0,d0+.3,lo,h,-.08,.14,1.01);box(d1-.3,d1,lo,h,-.08,.14,1.01)}}
      if(s.kind==='rail'){const m=Math.max(1,Math.round(l/.37)),bottom=.16;
        for(let i=1;i<m;i++){const p=d0+l*i/m;box(p-.026,p+.026,bottom,h,-.026,.026,1.05)}
        // Puppy picket: shorter pickets between the main ones keep small pets in.
        if(s.puppy){const mid=Math.min(2.1,h*.48);for(let i=0;i<m;i++){const p=d0+l*(i+.5)/m;box(p-.022,p+.022,bottom,mid,-.022,.022,1.05)}
          [bottom+.16,mid,h-.05].forEach(v=>box(d0,d1,v-.05,v+.05,-.045,.045,1.2))}
        else [lo+.35,h-.62,h-.05].forEach(v=>box(d0,d1,v-.05,v+.05,-.045,.045,1.2));
        if(gate){box(d0,d0+.12,lo,h,-.05,.05,1.2);box(d1-.12,d1,lo,h,-.05,.05,1.2)}}
      if(s.kind==='mesh'){const st=o.thumb?.76:.236,near=dist((d0+d1)/2),fine=k.f*st/near;
        if(fine<(o.photo?1.8:3.2))poly([at(d0,.05,0),at(d1,.05,0),at(d1,h,0),at(d0,h,0)],col(lit*1.05,.42));
        else for(let u=-h;u<l;u+=st)[1,-1].forEach(q=>{let A=Math.max(0,u),B=Math.min(l,u+h);if(B<=A)return;const y=e=>.05+(e-u)*(h-.05)/h,v=e=>q>0?y(e):h+.05-y(e);seg3(at(d0+A,v(A),0),at(d0+B,v(B),0),o.thumb?.065:o.photo?.022:.013,o.thumb&&s.c[0]>100?col(1,1,[238,240,234]):o.photo&&s.c[0]>100?col(1, .92,[145,151,151]):col(lit*1.1,.9))});
        box(d0,d1,h-.06,h+.055,-.057,.057,1.15);if(o.photo&&!gate)seg3(at(d0,.05,0),at(d1,.05,0),.025,col(.9,.85));if(gate){box(d0,d1,.12,.23,-.057,.057,1.15);box(d0,d0+.12,.12,h,-.057,.057,1.15);box(d1-.12,d1,.12,h,-.057,.057,1.15)}}
      if(o.photo&&(s.kind==='board'||s.kind==='vinyl')){
        // Ambient occlusion near the ground.
        for(let j=0;j<6;j++){const v0=lo+j*.10,v1=v0+.10;poly([at(d0,v0,.16),at(d1,v0,.16),at(d1,v1,.16),at(d0,v1,.16)],'rgba(20,24,12,'+(.20*(1-j/6)).toFixed(3)+')')}
      }
      if(gate&&o.photo){
        const metal=s.kind==='rail'||s.kind==='mesh',hg=gate>0?d0:d1,di=gate>0?1:-1,latch=gate>0?d1-.12:d0+.12;
        const dark=s.kind==='mesh'&&s.c[0]>100?[100,104,106]:[45,45,42];
        const rect=(x0,x1,y0,y1,c,n=.22)=>poly([at(x0,y0,n),at(x1,y0,n),at(x1,y1,n),at(x0,y1,n)],col(1,1,c));
        const edge=s.kind==='vinyl'?'rgba(15,15,12,.32)':'rgba(15,15,12,.55)';
        seg3(at(d0,lo,.18),at(d0,h-.04,.18),.045,edge);
        seg3(at(d1,lo,.18),at(d1,h-.04,.18),.045,edge);
        [.85,Math.max(1.5,h-.9)].forEach(v=>{
          const a0=hg-di*.04,a1=hg+di*(metal?.25:.65);
          rect(Math.min(a0,a1),Math.max(a0,a1),v-.055,v+.055,dark);
          rect(hg+di*.07-.045,hg+di*.07+.045,v-.15,v+.15,dark,.24);
        });
        const lv=Math.min(3.1,h*.52);
        rect(latch-di*.12-.065,latch-di*.12+.065,lv-.20,lv+.20,dark,.25);
        seg3(at(latch-di*.12,lv,.26),at(latch-di*.40,lv,.26),.075,col(1,1,dark));
      }
      if(gate&&!o.photo){const e=gate>0?d1-.35:d0+.35,c=[34,34,36];poly([at(e-.12,h*.56,.2),at(e+.12,h*.56,.2),at(e+.12,h*.56+.3,.2),at(e-.12,h*.56+.3,.2)],col(1,1,c));const hg=gate>0?d0:d1,di=gate>0?1:-1;[.9,h-.9].forEach(v=>poly([at(hg-.1*di,v-.1,.2),at(hg+.55*di,v-.05,.2),at(hg+.55*di,v+.05,.2),at(hg-.1*di,v+.1,.2)],col(1,1,c)))}
    }})};
    // Soft contact shadow where the fence meets the grass.
    const sh=(d0,d1)=>items.push({z:1e6+dist((d0+d1)/2),fn(){
      if(o.photo){
        const solid=s.kind==='board'||s.kind==='vinyl';
        for(let j=0;j<12;j++){const w=1.05-j*.08;poly([at(d0,0,-.18),at(d1,0,-.18),at(d1+.10,0,w),at(d0+.10,0,w)],'rgba(8,14,4,'+(solid?.043:.025)+')')}
        poly([at(d0,0,-.10),at(d1,0,-.10),at(d1,0,.10),at(d0,0,.10)],'rgba(5,10,3,'+(solid?.48:.25)+')');
        return;
      }
      poly([at(d0,0,-.28),at(d1,0,-.28),at(d1,0,.85),at(d0,0,.85)],'rgba(6,14,4,.09)');
      poly([at(d0,0,-.16),at(d1,0,-.16),at(d1,0,.44),at(d0,0,.44)],'rgba(6,14,4,.17)');
      poly([at(d0,0,-.09),at(d1,0,-.09),at(d1,0,.16),at(d0,0,.16)],'rgba(4,10,2,.30)')}});
    let d=0;const gp=s.kind==='board'?.05:s.kind==='vinyl'?.27:.13,G=(g.gates||[]).map(q=>[Math.max(0,q.c-q.w/2),Math.min(L,q.c+q.w/2),q.w]).sort((p,q)=>p[0]-q[0]);
    const run=(p,q)=>{const n=Math.max(1,Math.ceil((q-p)/s.gap-.02));if(q-p<.1)return;for(let i=0;i<n;i++)panel(p+(q-p)*i/n,p+(q-p)*(i+1)/n,0);for(let i=0;i<=n;i++)post(p+(q-p)*i/n,...P);for(let i=0;i<Math.max(1,(q-p)/8);i++){const st=(q-p)/Math.max(1,Math.ceil((q-p)/8));if(i*st<q-p-.01)sh(p+i*st,p+(i+1)*st)}};
    G.forEach(q=>{run(d,q[0]);post(q[0],...P);post(q[1],...P);if(q[2]>=8){const m=(q[0]+q[1])/2;panel(q[0]+gp,m-.03,1);panel(m+.03,q[1]-gp,-1)}else panel(q[0]+gp,q[1]-gp,1);sh(q[0],q[1]);d=q[1]});run(d,L)});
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

const ICON={
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',
 save:'<path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 16v4h14v-4"/>',
 gate:'<path d="M4 21V4m16 17V4M8 20V7h8v13M8 11h8M8 16h8"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
 more:'<circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 camera:'<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10H3V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 3-3 6 5"/>',
 erase:'<path d="m4 15 9-9 7 7-6 6H9l-5-4Z"/><path d="m8 11 7 7M13 19h8"/>',
 ruler:'<path d="M4 20 20 4"/><path d="m7 17-2-2m5-1-2-2m5-1-2-2"/>',
 map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15m6-12v15"/>',
 flip:'<path d="M7 7h13l-4-4m4 4-4 4M17 17H4l4-4m-4 4 4 4"/>',
 section:'<path d="M3 6v14M8 6v14M16 6v14M21 6v14M3 10h5M16 10h5M3 16h5M16 16h5"/>',
 size:'<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4M4 3h3M17 3h3M4 21h3M17 21h3"/>',
 zoom:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5M10.5 7.5v6M7.5 10.5h6"/>',
 fit:'<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
};
const ic=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+ICON[n]+'</svg>';
const thumbCache={};
function thumb(id,hero){
 const key=id+(hero?'-hero':'');
 if(thumbCache[key])return thumbCache[key];
 const s=styleOf(id),c=document.createElement('canvas'),W=hero?760:360,H=hero?440:240;
 c.width=W;c.height=H;const x=c.getContext('2d'),z=W/360;
 x.scale(z,z);
 // Use a consistent 360-unit coordinate system.
 const h=H/z,depth=12,f=hero?222:236;
 const sky=x.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#d3e5e8');sky.addColorStop(.65,'#eef0e2');sky.addColorStop(1,'#f0f1e4');x.fillStyle=sky;x.fillRect(0,0,360,h);
 const ground=h-48;
 const light=s.c[0]>150&&s.c[1]>150;
 x.save();
 if('filter' in x)x.filter='blur(3px)';
 x.fillStyle=light?'#9daf91':'#b7c8aa';
 x.beginPath();x.moveTo(-10,h);x.lineTo(-10,ground-38);
 x.bezierCurveTo(65,ground-100,115,ground-35,180,ground-72);
 x.bezierCurveTo(245,ground-108,300,ground-55,370,ground-80);
 x.lineTo(370,h);x.closePath();x.fill();
 x.fillStyle=!hero?(light?'#829a78':'#a5b997'):'#adbf9e';
 x.beginPath();x.moveTo(-10,h);x.lineTo(-10,hero?ground-18:92);
 if(hero){
  x.bezierCurveTo(90,ground-48,260,ground-8,370,ground-30);
 }else{
  x.bezierCurveTo(80,52,145,92,220,66);
  x.bezierCurveTo(280,46,320,68,370,58);
 }
 x.lineTo(370,h);x.closePath();x.fill();
 x.restore();
 const target=h-(hero?22:14);
 const grass=x.createLinearGradient(0,ground,0,h);grass.addColorStop(0,'#bdcca5');grass.addColorStop(1,'#9fb582');x.fillStyle=grass;x.fillRect(0,ground-3,360,h-ground+3);
 const cc={f,pitch:0,roll:0,C:3.6,W:360,H:240};
 const base=toPix(cc,toCam(cc,0,0,depth))[1];
 x.save();x.translate(0,target-base);
 const sec=hero?{a:[-8.8,12.6],b:[8.8,11.5],gates:[{c:8.8,w:4}]}:{a:[-14.1,depth],b:[14.1,depth],gates:[]};
 render(x,360,240,{cam:cc,secs:[sec],style:s.id,h:s.hs[0],photo:true,thumb:true,gain:1.04});
 x.restore();
 return thumbCache[key]=c.toDataURL('image/jpeg',.9);
}
const CSS=`
.yv{position:fixed;inset:0;z-index:3400;background:#f5f5f2;color:#171a17;overflow:hidden;font:16px/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;-webkit-tap-highlight-color:transparent;-webkit-font-smoothing:antialiased}
.yv *{box-sizing:border-box;min-width:0}
.yv [hidden]{display:none!important}
.yv button{font:inherit;font-weight:600;min-height:44px;padding:8px 14px;border-radius:14px;border:1px solid transparent;background:#f1f2ed;color:#171a17;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;touch-action:manipulation}
.yv button:not(:disabled):active{transform:scale(.97)}
.yv button:disabled{opacity:.4;cursor:default}
.yv button:focus-visible{outline:3px solid #74b9ff;outline-offset:2px}
.yv button.on{background:#e8f3e9;color:#1d6f30;border-color:#2b8a3e}
.yv .g{background:#28843b;border-color:#28843b;color:#fff}
.yv svg{width:21px;height:21px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.yv .c{position:absolute;inset:0;overflow:hidden;background:#eef0e9}
.yv .bg{position:absolute;inset:-30px;background-size:cover;background-position:center;filter:blur(26px) saturate(.9) brightness(.88);pointer-events:none}
.yv .c>canvas.p{position:absolute;max-width:none;max-height:none;touch-action:none;display:block;cursor:crosshair;box-shadow:0 8px 30px #0002}
.yv .t{position:absolute;z-index:6;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 10px;pointer-events:none}
.yv .t button{pointer-events:auto;box-shadow:0 2px 12px #0003}
.yv .t [data-y=x]{width:44px;height:44px;padding:0;border-radius:50%;background:rgba(255,255,255,.94);color:#171a17;backdrop-filter:blur(12px)}
.yv .t [data-y=save]{min-width:78px;height:44px;padding:0 22px;border-radius:22px;font-size:16px;font-weight:700}
.yv .t [data-y=save]:disabled{opacity:1;background:rgba(255,255,255,.86);border-color:transparent;color:#777}
.yv .h{position:absolute;z-index:5;top:calc(68px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 32px);padding:9px 16px;border-radius:22px;background:rgba(24,27,24,.76);color:#fff;font-size:14px;font-weight:500;line-height:1.35;text-align:center;display:flex;align-items:center;justify-content:center;gap:10px;pointer-events:none;backdrop-filter:blur(12px);box-shadow:0 2px 10px #0002}
.yv .h.mini{border-radius:16px;text-align:left}
.yv .h canvas{width:88px;height:72px;background:#fff;border-radius:10px;flex:none}
.yv .dock{position:absolute;z-index:4;left:0;right:0;bottom:0;background:#fff;color:#171a17;border-radius:20px 20px 0 0;box-shadow:0 -6px 28px #0003;padding:8px 0 calc(8px + env(safe-area-inset-bottom,0px));max-height:65%;overflow:hidden}
.yv .dock:before{content:"";display:block;width:36px;height:4px;border-radius:4px;background:#dedfd9;margin:0 auto 6px}
.yv .dock:not(.show){display:none}
.yv .nav{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;gap:8px;padding:0 16px 8px;touch-action:pan-y}
.yv .nav .arr{width:44px;height:44px;padding:0;border-radius:50%;background:#f3f3ef;color:#252825}
.yv .nav .cur{text-align:center;font-size:19px;font-weight:700;letter-spacing:-.25px;line-height:1.2;min-width:0}
.yv .nav .cur small{display:block;margin-top:3px;font-size:13px;font-weight:500;letter-spacing:0;color:#6c706a;line-height:1.25}
.yv .r{position:relative;display:flex;gap:10px;padding:4px 16px;overflow-x:auto;align-items:center;-webkit-overflow-scrolling:touch;scrollbar-width:none;scroll-padding-inline:16px}
.yv .r::-webkit-scrollbar{display:none}
.yv .r:empty{display:none}
.yv .r>button,.yv .cards>button{white-space:nowrap;flex:none}
.yv .cards{position:relative;display:flex;gap:10px;padding:4px 16px 10px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.yv .cards::-webkit-scrollbar{display:none}
.yv .cards:empty{display:none}
.yv .sw{flex-direction:column;align-items:stretch;justify-content:flex-start;gap:0;width:88px;padding:3px;border:2px solid transparent;border-radius:14px;background:#f5f5f1;text-align:center;color:#343733;font-size:12px;line-height:1.2;font-weight:500}
.yv .sw.on{border-color:#28843b;background:#eef7ef;color:#176b2a}
.yv .sw img{display:block;width:100%;height:62px;object-fit:cover;border-radius:10px;pointer-events:none}
.yv .sw>span{display:flex;align-items:center;justify-content:center;min-height:34px;padding:4px 2px 2px;white-space:normal;overflow-wrap:normal}
.yv .colors{position:relative;display:flex;gap:8px;padding:0 16px 10px;overflow-x:auto;scrollbar-width:none;justify-content:safe center}
.yv .colors::-webkit-scrollbar{display:none}
.yv .colors:empty{display:none}
.yv .colors button{flex:none;min-height:40px;padding:4px 10px 4px 5px;border-radius:22px;background:#f5f5f1;font-size:12px;font-weight:500;white-space:nowrap}
.yv .colors i{display:block;flex:none;box-sizing:border-box;width:26px;height:26px;border-radius:50%;border:1px solid #0003}
.yv .tl{display:flex;gap:8px;align-items:stretch;padding:6px 12px 0;border-top:1px solid #efefea;margin-top:0}
.yv .tl:empty{display:none}
.yv .tl>button{flex:1;flex-direction:column;gap:2px;min-height:50px;padding:3px 4px;background:transparent;border-radius:12px;font-size:12px;font-weight:500;color:#3d403c;line-height:1.2}
.yv .tl>button.on{background:#eef7ef;border-color:transparent;color:#1d6f30}
.yv .tl.plain{border-top:0;padding:4px 16px 6px;justify-content:center;flex-wrap:wrap}
.yv .tl.plain>button{flex:1 1 0;flex-direction:row;min-height:46px;background:#f2f2ee;font-size:14px;padding:8px 10px}
.yv .f{font-size:11px;line-height:1.3;color:#8a8d86;padding:4px 16px 0;text-align:center}
.yv .refs{display:flex;flex-wrap:wrap;gap:8px;padding:8px 16px;justify-content:center}
.yv .refs:empty{display:none}
.yv .refs p{width:100%;margin:0;text-align:center;font-weight:600}
.yv .veil{position:absolute;inset:0;z-index:8;background:rgba(15,18,15,.32);display:flex;align-items:flex-end;justify-content:center}
.yv .menu{width:100%;max-width:560px;max-height:82%;overflow:auto;background:#fff;border-radius:20px 20px 0 0;padding:8px 16px calc(16px + env(safe-area-inset-bottom,0px));box-shadow:0 -8px 32px #0003}
.yv .menu>header{all:unset;display:flex;align-items:center;justify-content:space-between;height:52px;margin-bottom:6px}
.yv .menu h3{font-size:19px;font-weight:700;margin:0;color:#171a17}
.yv .menu .closeMenu{width:44px;height:44px;padding:0;border-radius:50%}
.yv .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.yv .grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.yv .grid button{flex-direction:column;gap:6px;min-height:76px;padding:10px 6px;font-size:13px;font-weight:500;line-height:1.2;background:#f4f4f0;text-align:center;border-radius:14px}
.yv .grid.two button{flex-direction:row;min-height:50px;font-size:15px;justify-content:flex-start;padding:10px 14px}
.yv .grid button.on{background:#e8f3e9;border-color:#28843b;color:#1d6f30}
.yv .adjust{display:flex;align-items:center;gap:10px;margin:14px 0;padding:8px 12px;background:#f4f4f0;border-radius:14px;font-size:13px;color:#555950}
.yv input[type=range]{flex:1;width:100%;min-width:80px;accent-color:#28843b;height:44px;margin:0}
.yv .menu .note{font-size:12px;color:#777b73;text-align:center;margin:14px 0 0;line-height:1.45}
.yv .e{position:absolute;inset:0;text-align:center;padding:80px 24px 32px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,#f4f7ef 0%,#fff 70%)}
.yv .e .inner{width:100%;max-width:380px}
.yv .e .art{width:100%;height:150px;object-fit:cover;border-radius:16px;margin:0 0 24px;display:block}
.yv .e h3{font-size:28px;line-height:1.15;letter-spacing:-.5px;font-weight:700;margin:0 0 10px;color:#171a17}
.yv .e p{color:#5e625c;margin:0 0 24px;font-size:16px;line-height:1.45}
.yv .e .btns{display:grid;gap:10px}
.yv .e .btns button{width:100%;min-height:54px;font-size:17px;border-radius:16px}
.yv .e .btns button:not(.g){background:#fff;border-color:#d9dcd5}
.yv .e .priv{display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;color:#73776f;margin:16px 0 0}
.yv .e .priv svg{width:15px;height:15px}
.yv .floating{position:absolute;z-index:6;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));display:none}
.yv .floating.show{display:flex}
.yv .floating button{border-radius:24px;min-height:48px;padding:8px 22px;background:#28843b;color:#fff;box-shadow:0 3px 16px #0004}
@media(min-width:700px){
 .yv .dock{left:16px;right:16px;bottom:16px;margin:0 auto;max-width:736px;border-radius:20px;padding-bottom:10px}
 .yv .sw{width:100px}
 .yv .sw img{height:70px}
 .yv .nav .cur{font-size:21px}
 .yv .veil{align-items:center;padding:16px}
 .yv .menu{border-radius:20px;padding-bottom:16px}
}
@media(max-width:374px){
 .yv .nav{padding-left:10px;padding-right:10px;gap:4px}
 .yv .nav .cur{font-size:18px}
 .yv .sw{width:82px}
 .yv .sw img{height:56px}
}
@media(max-height:700px){
 .yv .sw img{height:46px}
 .yv .e .art{display:none}
}

/* Consistent controls, independent of the surrounding page */
.yv,.yv *{letter-spacing:normal;text-transform:none}
.yv button{margin:0;box-shadow:none;line-height:1.2;appearance:none;-webkit-appearance:none;vertical-align:middle;user-select:none;-webkit-user-select:none}
.yv button.on{background:#eaf4eb!important;color:#1b6c2d!important;border-color:#2c8840;box-shadow:none}
.yv .t button{box-shadow:0 2px 12px rgba(0,0,0,.18)}
.yv .sw{display:inline-flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:0;width:98px;padding:3px;border:2px solid transparent;border-radius:14px;background:#f5f5f1;text-align:center;color:#343733;font-size:12px;line-height:1.2;font-weight:500;box-shadow:none}
.yv .sw.on{border-color:#28843b;background:#edf6ee!important;color:#176b2a!important}
.yv .sw img{width:100%;height:62px;object-fit:cover;border-radius:9px;box-shadow:none;border:0}
.yv .sw>span{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:44px;padding:4px 2px 3px}
.yv .sw b{font-size:12px;font-weight:600;line-height:1.2;white-space:nowrap}
.yv .sw small{font-size:12px;font-weight:500;line-height:1.2;white-space:normal;text-align:center}
.yv .tl>button.on{background:#edf6ee!important;color:#1b6c2d!important;border-color:transparent}
.yv .bg{filter:blur(30px) saturate(.95) brightness(.96)}
.yv .dock{padding-top:12px}
.yv .dock:before{display:none}
.yv .h,.yv .h.mini{top:calc(68px + env(safe-area-inset-top,0px))}
.yv .f{color:#777b73;padding-top:3px}
.yv .tl.plain{padding-top:4px;flex-wrap:nowrap;gap:8px}
.yv .tl.plain>button{white-space:nowrap;padding:6px 8px;gap:6px;font-size:14px;min-width:0}
.yv .tl.plain>button svg{width:18px;height:18px}
.yv .guide{display:flex;align-items:center;justify-content:center;width:100%;gap:10px;padding:0 0 4px;font-size:13px;font-weight:500;color:#747870}
.yv .guide span{display:flex;align-items:center;gap:7px;white-space:nowrap}
.yv .guide b{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:#eeefe9;color:#666a62;font-size:12px;font-weight:700}
.yv .guide .active{color:#1d6f30;font-weight:600}
.yv .guide .active b,.yv .guide .complete b{background:#28843b;color:#fff}
.yv .guide i{display:block;width:28px;height:1px;background:#dedfd8}
.yv .refs{padding:4px 16px 10px}
.yv .linkish{background:transparent;color:#1d6f30;font-size:14px;padding:4px 12px;min-height:44px}
.yv .menu{text-align:left}
.yv .menu>header{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;width:100%;height:52px;margin-bottom:8px;background:#fff;color:#171a17}
.yv .menu .tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.yv .menu .tools button{display:flex;flex-direction:row;justify-content:flex-start;align-items:center;gap:10px;min-height:50px;padding:6px 12px;text-align:left;font-size:14px;font-weight:500;line-height:1.2;background:#f5f5f1;border-radius:14px}
.yv .menu .tools button.on{background:#eaf4eb!important;color:#1b6c2d!important;border-color:#2c8840}
.yv .menu .tools button:last-child:nth-child(odd){grid-column:1/-1}
.yv .menu .gateopts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.yv .menu .gateopts button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:64px;padding:10px;font-size:15px;background:#f5f5f1;border-radius:14px}
.yv .menu .gateopts small{font-size:12px;font-weight:400;color:#73776f}
.yv .menu .remove{display:flex;width:100%;margin-top:10px;background:#fff2ef;color:#ad382c;font-size:14px}
.yv input[type=range]{appearance:auto;-webkit-appearance:auto;padding:0;border:0;background:transparent;min-height:44px;height:44px;width:100%;margin:0;box-shadow:none}
.yv .adjust-wrap{margin:16px 0 0;padding:12px 12px 4px;background:#f5f5f1;border-radius:14px}
.yv .adjust-wrap>div:first-child{font-size:14px;font-weight:600}
.yv .adjust{margin:0;padding:0;background:transparent}
.yv .e .art{height:auto;aspect-ratio:760/440;object-fit:cover;margin-bottom:24px;box-shadow:0 8px 24px rgba(30,50,25,.08)}
.yv .e p{text-wrap:balance}
.yv .e h3{font-family:inherit;letter-spacing:-.5px}
.yv .floating button{background:#28843b;color:#fff}
@media(min-width:700px){
 .yv .sw{width:108px}
 .yv .sw img{height:70px}
 .yv .e .inner{max-width:440px}
 .yv .e .art{width:100%}
}
@media(max-width:374px){
 .yv .sw{width:94px}
 .yv .sw img{height:56px}
 .yv .nav .cur{font-size:17px}
 .yv .tl.plain>button{font-size:13px}
 .yv .menu .tools button{padding:6px 10px;gap:8px;font-size:13px}
}
@media(max-height:700px){.yv .e .art{display:none}.yv .sw img{height:46px}}

/* Round 2: compact cards, seamless backdrop, optional close-up */
.yv .sw{height:auto;min-height:0;max-height:none;box-shadow:none!important;overflow:hidden}
.yv .guide{background:transparent;border:0;border-radius:0;margin:0;padding:0 0 4px;line-height:1.35;box-shadow:none}
.yv .sw>.pic{padding:0;min-height:0;display:block;align-items:stretch}
.yv .sw>.caption{padding:5px 2px 3px;min-height:30px}
.yv .bg{width:calc(100% + 60px);height:calc(100% + 60px);filter:blur(28px) saturate(.95) brightness(.96);background:#e7e9df}
.yv .sw{width:108px}
.yv .sw .pic{position:relative;display:block;width:100%;height:68px;border-radius:9px;overflow:hidden;flex:none}
.yv .sw .pic img{width:100%;height:100%;object-fit:cover;border-radius:9px;display:block}
.yv .sw .pic b{position:absolute;left:5px;top:5px;background:rgba(255,255,255,.94);color:#292e28;border-radius:7px;padding:2px 6px;font-size:11px;line-height:15px;font-weight:700;box-shadow:0 1px 3px #0001}
.yv .sw .caption{display:flex;align-items:center;justify-content:center;min-height:30px;padding:4px 2px 2px;font-size:12px;line-height:1.2;font-weight:600;white-space:nowrap}
.yv .zoom{position:absolute;z-index:5;right:16px;bottom:calc(var(--dock,0px) + 12px);min-height:44px;padding:6px 14px;border-radius:22px;background:rgba(255,255,255,.94);color:#292d28;font-size:13px;font-weight:600;box-shadow:0 2px 12px rgba(0,0,0,.16);backdrop-filter:blur(12px)}
.yv .zoom svg{width:18px;height:18px}
@media(min-width:700px){
 .yv .sw{width:116px}
 .yv .sw .pic{height:74px}
 .yv .zoom{right:28px;bottom:calc(var(--dock,0px) + 28px)}
}
@media(max-width:374px){
 .yv .sw{width:104px}
 .yv .sw .pic{height:64px}
 .yv .sw .caption{font-size:11.5px}
}
@media(max-height:700px){.yv .sw .pic{height:50px}}

/* Show whole style cards so labels are never cut off at rest. */
.yv .cards{gap:8px;padding:4px 16px 10px;scroll-padding-inline:16px;scroll-snap-type:x mandatory;clip-path:inset(0 14px)}
.yv .cards>.sw{width:calc((100% - 16px)/3);scroll-snap-align:start}
.yv .sw .pic{height:auto;aspect-ratio:3/2}
.yv .sw .pic b{top:4px;left:4px;padding:1px 5px;font-size:11px;line-height:14px}
@media(min-width:700px){.yv .cards>.sw{width:calc((100% - 40px)/6)}}
@media(max-height:700px){.yv .sw .pic{height:50px;aspect-ratio:auto}}
.yv .sw .caption{padding:4px 3px 2px;font-size:11.5px;letter-spacing:-.01em}
@media(max-width:374px){.yv .sw .caption{font-size:11px}}
.yv.sidepanel .c{right:360px}
.yv.sidepanel .t{right:360px}
.yv.sidepanel .h{left:calc((100% - 360px)/2);max-width:calc(100% - 392px)}
.yv.sidepanel .dock{left:auto;right:0;top:0;bottom:0;width:360px;max-width:360px;max-height:none;border-radius:0;border-left:1px solid #e5e6e0;box-shadow:-4px 0 24px rgba(0,0,0,.08);display:flex;flex-direction:column;padding:18px 0 14px}
.yv.sidepanel .nav{padding:0 16px 12px;flex:none}
.yv.sidepanel .cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:max-content;gap:10px;padding:4px 16px 12px;overflow-x:hidden;overflow-y:auto;flex:1 1 auto;align-content:start;clip-path:none;scroll-snap-type:none}
.yv.sidepanel .cards>.sw{width:100%;display:flex;flex-direction:column;height:auto;overflow:visible}.yv.sidepanel .sw .pic{height:76px;aspect-ratio:auto}.yv.sidepanel .sw .caption{min-height:28px;padding:5px 4px 3px;font-size:12px}
.yv.sidepanel .colors{flex:none;flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;overflow-y:hidden;padding:4px 16px 10px}
.yv.sidepanel .refs{flex:none}
.yv.sidepanel .tl{flex:none;margin-top:auto;padding:10px 14px 4px}
.yv.sidepanel .f{flex:none;padding:6px 16px 0}
.yv.sidepanel .veil{padding:24px;align-items:center}
.yv.sidepanel .zoom{right:376px;bottom:20px}`;

// open({photo,state,plan,onSave(state,photoBlob,pictureBlob),saveText,localOnly,allowDownload})
function open(o){
  if(!document.getElementById('yvcss')){const s=document.createElement('style');s.id='yvcss';s.textContent=CSS.replace(/\.yv(?![\w-])/g,'#fpYardView');document.head.appendChild(s)}
  const st=Object.assign({mode:'free',f35:0,pitch:null,marks:[],skip:[],lines:[[]],fgates:[],style:'cedar6',h:6,rails:false,hide:[],pose:null},JSON.parse(JSON.stringify(o.state||{}))),plan=o.plan||null;
  if(!Array.isArray(st.fgates))st.fgates=[];
  if(!Array.isArray(st.lines)||!st.lines.length)st.lines=[[]];
  {const chosen=styleOf(st.style,st.h);st.style=chosen.id;if(!chosen.hs.includes(st.h))st.h=chosen.hs[0];}
  let photo=o.photo||null,img=null,W=0,H=0,cv=null,hint=null,layer=null,cur=st.lines.length-1,tool='',drag=null,hist=[],ask=null,ref=null,gain=1,big=1,more=false,gatePick=false;
  const el=document.createElement('div');el.className='yv';el.id='fpYardView';document.querySelectorAll('#fpYardView').forEach(old=>old.removeAttribute('id'));el.setAttribute('role','dialog');el.setAttribute('aria-label','See it in your yard');
  const saveBtn='<button class="g" data-y="save" disabled aria-label="'+(o.onSave?(o.saveText==='Save to sketch'?'Done and save to sketch':'Done'):'Done')+'">Done</button>';
  el.innerHTML='<div class="c"></div><div class="t"><button data-y="x" aria-label="Close">'+ic('x')+'</button>'+saveBtn+'</div><div class="h" role="status" hidden></div><div class="dock"><div class="nav" data-r="nav"></div><div class="cards" data-r="st" aria-label="Fence styles"></div><div class="colors" data-r="colors" aria-label="Colors"></div><div class="refs" data-r="refs"></div><div class="tl" data-r="tl"></div><div class="f">Illustration only. Final color, height and placement may differ.</div></div><button class="zoom" data-y="zoom" hidden></button><div class="floating">'+'<button data-y="hide">Done erasing</button></div><div class="veil" hidden><div class="menu" role="dialog" aria-label="More options"></div></div><input type="file" accept="image/*" capture="environment" data-f="cam" hidden><input type="file" accept="image/*" data-f="up" hidden>';
  document.body.appendChild(el);
  const box=el.querySelector('.c'),camF=el.querySelector('[data-f=cam]'),upF=el.querySelector('[data-f=up]'),row=k=>el.querySelector('[data-r='+k+']');hint=el.querySelector('.h');
  let backdropSource=null,zoomed=false,corner=false,observer=null,tint=[1,1,1],helpSeen=false,helpTimer=0,transient='',transientTimer=0,panX=0,overflowX=0,soft=null;
  const dock=el.querySelector('.dock'),veil=el.querySelector('.veil'),menu=el.querySelector('.menu'),floating=el.querySelector('.floating');
  const isDesk=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
  const act=()=>isDesk()?'Click':'Tap';
  const actL=()=>isDesk()?'click':'tap';
  const isSidePanel=()=>el.clientWidth>=960&&!!img;
  veil.addEventListener('click',e=>{if(e.target===veil){more=false;gatePick=false;bars();draw()}});
  const onKey=e=>{if(e.key!=='Escape')return;if(more||gatePick){more=false;gatePick=false;bars();draw();return}close()};
  addEventListener('keydown',onKey);
  const close=()=>{removeEventListener('keydown',onKey);clearTimeout(helpTimer);clearTimeout(transientTimer);if(observer)observer.disconnect();el.remove();if(img)URL.revokeObjectURL(img.src)};
  const key=(r,i)=>r+':'+i;

  // corners and sections to ask about (when user chooses optional map-matching mode)
  const corners=()=>{const a=[];plan.runs.forEach((r,ri)=>r.pts.forEach((p,i)=>{if(!a.some(c=>Math.hypot(c.p[0]-p[0],c.p[1]-p[1])<1))a.push({id:'c'+key(ri,i),p})}));return a};
  const near=(m,p)=>m.p&&Math.hypot(m.p[0]-p[0],m.p[1]-p[1])<1;
  const nextAsk=()=>{const cs=corners(),done=id=>st.marks.some(m=>m.id===id)||st.skip.includes(id),got=st.marks.filter(m=>m.p).length;
    if(got<6)for(const c of cs)if(!done(c.id))return c;
    if(got<4)for(let r=0;r<plan.runs.length;r++)for(let i=0;i<plan.runs[r].segs.length;i++){const s=plan.runs[r].segs[i],id='s'+key(r,i),n=[s.a,s.b].filter(p=>st.marks.some(m=>near(m,p))).length;if(n===1&&!done(id))return{id,a:s.a,b:s.b}}return null};
  const ready=()=>st.mode==='plan'?!!st.pose:st.lines.some(l=>l.length>1);
  const camFree=()=>({f:focal(W,H,st.f35),pitch:st.pitch,roll:0,C:EYE,W,H});
  const camera=()=>st.mode==='plan'?{...st.pose,W,H,f:st.pose.f*W/st.pose.W}:camFree();

  function sections(k){
    if(st.mode!=='plan'){
      const out=[];
      st.lines.forEach((l,li)=>{
        const g=l.map(p=>toGround(k,[p[0]*W,p[1]*H]));
        for(let i=1;i<g.length;i++){
          if(g[i-1]&&g[i]){
            const L=Math.hypot(g[i][0]-g[i-1][0],g[i][1]-g[i-1][1]);
            const fg=st.fgates.find(q=>q.line===li&&q.seg===i-1);
            const gates=fg&&L>=gateOf(fg.type).w+1?[{c:L/2,w:gateOf(fg.type).w}]:[];
            out.push({a:g[i-1],b:g[i],gates,li,si:i-1});
          }
        }
      });
      return out;
    }
    const lift=(X,Z,uv)=>{let lo=-8,hi=8;const f=y=>{const q=toCam(k,X,y,Z);return q[2]<.4?0:toPix(k,q)[1]-uv[1]*H};for(let i=0;i<30;i++){const m=(lo+hi)/2;f(m)>0?lo=m:hi=m}const y=(lo+hi)/2;return Math.abs(y)>7.9?0:y};
    const out=[];plan.runs.forEach((r)=>r.segs.forEach(s=>{const a=place(k,s.a),b=place(k,s.b),kn=[];st.marks.forEach(m=>{if(near(m,s.a))kn.push([0,lift(a[0],a[1],m.uv)]);if(near(m,s.b))kn.push([1,lift(b[0],b[1],m.uv)])});out.push({a,b,gates:s.gates,knots:kn})}));return out}

  function refit(cold){if(st.mode!=='plan')return;const P=solve(st.marks,W,H,st.f35,cold?null:st.pose);st.pose=P}

  function paint(x,edit){
    x.drawImage(img,0,0,W,H);
    if(!ready())return;
    const k=camera();
    if(!layer)layer=document.createElement('canvas');
    if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H}
    const y=layer.getContext('2d'),S=sections(k);
    y.clearRect(0,0,W,H);
    render(y,W,H,{cam:k,secs:S,style:st.style,h:st.h,rails:st.rails,gain,tint,photo:true});
    y.globalCompositeOperation='destination-out';y.lineCap=y.lineJoin='round';
    st.hide.forEach(s=>{y.lineWidth=s.w*Math.max(W,H);y.beginPath();s.p.forEach((p,i)=>i?y.lineTo(p[0]*W,p[1]*H):y.moveTo(p[0]*W,p[1]*H));if(s.p.length===1)y.lineTo(s.p[0][0]*W+.1,s.p[0][1]*H);y.stroke()});
    y.globalCompositeOperation='source-over';
    // Slight softening helps the rendered fence sit in the photo.
    x.save();
    if('filter' in x)x.filter='blur('+(Math.max(W,H)>1000?.55:.35)+'px)';
    x.drawImage(layer,0,0);
    x.restore();
    if(edit&&st.mode==='free'&&showFeet){
      S.forEach(s=>{const m=toCam(k,(s.a[0]+s.b[0])/2,0,(s.a[1]+s.b[1])/2);if(m[2]<.5)return;const p=toPix(k,m),t='About '+Math.round(Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]))+' ft';x.font='600 '+Math.round(13*big)+'px system-ui, sans-serif';const w=x.measureText(t).width+12*big;x.fillStyle='rgba(255,255,255,.92)';x.fillRect(p[0]-w/2,p[1]+12*big,w,22*big);x.fillStyle='#111';x.textAlign='center';x.textBaseline='middle';x.fillText(t,p[0],p[1]+23*big)});
    }
  }
  let showFeet=false;
  const zoomBtn=el.querySelector('.zoom');
  function layout(){
    const side=isSidePanel()&&dock.classList.contains('show');
    el.classList.toggle('sidepanel',side);
    if(!cv||!img)return;
    const bw=box.clientWidth,bh=box.clientHeight;if(!bw||!bh)return;
    const dockH=!side&&dock.classList.contains('show')?dock.offsetHeight:0;
    const tablet=!side&&bw>=700;
    el.style.setProperty('--dock',(dockH+(tablet&&dockH?16:0))+'px');
    const area=tool==='hide'?bh-76:side?bh:bh-dockH-(tablet&&dockH?16:0);
    const contain=Math.min(bw/W,area/H);
    const portraitWide=!side&&W>H&&area/H/contain>1.28;
    const canZoom=portraitWide;
    if(!canZoom)zoomed=false;
    // On portrait phones/tablets with wide photos, fill more height by default so the yard dominates (with gentle horizontal pan).
    // zoomed=true toggles back to showing the entire width ("Whole photo").
    let scale=contain;
    if(portraitWide){
      if(!zoomed){
        const maxFill=ready()?1.58:1.38;
        scale=Math.min((area-16)/H,contain*maxFill);
      }else{
        scale=contain;
      }
    }
    const w=W*scale,h=H*scale;
    let top=(area-h)/2;
    if(h<=area)top=Math.max(0,top);
    if(side&&area-h>110)top=Math.max(64,(area-h)/2);
    else if(!side&&W>H&&area-h>110){
      top=Math.max(58,Math.min(top,area-h-48));
    }
    overflowX=Math.max(0,w-bw);
    panX=Math.max(-overflowX/2,Math.min(overflowX/2,panX));
    const left=(bw-w)/2+panX;
    cv.style.width=w+'px';cv.style.height=h+'px';
    cv.style.left=left+'px';cv.style.top=top+'px';
    cv.style.boxShadow='none';

    const ft=top>1,fb=top+h<area-1,fl=left>1,fr=left+w<bw-1;
    let mask='none';
    if(ft||fb)mask='linear-gradient(to bottom,'+(ft?'transparent 0,#000 18px':'#000 0,#000 0')+','+(fb?'#000 calc(100% - 18px),transparent 100%':'#000 100%,#000 100%')+')';
    else if(fl||fr)mask='linear-gradient(to right,'+(fl?'transparent 0,#000 18px':'#000 0,#000 0')+','+(fr?'#000 calc(100% - 18px),transparent 100%':'#000 100%,#000 100%')+')';
    cv.style.maskImage=mask;cv.style.webkitMaskImage=mask;

    // Use a blurred copy of the yard as the backdrop.
    const back=box.querySelector('canvas.bg');
    if(back&&backdropSource){
      const key=[bw,bh,Math.round(w),Math.round(h),Math.round(left),Math.round(top)].join(':');
      if(back._key!==key||back._src!==backdropSource){
        const k=.2;back.width=Math.ceil((bw+60)*k);back.height=Math.ceil((bh+60)*k);
        const b=back.getContext('2d');b.setTransform(k,0,0,k,30*k,30*k);
        const cover=Math.max((bw+60)/W,(bh+60)/H);
        b.drawImage(backdropSource,(bw-W*cover)/2,(bh-H*cover)/2,W*cover,H*cover);
        back._key=key;back._src=backdropSource;
      }
    }

    zoomBtn.hidden=!(canZoom&&ready()&&!ask&&!ref&&tool!=='hide');
    if(!zoomBtn.hidden){
      const label=zoomed?'Fill screen':'Whole photo';
      if(zoomBtn.dataset.label!==label){zoomBtn.innerHTML=ic(zoomed?'zoom':'fit')+'<span>'+label+'</span>';zoomBtn.dataset.label=label}
    }
    if(hint){
      if(!side&&W>H&&top>110){hint.style.top=Math.max(68,top-54)+'px';hint.style.bottom='auto'}
      else{hint.style.top='calc(68px + env(safe-area-inset-top,0px))';hint.style.bottom='auto'}
    }
  }

  const dots=x=>{
    if(tool==='hide')return;
    const R=5.5*big;
    const put=(p,c)=>{x.save();x.beginPath();x.arc(p[0]*W,p[1]*H,R,0,Math.PI*2);x.fillStyle='rgba(20,30,20,.16)';x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=5*big;x.shadowOffsetY=1*big;x.fill();x.lineWidth=2.5*big;x.strokeStyle=c;x.stroke();x.restore()};
    (st.mode==='plan'?st.marks.map(m=>[m.uv,m.p?'#fff':'#ffd43b']):st.lines.flat().map(p=>[p,'#fff'])).forEach(q=>put(...q));
    if(ref)ref.p.forEach(p=>put(p,'#74c0fc'))};

  function mini(){const c=document.createElement('canvas');c.width=208;c.height=168;const x=c.getContext('2d'),a=plan.runs.flatMap(r=>r.pts),X=a.map(p=>p[0]),Y=a.map(p=>p[1]),k=Math.min(150/((Math.max(...X)-Math.min(...X))||1),112/((Math.max(...Y)-Math.min(...Y))||1)),T=p=>[104+(p[0]-(Math.min(...X)+Math.max(...X))/2)*k,84-(p[1]-(Math.min(...Y)+Math.max(...Y))/2)*k];
    x.lineJoin='round';x.lineCap='round';plan.runs.forEach(r=>{x.beginPath();r.pts.forEach((p,i)=>i?x.lineTo(...T(p)):x.moveTo(...T(p)));x.lineWidth=7;x.strokeStyle='#111';x.stroke();r.segs.forEach(s=>s.gates.forEach(g=>{const L=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]),e=t=>T([s.a[0]+(s.b[0]-s.a[0])*t/L,s.a[1]+(s.b[1]-s.a[1])*t/L]);x.beginPath();x.moveTo(...e(g.c-g.w/2));x.lineTo(...e(g.c+g.w/2));x.lineWidth=9;x.strokeStyle='#ff922b';x.stroke()}))});
    st.marks.forEach(m=>{if(m.p){x.beginPath();x.arc(...T(m.p),8,0,7);x.fillStyle='#2f9e44';x.fill()}});if(ask){if(ask.p){x.beginPath();x.arc(...T(ask.p),15,0,7);x.fillStyle='#e03131';x.fill();x.lineWidth=4;x.strokeStyle='#fff';x.stroke()}else{x.beginPath();x.moveTo(...T(ask.a));x.lineTo(...T(ask.b));x.lineWidth=13;x.strokeStyle='#e03131';x.stroke()}}return c}

  function makeExportBlob(){
    return new Promise((res,rej)=>{
      const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
      paint(x,false);
      const s=styleOf(st.style),t=s.name+'  ·  Illustration only',brand='Fence Panda  ·  (260) 330-7770';
      let fs=Math.round(Math.max(W,H)*.018);
      const margin=Math.max(12,Math.round(Math.min(W,H)*.025));
      const font=()=>{x.font='600 '+fs+'px -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif'};
      font();
      const line=t+'  ·  '+brand;
      const split=W<H||x.measureText(line).width+fs*1.8>W-margin*2;
      while(fs>10&&Math.max(...(split?[x.measureText(t).width,x.measureText(brand).width]:[x.measureText(line).width]))+fs*1.8>W-margin*2){fs--;font()}
      const textW=split?Math.max(x.measureText(t).width,x.measureText(brand).width):x.measureText(line).width;
      const w=textW+fs*1.8,hh=split?fs*3.5:fs*2.2,left=(W-w)/2,top=H-hh-margin,rr=Math.min(fs*.8,hh/2);
      x.fillStyle='rgba(255,255,255,.94)';x.beginPath();
      x.moveTo(left+rr,top);x.arcTo(left+w,top,left+w,top+hh,rr);x.arcTo(left+w,top+hh,left,top+hh,rr);x.arcTo(left,top+hh,left,top,rr);x.arcTo(left,top,left+w,top,rr);x.closePath();x.fill();
      x.fillStyle='#292d28';x.textAlign='center';x.textBaseline='middle';font();
      if(split){x.fillText(t,W/2,top+fs*1.1);x.fillText(brand,W/2,top+fs*2.4)}
      else x.fillText(line,W/2,top+hh/2);
      x.textAlign='left';
      c.toBlob(b=>b?res(b):rej(new Error('Could not export')),'image/jpeg',.88);
    });
  }

  function draw(){
    if(!cv)return;
    layout();
    const r=cv.getBoundingClientRect();big=r.width?W/r.width:1;
    const x=cv.getContext('2d');paint(x,true);dots(x);
    const ok=ready()&&!ask;
    const sb=el.querySelector('[data-y=save]'),db=el.querySelector('[data-y=dl]');
    if(sb){sb.disabled=!ok;sb.hidden=!ok}
    if(db)db.disabled=!ok;
    say();
  }

  function say(t){
    hint.innerHTML='';hint.classList.remove('mini');
    let m=t||transient;
    if(!img){hint.hidden=true;return}
    const preview=ready()&&!ask&&!ref&&tool!=='hide';
    if(!m){
      const A=act(),a=actL();
      if(tool==='hide')m=(isDesk()?'Drag':'Rub')+' over anything in front of the fence.';
      else if(ref)m=ref.p.length?'Now '+a+' the top.':A+' the bottom, where it meets the ground.';
      else if(st.mode==='plan'){
        if(ask){hint.classList.add('mini');hint.appendChild(mini());m=ask.p?A+' the ground where the red corner is.':A+' the ground along the red line.'}
        else if(!st.pose)m='Not enough corners in this photo. Try drawing it yourself.';
        else m=helpSeen?'':'Drag the dots to move the fence';
      }else{
        const ptsNow=st.lines[cur]?st.lines[cur].length:0;
        if(!ready())m=ptsNow?'Now '+a+' where the fence ends':A+' the ground where the fence starts';
        else if(corner)m=A+' the ground to add a corner';
        else if(st.lines[cur]&&st.lines[cur].length===0)m=A+' where the next section starts';
        else if(st.lines[cur]&&st.lines[cur].length===1)m='Now '+a+' where this section ends';
        else m=helpSeen?'':'Drag the dots to move the fence';
      }
    }
    hint.hidden=!m;
    if(m){const d=document.createElement('span');d.textContent=m;hint.appendChild(d)}
    if(preview&&!helpSeen&&!helpTimer)helpTimer=setTimeout(()=>{helpSeen=true;if(img)say()},6000);
    if(t){transient=t;clearTimeout(transientTimer);transientTimer=setTimeout(()=>{transient='';if(img)say()},3200)}
  }
  function dismissHelp(){if(ready()&&!ask){helpSeen=true;clearTimeout(helpTimer);helpTimer=0;say()}}

  const lastSeg=()=>{for(let li=st.lines.length-1;li>=0;li--)if(st.lines[li].length>1)return{line:li,seg:st.lines[li].length-2};return null};

  const names={
    1:['Galvanized chain link','Silver chain link'],
    2:['Galvanized chain link','Silver chain link'],
    3:['Black vinyl-coated chain link','Black chain link'],
    4:['Black chain link','Black chain link'],
    5:['Cedar privacy','Cedar'],
    6:['Cedar privacy','Cedar'],
    7:['White vinyl privacy','White vinyl'],
    8:['Black aluminum flat top','Aluminum flat top'],
    9:['Color vinyl privacy','Color vinyl'],
    10:['Black aluminum flat top','Aluminum flat top'],
    11:['Black aluminum puppy picket','Puppy picket'],
    12:['Black aluminum puppy picket','Puppy picket'],
    13:['Wood-grain vinyl privacy','Wood-grain vinyl']
  };
  const cardLabels={1:'4 ft Chain link',2:'5 ft Chain link',3:'4 ft Black chain',4:'5 ft Black chain',5:'4 ft Cedar',6:'6 ft Cedar',7:'6 ft White vinyl',8:'4 ft Aluminum',9:'6 ft Color vinyl',10:'5 ft Aluminum',11:'4 ft Puppy picket',12:'5 ft Puppy picket',13:'6 ft Wood-grain'};
  const colorName=q=>q.colorName||q.short;
  function fade(r){
    if(!r)return;
    const l=r.scrollLeft>2,rt=r.scrollLeft+r.clientWidth<r.scrollWidth-2;
    const mask='linear-gradient(to right,'+(l?'transparent,#000 32px':'#000,#000')+','+(rt?'#000 calc(100% - 34px),transparent':'#000,#000')+')';
    if(r===row('st')){r.style.maskImage='none';r.style.webkitMaskImage='none';return}
    r.style.maskImage=mask;r.style.webkitMaskImage=mask;
  }

  function bars(){
    const s=styleOf(st.style),b=(y,t,on,dis)=>'<button data-y="'+y+'" class="'+(on?'on':'')+'"'+(dis?' disabled':'')+'>'+t+'</button>';
    const ib=(y,icon,t,on,dis)=>'<button data-y="'+y+'" aria-label="'+t+'" class="'+(on?'on':'')+'"'+(dis?' disabled':'')+'>'+ic(icon)+'<span>'+t+'</span></button>';
    const nav=row('nav'),stR=row('st'),tlR=row('tl'),colR=row('colors'),refs=row('refs');
    const oldScroll=stR.scrollLeft,oldScrollTop=stR.scrollTop,oldColorScroll=colR.scrollLeft,oldColorGroup=colR.dataset.group;
    nav.innerHTML=stR.innerHTML=tlR.innerHTML=colR.innerHTML=refs.innerHTML='';
    tlR.classList.remove('plain');
    el.classList.toggle('hasPhoto',!!img);
    dock.querySelector('.f').hidden=true;
    floating.classList.toggle('show',tool==='hide');
    const save=el.querySelector('[data-y=save]');
    if(!img){nav.hidden=true;dock.classList.remove('show');el.classList.remove('sidepanel');veil.hidden=true;save.hidden=true;return}
    dock.classList.add('show');el.classList.toggle('sidepanel',isSidePanel()&&tool!=='hide');
    veil.hidden=true;

    if(tool==='hide'){
      nav.hidden=true;dock.classList.remove('show');el.classList.remove('sidepanel');floating.classList.add('show');return;
    }
    if(ref&&!ref.h){
      nav.hidden=true;
      refs.innerHTML='<p>Pick something in your photo</p>'+[['Door',6.67],['Person, 5 ft 6',5.5],['Person, 6 ft',6],['4 ft fence',4],['6 ft fence',6]].map(q=>'<button data-ref="'+q[1]+'">'+q[0]+'</button>').join('')+b('refx','Cancel');
      return;
    }
    if(ref){nav.hidden=true;tlR.classList.add('plain');tlR.innerHTML=b('refx','Cancel');return}
    if(ask){
      nav.hidden=true;tlR.classList.add('plain');
      refs.innerHTML=b('skip',ask.p?'I can\x27t see this corner':'I can\x27t see this line')+b('undo','Undo',0,!hist.length);
      tlR.innerHTML=b('free',act()+' 2 points instead')+b('ph','Change photo');return;
    }
    if(!ready()){
      nav.hidden=true;tlR.classList.add('plain');
      const first=!!(st.lines[cur]&&st.lines[cur].length);
      const guide=st.mode==='free'?'<div class="guide"><span class="'+(first?'complete':'active')+'"><b>'+(first?'✓':'1')+'</b>Start</span><i></i><span class="'+(first?'active':'')+'"><b>2</b>End</span></div>':'';
      refs.innerHTML=guide+(plan&&st.mode!=='plan'?'<button class="linkish" data-y="match">'+ic('map')+'Match my map drawing</button>':'');
      tlR.innerHTML=(st.mode==='plan'?b('free',act()+' 2 points instead')+b('ph','Change photo'):
        first?b('undo',ic('undo')+'Undo')+b('ph',ic('image')+'Change photo'):
        b('cam',ic('camera')+'Take photo')+b('ph',ic('image')+'Choose photo'));
      return;
    }

    nav.hidden=false;
    const nm=names[s.pkg]||[s.name,s.short];
    const sub=[s.hs.length===1?s.hs[0]+' ft tall':st.h+' ft tall'];
    if(s.kind==='vinyl')sub.push(colorName(s));
    if(s.brand)sub.push(s.brand);
    if(s.pkg===6)sub.push('Boxed steel posts');
    if(s.pkg===12)sub.push('Special order · 6 weeks');
    nav.innerHTML='<button class="arr" data-y="prev" aria-label="Previous fence style">'+ic('left')+'</button><div class="cur">'+nm[0]+'<small>'+sub.join(' · ')+'</small></div><button class="arr" data-y="next" aria-label="Next fence style">'+ic('right')+'</button>';

    const groups=[];
    CHOICES.forEach(q=>{if(!groups.some(g=>g.pkg===q.pkg))groups.push(q)});
    stR.innerHTML=groups.map(g=>{
      const selected=g.pkg===s.pkg,q=selected?s:g;
      return '<button data-s="'+q.id+'" class="sw'+(selected?' on':'')+'" aria-pressed="'+selected+'" aria-label="'+q.name+'"><span class="pic"><img alt="" src="'+thumb(q.id)+'"></span><span class="caption">'+cardLabels[q.pkg]+'</span></button>';
    }).join('');
    const colors=s.kind==='vinyl'?vinylColors(s.id):CHOICES.filter(q=>q.pkg===s.pkg);
    colR.dataset.group=s.kind==='vinyl'?(s.grain?'wood':'solid'):'';
    if(colors.length>1)colR.innerHTML=colors.map(q=>'<button data-s="'+q.id+'" class="'+(q.id===s.id?'on':'')+'" aria-pressed="'+(q.id===s.id)+'"><i style="background:'+colorSwatch(q)+'"></i>'+colorName(q)+'</button>').join('');

    const ls=lastSeg(),curG=ls&&st.fgates.find(q=>q.line===ls.line&&q.seg===ls.seg);
    tlR.innerHTML=(o.allowDownload?ib('dl','save','Save photo'):'')
      +(st.mode==='free'?ib('gate','gate',curG?'Edit gate':'Add gate',!!curG):'')
      +ib('undo','undo','Undo',0,!hist.length)
      +ib('more','more','More',more);
    dock.querySelector('.f').hidden=false;

    if(gatePick&&st.mode==='free'&&ls){
      veil.hidden=false;
      const seg=sections(camera()).find(q=>q.li===ls.line&&q.si===ls.seg);
      const length=seg?Math.hypot(seg.b[0]-seg.a[0],seg.b[1]-seg.a[1]):0;
      menu.setAttribute('aria-label','Add a gate');
      menu.innerHTML='<header><h3>'+(curG?'Edit gate':'Add a gate')+'</h3><button class="closeMenu" data-y="fgdone" aria-label="Close gate options">'+ic('x')+'</button></header><div class="gateopts">'+
        GATES.map(g=>{const fits=length>=g.w+1;return '<button data-fg="'+g.id+'" class="'+(curG&&curG.type===g.id?'on':'')+'"'+(fits?'':' disabled')+'><span>'+g.label+'</span><small>'+(fits?(g.leaves.length>1?'Two '+g.leaves[0]+' ft doors':'Single gate'):'Section is too short')+'</small></button>'}).join('')+'</div>'+
        (curG?'<button class="remove" data-y="fgx">Remove gate</button>':'');
    }else if(more){
      veil.hidden=false;
      const tools=(st.mode==='free'?ib('corner','plus','Add corner')+ib('nl','section','New section'):'')
        +ib('ph','image','New photo')
        +ib('hide','erase','Erase parts')
        +(st.mode==='free'?ib('ref','size','Match height'):'')
        +(s.kind==='board'?ib('rails','flip',st.rails?'Show front':'Show back'):'')
        +(st.mode==='free'&&plan?ib('match','map','Match my map'):'')
        +(st.mode==='plan'?ib('free','plus','Draw with 2 '+(isDesk()?'clicks':'taps'))+ib('again','undo','Start over'):'')
        +(st.mode==='free'?ib('feet','ruler',showFeet?'Hide lengths':'Show lengths',showFeet):'')
        +ib('cam','camera','Take new photo');
      menu.setAttribute('aria-label','More options');
      menu.innerHTML='<header><h3>More options</h3><button class="closeMenu" data-y="more" aria-label="Close more options">'+ic('x')+'</button></header><div class="tools">'+tools+'</div>'+
        (st.mode==='free'?'<div class="adjust-wrap"><div>Fine-tune fence size</div><div class="adjust"><span>Smaller</span><input type="range" aria-label="Fence size" min="-10" max="28" step="0.25" value="'+(st.pitch/R2)+'"><span>Larger</span></div></div>':'')+
        '<p class="note">All posts are no-dig. Illustration only; final color, height and placement may differ.</p>';
    }
    stR.scrollLeft=oldScroll;stR.scrollTop=oldScrollTop;
    colR.scrollLeft=oldColorGroup===colR.dataset.group?oldColorScroll:0;
    const activeColor=colR.querySelector('button.on');
    if(activeColor){
      const a=activeColor.getBoundingClientRect(),r=colR.getBoundingClientRect();
      if(a.left<r.left+8)colR.scrollLeft-=r.left+8-a.left;
      else if(a.right>r.right-30)colR.scrollLeft+=a.right-(r.right-30);
    }
    if(!stR.dataset.started&&stR.children.length){requestAnimationFrame(()=>{showActive();fade(stR);fade(colR)});stR.dataset.started='1'}else requestAnimationFrame(()=>{fade(stR);fade(colR)});
  }
  function enableStripScroll(r){
    r.addEventListener('scroll',()=>fade(r),{passive:true});
    r.addEventListener('wheel',e=>{
      if(el.classList.contains('sidepanel')&&r===row('st'))return;
      if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&r.scrollWidth>r.clientWidth+2){
        e.preventDefault();r.scrollLeft+=e.deltaY;fade(r);
      }
    },{passive:false});
    let down=false,sx=0,sy=0,sl=0,st0=0,moved=false;
    r.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;down=true;moved=false;sx=e.clientX;sy=e.clientY;sl=r.scrollLeft;st0=r.scrollTop});
    addEventListener('pointermove',e=>{
      if(!down)return;
      const dx=e.clientX-sx,dy=e.clientY-sy;
      if(!moved&&Math.hypot(dx,dy)>6)moved=true;
      if(!moved)return;
      if(el.classList.contains('sidepanel')&&r===row('st'))r.scrollTop=st0-dy;
      else r.scrollLeft=sl-dx;
    });
    addEventListener('pointerup',()=>{if(down&&moved){const block=ev=>{ev.stopPropagation();ev.preventDefault()};r.addEventListener('click',block,{capture:true,once:true});setTimeout(()=>r.removeEventListener('click',block,{capture:true}),60)}down=false;moved=false});
  }
  enableStripScroll(row('st'));
  enableStripScroll(row('colors'));

  const snap=()=>{hist.push(JSON.stringify([st.lines,st.fgates,st.marks,st.skip,st.pose,st.hide,st.pitch]));if(hist.length>60)hist.shift()};
  const step=()=>{ask=st.mode==='plan'?nextAsk():null;if(st.mode==='plan'&&!ask&&!st.pose)refit(true);bars();draw()};
  const showEmpty=(err)=>{
    cv=null;img=null;hint.hidden=true;
    const art=thumb('cedar6',true);
    const desk=isDesk();
    const btns=desk?'<button class="g" data-y="up">'+ic('image')+'Upload a photo</button><button data-y="cam">'+ic('camera')+'Use camera</button>':'<button class="g" data-y="cam">'+ic('camera')+'Take a photo</button><button data-y="up">'+ic('image')+'Upload a photo</button>';
    box.innerHTML='<div class="e"><div class="inner"><img class="art" alt="" src="'+art+'"><h3>'+(err?'That photo would not open':'See your new fence')+'</h3><p>'+(err?'Please try another photo. Your previous picture could not be opened.':'Add a photo of your yard, then '+actL()+' where your fence starts and ends.')+'</p><div class="btns">'+btns+'</div>'+(o.localOnly?'<p class="priv">'+ic('lock')+'Your photo stays on this device.</p>':'')+'</div></div>';
    bars();
  };

  async function setPhoto(b,keep){
    try{img=await loadBlob(b)}catch(e){showEmpty(true);return}
    photo=b;W=img.naturalWidth;H=img.naturalHeight;
    if(!keep){st.lines=[[]];st.fgates=[];st.marks=[];st.skip=[];st.hide=[];st.pose=null;st.pitch=null;st.mode='free';hist=[];more=false;gatePick=false}
    tool='';ref=null;cur=Math.max(0,st.lines.length-1);if(st.pitch==null)st.pitch=(W>H?-2:2)*R2;
    if(keep&&st.mode==='plan'){if(!plan){st.mode='free'}else{const cs=corners();const before=JSON.stringify(st.marks.map(m=>m.p||m.a));st.marks=st.marks.map(m=>{if(m.p){const c=cs.find(c=>c.id===m.id);return c?{...m,p:c.p}:null}const q=m.id.slice(1).split(':'),s=plan.runs[q[0]]&&plan.runs[q[0]].segs[q[1]];return s?{...m,a:s.a,b:s.b}:null}).filter(Boolean);if(before!==JSON.stringify(st.marks.map(m=>m.p||m.a)))refit(true)}}
    // Match the fence's brightness and color temperature to the photo.
    const t=document.createElement('canvas');t.width=t.height=32;const tx=t.getContext('2d',{willReadFrequently:true});tx.drawImage(img,0,0,W,H,0,0,32,32);
    const D=tx.getImageData(0,0,32,32).data;let l=0,n=0;const neutral=[0,0,0];let nn=0,weights=0;
    for(let i=0;i<D.length;i+=4){
      const R=D[i],G=D[i+1],B=D[i+2],v=.3*R+.59*G+.11*B;
      if(i/4>=32*10){l+=v;n++}
      const mx=Math.max(R,G,B),mn=Math.min(R,G,B);
      // Prefer near-neutral bright areas (walls, pavement, clouds) to estimate lighting.
      if(v>65&&v<245&&mx-mn<55){const w=1-(mx-mn)/55;neutral[0]+=R*w;neutral[1]+=G*w;neutral[2]+=B*w;weights+=w;nn++}
    }
    l=l/Math.max(1,n);
    gain=Math.max(.58,Math.min(1.08,Math.pow(Math.max(l,1)/118,.55)));
    tint=[1,1,1];
    if(weights>2){const avg=(neutral[0]+neutral[1]+neutral[2])/3;tint=neutral.map(v=>Math.max(.92,Math.min(1.08,1+(v/avg-1)*.65)))}

    const bg=document.createElement('canvas');bg.width=160;bg.height=Math.max(32,Math.round(160*H/W));bg.getContext('2d').drawImage(img,0,0,bg.width,bg.height);
    backdropSource=bg;
    box.innerHTML='<canvas class="bg" aria-hidden="true"></canvas><canvas class="p" width="'+W+'" height="'+H+'"></canvas>';
    cv=box.querySelector('canvas.p');
    zoomed=false;corner=false;helpSeen=false;clearTimeout(helpTimer);helpTimer=0;transient='';panX=0;
    if(!observer&&window.ResizeObserver){let last='';observer=new ResizeObserver(()=>{if(!cv)return;const size=box.clientWidth+'x'+box.clientHeight+'x'+dock.offsetHeight;if(size===last)return;last=size;const before=cv.style.width+cv.style.height;layout();if(before!==cv.style.width+cv.style.height)draw();fade(row('st'));fade(row('colors'))});observer.observe(box);observer.observe(dock)}
    step();
    const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,r]};
    const drop=(u,v)=>{
      if(ref){ref.p.push([u,v]);if(ref.p.length===2){const h=ref.h,[A,B]=ref.p[0][1]>ref.p[1][1]?ref.p:[ref.p[1],ref.p[0]];ref=null;const f=pi=>{const k={...camFree(),pitch:pi},g=toGround(k,[A[0]*W,A[1]*H]);if(!g)return 1e9;const q=toCam(k,g[0],h,g[1]);return toPix(k,q)[1]-B[1]*H};
          let best=null;for(let p=-25;p<45;p+=.1){const y=Math.abs(f(p*R2));if(!best||y<best[1])best=[p,y]}if(best[1]<H*.01){snap();st.pitch=best[0]*R2;bars();draw()}else{bars();draw();say('Try again with something standing on the same ground as the fence.')}return}bars();draw();return}
      if(st.mode==='plan'){if(!ask)return;snap();st.marks.push(ask.p?{id:ask.id,p:ask.p,uv:[u,v]}:{id:ask.id,a:ask.a,b:ask.b,uv:[u,v]});st.pose=null;step();return}
      const g=toGround(camFree(),[u*W,v*H]);if(!g||Math.hypot(...g)>400){say(act()+' lower, on the grass where the fence meets the ground.');return}
      snap();(st.lines[cur]=st.lines[cur]||[]).push([u,v]);corner=false;transient='';clearTimeout(transientTimer);bars();draw()};
    cv.onpointerdown=e=>{
      if(e.button&&e.button!==0)return;e.preventDefault();if(e.isPrimary===false)return;
      if(drag)return;
      const [u,v,r]=at(e);
      previewGesture=ready()&&!ask&&!ref;
      if(tool==='hide'){snap();const s={w:26/Math.max(r.width,r.height),p:[[u,v]]};st.hide.push(s);drag={s};cv.setPointerCapture(e.pointerId);draw();return}
      const set=st.mode==='plan'?st.marks.map(m=>({q:m.uv,m})):st.lines.flatMap((l,i)=>l.map((q,j)=>({q,i,j})));let hit=null;
      if(!ref)set.forEach(c=>{const d=Math.hypot((c.q[0]-u)*r.width,(c.q[1]-v)*r.height);if(d<24&&(!hit||d<hit.d))hit={...c,d}});
      if(hit&&!(ask&&hit.d>12)){snap();drag=hit;cv.setPointerCapture(e.pointerId);return}
      drag={drop:1,startPan:panX,u,v,r,x:e.clientX,y:e.clientY,moved:false};
      cv.setPointerCapture(e.pointerId);
      if(!previewGesture||st.mode==='plan'||(cur<st.lines.length&&st.lines[cur]&&st.lines[cur].length<2))loupe(e,u,v);
    };
    let raf=0;
    cv.onpointermove=e=>{
      if(!drag)return;const [u,v]=at(e),q=[Math.max(0,Math.min(1,u)),Math.max(0,Math.min(1,v))];
      if(drag.drop){
        drag.u=q[0];drag.v=q[1];
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>16)drag.moved=true;
        if(drag.moved&&((previewGesture&&!addingSection())||overflowX>1)){
            loupe();
            if(overflowX>1){panX=Math.max(-overflowX/2,Math.min(overflowX/2,drag.startPan+e.clientX-drag.x));layout()}
            return;
          }
        loupe(e,q[0],q[1]);return;
      }
      if(!drag.s)loupe(e,q[0],q[1]);
      if(drag.s)drag.s.p.push(q);
      else if(drag.m){drag.m.uv=q;if(st.pose)refit(false)}
      else if(toGround(camFree(),[q[0]*W,q[1]*H]))st.lines[drag.i][drag.j]=q;
      if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()});
    };
    cv.onpointerup=cv.onpointercancel=e=>{
      loupe();if(!drag)return;
      const m=drag.m,d=drag;drag=null;
      const preview=previewGesture;
      if(preview&&e.type==='pointerup'){helpSeen=true;clearTimeout(helpTimer);helpTimer=0}
      if(d.drop){
        if(e.type!=='pointerup')return;
        if(d.moved&&((preview&&!addingSection())||overflowX>1)){
          draw();
          return;
        }
        if(st.mode==='plan'){if(ask||ref)drop(d.u,d.v);else draw();return}
        if(preview&&!ref&&!addingSection()){
          // A stray tap should not extend a finished fence. Corners can be added from More if needed.
          draw();return;
        }
        drop(d.u,d.v);return;
      }
      if(m&&st.pose)refit(true);bars();draw();
    };
  };
  let previewGesture=false;
  function addingSection(){const l=st.lines[cur];return corner||!l||l.length<2}


  const handleFile=async f=>{if(!f)return;try{const a=await lens(f),b=await shrink(f);st.f35=a;await setPhoto(b,false)}catch(e){showEmpty(true)}};
  camF.onchange=()=>{const f=camF.files[0];camF.value='';handleFile(f)};
  upF.onchange=()=>{const f=upF.files[0];upF.value='';handleFile(f)};

  // Swipe left/right on the style bar to cycle fence styles
  let swX=0;
  row('nav').addEventListener('touchstart',e=>{if(e.touches.length===1)swX=e.touches[0].clientX},{passive:true});
  row('nav').addEventListener('touchend',e=>{if(!swX||!e.changedTouches.length)return;const dx=e.changedTouches[0].clientX-swX;swX=0;if(Math.abs(dx)>42)cycleStyle(dx<0?1:-1)},{passive:true});

  function cycleStyle(dir){
    const idx=CHOICES.findIndex(q=>q.id===st.style);
    const next=CHOICES[idx<0?(dir>0?0:CHOICES.length-1):(idx+dir+CHOICES.length)%CHOICES.length];
    st.style=next.id;if(!next.hs.includes(st.h))st.h=next.hs[0];
    bars();draw();
    showActive();
  }
  function showActive(){
    const r=row('st'),cards=[...r.children],active=r.querySelector('.sw.on'),i=cards.indexOf(active);
    if(el.classList.contains('sidepanel')){
      if(active)active.scrollIntoView({block:'nearest',behavior:'auto'});
      return;
    }
    if(i>=0&&r.clientWidth){
      const step=cards.length>1?cards[1].offsetLeft-cards[0].offsetLeft:r.clientWidth;
      const n=innerWidth>=700?6:3,max=Math.max(0,cards.length-n);
      if(step>0){
        let start=Math.max(0,Math.min(max,Math.round(r.scrollLeft/step)));
        if(i<start||i>=start+n)start=Math.max(0,Math.min(max,i-Math.floor((n-1)/2)));
        r.scrollLeft=start===0?0:start*step;
      }
    }
    fade(r);
  }

  el.addEventListener('input',e=>{if(e.target.type==='range'){st.pitch=e.target.value*R2;draw()}});
  el.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const y=b.dataset.y;
    if(ready()&&!ask){helpSeen=true;clearTimeout(helpTimer);helpTimer=0;if(!transient)say()}
    if(menu.contains(b)&&y&&y!=='more'){more=false;if(['corner','nl','hide','ref','rails','feet','match','again','free','ph','cam'].includes(y))veil.hidden=true}
    if(b.dataset.fg||y==='fgx')gatePick=false;
    if(b.dataset.s){const s=CHOICES.find(q=>q.id===b.dataset.s);if(!s)return;st.style=s.id;const hs=s.hs;if(!hs.includes(st.h))st.h=hs[0];bars();draw();showActive()}
    else if(b.dataset.h){st.h=+b.dataset.h;bars();draw()}
    else if(b.dataset.ref){ref={h:+b.dataset.ref,p:[]};bars();draw()}
    else if(b.dataset.fg){const ls=lastSeg();if(ls){snap();st.fgates=st.fgates.filter(q=>!(q.line===ls.line&&q.seg===ls.seg));st.fgates.push({line:ls.line,seg:ls.seg,type:b.dataset.fg});bars();draw()}}
    else if(y==='fgx'){const ls=lastSeg();if(ls){snap();st.fgates=st.fgates.filter(q=>!(q.line===ls.line&&q.seg===ls.seg));bars();draw()}}
    else if(y==='fgdone'||y==='gate'){gatePick=y==='gate'?!gatePick:false;bars()}
    else if(y==='prev')cycleStyle(-1);
    else if(y==='next')cycleStyle(1);
    else if(y==='more'){more=!more;if(!more)tool='';bars();draw()}
    else if(y==='x')close();
    else if(y==='cam')camF.click();
    else if(y==='up'||y==='ph')upF.click();
    else if(y==='skip'){snap();st.skip.push(ask.id);step()}
    else if(y==='free'){snap();if(st.pose)st.pitch=st.pose.pitch;st.mode='free';ask=null;st.lines=[[]];st.fgates=[];cur=0;hist=[];more=false;bars();draw()}
    else if(y==='match'||y==='again'){st.mode='plan';st.marks=[];st.skip=[];st.pose=null;st.hide=[];hist=[];tool='';more=false;step()}
    else if(y==='rails'){st.rails=!st.rails;bars();draw()}
    else if(y==='hide'){tool=tool==='hide'?'':'hide';bars();draw()}
    else if(y==='ref'){ref={h:0,p:[]};tool='';bars();draw();say('Pick something in the photo that stands on the ground.')}
    else if(y==='refx'){ref=null;bars();draw()}
    else if(y==='undo'&&hist.length){corner=false;[st.lines,st.fgates,st.marks,st.skip,st.pose,st.hide,st.pitch]=JSON.parse(hist.pop());cur=Math.max(0,st.lines.length-1);step()}
    else if(y==='zoom'){
      zoomed=!zoomed;panX=0;
      if(!zoomed){
        const pts=st.mode==='plan'?st.marks.map(m=>m.uv):st.lines.flat();
        layout();
        if(pts.length){const center=(Math.min(...pts.map(p=>p[0]))+Math.max(...pts.map(p=>p[0])))/2;panX=-(center-.5)*parseFloat(cv.style.width)}
      }
      draw();
      if(!zoomed&&overflowX>10)say('Drag sideways to pan');
    }
    else if(y==='corner'){cur=Math.max(0,st.lines.length-1);corner=true;bars();draw()}
    else if(y==='nl'){if(st.lines[cur]&&st.lines[cur].length){snap();st.lines.push([]);cur=st.lines.length-1;gatePick=false;bars();draw();say(act()+' the ground where the next section starts.')}}
    else if(y==='dl'){
      b.disabled=true;
      try{
        const pic=await makeExportBlob(),name='fence-panda-'+st.style+'-'+st.h+'ft.jpg';
        const u=URL.createObjectURL(pic),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(u),4000);
        say('Photo saved to your device.');
      }catch(err){say('Could not save photo. Try again.')}
      b.disabled=false;
    }
    else if(y==='save'){
      b.disabled=true;st.lines=st.lines.filter(l=>l.length>1);
      try{const pic=await makeExportBlob();await o.onSave(st,photo,pic);close()}
      catch(err){b.disabled=false;say('Could not save. Try again.')}
    }
  });

  const lp=document.createElement('canvas');lp.width=lp.height=260;lp.style.cssText='position:absolute;width:130px;height:130px;border-radius:50%;border:3px solid #fff;box-shadow:0 4px 18px #000a;pointer-events:none;display:none;z-index:5';
  function loupe(e,u,v){if(!e){lp.style.display='none';return}if(!lp.parentNode)box.appendChild(lp);const b=box.getBoundingClientRect(),c=cv.getBoundingClientRect(),x=lp.getContext('2d'),k=W/c.width*130/3.2;x.fillStyle='#111';x.fillRect(0,0,260,260);x.drawImage(img,u*W-k/2,v*H-k/2,k,k,0,0,260,260);x.strokeStyle='#e03131';x.lineWidth=3;x.beginPath();x.moveTo(130,84);x.lineTo(130,122);x.moveTo(130,138);x.lineTo(130,176);x.moveTo(84,130);x.lineTo(122,130);x.moveTo(138,130);x.lineTo(176,130);x.stroke();
    let X=e.clientX-b.left-65,Y=e.clientY-b.top-165;if(Y<4){Y=Math.max(4,Y);X=e.clientX-b.left+(e.clientX-b.left>b.width/2?-175:45)}lp.style.left=Math.max(4,Math.min(b.width-134,X))+'px';lp.style.top=Y+'px';lp.style.display='block'}

  if(photo)setPhoto(photo,true);else showEmpty(false);
}

// ---- instant 3D: the drawn fence standing on the satellite photo of the yard.
// sat=[{d:ImageData,ox,oy,s},...] sharpest first: pixel of the plan's zero point and pixels per foot
// fine grass texture, only used where the photo is stretched bigger than its own pixels
const GR=(()=>{const n=256,a=new Float32Array(n*n),R=(i=>()=>{i=(i*1664525+1013904223)>>>0;return i/4294967296})(7);for(let i=0;i<a.length;i++)a[i]=R()-.5;const b=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)b[y*n+x]=a[y*n+x]*1.1+(a[((y+1)&255)*n+x]+a[y*n+((x+1)&255)]+a[((y+1)&255)*n+((x+1)&255)])*.35;return b})(),gr=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=(j&255)*256,b=((j+1)&255)*256,p=i&255,q=(i+1)&255;return(GR[a+p]*(1-u)+GR[a+q]*u)*(1-v)+(GR[b+p]*(1-u)+GR[b+q]*u)*v};
function scene(x,W,H,o){
  const pts=o.plan.runs.flatMap(r=>r.pts),X=pts.map(p=>p[0]),Y=pts.map(p=>p[1]),mn=(a)=>Math.min(...a),mx=(a)=>Math.max(...a),cx=(mn(X)+mx(X))/2,cy=(mn(Y)+mx(Y))/2,ext=Math.max(24,Math.hypot(mx(X)-mn(X),mx(Y)-mn(Y))/2);
  let D=ext*2.15*(o.zoom||1),C=D*.62+7,k={x:cx-Math.sin(o.yaw)*D,y:cy-Math.cos(o.yaw)*D,yaw:o.yaw,pitch:Math.atan((C-2)/D),roll:0,C,f:Math.min(W,H*1.45)*.98,W,H};
  // Fit the homeowner's initial 3D view to the canvas with margin, preserving manual zoom.
  if(o.fit){
    const D1=ext*2.15,C1=D1*.62+7,k1={...k,x:cx-Math.sin(o.yaw)*D1,y:cy-Math.cos(o.yaw)*D1,pitch:Math.atan((C1-2)/D1),C:C1};
    let scale=2.1;
    for(const p of pts){const q=place(k1,p);for(const h of [0,o.h||6]){
      const c=toCam(k1,q[0],h,q[1]);if(c[2]<=.5){scale=1;continue}
      const u=toPix(k1,c),dx=Math.abs(u[0]-W/2),dy=u[1]-H/2;
      if(dx>0)scale=Math.min(scale,(W*.43)/dx);
      if(dy<0)scale=Math.min(scale,(H*.35)/-dy);
      if(dy>0)scale=Math.min(scale,(H*.41)/dy);
    }}
    k.f*=Math.max(.52,scale);
  }
  // Phones: the same aerial elevation as desktop, fitted more tightly around the whole fence.
  if(o.phone&&o.fit){
    const dd=ext*3.3,desktopD=ext*2.15,desktopPitch=Math.atan((desktopD*.62+7-2)/desktopD),cc=dd*Math.tan(desktopPitch)+2,z=o.zoom||1;
    const base={x:cx-Math.sin(o.yaw)*dd,y:cy-Math.cos(o.yaw)*dd,yaw:o.yaw,pitch:desktopPitch,roll:0,C:cc,f:W,W,H};
    const proj=[];
    for(const p of pts){const q=place(base,p);for(const h of [0,(o.h||6)+.12]){
      const c=toCam(base,q[0],h,q[1]);
      if(c[2]>.5)proj.push(toPix(base,c));
    }}
    let sx=0,sy=0;
    if(proj.length){
      const x0=mn(proj.map(p=>p[0])),x1=mx(proj.map(p=>p[0])),y0=mn(proj.map(p=>p[1])),y1=mx(proj.map(p=>p[1]));
      const cs=o.cssScale||1,hasGates=o.plan.runs.some(r=>r.segs.some(g=>g.gates&&g.gates.length));
      const topRoom=hasGates?Math.min(H*.22,46*cs):H*.08;
      const available=Math.max(H*.4,H-topRoom-H*.06);
      const sc=Math.min((W*.80)/Math.max(1,x1-x0),available/Math.max(1,y1-y0))/z;
      // Center the fence, keeping enough room above it for the gate label.
      let center=H*.56;
      if(z<=1.01)center=Math.max(center,Math.min(H*.62,topRoom+(y1-y0)*sc/2));
      base.f=W*sc;
      sx=-((x0+x1)/2-W/2)*sc;
      sy=center-H/2-((y0+y1)/2-H/2)*sc;
      if(z>1){
        // Keep the horizon and distant haze out of view when the user zooms out.
        const haze=toPix(base,toCam(base,0,0,dd*2.3))[1]+sy;
        if(haze>0){
          const fenceTop=H/2+(y0-H/2)*sc+sy;
          sy-=Math.min(haze,Math.max(0,fenceTop-topRoom));
        }
      }
    }
    Object.assign(k,base,{sx,sy});
    D=dd;C=cc;
  }
  const im=x.createImageData(W,H),d=im.data,LV=(o.sat?[].concat(o.sat):[]).map(l=>({p:l.d.data,w:l.d.width,h:l.d.height,ox:l.ox,oy:l.oy,s:l.s})),S=LV.length>0,sd=S&&LV[LV.length-1].p,sp=Math.sin(k.pitch),cp=Math.cos(k.pitch),sy=Math.sin(k.yaw),cyw=Math.cos(k.yaw),far=D*3.2;
  let AR=112,AG=128,AB=84;if(S){let a=0,b=0,c=0,m=0;for(let i=0;i<sd.length;i+=4*997){a+=sd[i];b+=sd[i+1];c+=sd[i+2];m++}AR=a/m;AG=b/m;AB=c/m}
  let q=0;for(let v=0;v<H;v++){const r1=-(v+.5-H/2-(k.sy||0))/k.f,dy=r1*cp-sp,dz=r1*sp+cp,t=dy<-.002?-C/dy:0,Z=dz*t,sky=!t||Z>far*4,hz=t?Math.max(0,Math.min(1,(Z-D*1.7)/far)):1,sk=Math.max(0,Math.min(1,v/(H*.35)));
    // per row: skip photos much finer than the screen here, and add grass where the photo is coarser than the screen
    const fpp=t/k.f,fine=k.f/9;let L0=0;while(L0<LV.length-1&&LV[L0].s*fpp>1.7&&LV[L0+1].s*fpp>.8)L0++;const g=S&&!sky?Math.max(0,Math.min(1,(1/(LV[0].s*fpp)-1.2)/3.5))*.3:0;
    for(let u=0;u<W;u++,q+=4){let a=150+sk*62,b=188+sk*36,c=222+sk*16;if(!sky){const GX=(u+.5-W/2-(k.sx||0))*fpp,e=k.x+GX*cyw+Z*sy,n=k.y-GX*sy+Z*cyw;let A=AR,B=AG,E=AB;
      for(let l=L0;l<LV.length;l++){const T=LV[l],fx=T.ox+e*T.s-.5,fy=T.oy-n*T.s-.5,ix=Math.floor(fx),iy=Math.floor(fy);if(ix<0||iy<0||ix>=T.w-1||iy>=T.h-1)continue;const p=T.p,wx=fx-ix,wy=fy-iy,i=(iy*T.w+ix)*4,j=i+T.w*4,w0=(1-wx)*(1-wy),w1=wx*(1-wy),w2=(1-wx)*wy,w3=wx*wy;A=p[i]*w0+p[i+4]*w1+p[j]*w2+p[j+4]*w3;B=p[i+1]*w0+p[i+5]*w1+p[j+1]*w2+p[j+5]*w3;E=p[i+2]*w0+p[i+6]*w1+p[j+2]*w2+p[j+6]*w3;break}
      if(g>.01){const lm=A*.3+B*.59+E*.11,vg=(lm<150?1:lm>195?0:(195-lm)/45)*(lm>112&&E>B-9?.25:1);if(vg>0){const m=1+g*vg*((t<fine?gr(e*11,n*11)*(1-t/fine)*1.1:0)+gr(e*4.3+37,n*4.3+91)*.8+gr(e*1.37+11,n*1.37+53)*.45);A*=m;B*=m;E*=m}}
      a=A+(206-A)*hz;b=B+(220-B)*hz;c=E+(230-E)*hz}d[q]=a;d[q+1]=b;d[q+2]=c;d[q+3]=255}}
  x.putImageData(im,0,0);
  const secs=o.plan.runs.flatMap(r=>r.segs.map(g=>({a:place(k,g.a),b:place(k,g.b),gates:g.gates})));
  render(x,W,H,{cam:k,secs,style:o.style,h:o.h,phone:!!o.phone});
  // Label gates clearly in the 3D view
  const fh=o.h||6,fs=o.phone?Math.round(15*(o.cssScale||1)):Math.max(13,Math.round(Math.min(W,H)*.032));
  secs.forEach(sc=>(sc.gates||[]).forEach(gt=>{
    const dx=sc.b[0]-sc.a[0],dz=sc.b[1]-sc.a[1],L=Math.hypot(dx,dz);if(L<.5)return;
    const t=Math.max(0,Math.min(1,gt.c/L)),gx=sc.a[0]+dx*t,gz=sc.a[1]+dz*t;
    const topC=toCam(k,gx,fh+.5,gz),botC=toCam(k,gx,0,gz);if(topC[2]<.5)return;
    const tp=toPix(k,topC),bp=botC[2]>.5?toPix(k,botC):tp;
    // Subtle ground highlight under gate
    const hw=gt.w/2/L,ga=toCam(k,sc.a[0]+dx*Math.max(0,t-hw),.08,sc.a[1]+dz*Math.max(0,t-hw)),gb=toCam(k,sc.a[0]+dx*Math.min(1,t+hw),.08,sc.a[1]+dz*Math.min(1,t+hw));
    if(ga[2]>.5&&gb[2]>.5){
      const pa=toPix(k,ga),pb=toPix(k,gb);
      x.save();x.strokeStyle='#ff922b';x.lineWidth=Math.max(4,fs*.35);x.lineCap='round';x.beginPath();x.moveTo(pa[0],pa[1]);x.lineTo(pb[0],pb[1]);x.stroke();x.restore();
    }
    const label='Gate · '+gt.w+' ft';
    x.save();x.font='700 '+fs+'px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif';
    const tw=x.measureText(label).width,pw=tw+fs*1.2,ph=fs*1.7,px=Math.max(pw/2+8,Math.min(W-pw/2-8,tp[0])),py=o.phone?Math.max(ph/2+8*o.cssScale,Math.min(H-ph/2-8*o.cssScale,tp[1]-fs*1.35)):Math.max(ph+8,tp[1]-fs*1.35),rr=ph/2;
    x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=Math.max(2,fs*.16);x.beginPath();x.moveTo(px,py+ph/2);x.lineTo(tp[0],tp[1]+2);x.stroke();
    x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=fs*.5;x.shadowOffsetY=fs*.12;
    x.fillStyle='#ff922b';x.beginPath();x.roundRect?x.roundRect(px-pw/2,py-ph/2,pw,ph,rr):(x.rect(px-pw/2,py-ph/2,pw,ph));x.fill();
    x.shadowColor='transparent';x.strokeStyle='#fff';x.lineWidth=Math.max(1.5,fs*.13);x.stroke();
    x.fillStyle='#111';x.textAlign='center';x.textBaseline='middle';x.fillText(label,px,py+1);
    x.restore();
  }));
}
// small product pictures for the fence picker
const sample=(x,W,H,style,h)=>render(x,W,H,{cam:{f:W*.9,pitch:.02,roll:0,C:EYE,W,H},secs:[{a:[-22,16],b:[26,13]}],style,h});
window.YardView={vinylColors,colorSwatch,scene,styleOf,findStyle,open,shrink,thumb,STYLES:CHOICES,ALL_STYLES:STYLES,GATES,render,sample,solve,planFrom,place,toCam,toPix,toGround,lens,focal};
})();
