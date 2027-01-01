// Topographie du plan de masse : courbes de niveau et points de niveau du terrain naturel (altitudes NGF, relief IGN)
// Tout est en mètres dans le repère du terrain ; u = hauteur d'un texte en mètres, pour placer les cotes sans chevauchement.
const TOPC='#9a6238';let topoOn=true;
// angles arrondis, pour effacer les facettes de la grille du relief
const adoucit=l=>{for(let k=0;k<2;k++){const f=Math.hypot(l[0][0]-l[l.length-1][0],l[0][1]-l[l.length-1][1])<1e-6,o=f?[]:[l[0]];for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}o.push(f?o[0]:l[l.length-1]);l=o}return l};
let memN=null;
function niveauxTN(){if(!S.topo)return null;if(memN?.g===S.topo.g&&memN.T===T)return memN;const t=S.topo,b=bbox(T.P),m=30,d=t.max-t.min,step=d<1.5?.25:d<6?.5:d<15?1:d<30?2:5,prec=step<.5?2:step<1?1:0,ma=step*(step===.5?2:step===.25?4:5),L=[],Z=t.g.z.reduce((a,v)=>isFinite(v)?[Math.min(a[0],v),Math.max(a[1],v)]:a,[1/0,-1/0]),lv=[];for(let l=Math.ceil(Z[0]/step)*step;l<=Z[1];l+=step)lv.push({z:l,L:contour(t.g,l+1e-6)});
 for(const q of lv)for(const r of q.L){let l=r.map(T.L);if(!l.some(p=>p[0]>b[0]-m&&p[0]<b[2]+m&&p[1]>b[1]-m&&p[1]<b[3]+m)||LEN({pts:l})<9)continue;L.push({z:q.z,p:adoucit(l),fort:Math.abs(q.z/ma-Math.round(q.z/ma))<1e-6})}
 return memN={g:t.g,T,L,prec,step}}
