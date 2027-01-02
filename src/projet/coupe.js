// Coupe de principe : terrain naturel (altitudes IGN), adaptation des bâtiments au sol, terrain projeté
// La coupe est décrite en mètres (distance, altitude) puis dessinée à l'écran, dans le PDF et dans le DXF.
const PLATE=.3,SOUS=2.8,TALUS=.5,PLA=.22; // plate-forme sous le rez-de-chaussée, hauteur d'un sous-sol, pente des talus (1 pour 2), épaisseur des planchers
const COU={deb:'#f0d28a',rem:'#dca48c',terre:'#efeae3',tn:'#7a5a35',poche:'#3a3a3a',forme:'#b9b2a6',isol:'#e6d3b1',plaf:'#9aa0a6'};
const zTN=p=>S.topo?bil(S.topo.g,T.G(p)):NaN;
// ---- niveau du rez-de-chaussée : altitude moyenne du terrain sous le bâtiment, plus l'écart choisi (dz)
function assise(e){const Z=[];for(const q of e.ga?[{...e,ga:0}]:parts(e)){const n=Math.max(2,Math.round(q.w)),m=Math.max(2,Math.round(q.d));for(let i=0;i<n;i++)for(let j=0;j<m;j++){const z=zTN(glo(q,(i+.5)/n*q.w-q.w/2,(j+.5)/m*q.d-q.d/2));if(isFinite(z))Z.push(z)}}if(!Z.length)return null;
 const moy=Z.reduce((a,b)=>a+b,0)/Z.length,z0=Math.round((moy+(e.dz||0))*20)/20,ss=e.t==='col'?val(HP.ss,0):0,pf=z0-PLATE-ss*SOUS,A=empE(e)/Z.length,B=foot(e).map(zTN).filter(isFinite),min=Math.min(...Z,...B),max=Math.max(...Z,...B);let deb=0,rem=0;for(const z of Z)z>pf?deb+=(z-pf)*A:rem+=(pf-z)*A;
 return{z0,moy,min,max,ss,pf,deb,rem,aval:z0-min,amont:max-z0}}
const faite=e=>hTot(e,HP);
// ---- tracé : la ligne choisie sur le plan, sinon celle qui coupe le plus de bâtiments en travers du faîtage
const croise=(a,b,p,q)=>{const x=b[0]-a[0],y=b[1]-a[1],u=q[0]-p[0],v=q[1]-p[1],D=x*v-y*u;if(Math.abs(D)<1e-9)return null;const t=((p[0]-a[0])*v-(p[1]-a[1])*u)/D,w=((p[0]-a[0])*y-(p[1]-a[1])*x)/D;return w>=0&&w<=1?t:null};
function traverse(p,d,m=6){const b=[p[0]+d[0],p[1]+d[1]],t=T.E.map(e=>croise(p,b,e.a,e.b)).filter(v=>v!=null);if(t.length<2)return null;const at=v=>[p[0]+d[0]*v,p[1]+d[1]*v];return[at(Math.min(...t)-m),at(Math.max(...t)+m)]}
let memC=null;
function ligneCoupe(o){if(o.cp)return o.cp;const k=JSON.stringify(o.els)+S.parcels[0].id+!!S.topo;if(memC?.k===k)return memC.l;const B=o.els.filter(e=>e.t==='col'||e.t==='ind'),gr=new Map;let best=null;
 for(const e of B)if(!gr.has(e)){const l=[e];gr.set(e,l);if(e.t==='ind')for(let i=0;i<l.length;i++)for(const x of B)if(x.t==='ind'&&!gr.has(x)&&dPoly(foot(l[i]),foot(x))<.15){gr.set(x,l);l.push(x)}}
 const essai=(p,d)=>{const l=traverse(p,d);if(!l)return;let n=0;const vu=new Map;for(const e of B)for(const q of parts(e)){const F=foot(q),t=F.map((a,i)=>croise(l[0],l[1],a,F[(i+1)%4])).filter(v=>v!=null&&v>=0&&v<=1);if(t.length<2)continue;const L=Math.hypot(l[1][0]-l[0][0],l[1][1]-l[0][1])*(Math.max(...t)-Math.min(...t)),c=axes(q.a),tr=Math.abs(axeV(q)||q.w<q.d&&enL(e)?d[0]*c[0]+d[1]*c[1]:-d[0]*c[1]+d[1]*c[0]);if(L>4)vu.set(gr.get(e),Math.max(vu.get(gr.get(e))||0,tr>.95?3:tr>.7?1.2:.8))}for(const v of vu.values())n+=v;
  for(const e of o.els)if((e.t==='pk'||e.t==='vo')&&(e.t==='pk'?[0,1,2,3].some(i=>croise(l[0],l[1],foot(e)[i],foot(e)[(i+1)%4])!=null):e.pts.some((a,i)=>i&&croise(l[0],l[1],e.pts[i-1],a)!=null)))n+=.4;
  const z=[0,.25,.5,.75,1].map(t=>zTN([l[0][0]+(l[1][0]-l[0][0])*t,l[0][1]+(l[1][1]-l[0][1])*t])).filter(isFinite);if(z.length)n+=(Math.max(...z)-Math.min(...z))*.15;if(!best||n>best.n+1e-6)best={n,l}};
 for(const e of B)for(const q of parts(e)){const c=axes(q.a),D=[[-c[1],c[0]],c];for(const d of D)for(const u of[-.25,0,.25])essai(glo(q,u*q.w,u*q.d),d)}
 if(!best){const b=bbox(T.P);essai([(b[0]+b[2])/2,(b[1]+b[3])/2],[1,0])}
 let l=best?.l||[[0,0],[1,0]];if(l[0][0]>l[1][0])l=[l[1],l[0]];l=l.map(p=>p.map(v=>Math.round(v*10)/10));memC={k,l};return l}
// ---- personnages : silhouettes simples en mètres, pieds à l'origine
const PERS={dehors:'#54585c',dedans:'#8d9296'},GROUPES=[[0,1],[2],[1,3],[4],[0,2]];
const memS=[];function silhouette(k){if(memS[k])return memS[k];
 const lisse=P=>{const o=[],n=P.length;for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];for(let j=0;j<3;j++){const t=j/3,f=m=>.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t*t*t);o.push([f(0),f(1)])}}return o},tete=(x,y,a=.085,b=.115)=>Array.from({length:16},(_,i)=>[x+a*Math.cos(i*Math.PI/8),y+b*Math.sin(i*Math.PI/8)]);
 const homme=[tete(0,1.66),lisse([[-.05,1.56],[-.2,1.47],[-.25,1.2],[-.26,.9],[-.22,.8],[-.19,.9],[-.18,1.15],[-.155,1.25],[-.16,.9],[-.15,.5],[-.13,.08],[-.2,.0],[-.04,.0],[-.05,.45],[0,.82],[.05,.45],[.04,0],[.2,0],[.13,.08],[.15,.5],[.16,.9],[.155,1.25],[.18,1.15],[.19,.9],[.22,.8],[.26,.9],[.25,1.2],[.2,1.47],[.05,1.56]])];
 const femme=[tete(0,1.55,.08,.11),tete(.02,1.57,.1,.1),lisse([[-.04,1.46],[-.16,1.37],[-.21,1.12],[-.24,.86],[-.2,.78],[-.16,1.05],[-.11,1.13],[-.17,.85],[-.24,.52],[-.09,.5],[-.09,.25],[-.12,0],[-.02,0],[-.02,.49],[.02,.49],[.02,0],[.12,0],[.09,.25],[.09,.5],[.24,.52],[.17,.85],[.11,1.13],[.16,1.05],[.2,.78],[.24,.86],[.21,1.12],[.16,1.37],[.04,1.46]])];
 const marche=[tete(.05,1.64),lisse([[.01,1.54],[-.1,1.46],[-.14,1.25],[-.24,1.02],[-.3,.86],[-.25,.83],[-.15,1],[-.12,.86],[-.16,.5],[-.34,.1],[-.38,.02],[-.24,0],[-.2,.1],[-.03,.46],[.04,.72],[.14,.45],[.2,.05],[.2,0],[.38,.02],[.3,.1],[.27,.45],[.15,.9],[.16,1.08],[.28,.98],[.33,1.02],[.19,1.22],[.15,1.42],[.09,1.54]])];
 const enfant=homme.map(P=>P.map(([x,y])=>[x*.72,y*.64]));enfant[0]=tete(0,1.1,.085,.1);
 const sac=[...femme,[[.19,.86],[.35,.86],[.37,.55],[.17,.55]]];
 [homme,femme,marche,enfant,sac].forEach((s,i)=>memS[i]=s);return memS[k]}
