// Distances à respecter vis-à-vis des limites : zone d'implantation en pointillés et cotes sur le plan de masse
const RCV='#c2620a',RCS=1.45; // couleur du recul sur voie ; hauteur des cotes en mètres sur l'écran
// recul demandé par les bâtiments du plan (il peut dépendre de leur hauteur), sinon par le bâtiment type
function reculsP(els){const r=R(),B=(els||[]).filter(e=>e.t==='ind'||e.t==='col'),q=t=>{const l=B.filter(e=>e.t===t);return l.length?Math.max(...l.map(e=>recLim(r,hFac(e,HP)))):null},c=q('col'),i=q('ind');let rl;
 if(c==null&&i==null){const b=bati(P.vue==='ind'?'ind':'col',r,HP);rl=recLim(r,b.n*val(HP.he,2.72)+(P.vue!=='ind'&&HP.toc==='attique'?RELEVE:0))}else rl=Math.max(c??0,i??0);
 return{rl,rv:val(r.rv,0),el:enLimite(r),qui:c!=null&&i!=null&&Math.abs(c-i)>.05?(c>i?' (immeubles)':' (maisons)'):''}}
const envM=new Map;function envLoops(els){const q=reculsP(els),k=[S.parcels.map(p=>p.id).join(),q.rl,q.rv,P.flip.join()].join('|');if(!envM.has(k)){if(envM.size>12)envM.clear();envM.set(k,q.rl||q.rv?envelope(S.parcels,S.bd,q.rv*T.k,q.rl*T.k).loops.map(l=>l.map(T.L)):[])}return envM.get(k)}
const mCote=v=>v.toFixed(2).replace('.',',')+' m';
// tronçons en pointillés, séparés selon la limite qui les commande, et une cote par côté du terrain ; z : hauteur du texte en mètres
function reculsPlan(els,z=RCS,u=1.25){const q=reculsP(els),lim=[],voi=[],cot=[];
 for(const l0 of envLoops(els)){const l=[...l0,l0[0]];let c=null,k=null;for(let i=1;i<l.length;i++){const m=[(l[i-1][0]+l[i][0])/2,(l[i-1][1]+l[i][1])/2],v=dEdge(T,m,true)-q.rv<dEdge(T,m,false)-q.rl;if(v!==k){c=[l[i-1]];(v?voi:lim).push(c);k=v}c.push(l[i])}}
 const G=new Map;for(const e of T.E){const k=e.side+'|'+e.v;G.has(k)?G.get(k).push(e):G.set(k,[e])}
 const B=els.filter(e=>e.t==='ind'||e.t==='col'),K=els.filter(e=>e.t==='pk'),O=S.topo?topoPlan(els,u):null,N=O?[...O.pts.flatMap(p=>[p.p,p.c]),...O.et.map(e=>e.c)]:[];
 for(const E of G.values()){const v=E[0].v,r=v?q.rv:q.rl,t=mCote(r),w=t.length*z*.5+.6;if(!(r>.3))continue;const LT=E.reduce((s,e)=>s+Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),0);if(LT<8)continue;
  let best=null,u0=0;for(const e of E){const L=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),d=[(e.b[0]-e.a[0])/L,(e.b[1]-e.a[1])/L];let n=[-d[1],d[0]];if(n[0]*e.out[0]+n[1]*e.out[1]>0)n=[-n[0],-n[1]];
   for(let u=.5;u<L;u+=.75){const p=[e.a[0]+d[0]*u,e.a[1]+d[1]*u],f=[p[0]+n[0]*r,p[1]+n[1]*r];if(!inP(f,T.P)||dEdge(T,f,v)<r-.06||dEdge(T,f,!v)<(v?q.rl:q.rv)-.06)continue;
    for(const g of[1,-1]){const m=[p[0]+n[0]*r/2+d[0]*g*(w/2+.5),p[1]+n[1]*r/2+d[1]*g*(w/2+.5)],X=[f,p,m,...[-.5,-.25,.25,.5].map(a=>[m[0]+d[0]*a*w,m[1]+d[1]*a*w])];
     let c=Math.abs(u0+u-LT/2)/LT*3;for(const x of X){if(!inP(x,T.P)&&x!==p)c+=3;for(const b of B)if(dEl(b,x)<.9)c+=6;for(const b of K)if(dEl(b,x)<.3)c+=.8}for(const p of N)if(Math.hypot(p[0]-m[0],p[1]-m[1])<w/2+z*1.6)c+=2;for(const o of cot)if(Math.hypot(o.m[0]-m[0],o.m[1]-m[1])<(o.w+w)/2+.5)c+=12;if(!best||c<best.c)best={c,p,f,d,m,w,t,v,r}}}u0+=L}
  if(best){let a=Math.atan2(best.d[1],best.d[0]);if(a>Math.PI/2+.01)a-=Math.PI;if(a<=-Math.PI/2+.01)a+=Math.PI;cot.push({...best,a})}}
 return{lim,voi,cot,q,z}}
