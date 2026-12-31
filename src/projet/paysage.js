// Rendu du plan de masse : toitures à deux pans, engazonnement, arbres de haute tige et massifs
// Tout est décrit en mètres dans le repère du terrain, pour que l'écran, le PDF et le DXF dessinent la même chose.
// Codes graphiques des plans de masse de l'agence : toitures blanches hachurées, ombres portées, limites rouges, fond gris-vert
const PAY={herbe:'#eef5ed',hach:'#cbdfc8',arbre:'#a6d56c',massif:'#8fc060',trait:'#23281f',lot:'#9db59a',fond:'#ebf1ea',parc:'#b4c6b3',lim:'#e0201b',env:'#2438d6',sol:'#e4e0db',ombre:'#1c1c1c'};
const TOIT=['#ffffff','#e3e3e3']; // pan éclairé, pan à l'ombre
const alea=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
// ---- toitures : le faîtage suit la longueur ; les maisons accolées ont un faîtage continu, pignons mitoyens
// un immeuble en L a deux toits de même pente, réunis par un arêtier et une noue
const axeV=e=>e.t==='col'&&!enL(e)&&e.d>e.w+.05;
const porteeT=e=>axeV(e)?e.w:e.d;
function toit(e){const h=e.w/2,v=e.d/2,G=l=>l.map(q=>glo(e,...q));let pans,lig;
 if(enL(e)){const s=e.s||1,O=[s*h,v],I=[s*(h-e.d),-v],C=[s*(h-v),0],M=[-s*h,0],y=v-e.b,N=[s*(h-v),y];pans=[[[-s*h,v],O,C,M],[M,C,I,[-s*h,-v]],[O,[s*h,y],N,C],[C,N,[s*(h-e.d),y],I]];lig=[[M,C],[C,N],[O,C],[I,C]]}
 else if(axeV(e)){pans=[[[0,-v],[h,-v],[h,v],[0,v]],[[-h,-v],[0,-v],[0,v],[-h,v]]];lig=[[[0,-v],[0,v]]]}
 else{pans=[[[-h,0],[h,0],[h,v],[-h,v]],[[-h,-v],[h,-v],[h,0],[-h,0]]];lig=[[[-h,0],[h,0]]]}
 // lumière venant du sud-ouest, comme les ombres : un pan tourné vers elle est clair
 const nor=enL(e)?[[0,1],[0,-1],[e.s||1,0],[-(e.s||1),0]]:axeV(e)?[[1,0],[-1,0]]:[[0,1],[0,-1]],[c,s]=axes(e.a);
 return{pans:pans.map((p,i)=>{const[a,b]=nor[i],x=a*c-b*s,y=a*s+b*c;return{p:G(p),clair:-x*.62-y*.78>0}}),lig:lig.map(G)}}