const zToit=(T2,x)=>{for(let i=1;i<T2.length;i++)if(x<=T2[i][0]+1e-6){const[p,q]=[T2[i-1],T2[i]];return p[1]+(q[1]-p[1])*(x-p[0])/((q[0]-p[0])||1)}return T2[T2.length-1][1]};
// combles : parties où le dessous de la toiture passe au-dessus du faux plafond (y : dessous du faux plafond)
function plafC(T2,ep,y,x0,x1){const zt=x=>{for(let i=1;i<T2.length;i++)if(x<=T2[i][0]+1e-6){const[p,q]=[T2[i-1],T2[i]];return p[1]+(q[1]-p[1])*(x-p[0])/((q[0]-p[0])||1)}return T2[T2.length-1][1]},o=[],n=Math.ceil((x1-x0)/.02);let a=null;for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,k=zt(x)-ep>=y;if(k&&a==null)a=x;if(a!=null&&(!k||i===n)){if(x-a>.6)o.push([a,x]);a=null}}return o}
// cotes d'une maison dessinée en grand : hauteurs libres, planchers, épaisseur de toiture
function coteM(b,bat,t,l,u){b=bat.find(x=>x.e===b.e&&Math.abs(x.a-b.a)<.01);const{e,a,b:z,as,he}=b,z0=as.z0,etg=heE(e.t,HP),gd=b.I&&b.I.g?-1:1,x=b.I?b.I.S(b.I.M.d-.35-u*2.2):a+.35+u*2.6,co='#b3261e',tr=(x,y0,y1)=>{l([[x,y0],[x,y1]],co,.13);for(const y of[y0,y1])l([[x-u*.32,y-u*.32],[x+u*.32,y+u*.32]],co,.25)},v=(x,y0,y1)=>{tr(x,y0,y1);t(x-u*.75,(y0+y1)/2,nf(y1-y0,2),{r:90,z:.9,c:co})},T2=b.toit,pen=penteE(e,HP)*RD,ep=TOITURE/Math.cos(pen),zt=s=>{for(let i=1;i<T2.length;i++)if(s<=T2[i][0]+1e-6){const[p,q]=[T2[i-1],T2[i]];return p[1]+(q[1]-p[1])*(s-p[0])/((q[0]-p[0])||1)}return T2[T2.length-1][1]};
 for(let i=0;i<e.n+(e.c?1:0);i++){const y=z0+i*etg,h=i<e.n-(e.c?0:1)?y+etg-PLA:null;if(h!=null)v(x,y,h);if(h!=null){tr(x+gd*u*2.6,h,h+PLA);t(x+gd*u*3.3,h-u*.75,'Plancher '+nf(PLA*100)+' cm',{a:gd>0?'start':'end',z:.9,c:co})}}
 // dernier étage : hauteur sous faux plafond ; combles : hauteur sous rampant près du faîtage
 const y=z0+(e.c?e.n:e.n-1)*etg,som=T2.reduce((m,p)=>p[1]>m[1]?p:m);if(!e.c){v(x,y,y+PLAF);t(x+gd*u*3.3,y+PLAF+u*.95,'Faux plafond',{a:gd>0?'start':'end',z:.9,c:co})}else{const q=plafC(T2,ep,y+PLAF,a+.35,z-.35)[0],s=q?Math.min(q[1]-u*1.5,som[0]+u*5):som[0]+u*5;v(s,y,q?y+PLAF:zt(s)-ep);if(q)t(som[0],y+PLAF+EPF+u*.95,'Faux plafond',{z:.9,c:co})}
 // hauteur à l'égout, depuis le rez-de-chaussée
 v(b.I?(b.I.g?z+u*4.5:a-u*4.5):z+u*7.5,z0,z0+he);
 // toiture : cote perpendiculaire à la pente
 {const s=a+(som[0]-a)*(b.I&&e.c?.8:.52),y1=zt(s),g=som[0]>s?1:-1,n=[-Math.sin(pen)*g,Math.cos(pen)],q=[s-n[0]*TOITURE,y1-n[1]*TOITURE];l([[s+n[0]*u*3.2,y1+n[1]*u*3.2],q],co,.13);for(const p of[[s,y1],q])l([[p[0]-u*.32,p[1]-u*.32],[p[0]+u*.32,p[1]+u*.32]],co,.25);t(s+n[0]*u*3.6,y1+n[1]*u*3.2+u*.7,'Charpente + couverture '+nf(TOITURE*100)+' cm',{a:g>0?'end':'start',c:co})}}