// rectangle orienté d'un texte, réduit à quelques points de contrôle
const boite=(c,a,w,h)=>{const[x,y]=axes(a),o=[];for(const i of[-1,-.5,0,.5,1])for(const j of[-1,0,1])o.push([c[0]+x*i*w/2-y*j*h/2,c[1]+y*i*w/2+x*j*h/2]);return o};
const memTo=new Map;
function topoPlan(els,u){const N=niveauxTN();if(!N)return null;const cle=JSON.stringify([els,T.c,T.A,N.g.src,N.g.z.length,HP.pay,HP.da,HP.hai,HP.keep,+u.toFixed(3)]);if(memTo.has(cle))return memTo.get(cle);
 const D=dessin(els),Y=paysage(els).arbres,bat=[...els.filter(e=>e.t==='col'||e.t==='ind'),...keepOld(T,HP)],pl=[...D.places.map(p=>p.P),...D.A.pmr.map(p=>p.P)],ha=D.haies.M,fl=fleches(els).map(f=>f.P[0]),noms=els.filter(e=>e.t==='pk'&&plPk(e)>3),pris=[],
  libre=(c,a,w,h)=>{const B=boite(c,a,w,h);return B.every(p=>inP(p,T.P)&&dEdge(T,p,true)>.5&&dEdge(T,p,false)>.5)&&!B.some(p=>ha.some(P=>inP(p,[P]))||bat.some(e=>dEl(e,p)<.25)||Y.some(t=>Math.hypot(t.x-p[0],t.y-p[1])<t.r+.1)||pl.some(P=>inPoly(p,P))||fl.some(f=>Math.hypot(f[0]-p[0],f[1]-p[1])<2)||noms.some(e=>{const q=loc(e,p);return Math.abs(q[0])<u*3.4&&Math.abs(q[1])<(e.r===2?1.3:3.8)}))&&!pris.some(q=>q.some(p=>{const[x,y]=axes(a),X=p[0]-c[0],Z=p[1]-c[1];return Math.abs(X*x+Z*y)<w/2+u*.5&&Math.abs(Z*x-X*y)<h/2+u*.4}))},prend=(c,a,w,h)=>pris.push(boite(c,a,w,h));
 // points de niveau : près des angles du terrain, puis en semis régulier sur les espaces dégagés
 const pts=[],b=bbox(T.P),cote=p=>{const z=zTN(p);if(!isFinite(z))return false;const s=nf(z,2),w=s.length*u*.54;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const c=[p[0]+dx*(w/2+u*.7),p[1]+dy*u*1.15];if(libre(p,0,u*.7,u*.7)&&libre(c,0,w,u)){prend(p,0,u*.7,u*.7);prend(c,0,w,u);pts.push({p,z,s,c});return true}}return false};
 const anneau=T.P.map(q=>q[0]),som=anneau.flatMap(r=>{const l=r.slice(0,-1);return l.filter((p,i)=>{const a=l[(i+l.length-1)%l.length],c=l[(i+1)%l.length],g=Math.abs(cross(a,p,c))/(Math.hypot(p[0]-a[0],p[1]-a[1])*Math.hypot(c[0]-p[0],c[1]-p[1])||1);return g>.35})}),loin=(p,d)=>pts.every(q=>Math.hypot(q.p[0]-p[0],q.p[1]-p[1])>d),pas=Math.max(11,Math.min(30,Math.sqrt(T.A/18)));
 const autour=(c,r,d)=>{for(let k=0;k<=r;k+=.8)for(let i=0;i<(k?12:1);i++){const t=i*Math.PI/6+k,p=[c[0]+k*Math.cos(t),c[1]+k*Math.sin(t)];if(loin(p,d)&&inP(p,T.P)&&cote(p))return true}return false};
 for(const p of som)if(loin(p,pas*.7))autour(p,7,pas*.6);
 for(let y=b[1]+pas/2;y<b[3];y+=pas)for(let x=b[0]+pas/2;x<b[2];x+=pas)if(inP([x,y],T.P))autour([x,y],pas*.48,pas*.6);
 // altitude écrite sur chaque courbe, dans le sens de la ligne, à l'endroit dégagé le plus droit
 const et=[];for(const l of N.L){const s=nf(l.z,N.prec),w=s.length*u*.54+u*.4;let best=null;let cu=0;const P=l.p;for(let i=1;i<P.length;i++){cu+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(cu<1.2)continue;cu=0;const c=P[i];if(!inP(c,T.P))continue;let j=i,k=i;while(j>0&&Math.hypot(P[j][0]-c[0],P[j][1]-c[1])<w/2)j--;while(k<P.length-1&&Math.hypot(P[k][0]-c[0],P[k][1]-c[1])<w/2)k++;let a=Math.atan2(P[k][1]-P[j][1],P[k][0]-P[j][0]);if(a>Math.PI/2)a-=Math.PI;if(a<=-Math.PI/2)a+=Math.PI;const ec=Math.max(...P.slice(j,k+1).map(q=>dLine([P[j],P[k]],q)));if(ec>u*.5||!libre(c,a,w,u))continue;const q=ec+Math.abs(dEdge(T,c,true)<4?2:0);if(!best||q<best.q-.05)best={q,c,a}}
  if(best){prend(best.c,best.a,w,u);et.push({c:best.c,a:best.a,s,w,z:l.z})}}
 const o={L:N.L,pts,et,step:N.step};if(memTo.size>6)memTo.delete(memTo.keys().next().value);memTo.set(cle,o);return o}
