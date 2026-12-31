// Plan masse interactif (SVG) : affichage, sélection, déplacement, rotation, tracé des voies

const NOM={col:'Immeubles collectifs',ind:'Maisons groupées',mix:'Mixte'};
const pj=l=>l.map(p=>p[0].toFixed(2)+','+(-p[1]).toFixed(2)).join(' ');
const pathD=P=>P.map(r=>r.map((q,i)=>(i?'L':'M')+q[0].toFixed(2)+' '+(-q[1]).toFixed(2)).join('')+'Z').join('');
let vb=null,sel=null,draw=null,ortho=null,orthoOn=false;
const lettre=i=>i<26?String.fromCharCode(65+i):'B'+i;
// nom d'un élément : Immeuble A, Maison 3, etc.
const nomE=(els,e)=>{const i=els.filter(x=>x.t===e.t).indexOf(e);return e.t==='col'?'Immeuble '+lettre(i):e.t==='ind'?'Maison '+(i+1):e.t==='pk'?'Stationnement '+(i+1):e.t==='rt'?'Aire de retournement '+(i+1):'Voie '+(i+1)};
const dimE=e=>enL(e)?`L ${nf(e.w,1)} x ${nf(e.b,1)}, ép. ${nf(e.d,1)} m`:`${nf(e.w,1)} x ${nf(e.d,1)} m`;
// devant la maison : une place de 2,50 m et une place PMR de 3,30 m
const placesM=e=>placesH(e).flatMap(({P:q})=>[[q[0],q[3]],[q[1],q[2]]]);
// places PMR : sol lisse, bordure bleue et pictogramme (tête, buste et jambe, roue)
const PMRB='#1f5fa8',tour=(c,r,a0,a1,n=12)=>Array.from({length:n+1},(_,i)=>{const t=a0+(a1-a0)*i/n;return[c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)]});
const picto=p=>{const e={x:p.c[0],y:p.c[1],a:p.a},g=l=>l.map(q=>glo(e,q[0],-q[1]));return{cad:g([[-1.05,-1.05],[1.05,-1.05],[1.05,1.05],[-1.05,1.05]]),tete:g(tour([-.18,.72],.15,0,2*Math.PI)),lig:[g([[-.18,.5],[-.14,-.08],[.36,-.08],[.55,-.62],[.75,-.55]]),g([[-.16,.24],[.28,.24]]),g(tour([-.02,-.34],.46,2.1,5.75))]}};
const baies=e=>{const n=Math.floor(e.w/PL_W+1e-6),o=[];for(let i=0;i<=n;i++){const u=-e.w/2+i*PL_W;for(const s of rangs(e))o.push([glo(e,u,s*e.d/2),glo(e,u,s*(e.d/2-PL_L))])}return o};
// places dessinées en pavés enherbés : celles qu'un cheminement ou un rayon de giration n'a pas supprimées
const amen=els=>amenager(T,els,HP);
// emplacements supprimés, rendus à la pelouse
const vides=(els,e,A=amen(els))=>e.t!=='pk'?[]:rangs(e).flatMap(s=>Array.from({length:Math.floor(e.w/PL_W+1e-6)},(_,k)=>A.otee(e,s,k)?placeB(e,s,k):null).filter(Boolean));
// séparations des places conservées
const traitsP=(els,e,A=amen(els))=>e.t==='ind'?placesM(e):dalles(els,e,A).flatMap(q=>e.t==='pk'?[[q[0],q[3]],[q[1],q[2]]]:[]);
const dalles=(els,e,A=amen(els))=>e.t==='ind'?placesH(e).filter(p=>!p.pmr).map(p=>p.P):e.t!=='pk'?[]:rangs(e).flatMap(s=>Array.from({length:Math.floor(e.w/PL_W+1e-6)},(_,k)=>A.otee(e,s,k)||A.adapte(e,s,k)?null:placeB(e,s,k)).filter(Boolean));
// raccords : l'allée d'une nappe est prolongée sans trait jusqu'à la voie, l'aire de retournement ou l'allée voisine
const raccords=els=>{const N=els.filter(e=>e.t==='vo'||e.t==='pk'||e.t==='rt'),o=[];for(const e of N)if(e.t==='pk'){const v=e.r===1?-PL_L/2:0;for(const s of[1,-1]){const p=glo(e,s*e.w/2,v),d=Math.min(...N.filter(f=>f!==e).map(f=>f.t==='vo'?Math.max(0,dLine(f.pts,p)-f.w/2):dRect(f,p)));if(d<1.3)o.push(box(e,Math.min(s*(e.w/2-.3),s*(e.w/2+d+.4)),v-ALLEE/2+.05,Math.max(s*(e.w/2-.3),s*(e.w/2+d+.4)),v+ALLEE/2-.05))}}return o};
// trame des pavés : deux familles de joints
const trame=(P,a,pas=.5)=>[...hachures(P,a,pas),...hachures(P,a+Math.PI/2,pas)];
function svgFond(){const near=S.ctx.parcels.filter(p=>!S.parcels.some(q=>q.id===p.id)),L=T.L;return`<g>${orthoOn&&ortho?`<image href="${ortho.src}" x="${ortho.x}" y="${ortho.y}" width="${ortho.w}" height="${ortho.h}" preserveAspectRatio="none"/>`:''}
 ${near.map(p=>p.P.map(q=>`<path d="${pathD(q.map(r=>r.map(L)))}" fill="${orthoOn?'none':'#fff'}" stroke="${orthoOn?'#fff':PAY.parc}" stroke-width=".16"/>`).join('')).join('')}
 ${orthoOn?'':S.ctx.bat.map(b=>b.P.map(q=>`<path d="${pathD(q.map(r=>r.map(L)))}" fill="${PAY.fond}"/>`).join('')).join('')}
 ${orthoOn?'':nomsVoies()}</g>`}