// ---- calcul de la coupe
function coupe(o){const els=o.els,[A,Z]=ligneCoupe(o),L=Math.hypot(Z[0]-A[0],Z[1]-A[1])||1,d=[(Z[0]-A[0])/L,(Z[1]-A[1])/L],at=s=>[A[0]+d[0]*s,A[1]+d[1]*s],plat=!S.topo;
 const ds=.1,N=Math.round(L/ds),tn=new Array(N+1);for(let i=0;i<=N;i++)tn[i]=plat?0:zTN(at(i*ds));
 // hors du relevé : altitude la plus proche connue
 {let v=tn.find(isFinite)??0;for(let i=0;i<=N;i++)isFinite(tn[i])?v=tn[i]:tn[i]=v;}
 const TNs=s=>{const u=Math.max(0,Math.min(N,s/ds)),i=Math.min(N-1,Math.floor(u));return tn[i]+(tn[i+1]-tn[i])*(u-i)};
 const lim=T.E.map(e=>({s:croise(A,Z,e.a,e.b),v:e.v})).filter(x=>x.s!=null&&x.s>=0&&x.s<=1).map(x=>({...x,s:x.s*L})).sort((a,b)=>a.s-b.s),dedans=s=>inP(at(s),T.P);
 // bâtiments coupés : intervalles exacts, profil du toit entre les points remarquables
 const bat=[];for(const e of els)if(e.t==='col'||e.t==='ind'){const F=foot(e.ga?{...e,ga:0}:e),t=toit(e),X=F.map((p,i)=>croise(A,Z,p,F[(i+1)%F.length])).filter(v=>v!=null).map(v=>v*L).sort((a,b)=>a-b),K=t.ar.flatMap(l=>l.map((p,i)=>i?croise(A,Z,l[i-1],p):null)).filter(v=>v!=null).map(v=>v*L),as=plat?{z0:0,min:0,max:0,moy:0,ss:e.t==='col'?val(HP.ss,0):0,aval:0,amont:0,deb:0,rem:0}:assise(e);if(!as)continue;
  const he=hBat(e,HP),hf=faite(e),haut=s=>{const p=at(s);let h=0;for(const[i,q]of parts(e).entries()){const[u,v]=loc(q,p),lon=enL(e)?i===1:axeV(q),tr=(lon?q.w:q.d)/2,x=Math.abs(lon?u:v);if(Math.abs(u)<=q.w/2+.02&&Math.abs(v)<=q.d/2+.02||enL(e)&&x<=tr&&Math.abs(lon?v:u)<=(lon?q.d:q.w)/2+e.d/2&&inPoly(p,F))h=Math.max(h,(hf-he)*(1-x/tr))}return he+Math.max(0,h)};
  for(let i=0;i+1<X.length;i++){const a=X[i],b=X[i+1];if(b-a<.3||!inPoly(at((a+b)/2),F)||a<0||b>L)continue;const P=[a+.001,...K.filter(k=>k>a+.05&&k<b-.05),b-.001].sort((x,y)=>x-y);const rec=[];if(t.plat&&t.att){const Y=t.att.map((p,i)=>croise(A,Z,p,t.att[(i+1)%t.att.length])).filter(v=>v!=null).map(v=>v*L).sort((p,q)=>p-q);for(let k=0;k+1<Y.length;k++)if(Y[k+1]-Y[k]>.5&&Y[k]>=a-.01&&Y[k+1]<=b+.01&&inPoly(at((Y[k]+Y[k+1])/2),t.att))rec.push([Y[k],Y[k+1]])}
   bat.push({e,a,b,as,he,hf,plat:t.plat,rec,toit:t.plat?[[a,as.z0+he+RELEVE],...rec.flatMap(([p,q])=>[[p,as.z0+hf],[q,as.z0+hf]]),[b,as.z0+he+RELEVE]]:P.map(s=>[s,as.z0+haut(s)])})}}
 bat.sort((x,y)=>x.a-y.a);
 // garages en saillie, d'un seul niveau
 const gar=[];for(const e of els)if(e.ga){const q=garage(e),F=foot(q),X=F.map((p,i)=>croise(A,Z,p,F[(i+1)%4])).filter(v=>v!=null).map(v=>v*L).sort((a,b)=>a-b),as=plat?{z0:0}:assise(e);if(as&&X.length>1&&X[X.length-1]-X[0]>.3&&X[0]>0&&X[X.length-1]<L)gar.push({e,a:X[0],b:X[X.length-1],as})}
 // nature du sol le long de la coupe
 const sol=s=>{const p=at(s);if(!dedans(s))return'x';if([...bat,...gar].some(b=>s>=b.a&&s<=b.b))return'b';for(const e of els){if((e.t==='pk'||e.t==='rt')&&dRect(e,p)===0||e.t==='ind'&&surDev(e,p)||e.t==='vo'&&dLine(e.pts,p)<=e.w/2)return'v'}return'l'};
 const cl=Array.from({length:N+1},(_,i)=>sol(i*ds)),runs=[];for(let i=0;i<=N;i++){const q=runs[runs.length-1];q&&q.k===cl[i]?q.j=i:runs.push({k:cl[i],i,j:i})}
 // un vide de moins de 40 cm entre deux sols revêtus ou contre une façade n'est pas un espace vert
 for(let r=1;r<runs.length-1;r++)if(runs[r].k==='l'&&runs[r].j-runs[r].i<4&&[runs[r-1].k,runs[r+1].k].includes('v'))runs[r].k='v';
 for(let r=runs.length-1;r>0;r--)if(runs[r].k===runs[r-1].k&&runs[r].k==='v'){runs[r-1].j=runs[r].j;runs.splice(r,1)}
 const tp=[...tn],bAt=s=>[...bat,...gar].find(b=>s>=b.a-.06&&s<=b.b+.06),murs=[];
 const seuil=(r,c)=>{const q=runs[r];if(!q||q.k!=='b')return null;return bAt((c?q.i:q.j)*ds)?.as.z0??null};
 runs.forEach((r,n)=>{if(r.k==='b'){for(let i=r.i;i<=r.j;i++)tp[i]=bAt(i*ds)?.as.z0??tn[i];return}if(r.k!=='v')return;
  const w=(r.j-r.i)*ds||ds,za=seuil(n-1,0),zb=seuil(n+1,1),G=.06;let p,q;
  if(za!=null&&zb!=null){p=za-.1;q=zb-.1}else{let sx=0,sy=0,sxx=0,sxy=0,m=0;for(let i=r.i;i<=r.j;i++){const x=(i-r.i)*ds;sx+=x;sy+=tn[i];sxx+=x*x;sxy+=x*tn[i];m++}const D=m*sxx-sx*sx,k=Math.max(-G,Math.min(G,D?(m*sxy-sx*sy)/D:0)),c=sy/m-k*sx/m;p=c;q=c+k*w;const cale=(z0,z1)=>Math.max(z0-G*w,Math.min(z0+G*w,z1));if(za!=null){p=za-.1;q=cale(p,q)}else if(zb!=null){q=zb-.1;p=cale(q,p)}}
  r.p=(q-p)/w;for(let i=r.i;i<=r.j;i++)tp[i]=p+(q-p)*(i-r.i)*ds/w});
 // espaces libres : le terrain rejoint le niveau naturel par des talus ; sans la place, un soutènement
 runs.forEach((r,n)=>{if(r.k!=='l')return;const anc=(q,c)=>!q?null:q.k==='b'?{z:(bAt((c?q.i:q.j)*ds)?.as.z0??0)-.15,r:1.2}:q.k==='v'?{z:tp[c?q.i:q.j],r:.5}:{z:tn[c?r.j:r.i],r:0,lim:1},g=anc(runs[n-1],0),h=anc(runs[n+1],1);
  for(let i=r.i;i<=r.j;i++){let lo=-1/0,hi=1/0;const C=[[g,(i-r.i)*ds],[h,(r.j-i)*ds]].filter(c=>c[0]);for(const[c,x]of C){const y=Math.max(0,x-c.r)*TALUS;lo=Math.max(lo,c.z-y);hi=Math.min(hi,c.z+y)}
   if(lo<=hi)tp[i]=Math.max(lo,Math.min(hi,tn[i]));else{const F=C.filter(c=>!c[0].lim),x=F.length===1?F[0]:C.sort((a,b)=>a[1]-b[1])[0],y=Math.max(0,x[1]-x[0].r)*TALUS;tp[i]=Math.max(x[0].z-y,Math.min(x[0].z+y,tn[i]))}}});
 for(let i=1;i<=N;i++)if(cl[i]!=='b'&&cl[i-1]!=='b'&&Math.abs(tp[i]-tp[i-1])>.25)murs.push({s:i*ds,a:Math.min(tp[i],tp[i-1]),b:Math.max(tp[i],tp[i-1])});
 // un bord de voie ou d'espace libre plus haut ou plus bas que le sol de l'immeuble voisin
 const J=l=>{const x=l.filter(isFinite);return x.length?[Math.min(...x),Math.max(...x)]:[0,0]},[z1,z2]=J([...tn,...tp,...bat.flatMap(b=>[b.as.z0-PLATE-b.as.ss*SOUS])]),top=Math.max(z2+(plat?3:Math.max(3,val(R().h,0),val(R().hf,0))),...bat.flatMap(b=>b.toit.map(p=>p[1])));
 return{A,Z,d,L,N,ds,at,tn,tp,cl,runs,lim,bat,gar,murs,plat,bas:z1,top,TNs}}
