// Rendu du plan de masse : toitures à deux pans, engazonnement, arbres de haute tige et massifs
// Tout est décrit en mètres dans le repère du terrain, pour que l'écran, le PDF et le DXF dessinent la même chose.
const PAY={herbe:'#d3e4c4',brin:'#7fa468',arbre:'#6f9f5b',arbreT:'#3f6b35',massif:'#a9b86a',massifT:'#66753a'};
const TOIT={col:['#d47a56','#b2532f'],ind:['#e6b655','#c78f2c']}; // pan éclairé, pan à l'ombre
const alea=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
// ---- toitures : le faîtage suit la longueur ; les maisons accolées ont un faîtage continu, pignons mitoyens
// un immeuble en L a deux toits de même pente, réunis par un arêtier et une noue
const axeV=e=>e.t==='col'&&!enL(e)&&e.d>e.w+.05;
const porteeT=e=>axeV(e)?e.w:e.d;
function toit(e){const h=e.w/2,v=e.d/2,G=l=>l.map(q=>glo(e,...q));let pans,lig;
 if(enL(e)){const s=e.s||1,O=[s*h,v],I=[s*(h-e.d),-v],C=[s*(h-v),0],M=[-s*h,0],y=v-e.b,N=[s*(h-v),y];pans=[[[-s*h,v],O,C,M],[M,C,I,[-s*h,-v]],[O,[s*h,y],N,C],[C,N,[s*(h-e.d),y],I]];lig=[[M,C],[C,N],[O,C],[I,C]]}
 else if(axeV(e)){pans=[[[0,-v],[h,-v],[h,v],[0,v]],[[-h,-v],[0,-v],[0,v],[-h,v]]];lig=[[[0,-v],[0,v]]]}
 else{pans=[[[-h,0],[h,0],[h,v],[-h,v]],[[-h,-v],[h,-v],[h,0],[-h,0]]];lig=[[[-h,0],[h,0]]]}
 // lumière venant du nord-ouest : un pan tourné vers elle est clair
 const nor=enL(e)?[[0,1],[0,-1],[e.s||1,0],[-(e.s||1),0]]:axeV(e)?[[1,0],[-1,0]]:[[0,1],[0,-1]],[c,s]=axes(e.a);
 return{pans:pans.map((p,i)=>{const[a,b]=nor[i],x=a*c-b*s,y=a*s+b*c;return{p:G(p),clair:-x*.72+y*.69>0}}),lig:lig.map(G)}}
