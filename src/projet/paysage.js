// Rendu du plan de masse : toitures à deux pans, engazonnement, arbres de haute tige
// Tout est décrit en mètres dans le repère du terrain, pour que l'écran, le PDF et le DXF dessinent la même chose.
// Codes graphiques des plans de masse de l'agence : toitures blanches hachurées, ombres portées, limites rouges, fond gris-vert
const PAY={herbe:'#eef5ed',hach:'#cbdfc8',arbre:'#c3e09c',trait:'#23281f',lot:'#9db59a',fond:'#ebf1ea',parc:'#b4c6b3',lim:'#e0201b',env:'#2438d6',sol:'#e4e0db',ombre:'#1c1c1c',haie:'#8fbf72',haieT:'#4c7a35',pave:'#dbe8cb',joint:'#93ab7c',pied:'#f6ead2'};
const TOIT=['#ffffff','#e3e3e3']; // pan éclairé, pan à l'ombre
const alea=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
// ---- toitures : le faîtage suit la longueur ; les maisons accolées ont un faîtage continu, pignons mitoyens
// un immeuble en L a deux toits de même pente, réunis par un arêtier et une noue
// toit terrasse : relevé d'étanchéité en rive, et volume de l'attique en retrait
function toit(e){const h=e.w/2,v=e.d/2,G=l=>l.map(q=>glo(e,...q));let pans,lig;
 if(e.ga&&!plat(e,HP)){const t=toit({...e,ga:0}),s=e.ga,a=s*h,b=s*(h-GAR.w),y=v+GAR.d,c=axes(e.a);t.pans.push({p:G([[a,v],[a,y],[b,y],[b,v]]),clair:c[1]*.62-c[0]*.78>0});t.lig.push(G([[a,v],[b,v]]));return t}
 if(plat(e,HP)){const a=e.c?foot(attE(e)):null,c=l=>[...l,l[0]];return{plat:1,att:a,pans:[{p:foot(e),clair:false},...(a?[{p:a,clair:true}]:[])],lig:[c(retrait(e,.2)),...(a?[c(a),c(retrait(attE(e),.2))]:[])],ar:[]}}
 if(enL(e)){const s=e.s||1,O=[s*h,v],I=[s*(h-e.d),-v],C=[s*(h-v),0],M=[-s*h,0],y=v-e.b,N=[s*(h-v),y];pans=[[[-s*h,v],O,C,M],[M,C,I,[-s*h,-v]],[O,[s*h,y],N,C],[C,N,[s*(h-e.d),y],I]];lig=[[M,C],[C,N],[O,C],[I,C]]}
 else if(axeV(e)){pans=[[[0,-v],[h,-v],[h,v],[0,v]],[[-h,-v],[0,-v],[0,v],[-h,v]]];lig=[[[0,-v],[0,v]]]}
 else{pans=[[[-h,0],[h,0],[h,v],[-h,v]],[[-h,-v],[h,-v],[h,0],[-h,0]]];lig=[[[-h,0],[h,0]]]}
 // lumière venant du sud-ouest, comme les ombres : un pan tourné vers elle est clair
 const nor=enL(e)?[[0,1],[0,-1],[e.s||1,0],[-(e.s||1),0]]:axeV(e)?[[1,0],[-1,0]]:[[0,1],[0,-1]],[c,s]=axes(e.a);
 return{pans:pans.map((p,i)=>{const[a,b]=nor[i],x=a*c-b*s,y=a*s+b*c;return{p:G(p),clair:-x*.62-y*.78>0}}),lig:lig.map(G),ar:lig.map(G)}}