// pente la plus forte que permet la hauteur au faîtage, en degrés
const penteT=(e,ht)=>ht==null?null:Math.atan(Math.max(0,ht-hBat(e,HP))/(porteeT(e)/2))*180/Math.PI;
// ---- hachures : segments parallèles à la direction dir, limités à un polygone
function hachures(P,dir,pas){const[c,q]=[Math.cos(dir),Math.sin(dir)],L=P.map(p=>[p[0]*c+p[1]*q,-p[0]*q+p[1]*c]),y=L.map(p=>p[1]),o=[];for(let v=Math.ceil(Math.min(...y)/pas)*pas+.001;v<Math.max(...y);v+=pas){const X=[];for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];if((a[1]>v)!==(b[1]>v))X.push(a[0]+(v-a[1])/(b[1]-a[1])*(b[0]-a[0]))}X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)if(X[i+1]-X[i]>.1)o.push([[X[i]*c-v*q,X[i]*q+v*c],[X[i+1]*c-v*q,X[i+1]*q+v*c]])}return o}
// traits d'une toiture : pans hachurés dans le sens de la pente
const hachToit=e=>{const t=toit(e);return t.pans.flatMap((q,i)=>hachures(q.p,e.a+((enL(e)&&i>1)||axeV(e)?0:Math.PI/2),.7))};
// filet intérieur, à 30 cm du bord du toit
const filet=e=>foot({...e,w:e.w-.6,d:e.d-.6,...(enL(e)?{b:e.b-.6}:{})});
// ---- ombres portées vers le nord-est, longueur 0,6 fois la hauteur
const enveloppe=P=>{const p=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),f=l=>{const o=[];for(const q of l){while(o.length>1&&cross(o[o.length-2],o[o.length-1],q)<=0)o.pop();o.push(q)}o.pop();return o};return[...f(p),...f(p.reverse())]};
function ombres(e){const t=toit(e),he=hBat(e,HP),hm=val(R().h),hf=Math.max(he,Math.min(he+(e.c?val(HP.hc,3):porteeT(e)/2*.58),hm??1/0)),dec=(p,h)=>[p[0]+h*.37,p[1]+h*.47];return parts(e).map((q,i)=>{const F=foot(q);return enveloppe([...F,...F.map(p=>dec(p,he)),...t.lig[i].map(p=>dec(p,hf))])})}
// ---- symboles : houppier à bord entaillé, massif arrondi
const rond=(x,y,r)=>Array.from({length:28},(_,i)=>[x+r*Math.cos(i*Math.PI/14),y+r*Math.sin(i*Math.PI/14)]);
const entailles=a=>Array.from({length:13},(_,i)=>{const t=(i+alea(a.k+i*3.1)*.7)*Math.PI*2/13,q=a.r*(.5+.35*alea(a.k*2.3+i)),w=.06;return[[a.x+a.r*Math.cos(t-w),a.y+a.r*Math.sin(t-w)],[a.x+q*Math.cos(t),a.y+q*Math.sin(t)],[a.x+a.r*Math.cos(t+w),a.y+a.r*Math.sin(t+w)]]});
const buisson=(x,y,a,l,w,k)=>Array.from({length:40},(_,i)=>{const t=i*Math.PI/20,q=.84+.16*Math.abs(Math.sin(t*4+k)),u=l/2*q*Math.cos(t),v=w/2*q*Math.sin(t),[c,s]=[Math.cos(a),Math.sin(a)];return[x+u*c-v*s,y+u*s+v*c]});
// flèches rouges : accès du projet sur la voie publique, entrées des immeubles et des maisons
const fleche=(p,d,t)=>[[p[0]+d[0]*t,p[1]+d[1]*t],[p[0]-d[1]*t*.6,p[1]+d[0]*t*.6],[p[0]+d[1]*t*.6,p[1]-d[0]*t*.6]];
function fleches(els){const o=[],res=els.filter(e=>e.t==='vo'||e.t==='pk'||e.t==='rt'),vu=[];
 for(const e of els)if(e.t==='vo')for(const[p,q]of[[e.pts[0],e.pts[1]],[e.pts[e.pts.length-1],e.pts[e.pts.length-2]]]){if(dEdge(T,p,true)>1.6||vu.some(v=>Math.hypot(v[0]-p[0],v[1]-p[1])<6))continue;vu.push(p);const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,d=[(q[0]-p[0])/l,(q[1]-p[1])/l];o.push({P:fleche([p[0]-d[0]*1.2,p[1]-d[1]*1.2],d,2.4),acces:[p[0]-d[0]*3,p[1]-d[1]*3]})}
 for(const e of els){if(e.t==='ind'){const x=glo(e,.35*e.w-.75,e.d/2+1),c=axes(e.a);o.push({P:fleche(x,[c[1],-c[0]],.9)})}
  if(e.t==='col'&&res.length){const u=enL(e)?-(e.s||1)*e.d/2:0,m=[1,-1].filter(s=>!enL(e)||s>0).map(s=>({s,p:glo(e,u,s*(e.d/2+1.5))})).map(x=>({...x,d:Math.min(...res.map(q=>dEl(q,x.p)))})).sort((a,b)=>a.d-b.d)[0],c=axes(e.a);o.push({P:fleche(m.p,[c[1]*m.s,-c[0]*m.s],1.5)})}}
 return o}