// ---- dessin : liste d'éléments simples ; u = hauteur d'un texte courant en mètres
function dessinCoupe(o,u,{plu=true,det=null}={}){const c=coupe(o),O=[],{ds,N,tn,tp,bat,L}=c,f=(p,fi,x={})=>O.push({k:'f',p,f:fi,...x}),l=(p,co='#111111',w=.15,x={})=>O.push({k:'l',p,c:co,w,...x}),t=(x,y,s,x2={})=>O.push({k:'t',x,y,s:String(s),z:1,a:'middle',c:'#111111',...x2}),n2=z=>nf(z,2);
 const allege=P=>{const o=[P[0]];for(let i=1;i<P.length-1;i++){const a=o[o.length-1],b=P[i],e=P[i+1];if(Math.abs((b[0]-a[0])*(e[1]-a[1])-(b[1]-a[1])*(e[0]-a[0]))>.004*Math.hypot(e[0]-a[0],e[1]-a[1]))o.push(b)}o.push(P[P.length-1]);return o},ligne=Q=>allege(Q.map((z,i)=>[i*ds,z])),fond=c.bas-(det?8:Math.max(1.2,u*1.6));
 const Lg=(s,i)=>Math.max(0,Math.min(N,Math.round(s/ds)));
 // arrière-plan : arbres proches de la coupe
 {const pris=[];for(const a of [...paysage(o.els).arbres].sort((p,q)=>q.r-p.r)){const x=a.x-c.A[0],y=a.y-c.A[1],s=x*c.d[0]+y*c.d[1],e=Math.abs(-x*c.d[1]+y*c.d[0]);if(e>7||s<1||s>L-1||pris.some(q=>Math.abs(q-s)<3.4)||bat.some(b=>s>b.a-a.r*.6&&s<b.b+a.r*.6)||c.cl[Lg(s)]!=='l')continue;pris.push(s);const z=tp[Lg(s)],h=5.2+alea(a.k)*2;l([[s,z],[s,z+h*.6]],'#6b5a45',.3);f(rond(s,z+h*.68,a.r*.95),PAY.arbre,{o:.62,c:PAY.trait,w:.08});for(const g of entailles({x:s,y:z+h*.68,r:a.r*.95,k:a.k}))l(g,PAY.trait,.06)}}
 // sol : terre, déblais et remblais
 f([[0,fond],...ligne(tp.map((z,i)=>Math.min(z,tn[i]))),[N*ds,fond]],COU.terre);
 for(const[co,si]of[[COU.deb,1],[COU.rem,-1]]){let q=null;const fin=()=>{if(q&&q.length>2){const P=q.map(i=>[i*ds,tn[i]]),Q=q.map(i=>[i*ds,tp[i]-(c.cl[i]==='b'?PLATE:0)]);f([...allege(P),...allege(Q).reverse()],co)}q=null};for(let i=0;i<=N;i++){const y=tp[i]-(c.cl[i]==='b'?PLATE:0);if((tn[i]-y)*si>.02)(q=q||[]).push(i);else fin()}fin()}
  // le gabarit du PLU passera derrière les bâtiments
 const rang=O.length;
 for(const b of bat)b.I=intM(b,c,o.els);
 for(const{e,a,b,as}of c.gar){if(bat.some(x=>x.e===e&&x.I?.gar))continue;const y=as.z0,P=(x0,y0,x1,y1)=>f([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],COU.poche);f([[a,y],[b,y],[b,y+GAR.h],[a,y+GAR.h]],'#ffffff',{c:'#111111',w:.25});P(a,y-PLA,b,y);P(a,y+GAR.h-PLA,b,y+GAR.h);P(a,y,a+.2,y+GAR.h);P(b-.2,y,b,y+GAR.h)}
 // bâtiments
 for(const b of bat){const{e,a,b:z,as,he}=b,z0=as.z0,mur=.35,in1=a+mur,in2=z-mur,n=e.n+as.ss,bas=z0-as.ss*SOUS;
  if(as.ss)f([[a,bas-PLATE],[z,bas-PLATE],[z,z0],[a,z0]],'#ffffff');f(b.plat?[[a,z0],[z,z0],[z,z0+he],[a,z0+he]]:[[a,z0],[z,z0],...[...b.toit].reverse()],'#ffffff',{c:'#111111',w:.25});
  const P=(x0,y0,x1,y1)=>f([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],COU.poche);
  f([[a,bas-PLATE],[z,bas-PLATE],[z,bas-PLA],[a,bas-PLA]],COU.forme);P(a,bas-PLA,z,bas);for(let i=1;i<=as.ss;i++)P(a,z0-(i-1)*SOUS-PLA,z,z0-(i-1)*SOUS);
  // maison sans combles : pas de plancher haut, la toiture ferme directement l'étage
  const etg=heE(e.t,HP),ramp=e.t==='ind'&&!b.plat,libre=ramp&&!e.c;if(!b.I)for(let i=1;i<=(libre?e.n-1:e.n);i++)P(a,z0+i*etg-PLA,z,z0+i*etg);
  if(b.I){b.libre=libre;const E1=TOITURE/Math.cos(penteE(e,HP)*RD);dessinInt(b,b.I,{f,l,t,u,det:det&&det.e===e,zt:s=>zToit(b.toit,s)-E1})}
  if(libre)f([[in1,z0+(e.n-1)*etg+PLAF],[in2,z0+(e.n-1)*etg+PLAF],[in2,z0+(e.n-1)*etg+PLAF+EPF],[in1,z0+(e.n-1)*etg+PLAF+EPF]],COU.plaf,{c:'#111111',w:.08});
  if(!b.I){P(a,bas,in1,z0+he);P(in2,bas,z,z0+he)}
  for(const x of[a,in2])P(x-.1,bas-PLATE-.5,x+mur+.1,bas-PLATE);
  const T2=b.toit,ep=ramp?TOITURE/Math.cos(penteE(e,HP)*RD):.28;
  // toit terrasse : relevés d'étanchéité de 40 cm en rive, attique en retrait
  if(b.plat){const rel=(x0,x1,y)=>{P(x0,y,x0+.2,y+RELEVE);P(x1-.2,y,x1,y+RELEVE);l([[x0+.2,y+.07],[x1-.2,y+.07]],'#111111',.1)};if(!b.rec.length)rel(a,z,z0+he);else{rel(a,b.rec[0][0]+.2,z0+he);rel(b.rec[b.rec.length-1][1]-.2,z,z0+he);for(const[p,q]of b.rec){const y=b.ft0=as.z0+b.hf-RELEVE;f([[p,z0+he],[q,z0+he],[q,y],[p,y]],'#ffffff',{c:'#111111',w:.25});P(p,z0+he,p+mur,y);P(q-mur,z0+he,q,y);P(p,y-PLA,q,y);rel(p,q,y)}}}
  else if(ramp){
   // charpente et isolant entre deux peaux : couverture et plafond rampant ; dans des combles, le rampant s'arrête au plancher
   const bd=(h0,h1,x0,x1,co)=>{const S0=T2.map(p=>p[0]).filter(x=>x>x0&&x<x1),zt=x=>{for(let i=1;i<T2.length;i++)if(x<=T2[i][0]+1e-6){const[p,q]=[T2[i-1],T2[i]];return p[1]+(q[1]-p[1])*(q[0]-p[0]?(x-p[0])/(q[0]-p[0]):0)}return T2[T2.length-1][1]},X=[x0,...S0,x1],mi=libre?-1/0:z0+e.n*etg;if(!libre)for(const h of[h0,h1])for(let i=1;i<X.length;i++){const p=zt(X[i-1])-h,q=zt(X[i])-h;if((p-mi)*(q-mi)<0)X.splice(i,0,X[i-1]+(X[i]-X[i-1])*(mi-p)/(q-p)),i++}f([...X.map(x=>[x,Math.max(mi,zt(x)-h0)]),...[...X].reverse().map(x=>[x,Math.max(mi,zt(x)-h1)])],co)},k=ep/TOITURE;
   bd(0,ep,a,z,COU.isol);bd(0,.1*k,a,z,COU.poche);bd(ep-.03*k,ep,in1,in2,COU.poche);l(T2.map(p=>[p[0],p[1]]),'#111111',.2);if(b.I)toitM(b,b.I,{f,l,zh:s=>zToit(T2,s),zb:s=>zToit(T2,s)-ep})}
  else f([...T2,...[...T2].reverse().map(p=>[p[0],Math.max(z0+he-.02,p[1]-ep)])],COU.poche);
  // faux plafond des combles, entre les deux rampants
  const sc=z0+e.n*etg,pfc=e.c&&!b.plat?plafC(T2,ep,sc+PLAF,in1,in2):[];for(const[p,q]of pfc)f([[p,sc+PLAF],[q,sc+PLAF],[q,sc+PLAF+EPF],[p,sc+PLAF+EPF]],COU.plaf,{c:'#111111',w:.08});
  const mi=(a+z)/2,zt=Math.min(1,(z-a)/u/9),h=Math.min(1,etg/u/2.6);
  const dt=b.I&&det&&det.e===e,xl=b.I&&b.I.gar?b.I.S(7.1):mi,zl=b.I&&b.I.gar?.55/zt:1;if(b.I?.gar&&!dt&&u<1)t(b.I.S(1.7),z0+1.2,'Garage',{z:h*.6});
  for(let i=0;i<e.n;i++)if(!dt)t(i?mi:xl,z0+i*etg+(libre&&i===e.n-1?PLAF:etg-PLA)/2,i?'R+'+i:'RDC  '+n2(z0),{z:h*zt*(i?1:Math.min(1,zl))});else if(!i)t(b.I.S(b.I.k==='g'?7.14:6.67),z0+2-u*1.2,'RDC '+n2(z0),{z:.9});for(let i=1;i<=as.ss;i++)t(mi,z0-i*SOUS+(SOUS-PLA)/2,'Sous-sol',{z:h*zt});
  const ft=Math.max(...T2.map(p=>p[1]));if(b.plat)for(const[p,q]of b.rec)t((p+q)/2,z0+he+(b.hf-he-RELEVE-PLA)/2,'Attique',{z:h*Math.min(1,(q-p)/u/5)});else if(!dt&&e.c&&ft-z0-he>1.6){const s=ramp?z0+e.n*etg:z0+he;t(mi,pfc.length?s+PLAF/2:s+(ft-s-(ramp?ep:0))*(ramp?.42:.36),'Combles',{z:h*zt*.9})}
  b.ft=ft;const num=o.els.filter(x=>x.t==='ind').indexOf(e)+1;t(mi,ft+u*.95,e.t==='col'?'Bât. '+lettre(o.els.filter(x=>x.t==='col').indexOf(e)):(z-a>u*5.5?'Maison ':'')+num,{b:1,h:1})}
 // maisons mitoyennes coupées dans leur longueur : un seul repère d'altitude par côté libre
 bat.forEach((b,i)=>{const s=bat[i+1],p=bat[i-1],br=(x0,x1)=>c.lim.some(l=>l.s>x0&&l.s<x1),D=(!s||s.a-b.b>u*7)&&!br(b.b,b.b+u*6),G=(!p||b.a-p.b>u*(p&&!D?7:13))&&!br(b.a-u*6,b.a);if(!D&&!G)return;const g=D?1:-1,x=(D?b.b:b.a)+g*u*.35;for(const[z,no]of[[b.as.z0+b.he+(b.plat?RELEVE:0),b.plat?'acrotère':'égout'],[b.ft,b.plat?'sommet':'faîtage']]){if((no==='faîtage'||no==='sommet')&&z-b.as.z0-b.he<u*1.3)continue;l([[no==='égout'||no==='acrotère'?(D?b.b:b.a):b.plat&&b.rec.length?(D?b.rec[b.rec.length-1][1]:b.rec[0][0]):(b.a+b.b)/2,z],[x+g*u*5.4,z]],'#111111',.08,{d:[.6,.6]});t(x,z+u*.55,no+' '+n2(z),{a:D?'start':'end',z:.8,h:1})}});
 // terrain projeté et terrain naturel
 {let q=[];const fin=()=>{if(q.length>1)l(allege(q),'#111111',.45);q=[]};for(let i=0;i<=N;i++)c.cl[i]==='b'?fin():q.push([i*ds,tp[i]]);fin()}
 l(ligne(tn),COU.tn,.25,{d:[1.8,.8]});
 for(const m of c.murs)f([[m.s-.12,m.a-.6],[m.s+.12,m.a-.6],[m.s+.12,m.b+.1],[m.s-.12,m.b+.1]],COU.poche);
 for(const r of c.runs)if(r.k==='v'&&(r.j-r.i)*ds>u*7){const m=Math.round((r.i+r.j)/2);t(m*ds,tp[m]+u*.8,(r.j-r.i)*ds>u*14?'Voie et stationnement '+nf(Math.abs(r.p)*100,1)+' %':nf(Math.abs(r.p)*100,1)+' %',{z:.8})}
 // personnages : dehors, par petits groupes sur les espaces libres et les voies ; dedans, un niveau sur deux environ
 {const per=(s,z,k,m,co)=>{for(const P of silhouette(k))f(P.map(q=>[s+q[0]*m,z+q[1]]),co,{ly:'COUPE_PERSONNAGES'})};let k=0;
  const Lb=c.runs.filter(r=>(r.k==='l'||r.k==='v')&&(r.j-r.i)*ds>4).sort((a,b)=>(b.j-b.i)-(a.j-a.i)).slice(0,5).sort((a,b)=>a.i-b.i);
  for(const r of Lb){const w=(r.j-r.i)*ds,g=GROUPES[k%GROUPES.length],s0=r.i*ds+w*(k%2?.74:.2);let x=Math.max(r.i*ds+.6,Math.min(r.j*ds-.6-g.length*.75,s0));g.forEach((q,n)=>{const s=x+n*.72;per(s,tp[Lg(s)],q,(k+n)%2?-1:1,PERS.dehors)});k++}
  const nb=bat.reduce((s,b)=>s+b.e.n,0),un=nb>10?3:2;let j=0;for(const b of bat){const{e,a,b:z,as,he}=b,etg=heE(e.t,HP);if(z-a<4.5)continue;for(let i=0;i<e.n+(e.c&&(b.plat||b.hf-he>3)?1:0);i++){j++;if(det&&b.I&&b.e===det.e){if(i<2)for(const[y,q,m]of i?[[2.5,4,1],[3.2,3,-1]]:[[b.I.k==='g'?5.85:5.95,0,1]])per(b.I.S(y),as.z0+i*etg,q,m,PERS.dedans);continue}if(b.I?.gar&&!i)continue;if(det?0:j%un)continue;const x=a+(z-a)*(i===e.n?(b.plat?.36:.27):j%4<2?.27:.74);if(i===e.n&&b.plat&&!b.rec.some(([p,q])=>x>p+.6&&x<q-.6))continue;const q=det?(i?4:0):[0,1,4,2][j%4];per(x,as.z0+i*etg,q,j%3?1:-1,PERS.dedans);if(det&&i===1)per(x+(e.c?.7:.75),as.z0+i*etg,3,-1,PERS.dedans)}}}
 // gabarit du PLU au-dessus du terrain naturel, entre les limites
 const G=[],ty=[...new Set(bat.map(b=>b.e.t))],H=[];for(const k of ty.length?ty:['col'])for(const[h,no]of[[htR(k,R(),HP),'Hauteur maximale'],[hfR(k,R(),HP),toitK(k,HP)==='attique'?'Acrotère':'Égout ou façade']])if(h!=null&&!H.some(x=>x[0]===h))H.push([h,no]);const i0=c.cl.findIndex(k=>k!=='x'),i1=c.cl.length-1-[...c.cl].reverse().findIndex(k=>k!=='x');if(i0>=0){const a=i0*ds,b=i1*ds;for(const x of c.lim){const i=Lg(x.s),y=Math.max(tn[i],tp[i]);l([[x.s,Math.min(tn[i],tp[i])-u*1.2],[x.s,c.top+u*2.4]],PAY.lim,.3,{d:x.v?null:[3,.8,.6,.8]})}
  const g=c.lim.find(x=>Math.abs(x.s-a)<.3),h=c.lim.find(x=>x!==g&&Math.abs(x.s-b)<.3);if(g)t(g.s-u*.4,c.top+u*1.7,g.v?'Limite sur voie':'Limite séparative',{a:'end',z:.85,c:PAY.lim});if(h)t(h.s+u*.4,c.top+u*1.7,h.v?'Limite sur voie':'Limite séparative',{a:'start',z:.85,c:PAY.lim});
  if(plu&&!c.plat)for(const[h,no]of H){const P=[];for(let i=Lg(a);i<=Lg(b);i++)P.push([i*ds,tn[i]+h]);if(P.length>1){l(allege(P),PAY.env,.15,{d:[1.6,.9]});G.push(O.pop());if(det)t(det.a-2.2-u*1.5,P[Math.max(0,Math.min(P.length-1,Lg(det.a-3)-Lg(a)))][1]+u*1.7,no+' '+nf(h,h%1?1:0)+' m',{z:.9,c:PAY.env});t(a-u*.4,P[0][1]-u*.3,no+' '+nf(h,h%1?1:0)+' m',{a:'end',z:.8,c:PAY.env})}}}
 O.splice(rang,0,...G);
 if(det){coteM(det,bat,t,l,u);return{c,O,cadre:[0,c.bas-4,L,c.top+2]}}
 // altitudes et distances sous la coupe
 const K=[...c.lim.map(x=>({s:x.s,q:3})),...bat.flatMap(b=>[{s:b.a,q:2,z:b.as.z0},{s:b.b,q:2,z:b.as.z0}]),...c.runs.filter(r=>r.k==='v').flatMap(r=>[{s:r.i*ds,q:1},{s:r.j*ds,q:1}])].sort((a,b)=>b.q-a.q),pr=[];for(const k of K)if(!pr.some(p=>Math.abs(p.s-k.s)<u*3.6))pr.push(k);pr.sort((a,b)=>a.s-b.s);
 const y0=fond-u*.6,lg=u*1.7,noms=['Terrain naturel','Terrain projeté','Distances'];noms.forEach((s,i)=>{t(-u*.6,y0-lg*(i+.6),s,{a:'end',z:.85,b:1});l([[-u*9,y0-lg*i],[L,y0-lg*i]],'#111111',.08)});l([[-u*9,y0-lg*3],[L,y0-lg*3]],'#111111',.08);
 pr.forEach((k,i)=>{const j=Lg(k.s);l([[k.s,y0],[k.s,y0-lg*3]],'#999999',.06);const e=x=>c.plat?'-':n2(x);t(k.s,y0-lg*.6,e(tn[j]),{z:.8,h:1});t(k.s,y0-lg*1.6,e(k.z??tp[j]),{z:.8,h:1});if(i)t((k.s+pr[i-1].s)/2,y0-lg*2.6,nf(k.s-pr[i-1].s,1),{z:.8})});
 const y=c.top+u*2.4;t(0,y+u*.4,'A',{b:1,z:1.6});t(L,y+u*.4,"A'",{b:1,z:1.6});
 return{c,O,cadre:[-u*9.6,y0-lg*3-u*.4,L+u*1.5,y+u*2]}}