// ---- hachures : segments parallèles à la direction dir, limités à un polygone
function hachures(P,dir,pas){const[c,q]=[Math.cos(dir),Math.sin(dir)],L=P.map(p=>[p[0]*c+p[1]*q,-p[0]*q+p[1]*c]),y=L.map(p=>p[1]),o=[];for(let v=Math.ceil(Math.min(...y)/pas)*pas+.001;v<Math.max(...y);v+=pas){const X=[];for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];if((a[1]>v)!==(b[1]>v))X.push(a[0]+(v-a[1])/(b[1]-a[1])*(b[0]-a[0]))}X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)if(X[i+1]-X[i]>.1)o.push([[X[i]*c-v*q,X[i]*q+v*c],[X[i+1]*c-v*q,X[i+1]*q+v*c]])}return o}
// traits d'une toiture : pans hachurés dans le sens de la pente
const hachToit=e=>{const t=toit(e);if(t.plat)return[];return t.pans.flatMap((q,i)=>hachures(q.p,e.a+((enL(e)&&i>1)||axeV(e)?0:Math.PI/2),.7))};
// filet intérieur, à 30 cm du bord du toit
const retrait=(e,m)=>foot({...e,w:e.w-2*m,d:e.d-2*m,...(enL(e)?{b:e.b-2*m}:{})}),filet=e=>retrait(e,.3);
// ---- ombres portées vers le nord-est, longueur 0,6 fois la hauteur
const enveloppe=P=>{const p=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),f=l=>{const o=[];for(const q of l){while(o.length>1&&cross(o[o.length-2],o[o.length-1],q)<=0)o.pop();o.push(q)}o.pop();return o};return[...f(p),...f(p.reverse())]};
function ombres(e,_i,_l,sx=.37){const t=toit(e),he=hFac(e,HP),hf=hTot(e,HP),dec=(p,h)=>[p[0]+h*sx,p[1]+h*.47];if(t.plat)return[...parts(e).map(q=>{const F=foot(q);return enveloppe([...F,...F.map(p=>dec(p,he))])}),...(e.c?parts(attE(e)).map(q=>{const F=foot(q);return enveloppe([...F,...F.map(p=>dec(p,hf))])}):[])];return parts(e).map((q,i)=>{const F=foot(q);if(e.ga&&i)return enveloppe([...F,...F.map(p=>dec(p,GAR.h))]);return enveloppe([...F,...F.map(p=>dec(p,he)),...t.ar[i].map(p=>dec(p,hf))])})}
// ---- symboles : houppier à bord entaillé
const rond=(x,y,r)=>Array.from({length:28},(_,i)=>[x+r*Math.cos(i*Math.PI/14),y+r*Math.sin(i*Math.PI/14)]);
const entailles=a=>Array.from({length:13},(_,i)=>{const t=(i+alea(a.k+i*3.1)*.7)*Math.PI*2/13,q=a.r*(.5+.35*alea(a.k*2.3+i)),w=.06;return[[a.x+a.r*Math.cos(t-w),a.y+a.r*Math.sin(t-w)],[a.x+q*Math.cos(t),a.y+q*Math.sin(t)],[a.x+a.r*Math.cos(t+w),a.y+a.r*Math.sin(t+w)]]});
// flèches rouges : accès du projet sur la voie publique, entrées des immeubles et des maisons
const fleche=(p,d,t)=>[[p[0]+d[0]*t,p[1]+d[1]*t],[p[0]-d[1]*t*.6,p[1]+d[0]*t*.6],[p[0]+d[1]*t*.6,p[1]-d[0]*t*.6]];
function fleches(els){const o=[],res=els.filter(e=>e.t==='vo'||e.t==='pk'||e.t==='rt'),vu=[];
 for(const e of els)if(e.t==='vo')for(const[p,q]of[[e.pts[0],e.pts[1]],[e.pts[e.pts.length-1],e.pts[e.pts.length-2]]]){if(dEdge(T,p,true)>1.6||vu.some(v=>Math.hypot(v[0]-p[0],v[1]-p[1])<6))continue;vu.push(p);const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,d=[(q[0]-p[0])/l,(q[1]-p[1])/l];o.push({P:fleche([p[0]-d[0]*1.2,p[1]-d[1]*1.2],d,2.4),acces:[p[0]-d[0]*3,p[1]-d[1]*3]})}
 for(const e of els){if(e.t==='ind'){const x=e.ga?glo(e,e.ga*(e.w/2-GAR.w-.65),e.d/2+1.1):glo(e,.35*e.w-.75,e.d/2+1),c=axes(e.a);o.push({P:fleche(x,[c[1],-c[0]],.9)})}
  if(e.t==='col'&&res.length){const m=porte(e,els,HP),c=axes(e.a);o.push({P:fleche(glo(e,m.u,m.s*(e.d/2+1.5)),[c[1]*m.s,-c[0]*m.s],1.5)})}}
 return o}