// niveau du rez-de-chaussée d'un bâtiment
const rdcN=e=>{const a=S.topo&&assise(e);return a?nf(a.z0,2):''};
// ---- écran
function svgTopo(els,cid,txt){if(!S.topo||!topoOn)return'';const o=topoPlan(els,1.25);if(!o)return'';const g=(l,w,x='')=>l.length?`<path d="${l.map(q=>chem(q.p)).join('')}" fill="none" stroke="${TOPC}" stroke-width="${w}" ${x}/>`:'',T1=(c,s,a,z,b)=>`<text x="${c[0].toFixed(2)}" y="${(-c[1]).toFixed(2)}" ${a?`transform="rotate(${(-a*180/Math.PI).toFixed(1)} ${c[0].toFixed(2)} ${(-c[1]).toFixed(2)})"`:''} text-anchor="middle" dominant-baseline="central" font-size="${z}" fill="${TOPC}" stroke="#fff" stroke-width=".45" stroke-linejoin="round" paint-order="stroke"${b?' font-weight="700"':''}>${s}</text>`;
 if(!txt)return`<g pointer-events="none"><g stroke-opacity=".3">${g(o.L,.1)}</g><g clip-path="url(#${cid})">${g(o.L.filter(l=>!l.fort),.11)}${g(o.L.filter(l=>l.fort),.22)}</g></g>`;
 return`<g pointer-events="none">${o.et.map(e=>T1(e.c,e.s,e.a,1.15,1)).join('')}${o.pts.map(p=>`<path d="M${(p.p[0]-.4).toFixed(2)} ${(-p.p[1]).toFixed(2)}h.8m-.4 -.4v.8" stroke="#111" stroke-width=".13" fill="none"/>${T1(p.c,p.s,0,1.2).replace(`fill="${TOPC}"`,'fill="#111"')}`).join('')}</g>`}
// ---- PDF : les courbes, découpées au terrain (clip) ; puis, sans clip, les cotes, posées après les ombres
function pdfTopo(d,F,els,clip){const cotes=!clip;if(!S.topo)return;const sc=F.scale,o=topoPlan(els,2.15*sc/1000);if(!o)return;d.setDrawColor(...rgb(TOPC));const tr=(l,w)=>{if(!l.length)return;d.setLineWidth(w);trace(d,F,l.map(q=>q.p));d.stroke()};
 if(!cotes){d.saveGraphicsState();clip();tr(o.L.filter(l=>!l.fort),.09);tr(o.L.filter(l=>l.fort),.2);d.restoreGraphicsState();return}
 const mm=1000/sc,txt=(c,s,a,z,col,b)=>{const[x,y]=F.to(T.G(c));d.setFont(d.police,b?'bold':'normal');d.setFontSize(z);const w=d.getTextWidth(T1(s)),h=z*.3528*.36;d.setFillColor(...rgb(PAY.herbe));const C=Math.cos(a),n=Math.sin(a),q=[[-w/2-.3,-h-.25],[w/2+.3,-h-.25],[w/2+.3,h+.25],[-w/2-.3,h+.25]].map(([u,v])=>[x+u*C-v*n,y-u*n-v*C]);d.moveTo(...q[0]);for(const p of q.slice(1))d.lineTo(...p);d.close();d.fill();tx(d,s,x-C*w/2+n*h,y+n*w/2+C*h,{z,b,c:col,ang:a*180/Math.PI})};
 for(const e of o.et)txt(e.c,e.s,e.a,5.8,rgb(TOPC),1);for(const p of o.pts){const[x,y]=F.to(T.G(p.p));txt(p.c,p.s,0,6,NOIR);d.setDrawColor(...NOIR);d.setLineWidth(.12);d.line(x-.8,y,x+.8,y);d.line(x,y-.8,x,y+.8)}}
// ---- DXF : courbes à leur altitude, points et textes
function dxfTopo(E,els,tr){const o=topoPlan(els,1);if(!o)return;const g=p=>tr(T.G(p));for(const l of o.L)E.push({t:'pl',l:'TOPO_COURBES',c:0,z:l.z,p:l.p.map(g)});for(const e of o.et)E.push({t:'tx',l:'TOPO_TEXTES',p:g(e.c),s:e.s,h:.8});
 for(const p of o.pts){E.push({t:'pt',l:'TOPO_POINTS',p:g(p.p),z:p.z},{t:'tx',l:'TOPO_TEXTES',p:g([p.c[0]-p.s.length*.27,p.c[1]-.35]),s:p.s,h:.8})}for(const e of els)if((e.t==='col'||e.t==='ind')&&rdcN(e))E.push({t:'tx',l:'TOPO_NIVEAUX_RDC',p:g(glo(e,0,-e.d/4)),s:'RDC '+rdcN(e),h:.8})}
const CAL_TOPO=[['TOPO_COURBES',34],['TOPO_POINTS',7],['TOPO_TEXTES',34],['TOPO_NIVEAUX_RDC',5]];