// ---- écran
const svgO=(O,u,mm)=>{const pt=p=>p.map(q=>q[0].toFixed(2)+','+(-q[1]).toFixed(2)).join(' ');return O.map(q=>q.k==='f'?`<polygon points="${pt(q.p)}" fill="${q.f}"${q.o?` fill-opacity="${q.o}"`:''}${q.c?` stroke="${q.c}" stroke-width="${q.w*mm}"`:''}/>`:q.k==='l'?`<polyline points="${pt(q.p)}" fill="none" stroke="${q.c}" stroke-width="${q.w*mm*1.3}"${q.d?` stroke-dasharray="${q.d.map(v=>v*mm).join(' ')}"`:''}/>`:`<text x="${q.x}" y="${-q.y}" font-size="${q.z*u}" text-anchor="${q.a}" dominant-baseline="central"${q.r?` transform="rotate(${-q.r} ${q.x} ${-q.y})"`:''} fill="${q.c}"${q.b?' font-weight="700"':''}${q.h||q.z===undefined?` stroke="#fff" stroke-width="${u*.18}" paint-order="stroke"`:''}>${esc(q.s)}</text>`).join('')};
function svgCoupe(o,W,H){const e=coupe(o),k=Math.max((e.L+10)/W,(e.top-e.bas+14)/H),u=k*12.5,D=dessinCoupe(o,u),[x0,y0,x1,y1]=D.cadre,mm=u/2.6;
 return`<svg viewBox="${x0} ${-y1} ${x1-x0} ${y1-y0}" role="img" aria-label="Coupe de principe">${svgO(D.O.map(q=>({...q,h:1})),u,mm)}</svg>`}