// ---- plantation : calculée d'après le plan, donc remise à jour à chaque modification
// des alignements le long des voies et du stationnement, puis quelques bosquets au coeur des espaces verts
const memP=new Map;
function paysage(els){const cle=JSON.stringify([els,T.c,T.A,HP.pay,HP.da,HP.keep,HP.ch,HP.rg,HP.hai,HP.ty,HP.kc,HP.toc,HP.toi]);if(memP.has(cle))return memP.get(cle);
 const b=bbox(T.P),A=amen(els),E=[...els,...keepOld(T,HP)],bat=E.filter(e=>e.t==='col'||e.t==='ind'||e.t==='old'),dur=E.filter(e=>e.t==='pk'||e.t==='vo'||e.t==='rt'),lots=E.filter(e=>e.t==='ind'),out={arbres:[]};
 const mind=(l,p,f)=>{let d=1/0;for(const e of l){d=Math.min(d,f(e,p));if(d<=0)break}return d},bord=p=>inP(p,T.P)?Math.min(dEdge(T,p,true),dEdge(T,p,false)):-1,dBat=p=>mind(bat,p,(e,q)=>dEl(e,q)),dDur=p=>Math.min(mind(dur,p,(e,q)=>dEl(e,q)),mind(A.gir,p,(c,q)=>inPoly(q,c.P)?0:dLine(closed(c.P),q)),mind(A.chem,p,(c,q)=>dLine(c.pts,q)-c.w/2)),dLot=p=>mind(lots,p,(e,q)=>dEl(e,q,true));
 if(HP.pay!==false){const ec=Math.max(3,val(HP.da,8)),pl=dessin(els).places.filter(p=>p.e.t==='ind').map(p=>p.P).concat(A.pmr.map(p=>p.P)),dPl=p=>mind(pl,p,(P,q)=>inPoly(q,P)?0:dLine(closed(P),q)),ent=fleches(els).filter(f=>!f.acces).map(f=>f.P[0]),pose=(p,r,e)=>{const m=r+.15;if(out.arbres.some(a=>Math.hypot(a.x-p[0],a.y-p[1])<e)||bord(p)<Math.max(2,m+(HP.hai!==false?.9:0))||dDur(p)<m||dBat(p)<m+.4||dPl(p)<m||ent.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<m+1.2)||dLot(p)<(HP.hai!==false?r+.4:.8))return false;out.arbres.push({x:p[0],y:p[1],r,k:out.arbres.length%7});return true};
  // alignements : à 2,15 m du bord des voies, des nappes et des aires de retournement
  const L=[];for(const e of els){if(e.t==='vo')for(let i=1;i<e.pts.length;i++){const a=e.pts[i-1],z=e.pts[i],l=Math.hypot(z[0]-a[0],z[1]-a[1]);if(l<5)continue;const d=[(z[0]-a[0])/l,(z[1]-a[1])/l],m=e.w/2+2.1;for(const s of[1,-1])L.push([[a[0]-d[1]*m*s,a[1]+d[0]*m*s],[z[0]-d[1]*m*s,z[1]+d[0]*m*s]])}
   if(e.t==='pk'||e.t==='rt'){const u=e.w/2+2.1,v=e.d/2+2.1,q=[[-u,v],[u,v],[u,-v],[-u,-v]].map(x=>glo(e,...x));q.forEach((p,i)=>L.push([p,q[(i+1)%4]]))}}
  for(const[a,z]of L){const l=Math.hypot(z[0]-a[0],z[1]-a[1]),n=Math.floor(l/.5);for(let i=2;i<n;i++){const p=[a[0]+(z[0]-a[0])*i*.5/l,a[1]+(z[1]-a[1])*i*.5/l];pose(p,1.9,ec)||pose(p,1.45,ec)}}
  // bosquets : au centre des plus grands espaces libres, 3 à 7 arbres selon la place
  const pas=Math.max(1.5,Math.sqrt(T.Ag/2500)),C=[];for(let y=b[1];y<b[3];y+=pas)for(let x=b[0];x<b[2];x+=pas){const p=[x,y],o=bord(p);if(o<4)continue;const q=Math.min(o,dBat(p)-.5,dDur(p),dLot(p)+.5);if(q>3.6)C.push({p,q})}
  const B0=[],mx=Math.max(2,Math.min(6,Math.round(T.Ag/1100)));C.sort((a,z)=>z.q-a.q);for(const c of C){if(B0.length>=mx)break;if(B0.some(o=>Math.hypot(o.p[0]-c.p[0],o.p[1]-c.p[1])<16))continue;B0.push(c);const n=c.q>8?6:c.q>5.5?4:2,ry=Math.min(4.6,c.q-1.2),t0=alea(B0.length*3.7)*6.28;pose(c.p,2.6,3.4);for(let i=0;i<n;i++){const t=t0+i*2*Math.PI/n+(alea(i+B0.length*9)-.5)*.5,r=ry*(.85+.3*alea(i*2.3+B0.length));pose([c.p[0]+r*Math.cos(t),c.p[1]+r*Math.sin(t)],1.9+.6*alea(i+B0.length*5.1),3.4)}}}
 if(memP.size>5)memP.delete(memP.keys().next().value);memP.set(cle,out);return out}