// pente la plus forte que permet la hauteur au faîtage, en degrés
const penteT=(e,ht)=>ht==null?null:Math.atan(Math.max(0,ht-hBat(e,HP))/(porteeT(e)/2))*180/Math.PI;
// ---- symboles
const houppier=(x,y,r,k)=>Array.from({length:32},(_,i)=>{const a=i*Math.PI/16,q=r*(.9+.1*Math.abs(Math.sin(a*4+k)));return[x+q*Math.cos(a),y+q*Math.sin(a)]});
const buisson=(x,y,a,l,w,k)=>Array.from({length:40},(_,i)=>{const t=i*Math.PI/20,q=.84+.16*Math.abs(Math.sin(t*4+k)),u=l/2*q*Math.cos(t),v=w/2*q*Math.sin(t),[c,s]=[Math.cos(a),Math.sin(a)];return[x+u*c-v*s,y+u*s+v*c]});
const touffe=(x,y)=>[[[x-.28,y+.42],[x,y],[x+.03,y+.58]],[[x,y],[x+.32,y+.4]]];
// ---- plantation : calculée d'après le plan, donc remise à jour à chaque modification
const memP=new Map;
function paysage(els){const cle=JSON.stringify([els,T.c,T.A,HP.pay,HP.da,HP.keep]);if(memP.has(cle))return memP.get(cle);
 const b=bbox(T.P),E=[...els,...keepOld(T,HP)],bat=E.filter(e=>e.t==='col'||e.t==='ind'||e.t==='old'),dur=E.filter(e=>e.t==='pk'||e.t==='vo'||e.t==='rt'),lots=E.filter(e=>e.t==='ind'),out={brins:[],arbres:[],massifs:[]};
 const mind=(l,p,f)=>{let d=1/0;for(const e of l){d=Math.min(d,f(e,p));if(d<=0)break}return d},bord=p=>Math.min(dEdge(T,p,true),dEdge(T,p,false)),dBat=p=>mind(bat,p,(e,q)=>dEl(e,q)),dDur=p=>mind(dur,p,(e,q)=>dEl(e,q)),dLot=p=>mind(lots,p,(e,q)=>dEl(e,q,true));
 if(HP.pay!==false){
  // arbres : tronc à 2 m au moins des limites, houppier dans le terrain et hors des façades et des jardins privés
  const pas=Math.max(1.3,Math.sqrt(T.Ag/3500)),C=[];let k=0;for(let y=b[1];y<b[3];y+=pas)for(let x=b[0];x<b[2];x+=pas){k++;const p=[x+(alea(k)-.5)*pas*.7,y+(alea(k+.37)-.5)*pas*.7];if(!inP(p,T.P))continue;const l=bord(p);if(l>.9)C.push({p,l,h:alea(k*1.7),k})}
  const ec=Math.max(4,val(HP.da,9));
  // d'abord en périphérie et le long du stationnement, puis au cœur des espaces libres
  for(const c of C){c.u=dDur(c.p);c.rg=(c.l<4.6?0:c.u<3.4?1:2)+c.h*.9}C.sort((a,z)=>a.rg-z.rg);
  for(const c of C){const r=2.5+alea(c.k+5.3)*.9;if(c.l<Math.max(2,r)||c.u<1.3||out.arbres.some(a=>Math.hypot(a.x-c.p[0],a.y-c.p[1])<ec)||dLot(c.p)<r-.6||dBat(c.p)<r+.8)continue;out.arbres.push({x:c.p[0],y:c.p[1],r,k:c.k%7})}
  // massifs : bandes arrondies parallèles aux bâtiments, entre les arbres
  const a0=(els.find(e=>e.t==='col'||e.t==='ind')||els.find(e=>e.a!=null)||{a:0}).a;for(const c of [...C].sort((a,z)=>(a.u<2.4?0:1)+a.h-(z.u<2.4?0:1)-z.h)){if(out.massifs.some(m=>Math.hypot(m.x-c.p[0],m.y-c.p[1])<ec*.85)||out.arbres.some(a=>Math.hypot(a.x-c.p[0],a.y-c.p[1])<a.r+1))continue;
   const l=3+alea(c.k+2.1)*2,w=1.5+alea(c.k+8.9)*.6;for(const a of[a0,a0+Math.PI/2]){const P=buisson(...c.p,a,l,w,c.k%5);if(P.every((q,i)=>i%4||inP(q,T.P)&&bord(q)>.5&&dBat(q)>.8&&dDur(q)>.35&&dLot(q)>.3&&out.arbres.every(t=>Math.hypot(t.x-q[0],t.y-q[1])>t.r+.2))){out.massifs.push({x:c.p[0],y:c.p[1],P});break}}}}
 // engazonnement : touffes en quinconce sur tous les espaces verts, jardins compris
 const g=Math.max(1.9,Math.sqrt(T.Ag/2600));let j=0;for(let y=b[1]+.4;y<b[3];y+=g*.8,j++)for(let x=b[0]+(j%2)*g/2;x<b[2];x+=g){const n=j*911+Math.round((x-b[0])*10),p=[x+(alea(n)-.5)*.5,y+(alea(n+.5)-.5)*.4],q=[p[0],p[1]+.3];
  if(!inP(q,T.P)||bord(q)<.5||dDur(q)<.45||dBat(q)<.5||lots.some(e=>e.f>0&&dRect(e,q,e.d/2,e.d/2+e.f)<.35)||out.arbres.some(t=>Math.hypot(t.x-q[0],t.y-q[1])<t.r+.2)||out.massifs.some(m=>Math.hypot(m.x-q[0],m.y-q[1])<3&&(inPoly(q,m.P)||m.P.some(z=>Math.hypot(z[0]-q[0],z[1]-q[1])<.4))))continue;out.brins.push(p)}
 if(memP.size>5)memP.delete(memP.keys().next().value);memP.set(cle,out);return out}