// cadre blanc derrière le texte et petits traits obliques aux deux bouts de la cote
const fondC=(c,z)=>{const e={x:c.m[0],y:c.m[1],a:c.a};return[[-c.w/2,-z*.68],[c.w/2,-z*.68],[c.w/2,z*.68],[-c.w/2,z*.68]].map(p=>glo(e,p[0],p[1]))},ticC=(c,z)=>{const g=Math.atan2(c.f[1]-c.p[1],c.f[0]-c.p[0])+Math.PI/4,k=z*.4;return[c.p,c.f].map(p=>[[p[0]-k*Math.cos(g),p[1]-k*Math.sin(g)],[p[0]+k*Math.cos(g),p[1]+k*Math.sin(g)]])};
function svgReculs(els,mini){const D=reculsPlan(els),l=(X,c,w,x='')=>X.map(p=>`<polyline points="${pj(p)}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`).join(''),da='stroke-dasharray="1.3 .7"';
 return`<g pointer-events="none">${l(D.lim,PAY.env,.2,da)}${l(D.voi,RCV,.2,da)}${mini?'':D.cot.map(c=>{const k=c.v?RCV:PAY.env;return l([[c.p,c.f],...ticC(c,D.z)],k,.14)+`<polygon points="${pj(fondC(c,D.z))}" fill="#fff" fill-opacity=".85"/><text x="${c.m[0]}" y="${-c.m[1]}" transform="rotate(${-c.a*180/Math.PI} ${c.m[0]} ${-c.m[1]})" text-anchor="middle" dominant-baseline="central" font-size="${D.z}" fill="${k}">${c.t}</text>`}).join('')}</g>`}
function pdfReculs(d,F,els,lab){const Z=6.6,D=reculsPlan(els,Z*.3528*F.scale/1000,2.15*F.scale/1000),g=l=>pline(d,F,l.map(T.G));d.setLineJoin(1);d.setLineWidth(.22);d.setLineDashPattern([1.8,1],0);d.setDrawColor(...rgb(PAY.env));D.lim.forEach(g);d.setDrawColor(...rgb(RCV));D.voi.forEach(g);d.setLineDashPattern([],0);d.setLineJoin(0);if(!lab)return;
 for(const c of D.cot){const k=rgb(c.v?RCV:PAY.env);d.setDrawColor(...k);d.setLineWidth(.16);g([c.p,c.f]);ticC(c,D.z).forEach(g);d.setFillColor(255,255,255);path(d,F,[[fondC(c,D.z).map(T.G)]],'F');
  const[x,y]=F.to(T.G(c.m)),r=c.a;d.setFont(d.police,'normal');d.setFontSize(Z);const w=d.getTextWidth(T1(c.t)),h=Z*.13;tx(d,c.t,x-Math.cos(r)*w/2+Math.sin(r)*h,y+Math.sin(r)*w/2+Math.cos(r)*h,{z:Z,c:k,ang:r*180/Math.PI})}}
// légende, en bas à gauche du plan
function legReculs(d,f,els){const q=reculsP(els),L=[];if(q.rl>0)L.push([PAY.env,`Limites séparatives : ${q.el?'en limite ou à ':''}${mCote(q.rl)}${q.qui}${q.el?'':' au moins'}`]);else L.push([null,'Limites séparatives : implantation en limite possible']);if(q.rv>0)L.push([RCV,`Voie : ${mCote(q.rv)} au moins`]);
 d.setFont(d.police,'normal');d.setFontSize(7);const w=Math.max(...L.map(l=>d.getTextWidth(T1(l[1]))))+17,h=L.length*4.6+2,x=f.x+2,y=f.y+f.h-h-2;d.setFillColor(255,255,255);d.rect(x,y,w,h,'F');
 L.forEach(([c,s],i)=>{const v=y+4+i*4.6;if(c){d.setDrawColor(...rgb(c));d.setLineWidth(.3);d.setLineDashPattern([1.8,1],0);d.line(x+2,v-.9,x+12,v-.9);d.setLineDashPattern([],0)}tx(d,s,x+14,v,{z:7,c:NOIR})})}
function dxfReculs(E,els,tr){const D=reculsPlan(els),g=p=>tr(T.G(p)),pl=l=>E.push({t:'pl',l:'RECULS_COTES',c:0,p:l.map(g)});for(const c of D.cot){pl([c.p,c.f]);ticC(c,D.z).forEach(pl);E.push({t:'tx',l:'RECULS_COTES',p:g(c.m),s:c.t,h:.8})}}