// ---- plantation : calculée d'après le plan, donc remise à jour à chaque modification
const memP=new Map;
function paysage(els){const cle=JSON.stringify([els,T.c,T.A,HP.pay,HP.da,HP.keep]);if(memP.has(cle))return memP.get(cle);
 const b=bbox(T.P),E=[...els,...keepOld(T,HP)],bat=E.filter(e=>e.t==='col'||e.t==='ind'||e.t==='old'),dur=E.filter(e=>e.t==='pk'||e.t==='vo'||e.t==='rt'),lots=E.filter(e=>e.t==='ind'),out={arbres:[],massifs:[]};
 const mind=(l,p,f)=>{let d=1/0;for(const e of l){d=Math.min(d,f(e,p));if(d<=0)break}return d},bord=p=>Math.min(dEdge(T,p,true),dEdge(T,p,false)),dBat=p=>mind(bat,p,(e,q)=>dEl(e,q)),dDur=p=>mind(dur,p,(e,q)=>dEl(e,q)),dLot=p=>mind(lots,p,(e,q)=>dEl(e,q,true));
 if(HP.pay!==false){
  // arbres : tronc à 2 m au moins des limites, houppier dans le terrain et hors des façades et des jardins privés
  const pas=Math.max(1.3,Math.sqrt(T.Ag/3500)),C=[];let k=0;for(let y=b[1];y<b[3];y+=pas)for(let x=b[0];x<b[2];x+=pas){k++;const p=[x+(alea(k)-.5)*pas*.7,y+(alea(k+.37)-.5)*pas*.7];if(!inP(p,T.P))continue;const l=bord(p);if(l>.9)C.push({p,l,h:alea(k*1.7),k})}
  const ec=Math.max(1.5,val(HP.da,2.8));
  // densité variable : les arbres forment des bosquets
  const bruit=p=>{const f=(i,j)=>alea(i*7.3+j*31.7),x=p[0]/9+400,y=p[1]/9+400,i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;return(f(i,j)*(1-u)+f(i+1,j)*u)*(1-v)+(f(i,j+1)*(1-u)+f(i+1,j+1)*u)*v};
  // d'abord en périphérie et le long du stationnement, puis au cœur des espaces libres
  for(const c of C){c.u=dDur(c.p);c.rg=(c.l<4.6?0:c.u<3.4?1:2)+c.h*.9}C.sort((a,z)=>a.rg-z.rg);
  for(const c of C){const r=1.8+alea(c.k+5.3)*.5;if(bruit(c.p)<(c.l<5?.36:c.u<3.4?.5:.6)||c.l<Math.max(2,r)||c.u<1.3||out.arbres.some(a=>Math.hypot(a.x-c.p[0],a.y-c.p[1])<ec)||dLot(c.p)<r-.6||dBat(c.p)<r+1)continue;out.arbres.push({x:c.p[0],y:c.p[1],r,k:c.k%7})}
  // massifs : bandes arrondies parallèles aux bâtiments, entre les arbres
  const a0=(els.find(e=>e.t==='col'||e.t==='ind')||els.find(e=>e.a!=null)||{a:0}).a;for(const c of [...C].sort((a,z)=>(a.u<2.4?0:1)+a.h-(z.u<2.4?0:1)-z.h)){if(out.massifs.some(m=>Math.hypot(m.x-c.p[0],m.y-c.p[1])<6.5)||out.arbres.some(a=>Math.hypot(a.x-c.p[0],a.y-c.p[1])<a.r+1))continue;
   const l=3+alea(c.k+2.1)*2,w=1.5+alea(c.k+8.9)*.6;for(const a of[a0,a0+Math.PI/2]){const P=buisson(...c.p,a,l,w,c.k%5);if(P.every((q,i)=>i%4||inP(q,T.P)&&bord(q)>.5&&dBat(q)>.8&&dDur(q)>.35&&dLot(q)>.3&&out.arbres.every(t=>Math.hypot(t.x-q[0],t.y-q[1])>t.r+.2))){out.massifs.push({x:c.p[0],y:c.p[1],P});break}}}}
 if(memP.size>5)memP.delete(memP.keys().next().value);memP.set(cle,out);return out}