function nomsVoies(){const done=new Set,b=bbox(T.P),o=[];for(const r of S.ctx.roads){if(!r.n||done.has(r.n))continue;let best=null;for(const l of r.L)for(let i=1;i<l.length;i++){const a=T.L(l[i-1]),c=T.L(l[i]),d=Math.hypot(c[0]-a[0],c[1]-a[1]),m=[(a[0]+c[0])/2,(a[1]+c[1])/2],far=Math.hypot(m[0]-(b[0]+b[2])/2,m[1]-(b[1]+b[3])/2);if(d>r.n.length*1.1&&(!best||far<best.far))best={far,m,a:Math.atan2(c[1]-a[1],c[0]-a[0])*180/Math.PI}}
  if(!best)continue;done.add(r.n);let g=best.a;if(g>90)g-=180;if(g<=-90)g+=180;o.push(`<text x="${best.m[0]}" y="${-best.m[1]}" transform="rotate(${-g} ${best.m[0]} ${-best.m[1]})" text-anchor="middle" dy=".7" font-size="2.2" fill="#111">${esc(r.n)}</text>`)}return o.join('')}
function svgSite(cid,els=[]){const env=envLoops();return`<defs><clipPath id="${cid}">${T.P.map(p=>`<path d="${pathD(p)}" clip-rule="evenodd"/>`).join('')}</clipPath></defs>${T.P.map(p=>`<path d="${pathD(p)}" fill="${PAY.herbe}" fill-rule="evenodd" ${orthoOn&&cid==='ct'?'fill-opacity=".35"':''}/>`).join('')}${orthoOn&&cid==='ct'?'':svgHerbe(cid)}
 ${T.old.map(p=>`<path d="${pathD(p)}" fill="${HP.keep?'#8d959c':'none'}" stroke="#8d959c" stroke-width=".2" ${HP.keep?'':'stroke-dasharray=".8 .6"'}/>`).join('')}
 ${env.map(l=>`<polygon points="${pj(l)}" fill="none" stroke="${PAY.env}" stroke-width=".16" stroke-dasharray="1.3 .7"/>`).join('')}`}
