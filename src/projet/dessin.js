// Géométrie du plan de masse : des surfaces nettes, calculées une fois et dessinées à l'identique à l'écran, en PDF et en DXF.
// La voirie forme une seule surface, avec un seul contour ; les cheminements s'arrêtent à son bord ; rien ne se superpose.
const PC=polygonClipping,mm3=v=>Math.round(v*1e3)/1e3,poly=P=>[[...P,P[0]].map(p=>p.map(mm3))];
const unir=L=>L.length?PC.union(...L):[],oter=(A,L)=>A.length&&L.length?PC.difference(A,...L):A,croiser=(A,B)=>A.length&&B.length?PC.intersection(A,B):[];
const aire=r=>Math.abs(r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);
// retire les éclats et les points alignés laissés par les opérations
const lisse=r=>{let l=r.slice(0,-1).filter((p,i,a)=>{const q=a[(i+1)%a.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.004});for(let ch=true;ch&&l.length>3;){ch=false;for(let i=0;i<l.length;i++){const a=l[(i+l.length-1)%l.length],b=l[i],c=l[(i+1)%l.length],k=Math.hypot(c[0]-a[0],c[1]-a[1]);if(k<.01||Math.abs(cross(a,c,b))/k<.004){l.splice(i,1);ch=true;break}}}return l};
const net=(M,mini=.15)=>M.map(p=>p.map(lisse).filter((r,i)=>r.length>2&&aire(r)>(i?.4:mini))).filter(p=>p.length);
// bande de largeur w le long d'une ligne ; rond : angles extérieurs arrondis, sinon vifs
function ruban(l,w,rond=true){const o=[];for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;const n=[-(b[1]-a[1])/L*w/2,(b[0]-a[0])/L*w/2];o.push(poly([[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]],[a[0]-n[0],a[1]-n[1]]]));if(rond&&i<l.length-1)o.push(poly(Array.from({length:32},(_,k)=>[b[0]+w/2*Math.cos(k*Math.PI/16),b[1]+w/2*Math.sin(k*Math.PI/16)])))}return o}
const allonge=(l,m0,m1)=>{const f=(p,q,m)=>{const L=Math.hypot(p[0]-q[0],p[1]-q[1])||1;return[p[0]+(p[0]-q[0])/L*m,p[1]+(p[1]-q[1])/L*m]},o=[...l];if(m0)o[0]=f(l[0],l[1],m0);if(m1)o[o.length-1]=f(l[l.length-1],l[l.length-2],m1);return o};
// arrondi de carrefour, finement découpé
const conge=c=>c.arc?[c.arc.C,...Array.from({length:33},(_,k)=>[c.arc.O[0]+c.arc.R*Math.cos(c.arc.a0+c.arc.dt*k/32),c.arc.O[1]+c.arc.R*Math.sin(c.arc.a0+c.arc.dt*k/32)])]:c.P;
// joints de pavés : tous les 50 cm, calés sur les bords de la place
const joints=(q,pas=.5)=>{const f=(a,b,c,d)=>{const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/pas)),m=(p,r,t)=>[p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t];return Array.from({length:n-1},(_,i)=>[m(a,b,(i+1)/n),m(d,c,(i+1)/n)])};return[...f(q[0],q[1],q[2],q[3]),...f(q[1],q[2],q[3],q[0])]};
const memD=new Map;
function dessin(els){const cle=JSON.stringify([els,T.c,T.A,HP.ch,HP.rg,HP.keep,HP.pp]);if(memD.has(cle))return memD.get(cle);
 const A=amen(els),V=els.filter(e=>e.t==='vo'),K=els.filter(e=>e.t==='pk'),Z=els.filter(e=>e.t==='rt'),I=els.filter(e=>e.t==='ind'),ter=T.P.map(p=>p.map(r=>closed(r).map(q=>q.map(mm3)))),bat=els.filter(e=>e.t==='col'||e.t==='ind').flatMap(e=>parts(e).map(q=>poly(foot(q))));
 const places=[];for(const e of K)for(const s of rangs(e))for(let k=0;k<Math.floor(e.w/PL_W+1e-6);k++)if(!A.otee(e,s,k)&&!A.adapte(e,s,k))places.push({P:placeB(e,s,k),e});for(const e of I)for(const p of placesH(e))if(!p.pmr)places.push({P:p.P,e});
 const pl=[...places.map(p=>poly(p.P)),...A.pmr.map(p=>poly(p.P))];
 // voirie : voies prolongées jusqu'à la limite, allées, aires de retournement, arrondis et raccords
 const N=[...V,...K,...Z],rac=[];for(const e of[...K,...V])axeC(e).forEach((p,i,l)=>{if(i&&i<l.length-1)return;const q=l[i?i-1:1],w=largC(e);let b=null;for(const f of N)if(f!==e){const d=f.t==='rt'?dRect(f,p):Math.max(0,dLine(axeC(f),p)-largC(f)/2);if(d<1.3&&(!b||d<b))b=d}if(b!=null)rac.push(...ruban(allonge([q,p],0,b+.3).slice(-2).map((x,j)=>j?x:[p[0]+(q[0]-p[0])*.02,p[1]+(q[1]-p[1])*.02]),w,false))});
 const sur=[...V.flatMap(e=>ruban(allonge(e.pts,dEdge(T,e.pts[0],true)<1.6?2:0,dEdge(T,e.pts[e.pts.length-1],true)<1.6?2:0),e.w)),...K.map(e=>{const v=e.r===1?-PL_L/2:0;return poly(box(e,-e.w/2,v-ALLEE/2,e.w/2,v+ALLEE/2))}),...Z.map(e=>poly(foot(e))),...A.gir.filter(c=>c.ok).map(c=>poly(conge(c))),...rac];
 const R0=sur.length?oter(croiser(unir(sur),ter),pl):[],voirie=net(R0);
 // seuils des maisons, entre les places et la façade
 const f=I.filter(e=>e.f>0).map(e=>poly(box(e,-e.w/2,e.d/2,e.w/2,e.d/2+e.f))),seuils=f.length?net(oter(unir(f),[...pl,...bat,...(R0.length?[R0]:[])]),.3):[];
 // cheminements : arrêtés au bord de la voirie, des places et des façades
 const B=A.chem.flatMap(c=>ruban(allonge(c.pts,.4,.4),c.w)),chemins=B.length?net(oter(croiser(unir(B),ter),[...pl,...bat,...(R0.length?[R0]:[])]),1):[];
 // traversées de la voirie : bandes blanches
 const surR=p=>R0.some(q=>inP(p,q.map(r=>r.slice(0,-1)))),bandes=[],vuT=[];for(const c of A.chem)for(let i=1;i<c.pts.length;i++){const a=c.pts[i-1],b=c.pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<3)continue;const d=[(b[0]-a[0])/L,(b[1]-a[1])/L],at=t=>[a[0]+d[0]*t,a[1]+d[1]*t];let t0=null;for(let t=0;t<=L+.2;t+=.1){const x=t<=L&&surR(at(t));if(x&&t0==null)t0=t;if(!x&&t0!=null){const l=t-t0,m=at(t0+l/2);if(l>3&&!vuT.some(q=>Math.hypot(q[0]-m[0],q[1]-m[1])<4)){vuT.push(m);const n=Math.floor((l-.3)/1),g=(l-(n-.5))/2;for(let k=0;k<n;k++){const u=t0+g+k,w=Math.max(1.25,c.w/2);bandes.push([[u,-w],[u+.5,-w],[u+.5,w],[u,w]].map(([x,y])=>[a[0]+d[0]*x-d[1]*y,a[1]+d[1]*x+d[0]*y]))}}t0=null}}}
 const o={A,places,voirie,seuils,chemins,bandes};if(memD.size>8)memD.delete(memD.keys().next().value);memD.set(cle,o);return o}