// ---- écran
const chem=l=>l.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+(-p[1]).toFixed(2)).join('');
const svgHerbe=cid=>`<defs><pattern id="hz${cid}" width=".8" height=".8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M0 .4H.8" stroke="${PAY.hach}" stroke-width=".13"/></pattern></defs>${T.P.map(p=>`<path d="${pathD(p)}" fill="url(#hz${cid})" fill-rule="evenodd" pointer-events="none"/>`).join('')}`;
const svgOmbres=els=>`<g opacity=".36" pointer-events="none">${els.filter(e=>e.t==='col'||e.t==='ind').flatMap(ombres).map(p=>`<path d="${chem(p)}Z" fill="${PAY.ombre}"/>`).join('')}</g>`;
const svgPlantes=els=>{const y=paysage(els);return`<g pointer-events="none" stroke="${PAY.trait}" stroke-width=".07" stroke-linejoin="round">${y.massifs.map(m=>`<path d="${chem(m.P)}Z" fill="${PAY.massif}" fill-opacity=".6"/>`).join('')}${y.arbres.map(a=>`<circle cx="${a.x.toFixed(2)}" cy="${(-a.y).toFixed(2)}" r="${a.r.toFixed(2)}" fill="${PAY.arbre}" fill-opacity=".62"/><path d="${entailles(a).map(chem).join('')}" fill="none"/><circle cx="${a.x.toFixed(2)}" cy="${(-a.y).toFixed(2)}" r=".13" fill="none"/>`).join('')}</g>`};
const svgFleches=(els,mini)=>`<g pointer-events="none">${fleches(els).map(f=>`<path d="${chem(f.P)}Z" fill="${PAY.lim}"/>${f.acces&&!mini?(()=>{const[p,q]=[f.acces,f.P[0]],l=Math.hypot(q[0]-p[0],q[1]-p[1]),x=p[0]+(q[0]-p[0])/l*.5,y=p[1]+(q[1]-p[1])/l*.5;let g=Math.atan2(q[0]-p[0],q[1]-p[1])*180/Math.PI;if(g>90)g-=180;if(g<=-90)g+=180;return`<text x="${x}" y="${-y}" transform="rotate(${g} ${x} ${-y})" text-anchor="middle" dominant-baseline="central" font-size="1.9" fill="#111" stroke="#fff" stroke-width=".5" paint-order="stroke">Accès</text>`})():''}`).join('')}</g>`;
const svgToit=e=>{const t=toit(e);return t.pans.map(q=>`<polygon points="${pj(q.p)}" fill="${TOIT[q.clair?0:1]}"/>`).join('')+`<path d="${hachToit(e).map(chem).join('')}" stroke="#a9a9a9" stroke-width=".05" fill="none"/>`+(e.t==='col'?`<polygon points="${pj(filet(e))}" fill="none" stroke="#111" stroke-width=".07"/>`:'')+t.lig.map(l=>`<polyline points="${pj(l)}" stroke="#111" stroke-width=".13" fill="none"/>`).join('')};
// ---- PDF
const trace=(d,F,L)=>{for(const l of L)l.forEach((q,i)=>{const[x,y]=F.to(T.G(q));i?d.lineTo(x,y):d.moveTo(x,y)})};
const ferme=(d,F,L)=>{for(const l of L){trace(d,F,[l]);d.close()}};
function pdfHerbe(d,F){d.setDrawColor(...rgb(PAY.hach));d.setLineWidth(.07);const b=bbox(T.P);trace(d,F,hachures([[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]],Math.PI/4,.8*Math.max(1,F.scale/600)));d.stroke()}
function pdfOmbres(d,F,els){const L=els.filter(e=>e.t==='col'||e.t==='ind').flatMap(ombres);if(L.length)alpha(d,.36,()=>{d.setFillColor(...rgb(PAY.ombre));ferme(d,F,L);d.fill()})}
function pdfPlantes(d,F,els){const y=paysage(els);d.setLineWidth(.035);d.setDrawColor(...rgb(PAY.trait));alpha(d,.62,()=>{d.setFillColor(...rgb(PAY.massif));for(const m of y.massifs)path(d,F,[[m.P.map(T.G)]],'B');d.setFillColor(...rgb(PAY.arbre));for(const a of y.arbres){const[x,z]=F.to(T.G([a.x,a.y]));d.circle(x,z,a.r*1000/F.scale,'FD')}});if(y.arbres.length){trace(d,F,y.arbres.flatMap(entailles));d.stroke()}for(const a of y.arbres){const[x,z]=F.to(T.G([a.x,a.y]));d.circle(x,z,.13*1000/F.scale,'S')}}
function pdfToit(d,F,e){const t=toit(e);for(const q of t.pans){d.setFillColor(...rgb(TOIT[q.clair?0:1]));path(d,F,[[q.p.map(T.G)]],'F')}d.setDrawColor(165,165,165);d.setLineWidth(.03);trace(d,F,hachToit(e));d.stroke();d.setDrawColor(...INK);if(e.t==='col'){d.setLineWidth(.05);path(d,F,[[filet(e).map(T.G)]],'S')}d.setLineWidth(.1);for(const l of t.lig)pline(d,F,l.map(T.G))}
function pdfFleches(d,F,els,lab){for(const f of fleches(els)){d.setFillColor(...rgb(PAY.lim));ferme(d,F,[f.P]);d.fill();if(f.acces&&lab){const[x,y]=F.to(T.G(f.acces));tx(d,'Accès',x+Math.sign(f.acces[0]-f.P[0][0])*(Math.abs(f.acces[0]-f.P[0][0])>1?4.5:0),y+1,{z:7,a:'center',c:[17,17,17]})}}}