// ---- écran
const chem=l=>l.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+(-p[1]).toFixed(2)).join('');
const svgHerbe=els=>`<path d="${paysage(els).brins.flatMap(p=>touffe(...p)).map(chem).join('')}" fill="none" stroke="${PAY.brin}" stroke-width=".09" stroke-linecap="round" pointer-events="none"/>`;
const svgPlantes=els=>{const y=paysage(els);return`<g pointer-events="none">${y.massifs.map(m=>`<path d="${chem(m.P)}Z" fill="${PAY.massif}" stroke="${PAY.massifT}" stroke-width=".12"/>`).join('')}${y.arbres.map(a=>`<path d="${chem(houppier(a.x,a.y,a.r,a.k))}Z" fill="${PAY.arbre}" fill-opacity=".62" stroke="${PAY.arbreT}" stroke-width=".14"/><path d="${branches(a).map(chem).join('')}" stroke="${PAY.arbreT}" stroke-width=".1" fill="none"/><circle cx="${a.x.toFixed(2)}" cy="${(-a.y).toFixed(2)}" r=".28" fill="${PAY.arbreT}"/>`).join('')}</g>`};
const branches=a=>[0,1,2,3,4].map(i=>{const t=i*Math.PI*.4+a.k;return[[a.x,a.y],[a.x+a.r*.62*Math.cos(t),a.y+a.r*.62*Math.sin(t)]]});
const svgToit=e=>{const t=toit(e),c=TOIT[e.t];return t.pans.map(q=>`<polygon points="${pj(q.p)}" fill="${c[q.clair?0:1]}"/>`).join('')+t.lig.map((l,i)=>`<polyline points="${pj(l)}" stroke="#1d2126" stroke-width="${i<(enL(e)?2:1)?.22:.13}" fill="none"/>`).join('')};
// ---- PDF
function pdfHerbe(d,F,els){d.setDrawColor(...rgb(PAY.brin));d.setLineWidth(.05);for(const p of paysage(els).brins)for(const l of touffe(...p))l.forEach((q,i)=>{const[x,y]=F.to(T.G(q));i?d.lineTo(x,y):d.moveTo(x,y)});d.stroke()}
function pdfPlantes(d,F,els){const y=paysage(els),po=(l,m)=>path(d,F,[[l.map(T.G)]],m);d.setLineWidth(.08);d.setFillColor(...rgb(PAY.massif));d.setDrawColor(...rgb(PAY.massifT));for(const m of y.massifs)po(m.P,'B');
 d.setFillColor(...rgb(PAY.arbre));d.setDrawColor(...rgb(PAY.arbreT));alpha(d,.62,()=>{for(const a of y.arbres)po(houppier(a.x,a.y,a.r,a.k),'B')});d.setLineWidth(.06);for(const a of y.arbres)for(const l of branches(a))pline(d,F,l.map(T.G));d.setFillColor(...rgb(PAY.arbreT));for(const a of y.arbres){const[x,z]=F.to(T.G([a.x,a.y]));d.circle(x,z,.28/F.k,'F')}}
function pdfToit(d,F,e){const t=toit(e),c=TOIT[e.t];for(const q of t.pans){d.setFillColor(...rgb(c[q.clair?0:1]));path(d,F,[[q.p.map(T.G)]],'F')}d.setDrawColor(...INK);t.lig.forEach((l,i)=>{d.setLineWidth(i<(enL(e)?2:1)?.2:.12);pline(d,F,l.map(T.G))})}