const svgBords=()=>T.E.map(e=>`<line x1="${e.a[0]}" y1="${-e.a[1]}" x2="${e.b[0]}" y2="${-e.b[1]}" stroke="${PAY.lim}" stroke-width="${e.v?.45:.3}" ${e.v?'stroke-linecap="round"':'stroke-dasharray="3 .8 .7 .8"'}/>`).join('');
function svgEls(els,er={},cid='ct',mini=false){const o=[],g=(e,s)=>`<g data-id="${e.id}"${mini?'':' style="cursor:move"'}>${s}</g>`,A=amen(els),dal=e=>dalles(els,e,A).map(q=>`<polygon points="${pj(q)}" fill="${PAY.pave}"/><polygon points="${pj(q)}" fill="url(#pv${cid})"/>`).join(''),ko=e=>er[e.id]?'#b3261e':'#111',kw=(e,w=.14)=>er[e.id]?.6:w;
 // voies : contours d'abord, puis surfaces, pour que les tronçons se raccordent sans trait
 const W=els.filter(e=>e.t==='vo'),Z=els.filter(e=>e.t==='rt');o.push(`<g clip-path="url(#${cid})">${W.map(e=>`<polyline points="${pj(e.pts)}" fill="none" stroke="${ko(e)}" stroke-width="${e.w+2*kw(e,.1)}" stroke-linejoin="round"/>`).join('')}${Z.map(e=>`<polygon points="${pj(foot(e))}" fill="${PAY.sol}" stroke="${ko(e)}" stroke-width="${2*kw(e,.1)}"/>`).join('')}${A.gir.filter(c=>c.ok).map(c=>`<polygon points="${pj(c.P)}" fill="${PAY.sol}" stroke="#111" stroke-width=".2"/>`).join('')}${W.map(e=>g(e,`<polyline points="${pj(e.pts)}" fill="none" stroke="${PAY.sol}" stroke-width="${e.w}" stroke-linejoin="round"/>`)).join('')}${Z.map(e=>g(e,`<polygon points="${pj(foot(e))}" fill="${PAY.sol}"/><circle cx="${e.x}" cy="${-e.y}" r="${RET/2-1}" fill="none" stroke="#8b8680" stroke-width=".1" stroke-dasharray=".9 .7"/>`)).join('')}</g>`);
 for(const e of els)if(e.t==='pk')o.push(g(e,`<polygon points="${pj(foot(e))}" fill="${PAY.sol}" stroke="${ko(e)}" stroke-width="${kw(e,.1)}"/>${vides(els,e,A).map(q=>`<polygon points="${pj(q)}" fill="${PAY.herbe}"/><polygon points="${pj(q)}" fill="url(#hz${cid})"/>`).join('')}${dal(e)}${traitsP(els,e,A).map(l=>`<polyline points="${pj(l)}" stroke="#444" stroke-width=".08"/>`).join('')}${mini?'':txt(e,A.nb(e)+' places',e.r===2?0:-2.5,1.9)}`));
 for(const e of els)if(e.t==='ind')o.push(g(e,`<polygon points="${pj(lot(e))}" fill="none" pointer-events="all" stroke="${PAY.lot}" stroke-width=".1"/>${e.f>0?`<polygon points="${pj(box(e,-e.w/2,e.d/2,e.w/2,e.d/2+e.f))}" fill="${PAY.sol}"/>${dal(e)}${placesM(e).map(l=>`<polyline points="${pj(l)}" stroke="#444" stroke-width=".08"/>`).join('')}`:''}`));
 // congés de giration redessinés par-dessus les contours, puis cheminements piétons
 o.push(`<g pointer-events="none">${A.gir.filter(c=>c.ok).map(c=>`<polygon points="${pj(c.P)}" fill="${PAY.sol}"/>`).join('')}${raccords(els).map(q=>`<polygon points="${pj(q)}" fill="${PAY.sol}"/>`).join('')}${A.chem.map(c=>`<polyline points="${pj(c.pts)}" fill="none" stroke="#6f675c" stroke-width="${c.w+.16}" stroke-linejoin="round"/>`).join('')}${A.chem.map(c=>`<polyline points="${pj(c.pts)}" fill="none" stroke="${PAY.pied}" stroke-width="${c.w}" stroke-linejoin="round"/>`).join('')}</g>`);
 o.push(`<g pointer-events="none">${A.pmr.map(p=>{const i=picto(p);return`<polygon points="${pj(p.P)}" fill="${PAY.sol}" stroke="${PMRB}" stroke-width=".16"/><polygon points="${pj(i.cad)}" fill="${PMRB}"/><polygon points="${pj(i.tete)}" fill="#fff"/>${i.lig.map(l=>`<polyline points="${pj(l)}" fill="none" stroke="#fff" stroke-width=".17" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}`}).join('')}</g>`);
 o.push(svgOmbres(els));
 for(const e of els)if(e.t==='ind')o.push(g(e,`${svgToit(e)}<polygon points="${pj(foot(e))}" fill="none" stroke="${ko(e)}" stroke-width="${kw(e)}"/>${mini?'':txt(e,String(els.filter(x=>x.t==='ind').indexOf(e)+1),e.d/4,1.9)}`));
 for(const e of els)if(e.t==='col'){const p=posT(e);o.push(g(e,`${svgToit(e)}<polygon points="${pj(foot(e))}" fill="none" stroke="${ko(e)}" stroke-width="${kw(e,.2)}"/>${mini?'':txt(e,nivP(e),p[0],2.1,'#111',p[2])+txt(e,'Bât. '+lettre(els.filter(x=>x.t==='col').indexOf(e))+' - '+logE(e,HP)+' logts',p[1],1.6,'#111',p[2])}`))}
 return o.join('')+svgPlantes(els)+svgFleches(els,mini)}
// textes d'un immeuble : sur un seul pan, hors du faîtage et de l'aile en retour
const posT=e=>axeV(e)?[1,-2,0]:[e.d/4+1.2,e.d/4-1.4,enL(e)?-(e.s||1)*e.d/2:0];
const nivP=e=>(e.n>1?'R+'+(e.n-1):'RDC')+(e.c?'+Combles':'');
const nivC=e=>(e.n>1?'R+'+(e.n-1):'RDC')+(e.c?'+C':'');
const nivT=e=>(e.n>1?'R+'+(e.n-1):'Rez-de-chaussée')+(e.c?' + combles ou attique':'');
function txt(e,s,v,z,c='#1d2126',u=0){let g=-e.a*180/Math.PI;g=((g%360)+360)%360;let vv=v;if(g>90&&g<=270){g-=180;vv=-v}const p=glo(e,u,vv);return`<text x="${p[0]}" y="${-p[1]}" transform="rotate(${g} ${p[0]} ${-p[1]})" text-anchor="middle" dominant-baseline="central" font-size="${z}" fill="${c}" pointer-events="none">${esc(s)}</text>`}
function poignees(){const k=vb.w/($('plan').clientWidth||800),r=7*k,e=cur().els.find(x=>x.id===sel);if(!e)return'';if(e.t==='vo')return`<polyline points="${pj(e.pts)}" fill="none" stroke="#1e5096" stroke-width="${2*k}" pointer-events="none"/>`+e.pts.map((p,i)=>`<circle data-pt="${i}" cx="${p[0]}" cy="${-p[1]}" r="${r}" fill="#fff" stroke="#1e5096" stroke-width="${2*k}" style="cursor:move"/>`).join('');
 const q=glo(e,0,e.d/2),h=glo(e,0,e.d/2+26*k),D=[[e.w/2,0,'w'],[-e.w/2,0,'W'],[0,-e.d/2,'d']];return`<polygon points="${pj(foot(e))}" fill="none" stroke="#1e5096" stroke-width="${2.5*k}" pointer-events="none"/><line x1="${q[0]}" y1="${-q[1]}" x2="${h[0]}" y2="${-h[1]}" stroke="#1e5096" stroke-width="${1.5*k}"/><circle data-rot="1" cx="${h[0]}" cy="${-h[1]}" r="${r}" fill="#1e5096" style="cursor:grab"><title>Tourner</title></circle>`+D.map(([u,v,n])=>{const p=glo(e,u,v);return`<rect data-sz="${n}" x="${p[0]-r*.8}" y="${-p[1]-r*.8}" width="${1.6*r}" height="${1.6*r}" fill="#fff" stroke="#1e5096" stroke-width="${2*k}" style="cursor:pointer"/>`}).join('')}
function setVb(){const s=$('plan');s.setAttribute('viewBox',[vb.x,vb.y,vb.w,vb.h].join(' '))}
function fit(){const b=bbox(T.P),W=$('plan').clientWidth||900,Hh=$('plan').clientHeight||600,m=12,k=Math.max((b[2]-b[0]+2*m)/W,(b[3]-b[1]+2*m)/(Hh-50)),w=k*W,h=k*Hh;vb={x:(b[0]+b[2])/2-w/2,y:-(b[1]+b[3])/2-h/2-25*k,w,h};setVb();paint()}
function zoomAt(f,cx,cy){const s=$('plan').getBoundingClientRect(),u=(cx-s.left)/s.width,v=(cy-s.top)/s.height,w=Math.min(1500,Math.max(12,vb.w*f));f=w/vb.w;vb={x:vb.x+vb.w*u*(1-f),y:vb.y+vb.h*v*(1-f),w,h:vb.h*f};setVb();paintSel()}
let fondK='';
function paint(){if(!T||P.vue==='cmp')return;const s=$('plan');if(!s.querySelector('#gF')||fondK!==S.parcels[0].id+orthoOn+!!ortho){s.innerHTML='<g id="gF"></g><g id="gS"></g><g id="gE"></g><g id="gB" pointer-events="none"></g><g id="gH"></g>';$('gF').innerHTML=svgFond();fondK=S.parcels[0].id+orthoOn+!!ortho}
 $('gS').innerHTML=svgSite('ct',cur().els);$('gE').innerHTML=svgEls(cur().els,B.er);$('gB').innerHTML=svgBords();paintSel();paintCoupe()}
function paintSel(){const g=$('gH');if(!g)return;g.innerHTML=draw&&draw.pts.length?`<polyline points="${pj([...draw.pts,...(draw.p?[draw.p]:[])])}" fill="none" stroke="#1e5096" stroke-opacity=".5" stroke-width="${val(HP.vw,5)}"/>`:(couOn?svgTrait(cur(),vb.w/($('plan').clientWidth||800)):'')+(sel!=null?poignees():'')}
// ---- coupe sous le plan
let couOn=false;function paintCoupe(){const c=$('coupe');c.hidden=!couOn;$('wrap').classList.toggle('cou',couOn);if(!couOn)return;const a=avisSol(cur());c.innerHTML=`<div><b>Coupe de principe AA'</b><span class="mut">${S.topo?'Tirez les points A et A\' sur le plan pour la déplacer. '+esc(a.join(' ')):'Relief non disponible : le terrain est dessiné plat.'}</span>${S.topo?'':'<button class="sm" data-c="topo">Relire le relief</button>'}${cur().cp?'<button class="sm" data-c="auto">Position automatique</button>':''}<button class="sm" data-c="x" aria-label="Fermer la coupe">✕</button></div>${svgCoupe(cur(),c.clientWidth||900,Math.max(150,(c.clientHeight||350)-45))}`}
const ptOf=e=>{const s=$('plan').getBoundingClientRect();return[vb.x+(e.clientX-s.left)/s.width*vb.w,-(vb.y+(e.clientY-s.top)/s.height*vb.h)]};
// ---- souris et tactile
{const s=$('plan'),ptr=new Map;let d=null;
 s.addEventListener('wheel',e=>{e.preventDefault();if(vb)zoomAt(Math.exp(e.deltaY*.0012),e.clientX,e.clientY)},{passive:false});
 s.addEventListener('pointerdown',e=>{if(!T||e.button)return;s.focus({preventScroll:true});ptr.set(e.pointerId,[e.clientX,e.clientY]);s.setPointerCapture(e.pointerId);
  if(ptr.size===2){if(d?.moved)commit();const[a,b]=[...ptr.values()];d={k:'pinch',l:Math.hypot(a[0]-b[0],a[1]-b[1])};return}
  const p=ptOf(e);if(draw){draw.pts.push(p);paintSel();d=null;return}
  const t=e.target,id=t.closest?.('[data-id]')?.dataset.id,E=cur().els.find(x=>x.id===(id!=null?+id:sel));
  if(t.dataset.cp){const l=ligneCoupe(cur());d={k:'cp',m:t.dataset.cp,p,o:JSON.parse(JSON.stringify(l))}}else if(t.dataset.rot)d={k:'rot',E};else if(t.dataset.sz)d={k:'sz',E,n:t.dataset.sz,o:{...E},p};else if(t.dataset.pt!=null)d={k:'pt',E,i:+t.dataset.pt};
  else if(id!=null){select(+id);d={k:'mv',E,p,o:JSON.parse(JSON.stringify(E))}}else d={k:'pan',c:[e.clientX,e.clientY],v:{...vb}};if(d.k!=='pan')d.snap=JSON.stringify(cur())});
 s.addEventListener('pointermove',e=>{if(draw){draw.p=ptOf(e);return paintSel()}if(!ptr.has(e.pointerId)||!d)return;ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(d.k==='pinch'){if(ptr.size<2)return;const[a,b]=[...ptr.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(l>5){zoomAt(d.l/l,(a[0]+b[0])/2,(a[1]+b[1])/2);d.l=l}return}
  if(d.k==='pan'){const r=s.getBoundingClientRect(),dx=e.clientX-d.c[0],dy=e.clientY-d.c[1];if(Math.hypot(dx,dy)>3)d.moved=1;vb={...d.v,x:d.v.x-dx/r.width*d.v.w,y:d.v.y-dy/r.height*d.v.h};return setVb()}
  const p=ptOf(e),E=d.E;if(!d.moved){if(d.p&&Math.hypot(p[0]-d.p[0],p[1]-d.p[1])<vb.w*.003)return;d.moved=1;hist(d.snap)}
  if(d.k==='cp'){const x=p[0]-d.p[0],y=p[1]-d.p[1];cur().cp=d.o.map((q,i)=>d.m==='m'||(d.m==='a')===(i===0)?[q[0]+x,q[1]+y]:q);paintSel();paintCoupe();return}
  if(d.k==='mv'){const x=p[0]-d.p[0],y=p[1]-d.p[1];if(E.t==='vo')E.pts=d.o.pts.map(q=>[q[0]+x,q[1]+y]);else{E.x=d.o.x+x;E.y=d.o.y+y}}
  else if(d.k==='pt')E.pts[d.i]=p;else if(d.k==='rot'){let a=Math.atan2(p[1]-E.y,p[0]-E.x)-Math.PI/2;for(const t of T.E){const b=Math.atan2(t.b[1]-t.a[1],t.b[0]-t.a[0]);for(let i=0;i<4;i++){const c=b+i*Math.PI/2,df=Math.atan2(Math.sin(a-c),Math.cos(a-c));if(Math.abs(df)<.035)a=c}}E.a=a}
  else if(d.k==='sz'&&d.o.t!=='rt'){const q=loc(d.o,p),o=d.o,st=o.t==='pk'?PL_W:.1,r=v=>Math.round(v/st)*st;if(d.n==='d'){if(o.t==='pk'||o.t==='rt')return;const n=Math.max(3,r(o.d/2-q[1]));const c=glo(o,0,(o.d-n)/2);E.d=n;E.x=c[0];E.y=c[1]}else{const g=d.n==='w'?1:-1,n=Math.max(3,r(o.w/2+g*q[0])),c=glo(o,g*(n-o.w)/2,0);E.w=n;E.x=c[0];E.y=c[1]}}
  if(d.k==='sz'&&E.t==='ind')delete E.sh;live()});
 const up=e=>{ptr.delete(e.pointerId);if(d?.k==='pinch'){if(!ptr.size)d=null;return}if(d&&d.k==='pan'&&!d.moved&&sel!=null)select(null);if(d&&d.k==='cp'){if(d.moved)sauve()}else if(d&&d.k!=='pan'&&d.moved)commit();d=null};s.addEventListener('pointerup',up);s.addEventListener('pointercancel',up);
 s.addEventListener('dblclick',()=>finDraw())}
function finDraw(){if(!draw)return;const l=draw.pts.filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.5);draw=null;$('plan').classList.remove('draw');toast('');if(l.length>1){hist();const e={id:newId(),t:'vo',pts:l,w:val(HP.vw,5)};cur().els.push(e);sel=e.id;commit()}else paintSel()}
let raf=0;const live=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;calc();paint();kpi();insp(true)})};