// repère de la coupe sur le plan masse
function traitCoupe(o){const[a,b]=ligneCoupe(o),L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[-d[1],d[0]];return{a,b,d,n}}
function svgTrait(o,k){const{a,b,d,n}=traitCoupe(o),y=q=>-q[1],e=(p,s,i)=>{const f=[p[0]+n[0]*2.2,p[1]+n[1]*2.2],x=[p[0]-d[0]*2.2*i,p[1]-d[1]*2.2*i];return`<polygon points="${pj([f,[p[0]+d[0]*.8,p[1]+d[1]*.8],[p[0]-d[0]*.8,p[1]-d[1]*.8]])}" fill="#111"/><text x="${x[0]}" y="${y(x)}" text-anchor="middle" dominant-baseline="central" font-size="2.4" font-weight="700" stroke="#fff" stroke-width=".5" paint-order="stroke">${k?'':s}</text>`};
 return`<line x1="${a[0]}" y1="${y(a)}" x2="${b[0]}" y2="${y(b)}" stroke="#111" stroke-width=".2" stroke-dasharray="4 .8 .8 .8" pointer-events="none"/>${e(a,'A',1)}${e(b,"A'",-1)}${k?`<line data-cp="m" x1="${a[0]}" y1="${y(a)}" x2="${b[0]}" y2="${y(b)}" stroke="#000" stroke-opacity="0" stroke-width="${10*k}" style="cursor:move"/>`+[['a',a],['b',b]].map(([m,p])=>`<circle data-cp="${m}" cx="${p[0]}" cy="${y(p)}" r="${10*k}" fill="#fff" stroke="#111" stroke-width="${2*k}" style="cursor:grab"><title>Déplacer la coupe</title></circle><text x="${p[0]}" y="${y(p)}" text-anchor="middle" dominant-baseline="central" font-size="${10*k}" font-weight="700" pointer-events="none">${m==='a'?'A':"A'"}</text>`).join(''):''}`}