// ---- écran
const chem=l=>l.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+(-p[1]).toFixed(2)).join('');
const svgHaies=(h,mini)=>h.M.length?`<path d="${h.M.map(pathD).join('')}" fill="${PAY.haie}" fill-rule="evenodd" stroke="${PAY.haieT}" stroke-width=".09" stroke-linejoin="round"/>${mini?'':`<path d="${h.t.map(chem).join('')}" fill="none" stroke="${PAY.haieT}" stroke-width=".05"/>`}`:'';
const svgHerbe=cid=>`<defs><pattern id="hz${cid}" width=".8" height=".8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M0 .4H.8" stroke="${PAY.hach}" stroke-width=".13"/></pattern></defs>${T.P.map(p=>`<path d="${pathD(p)}" fill="url(#hz${cid})" fill-rule="evenodd" pointer-events="none"/>`).join('')}`;
const svgOmbres=els=>`<g opacity=".36" pointer-events="none">${els.filter(e=>e.t==='col'||e.t==='ind').flatMap(ombres).map(p=>`<path d="${chem(p)}Z" fill="${PAY.ombre}"/>`).join('')}</g>`;
const svgPlantes=els=>{const y=paysage(els);return`<g pointer-events="none" stroke="${PAY.trait}" stroke-width=".07" stroke-linejoin="round">${y.arbres.map(a=>`<circle cx="${a.x.toFixed(2)}" cy="${(-a.y).toFixed(2)}" r="${a.r.toFixed(2)}" fill="${PAY.arbre}" /><path d="${entailles(a).map(chem).join('')}" fill="none"/><circle cx="${a.x.toFixed(2)}" cy="${(-a.y).toFixed(2)}" r=".13" fill="none"/>`).join('')}</g>`};
const svgFleches=(els,mini)=>`<g pointer-events="none">${fleches(els).map(f=>`<path d="${chem(f.P)}Z" fill="${PAY.lim}"/>${f.acces&&!mini?(()=>{const[p,q]=[f.acces,f.P[0]],l=Math.hypot(q[0]-p[0],q[1]-p[1]),x=p[0]+(q[0]-p[0])/l*.5,y=p[1]+(q[1]-p[1])/l*.5;let g=Math.atan2(q[0]-p[0],q[1]-p[1])*180/Math.PI;if(g>90)g-=180;if(g<=-90)g+=180;return`<text x="${x}" y="${-y}" transform="rotate(${g} ${x} ${-y})" text-anchor="middle" dominant-baseline="central" font-size="1.9" fill="#111" stroke="#fff" stroke-width=".5" paint-order="stroke">Accès</text>`})():''}`).join('')}</g>`;
const svgToit=e=>{const t=toit(e);return t.pans.map(q=>`<polygon points="${pj(q.p)}" fill="${TOIT[q.clair?0:1]}"/>`).join('')+`<path d="${hachToit(e).map(chem).join('')}" stroke="#a9a9a9" stroke-width=".05" fill="none"/>`+(e.t==='col'&&!t.plat?`<polygon points="${pj(filet(e))}" fill="none" stroke="#111" stroke-width=".07"/>`:'')+t.lig.map(l=>`<polyline points="${pj(l)}" stroke="#111" stroke-width=".13" fill="none"/>`).join('')};
// ---- PDF
const trace=(d,F,L)=>{for(const l of L)l.forEach((q,i)=>{const[x,y]=F.to(T.G(q));i?d.lineTo(x,y):d.moveTo(x,y)})};
const ferme=(d,F,L)=>{for(const l of L){trace(d,F,[l]);d.close()}};
function pdfHerbe(d,F){d.setDrawColor(...rgb(PAY.hach));d.setLineWidth(.07);const b=bbox(T.P);trace(d,F,hachures([[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]],Math.PI/4,.8*Math.max(1,F.scale/600)));d.stroke()}
function pdfOmbres(d,F,els){const L=els.filter(e=>e.t==='col'||e.t==='ind').flatMap(ombres);if(L.length)alpha(d,.36,()=>{d.setFillColor(...rgb(PAY.ombre));ferme(d,F,L);d.fill()})}
function pdfPlantes(d,F,els){const y=paysage(els);d.setLineWidth(.035);d.setDrawColor(...rgb(PAY.trait));d.setFillColor(...rgb(PAY.arbre));for(const a of y.arbres){const[x,z]=F.to(T.G([a.x,a.y]));d.circle(x,z,a.r*1000/F.scale,'FD');trace(d,F,entailles(a));d.stroke();d.circle(x,z,.13*1000/F.scale,'S')}}
function pdfToit(d,F,e){const t=toit(e);for(const q of t.pans){d.setFillColor(...rgb(TOIT[q.clair?0:1]));path(d,F,[[q.p.map(T.G)]],'F')}d.setDrawColor(165,165,165);d.setLineWidth(.03);trace(d,F,hachToit(e));d.stroke();d.setDrawColor(...INK);if(e.t==='col'&&!t.plat){d.setLineWidth(.05);path(d,F,[[filet(e).map(T.G)]],'S')}d.setLineWidth(.1);for(const l of t.lig)pline(d,F,l.map(T.G))}
function pdfFleches(d,F,els,lab){for(const f of fleches(els)){d.setFillColor(...rgb(PAY.lim));ferme(d,F,[f.P]);d.fill();if(f.acces&&lab){const[x,y]=F.to(T.G(f.acces));tx(d,'Accès',x+Math.sign(f.acces[0]-f.P[0][0])*(Math.abs(f.acces[0]-f.P[0][0])>1?4.5:0),y+1,{z:7,a:'center',c:[17,17,17]})}}}