// ---- PDF
function pdfO(d,O,X,Y,zf){const tr=(p,c)=>{p.forEach((q,i)=>i?d.lineTo(X(q[0]),Y(q[1])):d.moveTo(X(q[0]),Y(q[1])));if(c)d.close()};
 for(const q of O){if(q.k==='f'){d.setFillColor(...rgb(q.f));if(q.c){d.setDrawColor(...rgb(q.c));d.setLineWidth(q.w)}const g=()=>{tr(q.p,1);q.c?d.fillStroke():d.fill()};q.o?alpha(d,q.o,g):g()}else if(q.k==='l'){d.setDrawColor(...rgb(q.c));d.setLineWidth(q.w);d.setLineDashPattern(q.d||[],0);tr(q.p);d.stroke();d.setLineDashPattern([],0)}
  else if(q.r){const z=q.z*zf;d.setFont(d.police,'normal');d.setFontSize(z);tx(d,q.s,X(q.x)+z*.125,Y(q.y)+d.getTextWidth(T1(q.s))/2,{z,c:rgb(q.c),ang:90})}
  else{const z=q.z*zf,x=X(q.x),y=Y(q.y)+z*.125;if(q.h){d.setFont(d.police,'normal');d.setFontSize(z);const w=d.getTextWidth(T1(q.s))+.8;d.setFillColor(255,255,255);d.rect(q.a==='start'?x-.4:q.a==='end'?x-w+.4:x-w/2,y-z*.3,w,z*.36,'F')}tx(d,q.s,x,y,{z,b:q.b,a:{start:'left',middle:'center',end:'right'}[q.a],c:rgb(q.c)})}}}
function pdfCoupe(d,o,f){const e=coupe(o),u=s=>2.5*s/1000,sc=[100,200,250,300,400,500,750,1000].find(s=>{const D=dessinCoupe(o,u(s)).cadre;return(D[2]-D[0])*1000/s<=f.w&&(D[3]-D[1])*1000/s<=f.h})||1500,D=dessinCoupe(o,u(sc)),[x0,y0,x1,y1]=D.cadre,m=1000/sc,ox=f.x+(f.w-(x1-x0)*m)/2,oy=f.y+(f.h-(y1-y0)*m)/2,X=x=>ox+(x-x0)*m,Y=y=>oy+(y1-y)*m;pdfO(d,D.O,X,Y,u(sc)*m/.3528);
 return{sc,c:D.c}}
const lgSol=o=>{const B=o.els.filter(e=>e.t==='col'||e.t==='ind');return B.map(e=>({e,n:nomE(o.els,e),s:assise(e)})).filter(x=>x.s)};
// remarques sur l'adaptation au sol
function avisSol(o){const l=lgSol(o),r=[];const fort=l.filter(x=>x.s.max-x.s.min>1.5);if(fort.length)r.push('Dénivelé de plus de 1,50 m sous '+fort.map(x=>x.n.toLowerCase().replace(/ ([a-z])$/,(m,a)=>' '+a.toUpperCase())).join(', ')+' : prévoir un demi-niveau, un soubassement ou un sous-sol partiel.');
 const dep=l.filter(x=>{const hf=hfR(x.e.t,R(),HP),h=htR(x.e.t,R(),HP);return hf!=null&&hFac(x.e,HP)+x.s.aval>hf+.05||h!=null&&faite(x.e)+x.s.aval>h+.05});if(dep.length)r.push(`Côté bas du terrain, ${dep.length>1?dep.length+' bâtiments dépassent':'un bâtiment dépasse'} la hauteur du PLU si elle se mesure au point le plus bas : vérifier le mode de mesure dans le règlement.`);return r}
function pageCoupe(d,m){const o=P.m[m],f={x:6,y:8,w:408,h:150},{sc,c}=pdfCoupe(d,o,f);
 // plan de repérage
 const g={x:8,y:166,w:112,h:104},t=traitCoupe(o),tient=k=>{const F=frame(center(),k,g);return[t.a,t.b].every(p=>{const[x,y]=F.to(T.G(p));return x>g.x+5&&x<g.x+g.w-5&&y>g.y+5&&y<g.y+g.h-5})},s2=[echelle(g),500,750,1000,1500,2000,2500].filter((k,i,l)=>k>=l[0]).find(tient)||5000,F=planPdf(d,g,s2,o.els,{lab:0}),q=p=>F.to(T.G(p));fenetre(d,g,()=>{d.setDrawColor(...NOIR);d.setLineWidth(.3);d.setLineDashPattern([4,.8,.8,.8],0);d.line(...q(t.a),...q(t.b));d.setLineDashPattern([],0);for(const[p,s,i]of[[t.a,'A',1],[t.b,"A'",-1]]){const x=q(p),k=q([p[0]+t.n[0],p[1]+t.n[1]]),z=Math.hypot(k[0]-x[0],k[1]-x[1])||1,n=[(k[0]-x[0])/z,(k[1]-x[1])/z];d.setFillColor(...NOIR);d.triangle(x[0]+n[0]*2.4,x[1]+n[1]*2.4,x[0]-n[1],x[1]+n[0],x[0]+n[1],x[1]-n[0],'F');tx(d,s,x[0]+n[1]*2.6*i,x[1]-n[0]*2.6*i+1.2,{z:9,b:1,a:'center',c:NOIR})}});nord(d,F,g.x+9,g.y+14,5);tx(d,'Repérage de la coupe - 1/'+nf(s2),g.x,g.y+g.h+2,{z:7,c:NOIR});
 // tableau par bâtiment, sur deux colonnes si besoin
 const B=lgSol(o),R1=B.map(({e,n,s})=>[n,nf(s.min,2)+' à '+nf(s.max,2),{s:nf(s.z0,2),b:1},nf(s.z0+hFac(e,HP),2),nf(s.z0+faite(e),2),nf(s.deb),nf(s.rem)]),deux=R1.length>12,n=deux?Math.ceil(R1.length/2):R1.length,W=deux?141:184,tete=['Bâtiment','Terrain','RDC',B.every(x=>plat(x.e,HP))?'Acrotère':B.some(x=>plat(x.e,HP))?'Égout / acrot.':'Égout',B.every(x=>plat(x.e,HP))?'Sommet':B.some(x=>plat(x.e,HP))?'Faîtage / sommet':'Faîtage','Déblai m³','Remblai m³'].map(s=>({s,b:1}));let y=166;
 for(let i=0;i<(deux?2:1);i++)y=Math.max(y,tab(d,128+i*(W+2),166,W,'ADAPTATION AU SOL (altitudes NGF)',[tete,...R1.slice(i*n,(i+1)*n)],6.6,.2));
 const D=B.reduce((a,x)=>a+x.s.deb,0),E=B.reduce((a,x)=>a+x.s.rem,0),x=deux?128:320,w=deux?284:92;let v=deux?y+5:170;
 const lg=[[COU.deb,'Déblai'],[COU.rem,'Remblai']];lg.forEach(([k,s],i)=>{d.setFillColor(...rgb(k));d.rect(x+i*24,v-2.6,5,3,'F');tx(d,s,x+i*24+6.5,v,{z:7.5})});[[COU.tn,.25,[1.8,.8],'Terrain naturel'],[ '#111111',.45,[],'Terrain projeté'],[PAY.env,.15,[1.6,.9],'Hauteurs du PLU']].forEach(([k,e,p,s],i)=>{const a=deux?x+50+i*38:x,b=deux?v:v+5+i*4.5;d.setDrawColor(...rgb(k));d.setLineWidth(e);d.setLineDashPattern(p,0);d.line(a,b-1,a+8,b-1);d.setLineDashPattern([],0);tx(d,s,a+10,b,{z:7.5})});v+=deux?5:21;
 v=tx(d,`Sous les bâtiments : ${nf(D)} m³ de déblais et ${nf(E)} m³ de remblais, hors voirie, talus et fondations.`,x,v,{z:7.5,w,b:1})+1.5;for(const s of avisSol(o))v=tx(d,s,x,v,{z:7,w,c:RED})+1.2;
 tx(d,(S.topo?'Relief : '+S.topo.g.src+'. ':'')+`Rez-de-chaussée calé sur l'altitude moyenne du terrain naturel sous chaque bâtiment. Talus de pente 1 pour 2. Coupe de principe, à confirmer par un relevé de géomètre et une étude de sol.`,x,v,{z:6.5,w,c:GR});return'1/'+nf(sc)}
// coupe agrandie sur une maison : celle que la ligne de coupe traverse le mieux, en travers du faîtage
const maisonDet=o=>{let m=null;for(const b of coupe(o).bat)if(b.e.t==='ind'&&!b.plat){const Z=b.toit.map(p=>p[1]-b.as.z0),q=(Math.max(...Z)-b.he)/(b.hf-b.he||1)*10+Math.min(b.b-b.a,10)+(Math.abs(Z[0]-b.he)<.15?4:0);if(!m||q>m.q)m={q,b}}return m?.b};
function pageCoupeM(d,m){const B=coupeBB(P.m[m]),o=B?B.o:P.m[m],b=B?B.b:maisonDet(o),f={x:8,y:8,w:404,h:252},sc=[40,50,75,100].find(s=>(b.b-b.a+5)*1000/s<f.w&&(b.hf+(B?2.4:4.2))*1000/s<f.h)||100,k=1000/sc,u=2.9*sc/1000,D=dessinCoupe(o,u,{det:b}),cx=Math.max(f.w/2/k-6,Math.min(D.c.L+6-f.w/2/k,(b.a+b.b)/2)),y0=b.as.z0-(B?1.75:2),X=x=>f.x+f.w/2+(x-cx)*k,Y=y=>f.y+f.h-(y-y0)*k;
 fenetre(d,f,()=>pdfO(d,D.O,X,Y,u*k/.3528));tx(d,`Niveaux de ${nf(heE('ind',HP),2)} m de sol fini à sol fini, planchers de ${nf(PLA*100)} cm, charpente et couverture de ${nf(TOITURE*100)} cm mesurées perpendiculairement à la pente (${nf(penteE(b.e,HP))}°). ${b.e.c?`Façade à ${nf(b.he,2)} m à l'égout. ${plafC(b.toit,TOITURE/Math.cos(penteE(b.e,HP)*RD),b.as.z0+b.e.n*heE('ind',HP)+PLAF,b.a+.35,b.b-.35).length?`Faux plafond à ${nf(PLAF,2)} m dans les combles.`:`Combles trop bas pour un faux plafond à ${nf(PLAF,2)} m.`}`:`Faux plafond à ${nf(PLAF,2)} m à l'étage, toiture relevée en conséquence : égout à ${nf(b.he,2)} m.`} ${b.e.ga&&B?`Coupe dans l'axe du garage : 5,17 m de profondeur intérieure, porte sectionnelle de ${nf(HPG,2)} m de haut. `:''}Coupe de principe, maison ${o.els.filter(x=>x.t==='ind').indexOf(b.e)+1}.`,f.x+2,267,{z:7.5,w:f.w-4,c:GR});return'1/'+nf(sc)}
// ---- DXF : coupe posée au sud du terrain, à l'échelle 1, ordonnée = altitude moins l'altitude de base
function dxfCoupe(E,o,tr){const D=dessinCoupe(o,.65),b=bbox(T.P),p0=tr(T.G([b[0],b[1]])),z0=D.cadre[3]+15,g=p=>[p0[0]+p[0],p0[1]+p[1]-z0];for(const q of D.O){if(q.k==='t')E.push({t:'tx',l:'COUPE_TEXTES',p:g([q.x-(q.a==='middle'?q.s.length*.27*q.z*.65:q.a==='end'?q.s.length*.55*q.z*.65:0),q.y-q.z*.25]),s:q.s,h:q.z*.65*.75});else E.push({t:'pl',l:q.ly?q.ly:q.k==='l'?(q.c===COU.tn?'COUPE_TERRAIN_NATUREL':q.w===.45?'COUPE_TERRAIN_PROJETE':q.c===PAY.env?'COUPE_PLU':q.c===PAY.lim?'COUPE_LIMITES':'COUPE_TRAITS'):q.f===COU.deb?'COUPE_DEBLAI':q.f===COU.rem?'COUPE_REMBLAI':q.f===COU.terre?'COUPE_SOL':q.f===PAY.arbre?'COUPE_ARBRES':'COUPE_BATIMENTS',c:q.k==='f'?1:0,p:q.p.map(g)})}
 const t=traitCoupe(o);E.push({t:'pl',l:'COUPE_REPERE',c:0,p:[t.a,t.b].map(p=>tr(T.G(p)))},{t:'tx',l:'COUPE_REPERE',p:tr(T.G(t.a)),s:'A',h:2},{t:'tx',l:'COUPE_REPERE',p:tr(T.G(t.b)),s:"A'",h:2})}
const CAL_COUPE=[['COUPE_TERRAIN_NATUREL',34],['COUPE_TERRAIN_PROJETE',7],['COUPE_PLU',5],['COUPE_LIMITES',1],['COUPE_TRAITS',8],['COUPE_DEBLAI',2],['COUPE_REMBLAI',30],['COUPE_SOL',9],['COUPE_ARBRES',94],['COUPE_BATIMENTS',7],['COUPE_PERSONNAGES',8],['COUPE_TEXTES',7],['COUPE_REPERE',7]];
