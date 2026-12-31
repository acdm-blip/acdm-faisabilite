// Moteur de calcul des études de projet : géométrie, implantation automatique, bilan.
// Aucune dépendance à l'affichage. Repère local en mètres réels, x vers l'est, y vers le nord.
// Éléments d'un plan : col (immeuble), ind (maison et son lot), pk (nappe de stationnement), vo (voie de desserte).
const PL_W=2.5,PL_L=5,ALLEE=5.5,RET=18; // place 2,50 x 5,00 m, recul de 5,50 m, aire de retournement 18 x 18 m
const CARRE=35; // un immeuble en L doit tenir dans un carré de 35 m
const DEF={
 ver:2,he:3,kc:60,hc:3,db:16,dm:8,vw:5,vis:'',obj:'',keep:false,
 fo:'auto',ep:16,lx:35,ln:16,nb:4,nc:'',cc:'auto',kp:85,ks:92,ss:0,ms:30,stc:'',ty:[[30,0],[45,30],[65,40],[80,25],[100,5]],
 ni:2,ci:'auto',gm:2,gr:3,ec:4,fr:5.5,ja:8,kpi:80,ksi:93,pm:'devant',sti:'',
 // maisons : surface habitable, largeur, part, profondeur. La première est le modèle T4 R+1 de l'agence (cotes hors tout)
 mi:[[84.63,5.65,100,10.15],[75,6,0,''],[110,7,0,'']],
 pc:40,pos:'auto'};
const STDEF={col:1.5,ind:2}; // hypothèses retenues quand la règle de stationnement n'est pas connue
const isN=v=>v!==''&&v!=null&&isFinite(+v),val=(v,d=null)=>isN(v)?+v:d;

// ---- formes
let axA=0,axV=[1,0];const axes=a=>a===axA?axV:(axA=a,axV=[Math.cos(a),Math.sin(a)]);
const loc=(e,p)=>{const[c,s]=axes(e.a),x=p[0]-e.x,y=p[1]-e.y;return[x*c+y*s,-x*s+y*c]};
const glo=(e,u,v)=>{const[c,s]=axes(e.a);return[e.x+u*c-v*s,e.y+u*s+v*c]};
const box=(e,u0,v0,u1,v1)=>[glo(e,u0,v0),glo(e,u1,v0),glo(e,u1,v1),glo(e,u0,v1)];
// un immeuble en L a une aile en retour : b = longueur totale du second côté, s = extrémité qui la porte (1 ou -1)
const enL=e=>e.t==='col'&&e.b>e.d+.5;
const aile=e=>{const p=glo(e,(e.s||1)*(e.w/2-e.d/2),-e.b/2);return{t:'col',id:e.id,x:p[0],y:p[1],a:e.a,w:e.d,d:e.b-e.d}};
const parts=e=>enL(e)?[{...e,b:0},aile(e)]:[e];
const empE=e=>e.w*e.d+(enL(e)?e.d*(e.b-e.d):0);
const foot=e=>{if(!enL(e))return box(e,-e.w/2,-e.d/2,e.w/2,e.d/2);const s=e.s||1,h=e.w/2,v=e.d/2,l=[[-s*h,v],[s*h,v],[s*h,v-e.b],[s*(h-e.d),v-e.b],[s*(h-e.d),-v],[-s*h,-v]];return l.map(q=>glo(e,...q))};
// lot d'une maison : la façade d'accès est du côté des v positifs, le jardin du côté des v négatifs
const lot=e=>box(e,-e.w/2,-e.d/2-e.g,e.w/2,e.d/2+e.f);
const dRect=(e,p,v0=-e.d/2,v1=e.d/2)=>{const c=axes(e.a),x=p[0]-e.x,y=p[1]-e.y,u=Math.max(Math.abs(x*c[0]+y*c[1])-e.w/2,0),q=y*c[0]-x*c[1],v=Math.max(v0-q,q-v1,0);return u?v?Math.sqrt(u*u+v*v):u:v};
const dLine=(l,p)=>{let d=1/0;for(let i=1;i<l.length;i++)d=Math.min(d,dSeg(p,l[i-1],l[i]));return d};
const closed=r=>[...r,r[0]];
const inPoly=(p,r)=>inRing(p,closed(r));
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
// croisement franc de deux segments ; le seuil évite de voir se croiser deux façades alignées
const opp=(x,y)=>x>1e-7&&y<-1e-7||x<-1e-7&&y>1e-7,segX=(a,b,c,d)=>opp(cross(a,b,c),cross(a,b,d))&&opp(cross(c,d,a),cross(c,d,b));
const dSS=(a,b,c,d)=>segX(a,b,c,d)?0:Math.min(dSeg(a,c,d),dSeg(b,c,d),dSeg(c,a,b),dSeg(d,a,b));
// distance entre deux polygones (0 s'ils se touchent ou se recouvrent)
function dPoly(A,B){if(inPoly(A[0],B)||inPoly(B[0],A))return 0;let d=1/0;for(let i=0;i<A.length;i++)for(let j=0;j<B.length;j++)d=Math.min(d,dSS(A[i],A[(i+1)%A.length],B[j],B[(j+1)%B.length]));return d}
// recouvrement réel de deux rectangles : on les réduit de 5 cm pour tolérer la mitoyenneté
const shr=(e,m=.05)=>({...e,w:e.w-2*m,d:e.d-2*m});
const over=(a,b)=>parts(a).some(p=>parts(b).some(q=>dPoly(foot(shr(p)),foot(shr(q)))===0));
const dB=(a,b)=>Math.min(...parts(a).flatMap(p=>parts(b).map(q=>dPoly(foot(p),foot(q)))));
const dansE=(e,p)=>parts(e).some(q=>dRect(q,p)===0);

// ---- terrain
// P : polygones du terrain, bd : morceaux de limites (voir bounds() dans geo.js), repère cadastral ramené en mètres réels
function terrain(P,bd,c,k,A,old=[]){const L=p=>[(p[0]-c[0])/k,(p[1]-c[1])/k],M=P.map(p=>p.map(r=>r.map(L))),E=[];
 for(const e of bd){const a=L(e.a),b=L(e.b),q=E[E.length-1];
  if(q&&q.v===e.v&&q.side===e.side&&Math.hypot(q.b[0]-a[0],q.b[1]-a[1])<.02&&Math.abs(cross(q.a,q.b,b))<.02*Math.hypot(b[0]-q.a[0],b[1]-q.a[1]))q.b=b;else E.push({a,b,v:e.v,side:e.side,out:e.out})}
 return{P:M,E,A,Ag:area(M),old:old.map(p=>p.map(r=>r.map(L))),c,k,L,G:p=>[p[0]*k+c[0],p[1]*k+c[1]]}}
const dEdge=(T,p,v)=>{let d=1/0;for(const e of T.E)if(e.v===v)d=Math.min(d,dSeg(p,e.a,e.b));return d};
const dFoot=(T,F,v)=>{let d=1/0;for(const e of T.E)if(e.v===v)for(let i=0;i<F.length;i++)d=Math.min(d,dSS(F[i],F[(i+1)%F.length],e.a,e.b));return d};
const inside=(T,F)=>F.every(p=>inP(p,T.P)||Math.min(dEdge(T,p,true),dEdge(T,p,false))<.06)&&!T.E.some(e=>{const m=shrinkPoly(F);return m.some((p,i)=>segX(p,m[(i+1)%m.length],e.a,e.b))});
const shrinkPoly=F=>{const c=[0,1].map(i=>F.reduce((s,p)=>s+p[i],0)/F.length);return F.map(p=>{const l=Math.hypot(p[0]-c[0],p[1]-c[1])||1,m=.08/l;return[p[0]+(c[0]-p[0])*m,p[1]+(c[1]-p[1])*m]})};

// ---- niveaux et hauteurs permis
const hBat=(e,h)=>e.n*val(h.he,3);
const hTot=(e,h)=>hBat(e,h)+(e.c?val(h.hc,3):0);
function niveaux(R,h){const he=val(h.he,3),hf=val(R.hf),ht=val(R.h),nv=val(R.niv);let n=null,c=false;
 if(hf!=null)n=Math.floor(hf/he+1e-6);else if(ht!=null)n=Math.floor(ht/he+1e-6);if(nv!=null)n=n==null?nv:Math.min(n,nv);
 if(n!=null)n=Math.max(1,n);if(hf!=null&&ht!=null&&n*he+val(h.hc,3)<=ht+1e-6&&(nv==null||n+1<=nv))c=true;return{n,c}}
const recLim=(R,H)=>Math.max(val(R.rl,0),val(R.rh,0)>0?H/+R.rh:0);
function bati(kind,R,h){const m=niveaux(R,h),w=val(kind==='col'?h.nc:h.ni),o=kind==='col'?h.cc:h.ci;let n=w==null?m.n??(kind==='col'?3:2):kind==='ind'&&m.n!=null?Math.min(w,m.n):w;
 // combles comptés seulement s'ils remplacent un niveau que la hauteur à l'égout ne permet pas
 const c=o==='oui'||o==='auto'&&m.c&&(m.n==null||n===m.n)&&!(kind==='ind'&&n>=2);return{n:Math.max(1,Math.round(n)),c}}

// ---- surfaces
// sh : surface habitable d'un niveau, connue pour une maison tirée d'un plan type ; sinon ratios
const nvU=(e,h)=>e.n+(e.c?val(h.kc,60)/100:0);
const shabE=(e,h)=>e.sh?e.sh*nvU(e,h):sdpE(e,h)*val(e.t==='col'?h.ks:h.ksi,92)/100;
const sdpE=(e,h)=>e.sh?e.sh*nvU(e,h)/(val(h.ksi,93)/100):empE(e)*nvU(e,h)*val(e.t==='col'?h.kp:h.kpi,85)/100;
const moy=h=>{const s=h.ty.reduce((a,t)=>a+(+t[1]||0),0);return s>0?h.ty.reduce((a,t)=>a+t[0]*(+t[1]||0),0)/s:65};
const logE=(e,h)=>e.t==='ind'?1:Math.floor(shabE(e,h)/moy(h)+1e-6);
const plPk=e=>Math.floor(e.w/PL_W+1e-6)*e.r;
const plFr=e=>e.f>=PL_L?Math.min(2,Math.floor(e.w/PL_W+1e-6)):0;
const parLog=(k,R,h)=>val(k==='col'?h.stc:h.sti)??val(R.st)??STDEF[k];
const stHyp=(k,R,h)=>!isN(k==='col'?h.stc:h.sti)&&!isN(R.st)&&!isN(R.sm);
function besoin(n,sdp,k,R,h){const own=val(k==='col'?h.stc:h.sti);let p=n*parLog(k,R,h);if(own==null&&!isN(R.st)&&isN(R.sm))p=0;if(own==null&&val(R.sm,0)>0)p=Math.max(p,sdp/+R.sm);return Math.ceil(p-1e-6)}
// répartition entière des logements par type, au plus proche des parts demandées
function repart(n,parts){const s=parts.reduce((a,b)=>a+(+b||0),0);if(!s)return parts.map(()=>0);const x=parts.map(p=>n*(+p||0)/s),o=x.map(Math.floor);let r=n-o.reduce((a,b)=>a+b,0);x.map((v,i)=>[v-o[i],i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).forEach(([,i])=>{if(r-->0)o[i]++});return o}
const maison=(t,R,h)=>{const b=bati('ind',R,h),[s,w,,pr]=t;if(val(pr,0)>0)return{w:+w,d:+pr,n:b.n,c:b.c,sh:s/2};const k=val(h.kpi,88)*val(h.ksi,95)/1e4*(b.n+(b.c?val(h.kc,60)/100:0));let W=+w,d=s/k/W;if(d>12){W=Math.ceil(s/k/12*2)/2;d=s/k/W}return{w:W,d:Math.max(6,Math.ceil(d*10-1e-6)/10),n:b.n,c:b.c}};

// ---- grille de travail, tournée selon la direction étudiée
// les distances aux limites sont gardées en mémoire : seules les zones étudiées changent d'un essai à l'autre
function grid(T,th,reg){const M=T.grids=T.grids||new Map,k=th.toFixed(5);if(!M.has(k))M.set(k,grille(T,th));const g=M.get(k);return{...g,reg:reg?Uint8Array.from(g.pt,p=>reg(p)?1:0):g.ins}}
function grille(T,th){const[c,s]=axes(th),R=p=>[p[0]*c+p[1]*s,-p[0]*s+p[1]*c],G=p=>[p[0]*c-p[1]*s,p[0]*s+p[1]*c],b=bbox(T.P.map(p=>p.map(r=>r.map(R)))),st=Math.max(.5,Math.sqrt((b[2]-b[0])*(b[3]-b[1])/26000)),nx=Math.ceil((b[2]-b[0])/st)+1,ny=Math.ceil((b[3]-b[1])/st)+1,N=nx*ny;
 const g={th,st,nx,ny,x:b[0],y:b[1],G,R,ins:new Uint8Array(N),dv:new Float32Array(N),dl:new Float32Array(N),pt:new Array(N)};
 for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){const p=G([g.x+i*st,g.y+j*st]);g.pt[k]=p;g.ins[k]=inP(p,T.P)?1:0;if(g.ins[k]){g.dv[k]=dEdge(T,p,true);g.dl[k]=dEdge(T,p,false)}}
 return g}
// distance d'un point à un élément déjà posé (le lot entier pour une maison)
const dEl=(e,p,whole)=>e.t==='vo'?Math.max(0,dLine(e.pts,p)-e.w/2):e.t==='old'?(inP(p,[e.P])?0:Math.min(...e.P.map(r=>dLine(r,p)))):e.t==='ind'&&whole?dRect(e,p,-e.d/2-e.g,e.d/2+e.f):enL(e)?Math.min(...parts(e).map(q=>dRect(q,p))):dRect(e,p);
const coins=e=>e.t==='vo'?e.pts:e.t==='old'?e.P[0]:e.t==='ind'?lot(e):foot(e);
function mask(g,ok,els,marge){const{nx,ny,st}=g,m=new Uint8Array(nx*ny);for(let k=0;k<m.length;k++)m[k]=g.ins[k]&&ok(k)?1:0;
 for(const e of els){const mg=marge(e);if(mg==null)continue;const q=coins(e).map(g.R),r=mg+(e.t==='vo'?e.w/2:0)+st,X=q.map(p=>p[0]),Y=q.map(p=>p[1]),
   i0=Math.max(0,Math.floor((Math.min(...X)-r-g.x)/st)),i1=Math.min(nx-1,Math.ceil((Math.max(...X)+r-g.x)/st)),j0=Math.max(0,Math.floor((Math.min(...Y)-r-g.y)/st)),j1=Math.min(ny-1,Math.ceil((Math.max(...Y)+r-g.y)/st));
  for(let j=j0;j<=j1;j++)for(let k=j*nx+i0,z=j*nx+i1;k<=z;k++)if(m[k]){const d=dEl(e,g.pt[k],true);if(d<mg-1e-6||d===0)m[k]=0}}
 return m}
// meilleure bande libre d'épaisseur D et de longueur comprise entre Lmin et Lmax
function bande(g,m,D,Lmin,Lmax,score){const{nx,ny,st}=g,h=Math.ceil(D/st-1e-6),up=new Uint16Array(nx*ny);let best=null;
 for(let j=ny-1;j>=0;j--){let run=0;for(let i=0;i<=nx;i++){const k=j*nx+i;if(i<nx)up[k]=m[k]?(j<ny-1?up[k+nx]:0)+1:0;
   if(i<nx&&up[k]>h){run++;continue}const len=(run-1)*st;if(len>=Lmin-1e-6){const L=Math.min(len,Lmax),n=Math.ceil(L/st-1e-6),i1=i-1,i0=i-run;for(const a of new Set([i0,Math.max(i0,i1-n)])){const kc=(j+(h>>1))*nx+a+(n>>1),s=score(L,kc);if(!best||s>best.s)best={s,L,u:g.x+a*st+n*st/2,v:g.y+j*st+h*st/2}}}run=0}}
 return best}
const angles=T=>{const o=[],L=T.E.map(e=>({l:Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])*(e.v?1.6:1),a:Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0])})),m=a=>((a%(Math.PI/2))+Math.PI/2)%(Math.PI/2);
 for(const e of L){const a=m(e.a),q=o.find(x=>{const d=Math.abs(x.a-a);return Math.min(d,Math.PI/2-d)<.06});q?q.l+=e.l:o.push({a,l:e.l})}
 return o.sort((x,y)=>y.l-x.l).slice(0,3).flatMap(x=>[x.a,x.a+Math.PI/2])};

// ---- desserte : plus court chemin praticable jusqu'à la voie publique ou à une voie déjà tracée
function route(g,T,els,src,w){const{nx,ny,st}=g,h=w/2,free=mask(g,k=>g.dl[k]>=h-.3,els,e=>e.t==='vo'?null:e.t==='pk'||e.t==='ind'?h-.1:h+1),N=nx*ny,D=new Float32Array(N).fill(1/0),from=new Int32Array(N).fill(-1),near=p=>{const q=g.R(p),i=Math.round((q[0]-g.x)/st),j=Math.round((q[1]-g.y)/st);return i<0||j<0||i>=nx||j>=ny?-1:j*nx+i},S0=src.map(near).filter(k=>k>=0&&g.ins[k]);
 // longueurs entières (10 droit, 14 en biais) rangées par paquets : parcours par distance croissante
 const but=new Uint8Array(N);for(let k=0;k<N;k++)if(g.ins[k]&&g.dv[k]<=st*1.5)but[k]=1;
 for(const e of els)if(e.t==='vo'){const q=e.pts.map(g.R),X=q.map(p=>p[0]),Y=q.map(p=>p[1]),lim=(a,o,n)=>Math.min(n-1,Math.max(0,Math.round((a-o)/st)));for(let j=lim(Math.min(...Y)-st,g.y,ny);j<=lim(Math.max(...Y)+st,g.y,ny);j++)for(let i=lim(Math.min(...X)-st,g.x,nx);i<=lim(Math.max(...X)+st,g.x,nx);i++)if(dLine(e.pts,g.pt[j*nx+i])<=st)but[j*nx+i]=1}
 const pq=Array.from({length:15},()=>[]);let reste=0,end=-1;for(const k of S0){D[k]=0;pq[0].push(k);reste++}
 for(let d=0;reste&&end<0;d++){const L=pq[d%15];for(let z=0;z<L.length;z++){const k=L[z];reste--;if(D[k]!==d)continue;if(but[k]){end=k;break}const i=k%nx,j=(k/nx)|0;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b||i+a<0||j+b<0||i+a>=nx||j+b>=ny)continue;const q=k+a+b*nx;if(!free[q])continue;const n=d+(a&&b?14:10);if(n<D[q]){D[q]=n;from[q]=k;pq[n%15].push(q);reste++}}}L.length=0}
 if(end<0)return null;const c=[];for(let k=end;k>=0;k=from[k])c.unshift(k);
 const vis=(a,b)=>{const n=Math.max(Math.abs(a%nx-b%nx),Math.abs(((a/nx)|0)-((b/nx)|0)));for(let t=1;t<n;t++){const i=Math.round(a%nx+(b%nx-a%nx)*t/n),j=Math.round(((a/nx)|0)+(((b/nx)|0)-((a/nx)|0))*t/n);if(!free[j*nx+i])return false}return true};
 const o=[c[0]];for(let i=0;i<c.length-1;){let j=c.length-1;while(j>i+1&&!vis(c[i],c[j]))j--;o.push(c[j]);i=j}
 const pts=o.map(k=>g.pt[k]);if(g.dv[end]<=st*1.5){let q=null,bd=1/0;for(const e of T.E)if(e.v){const p=pts[pts.length-1],x=e.b[0]-e.a[0],y=e.b[1]-e.a[1],l=x*x+y*y,t=l?Math.max(0,Math.min(1,((p[0]-e.a[0])*x+(p[1]-e.a[1])*y)/l)):0,f=[e.a[0]+t*x,e.a[1]+t*y],d=Math.hypot(p[0]-f[0],p[1]-f[1]);if(d<bd){bd=d;q=f}}if(bd>.05)pts.push(q)}
 return{pts,len:pts.reduce((s,p,i)=>i?s+Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0,0)}}

// table de sommes : dit en une opération si un rectangle de la grille est entièrement libre
function somme(g,m){const X=g.nx+1,A=new Uint32Array(X*(g.ny+1));for(let j=0;j<g.ny;j++){let l=0;for(let i=0;i<g.nx;i++){l+=m[j*g.nx+i];A[(j+1)*X+i+1]=A[j*X+i+1]+l}}return(i0,j0,i1,j1)=>i0>=0&&j0>=0&&i1<g.nx&&j1<g.ny&&A[(j1+1)*X+i1+1]-A[j0*X+i1+1]-A[(j1+1)*X+i0]+A[j0*X+i0]===(i1-i0+1)*(j1-j0+1)}
// ---- bouclage d'une desserte par son extrémité libre, sinon aire de retournement de 18 x 18 m
function boucle(g,T,els,p,dir,w,obst){const q=[p[0]+dir[0]*(w/2+.3),p[1]+dir[1]*(w/2+.3)];const rt=route(g,T,[...els,...obst],[q],w);if(!rt||rt.len>75)return null;rt.pts.unshift(p);return{t:'vo',pts:rt.pts,w}}
function retourne(g,els,p,sf){const h=Math.ceil(RET/g.st-1e-6),ok=somme(g,mask(g,k=>g.dl[k]>=.2,els,e=>e.t==='vo'?null:e.t==='col'?1:.01)),c=g.R(p),i0=Math.round((c[0]-g.x)/g.st),j0=Math.round((c[1]-g.y)/g.st);let best=null;
 for(let j=j0-h-1;j<=j0+1;j++)for(let i=i0-h-1;i<=i0+1;i++){if(!ok(i,j,i+h,j+h))continue;const u=g.x+(i+h/2)*g.st,v=g.y+(j+h/2)*g.st,s=Math.min(Math.abs(u-c[0]),Math.abs(v-c[1]))+.2*Math.max(Math.abs(u-c[0]),Math.abs(v-c[1]));if(!best||s<best.s)best={s,u,v}}
 if(!best)return null;const q=g.G([best.u,best.v]);return{t:'rt',x:q[0],y:q[1],a:g.th,w:RET,d:RET}}

// ---- nappes de stationnement reliées à la voie ; répond le nombre de places posées
// rangées en vis-à-vis d'abord ; une seule rangée si le terrain ne permet pas mieux
function parkings(g,T,els,need,h){let got=0;const vw=val(h.vw,5),bad=[];
 for(let t=0;t<9&&got<need;t++){const m=mask(g,k=>g.reg[k]&&g.dl[k]>=1&&g.dv[k]>=1,[...els,...bad],e=>e.t==='bad'?0:e.t==='ind'?.5:e.t==='vo'||e.t==='rt'?0:e.t==='pk'?0.5:3);let b=null;
  for(const[r,D]of[[2,2*PL_L+ALLEE],[1,PL_L+ALLEE]]){const L=Math.max(3,Math.ceil((need-got)/r))*PL_W,q=bande(g,m,D,Math.min(L,4*PL_W),Math.min(L,20*PL_W),(l,k)=>Math.floor(l/PL_W+1e-6)*r*10-g.dv[k]*.6);if(q){b={...q,r,D};break}}
  if(!b)break;const w=Math.floor(b.L/PL_W+1e-6)*PL_W,p=g.G([b.u,b.v]),e={t:'pk',x:p[0],y:p[1],a:g.th,w,d:b.D,r:b.r},v=b.r===2?0:-PL_L/2;
  const out=[1,-1].map(s=>glo(e,s*(w/2+vw/2),v)),rt=route(g,T,[...els,e],out,vw);if(!rt){bad.push({...e,t:'bad'});if(bad.length>2)break;continue}
  const s=loc(e,rt.pts[0])[0]<0?-1:1;rt.pts.unshift(glo(e,s*w/2,v));els.push(e,{t:'vo',pts:rt.pts,w:vw});got+=plPk(e);
  if(desserte(T,els).ko){const f=glo(e,-s*w/2,v),x=axes(e.a),d=[-s*x[0],-s*x[1]],l=boucle(g,T,els.filter(q=>q.t!=='vo'),f,d,vw,[]);const z=l&&LEN(l)*vw<RET*RET*1.2?l:retourne(g,els,f)||retourne(g,els,glo(e,s*(w/2+vw/2),v))||l;if(z)els.push(z)}}
 return got}
// ---- contrôle de la desserte : chaque réseau intérieur touche la voie et se boucle, ou possède une aire de retournement
function desserte(T,els){const N=els.filter(e=>e.t==='vo'||e.t==='pk'||e.t==='rt');if(!N.length)return{ko:false,txt:''};
 const seg=e=>e.t==='vo'?e.pts:[glo(e,-e.w/2,e.r===1?-PL_L/2:0),glo(e,e.w/2,e.r===1?-PL_L/2:0)],tou=(e,p)=>e.t==='rt'?dRect(e,p)<1.2:dLine(seg(e),p)<=(e.t==='vo'?e.w/2:ALLEE/2)+.9,V=N.length,C=[];
 // contacts entre éléments, puis carrefours : les contacts à moins de 8 m forment un seul carrefour
 N.forEach((e,i)=>{if(e.t==='rt')return;const l=seg(e);for(const p of[l[0],l[l.length-1]]){if(e.t==='vo'&&dEdge(T,p,true)<1.6)C.push({p,m:[i,V]});N.forEach((f,j)=>{if(i!==j&&tou(f,p))C.push({p,m:[i,j]})})}});
 const J=[];for(const c of C){const q=J.filter(j=>j.P.some(p=>Math.hypot(p[0]-c.p[0],p[1]-c.p[1])<8)&&c.m.some(x=>j.m.has(x))),n={P:[c.p,...q.flatMap(j=>j.P)],m:new Set([...c.m,...q.flatMap(j=>[...j.m])])};for(const j of q)J.splice(J.indexOf(j),1);J.push(n)}
 // réseaux distincts, la voie publique mise à part ; un réseau est bouclé s'il contient un circuit, voie publique comprise
 const q=N.map((_,i)=>i),fi=i=>{while(q[i]!==i)i=q[i];return i};for(const j of J){const l=[...j.m].filter(x=>x!==V);for(const x of l)q[fi(x)]=fi(l[0])}
 let imp=0,ret=0,bou=0,isole=false;for(const c of new Set(N.map((_,i)=>fi(i)))){const m=N.filter((_,i)=>fi(i)===c),K=J.filter(j=>[...j.m].some(x=>x!==V&&fi(x)===c)),v=K.some(j=>j.m.has(V)),ar=K.reduce((s,j)=>s+j.m.size,0);if(!v)isole=true;else if(m.some(e=>e.t==='rt'))ret++;else if(ar>=m.length+K.length+1)bou++;else imp++}
 return{ko:isole||imp>0,isole,imp,ret,bou,txt:isole?'Non reliée':imp?'Impasse':ret?'Retournement':'Bouclée'}}
const LEN=e=>e.pts.reduce((s,p,i)=>i?s+Math.hypot(p[0]-e.pts[i-1][0],p[1]-e.pts[i-1][1]):0,0);
// surface minérale et bâtie approchée, pour écarter vite les solutions sans assez de pleine terre
const dur=els=>els.reduce((s,e)=>s+(e.t==='vo'?LEN(e)*e.w:e.t==='ind'?e.w*(e.d+e.f):e.t==='old'?area([e.P]):e.t==='col'?empE(e):e.w*e.d),0);
const vertMin=(T,R)=>T.A*Math.max(val(R.pt,0),val(R.ev,0),val(R.cbs,0))/100;
const empMax=(T,R)=>T.A*Math.min(isN(R.ces)?+R.ces/100:1,1-vertMin(T,R)/T.A);
const keepOld=(T,h)=>h.keep?T.old.map(P=>({t:'old',P})):[];

// passages à laisser libres depuis la voie publique (extrémités et milieu de la plus longue façade sur voie)
function acces(T,w){const L=[];for(const e of T.E){if(!e.v)continue;const q=L[L.length-1],p=q&&q[q.length-1];p&&Math.hypot(p.b[0]-e.a[0],p.b[1]-e.a[1])<.1&&p.out[0]*e.out[0]+p.out[1]*e.out[1]>.9?q.push(e):L.push([e])}const len=e=>Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),tot=l=>l.reduce((s,e)=>s+len(e),0),l=L.sort((a,b)=>tot(b)-tot(a))[0];if(!l)return[];const t=tot(l),m=w/2+1;
 return[...new Set([Math.min(m,t/2),t/2,Math.max(t-m,t/2)])].map(x=>{let e=l[0];for(const q of l){e=q;if(x<=len(q)+1e-6)break;x-=len(q)}const k=x/len(e),p=[e.a[0]+(e.b[0]-e.a[0])*k,e.a[1]+(e.b[1]-e.a[1])*k];return{t:'vo',w:w+1,pts:[p,[p[0]-e.out[0]*22,p[1]-e.out[1]*22]]}})}

// ---- modèle 1 : immeubles collectifs
// plus grand immeuble en L possible, essayé dans les quatre sens
function placeL(g,m,ep,Lx,capA){const ok=somme(g,m),{st}=g,e=Math.ceil(ep/st-1e-6);let best=null;const T0=[35,31,27].filter(v=>v<=Math.max(Lx,0)+1e-6);
 for(const w of T0)for(const b of T0){const A=ep*(w+b-ep);if(b<ep+8||A>capA||best&&A<best.A)continue;const W=Math.ceil(w/st-1e-6),Q=Math.ceil(b/st-1e-6);
  for(let j=0;j+Q<g.ny;j+=2)for(let i=0;i+W<g.nx;i+=2)for(const haut of[1,0])for(const s of[1,-1]){const j1=haut?j+Q-e:j,ia=s>0?i+W-e:i;if(!ok(i,j1,i+W,j1+e)||!ok(ia,j,ia+e,j+Q))continue;const k=(j+(Q>>1))*g.nx+i+(W>>1),sc=A-g.dv[k]*2;
   if(!best||sc>best.sc)best={sc,A,w,b,u:g.x+(i+W/2)*st,v:g.y+(j1+e/2)*st,a:haut?0:Math.PI,s:haut?s:-s}}}
 return best}
function genCol(T,R,h,o={}){const base=o.base||[],b=bati('col',R,h),H=b.n*val(h.he,3),rv=val(R.rv,0),rl=recLim(R,H),part=o.part||1,capT=empMax(T,R)*part-base.reduce((s,e)=>s+(e.t==='old'?area([e.P]):0),0),obj=o.obj??val(h.obj),E0=val(h.ep,16),nU=b.n+(b.c?val(h.kc,60)/100:0),kk=nU*val(h.kp,85)*val(h.ks,92)/1e4;let best=null;
 const vm=vertMin(T,R)*(o.reg?part:1)-(o.reg?T.Ag*(1-part):0),ang=o.angles||angles(T),PR=h.fo==='barre'?[[E0,0]]:h.fo==='L'?[[E0,9]]:[[E0,1],[E0,2],[E0,0]];if(h.fo!=='L'&&E0>14)PR.push([13,0]);
 for(const[ep,nL]of PR)for(const th of nL===9||!nL?ang:ang.filter((_,i)=>i%2===0)){const g=grid(T,th,o.reg),cap=Math.min(capT,val(h.nb,4)*val(h.lx,35)*ep*1.55);
  for(const ac of[null,...acces(T,val(h.vw,5))]){const seen=new Set;for(const f of[1,.9,.8,.7,.62,.54,.46,.38,.3,.22,.14]){const els=[...base];let emp=0,nb=0,l=0;
   for(let i=0;i<val(h.nb,4);i++){let reste=cap*f-emp;if(obj!=null){const r=obj-els.filter(e=>e.t==='col').reduce((s,e)=>s+logE(e,h),0);if(r<=0)break;reste=Math.min(reste,Math.ceil(r*moy(h)/kk*1.001))}
    const m=mask(g,k=>g.reg[k]&&g.dv[k]>=rv&&g.dl[k]>=rl,ac?[...els,ac]:els,e=>e.t==='vo'||e.t==='rt'?1:e.t==='ind'?val(h.dm,8):val(h.db,16));let e=null;
    if(l<nL){const q=placeL(g,m,ep,Math.min(CARRE,val(h.lx,35)),reste);if(q){const p=g.G([q.u,q.v]);e={t:'col',x:p[0],y:p[1],a:th+q.a,w:q.w,d:ep,b:q.b,s:q.s,n:b.n,c:b.c};l++}}
    if(!e&&h.fo!=='L'){const Lx=Math.min(val(h.lx,35),reste/ep);if(Lx<val(h.ln,16))break;const q=bande(g,m,ep,val(h.ln,16),Lx,(l,k)=>l-g.dv[k]*.12);if(q){const p=g.G([q.u,q.v]);e={t:'col',x:p[0],y:p[1],a:th,w:Math.floor(q.L*10+1e-6)/10,d:ep,n:b.n,c:b.c}}}
    if(!e)break;els.push(e);emp+=empE(e);nb++}
   if(nL&&!l)continue;const B=els.filter(e=>e.t==='col'),key=B.map(e=>[e.x,e.y,e.w,e.b||0].map(v=>v.toFixed(1))).join();if(!B.length||seen.has(key))continue;seen.add(key);
   const n=B.reduce((s,e)=>s+logE(e,h),0),sdp=B.reduce((s,e)=>s+sdpE(e,h),0),need=besoin(n,sdp,'col',R,h)+(val(h.vis,0)>0?Math.ceil(n/+h.vis):0),ss=Math.floor(emp*val(h.ss,0)/val(h.ms,30)),sf=Math.max(0,need-ss);
   // inutile de chercher des places si la solution ne peut pas être meilleure, ou si elles ne peuvent pas tenir
   if(best?.ok&&n<=best.n)break;if(best&&T.Ag-dur(els)-sf*PL_W*(PL_L+ALLEE/2)<vm)continue;
   const got=sf?parkings(g,T,els,sf,h):0,okV=T.Ag-dur(els)>=vm,okP=got>=sf,okD=!desserte(T,els).ko,ok=okP&&okV&&okD,s=(ok?1e4:0)+(ok?n*10+sdp/1e4:-Math.max(0,sf-got)*10-(okV?0:500)-(okD?0:60)+n)-dur(els)/T.Ag;
   if(!best||s>best.s)best={s,els,n,ok};if(ok)break}}}
 return best||{s:-1/0,els:[...base],n:0,ok:false}}

// ---- modèle 2 : maisons groupées le long de la voie publique ou de voies intérieures
function genInd(T,R,h,o={}){const base=o.base||[],MT=h.mi.map(t=>({...maison(t,R,h),p:+t[2]||0})).map((m,i)=>({...m,ty:i})).filter(m=>m.p>0&&m.w>0);if(!MT.length)return{s:-1/0,els:[...base],n:0,ok:false};
 const H=MT[0].n*val(h.he,3),rv=val(R.rv,0),rl=recLim(R,H),vw=val(h.vw,5),fr=h.pm==='devant'?Math.max(PL_L,val(h.fr,5.5)):2,ja=val(h.ja,8),gr=Math.max(1,val(h.gr,3)),gm=Math.min(gr,Math.max(1,val(h.gm,2))),ec=val(h.ec,4),part=o.part||1,capE=empMax(T,R)*part-base.reduce((s,e)=>s+(e.t==='old'?area([e.P]):0),0),obj=o.obj??val(h.obj),tot=MT.reduce((s,m)=>s+m.p,0);
 // ordre des types : alterne en respectant les parts demandées
 const seq=n=>{const c=MT.map(()=>0),l=[];for(let i=0;i<n;i++){let b=0,bv=-1/0;MT.forEach((m,j)=>{const v=m.p/tot*(i+1)-c[j];if(v>bv){bv=v;b=j}});c[b]++;l.push(MT[b])}return l},SQ=seq(400);let best=null,serie=0;
 for(const th of o.angles||angles(T)){const g=grid(T,th,o.reg),{nx,ny,st}=g;
  for(const direct of[1,0]){const els=[...base];let cnt=0;
   const sums=()=>{const A=mask(g,k=>g.reg[k]&&g.dv[k]>=rv&&g.dl[k]>=rl,els,e=>e.t==='vo'?1:e.t==='ind'?.01:e.t==='rt'||e.t==='pk'?1:val(h.dm,8)),I=mask(g,k=>g.reg[k],els,e=>e.t==='vo'?0:e.t==='ind'?.01:1.5),W=mask(g,k=>g.reg[k]&&g.dl[k]>=.4,els,e=>e.t==='vo'?null:e.t==='ind'?.01:1),cs=m=>{const c=new Uint16Array(nx*(ny+1));for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)c[(j+1)*nx+i]=c[j*nx+i]+m[j*nx+i];return c};return{A:cs(A),I:cs(I),W:cs(W)}};
   const full=(c,i,a,b)=>{let j0=Math.ceil((a-g.y)/st-1e-6),j1=Math.floor((b-g.y)/st+1e-6);return j0>=0&&j1<ny&&c[(j1+1)*nx+i]-c[j0*nx+i]===j1-j0+1};
   // une rangée : v = ligne d'accès, s = sens vers le jardin, f = profondeur devant la maison
   const rang=(C,v,s,f,lane,k0)=>{const cle=++serie;const col=(i,d)=>full(C.I,i,...(s>0?[v+st,v+f+d+ja]:[v-f-d-ja,v-st]))&&full(C.A,i,...(s>0?[v+f,v+f+d]:[v-f-d,v-f]))&&(!lane||full(C.W,i,Math.min(v,v-s*vw),Math.max(v,v-s*vw))),L=[];let i=0,n=0,grp=0;const libre=(i,w,d)=>{for(let j=0;j<=w;j++)if(i+j>=nx||!col(i+j,d))return false;return true};
    while(i<nx){const m=SQ[(k0+L.length)%SQ.length],w=Math.ceil(m.w/st-1e-6);let j=0;for(;j<=w&&i+j<nx&&col(i+j,m.d);j++);if(j<=w){i+=j+(n?Math.ceil(ec/st):1);if(n)grp++;n=0;continue}
     const u=g.x+i*st+m.w/2,vc=v+s*(f+m.d/2),p=g.G([u,vc]);L.push({t:'ind',x:p[0],y:p[1],a:s>0?th+Math.PI:th,w:m.w,d:m.d,n:m.n,c:m.c,ty:m.ty,...(m.sh?{sh:m.sh}:{}),f,g:ja,u,i,grp,k:cle});
     // les maisons d'un groupe se touchent exactement, sans jeu dû à la grille
     if(n){const q=L[L.length-2];L[L.length-1].u=q.u+(q.w+m.w)/2;const c=g.G([L[L.length-1].u,vc]);L[L.length-1].x=c[0];L[L.length-1].y=c[1]}i+=w;n++;if(n>=gr){n=0;grp++;i+=Math.ceil(ec/st)}}
    // une maison seule rejoint le groupe voisin (3 + 1 devient 2 + 2) ou disparaît
    if(gm>1){for(const q of[...L]){const G=L.filter(x=>x.grp===q.grp);if(G.length!==1)continue;const pv=L.filter(x=>x.grp===q.grp-1);if(gm===2&&pv.length>2){const z=pv[pv.length-1],u=q.u-(q.w+z.w)/2,i0=Math.round((u-z.w/2-g.x)/st);if(q.u-z.u<z.w+q.w+ec+2*st&&libre(i0-1,Math.ceil(z.w/st)+1,z.d)){const v0=g.R([z.x,z.y])[1],c=g.G([u,v0]);z.u=u;z.x=c[0];z.y=c[1];z.grp=q.grp;continue}}L.splice(L.indexOf(q),1)}
     for(const q of[...L])if(L.filter(x=>x.grp===q.grp).length<gm)L.splice(L.indexOf(q),1)}
    return L.sort((a,b)=>a.u-b.u)};
   if(direct){for(const e of T.E){if(!e.v||Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])<6)continue;const a=g.R(e.a),b=g.R(e.b);if(Math.abs(b[1]-a[1])>.12*Math.abs(b[0]-a[0]))continue;const m=g.R([(e.a[0]+e.b[0])/2-e.out[0],(e.a[1]+e.b[1])/2-e.out[1]]),s=m[1]>(a[1]+b[1])/2?1:-1,v=s>0?Math.max(a[1],b[1]):Math.min(a[1],b[1]),l=rang(sums(),v,s,Math.max(fr,rv+st+Math.abs(a[1]-b[1])),false,cnt).filter(q=>q.u>Math.min(a[0],b[0])-1&&q.u<Math.max(a[0],b[0])+1);els.push(...l);cnt+=l.length}
    if(!cnt)continue}
   for(let t=0;t<6;t++){const C=sums(),cand=[];for(let v=g.y+vw/2;v<g.y+ny*st;v+=st*2){const a=rang(C,v+vw/2,1,fr,true,cnt),b=rang(C,v-vw/2,-1,fr,true,cnt+a.length),n=a.length+b.length;if(n)cand.push({v,l:[...a,...b],n})}
    cand.sort((a,b)=>b.n-a.n);let done=null;for(const c of cand.slice(0,8)){if(c.n<2||done&&c.n*10<done.s)break;for(const z of ruelle(g,T,els,c,vw,gm)){const s=z.l.length*10-z.sol/60-(z.ko?30:0);if(z.l.length>1&&(!done||s>done.s))done={s,z}}}
    if(!done)break;els.push(...done.z.l,...done.z.v);cnt+=done.z.l.length}
   if(!cnt)continue;
   // réduction du nombre de maisons jusqu'au respect de l'emprise, de l'objectif, du stationnement et de la pleine terre
   const far=els.filter(e=>e.t==='ind').sort((a,b)=>dEdge(T,[a.x,a.y],true)-dEdge(T,[b.x,b.y],true)),other=els.filter(e=>e.t!=='ind');let n=far.length;const pris=n=>{const l=far.slice(0,n);return gm>1?l.filter(e=>l.filter(x=>x.k===e.k&&x.grp===e.grp).length>=gm):l};if(obj!=null)n=Math.min(n,obj);while(n&&pris(n).reduce((s,e)=>s+e.w*e.d,0)>capE)n--;
   for(let t=0;t<9&&n>0;t++){const I=pris(n);if(!I.length)break;const N=I.length,E=[...elague(other,I,base),...I],need=besoin(N,I.reduce((s,e)=>s+sdpE(e,h),0),'ind',R,h)+(val(h.vis,0)>0?Math.ceil(N/+h.vis):0),dev=I.reduce((s,e)=>s+plFr(e),0),sf=Math.max(0,need-dev),got=sf?parkings(g,T,E,sf,h):0,vert=T.Ag-dur(E),okV=vert>=vertMin(T,R),okP=got>=sf,okD=!desserte(T,E).ko,ok=okV&&okP&&okD,s=(ok?1e4:0)+(ok?N*10:N-Math.max(0,sf-got)*5-(okV?0:300)-(okD?0:60))-E.reduce((s,e)=>s+(e.t==='vo'?LEN(e)*e.w:e.t==='rt'?324:e.t==='pk'?e.w*e.d/2:0),0)/40;
    if(!best||s>best.s)best={s,els:E,n:N,ok};if(ok||okV&&okP)break;n=Math.min(n-1,Math.floor(n*.88))}}}
 return best||{s:-1/0,els:[...base],n:0,ok:false}}
// ruelle desservant une ou deux rangées : reliée à la voie d'un côté, bouclée ou terminée par une aire de retournement de l'autre
function ruelle(g,T,els,c,vw,gm){const O=[],vire=x=>{const a=axes(g.th),p=x.rt.pts;if(x.rt.len<4||p.length<2)return 0;const l=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])||1;return x.bout*((p[1][0]-p[0][0])*a[0]+(p[1][1]-p[0][1])*a[1])/l<-.3?1200:0},mm=l=>{const u=l.flatMap(q=>[q.u-q.w/2,q.u+q.w/2]);return[Math.min(...u),Math.max(...u)]},net=l=>gm>1?l.filter(q=>l.filter(x=>x.k===q.k&&x.grp===q.grp).length>=gm):l,sol=v=>v.reduce((s,e)=>s+(e.t==='vo'?LEN(e)*e.w:e.w*e.d),0);
 const lie=(l,u0,u1,plus=[])=>{const p=[[u0+vw/2,c.v],[u1-vw/2,c.v]].map(g.G),rt=route(g,T,[...els,...l,...plus],p,vw);return rt&&rt.len<=90?{rt,bout:Math.hypot(rt.pts[0][0]-p[0][0],rt.pts[0][1]-p[0][1])<Math.hypot(rt.pts[0][0]-p[1][0],rt.pts[0][1]-p[1][1])?-1:1}:null};
 const [u0,u1]=mm(c.l),A=lie(c.l,u0,u1);if(!A)return O;const lane=(a,b)=>({t:'vo',pts:[g.G([a,c.v]),g.G([b,c.v])],w:vw}),con=x=>x.rt.len>.5?[{t:'vo',pts:x.rt.pts,w:vw}]:[],ax=axes(g.th);
 // 1. bouclage par l'autre extrémité
 {const s=-A.bout,pe=g.G([s>0?u1:u0,c.v]),d=[ax[0]*s,ax[1]*s],q=boucle(g,T,els,pe,d,vw,[...c.l,{t:'pk',...((p)=>({x:p[0],y:p[1]}))(g.G([(u0+u1)/2,c.v])),a:g.th,w:u1-u0-.5,d:vw}]);if(q){const v=[lane(u0,u1),...con(A),q];const n=q.pts.length>1?[q.pts[1][0]-q.pts[0][0],q.pts[1][1]-q.pts[0][1]]:d;O.push({l:c.l,v,sol:sol(v)+vire(A)+(n[0]*d[0]+n[1]*d[1]<-.3*Math.hypot(...n)?1200:0)})}}
 // 2. aire de retournement au bout, en retirant les maisons qu'elle recouvre
 {const h=Math.ceil(RET/g.st-1e-6),ok=somme(g,mask(g,k=>g.dl[k]>=.2&&g.reg[k],els,e=>e.t==='vo'?null:e.t==='col'?1:.01)),s=-A.bout,ub=s>0?u1:u0;let best=null;
  for(let t=RET/2;t>-60;t-=1.5)for(const dv of[0,RET/2-vw/2,-(RET/2-vw/2)]){const i=Math.round((ub+s*t-RET/2-g.x)/g.st),j=Math.round((c.v+dv-RET/2-g.y)/g.st);if(!ok(i,j,i+h,j+h))continue;const uc=g.x+(i+h/2)*g.st,vc=g.y+(j+h/2)*g.st,p=g.G([uc,vc]),e={t:'rt',x:p[0],y:p[1],a:g.th,w:RET,d:RET};
   const l=net(c.l.filter(q=>s*(q.u-uc)<RET/2&&!over(e,{...q,...(z=>({x:z[0],y:z[1]}))(glo(q,0,(q.f-q.g)/2)),d:q.d+q.f+q.g})));if(l.length>1&&(!best||l.length>best.l.length))best={l,e,uc}}
  if(best){const m=mm(best.l),a=s>0?m[0]:Math.min(m[0],best.uc),b=s>0?Math.max(m[1],best.uc):m[1],B=lie(best.l,a,b,[]);if(B){const v=[lane(a,b),...con(B),best.e];O.push({l:best.l,v,sol:sol(v)+vire(B)})}}}
 if(!O.length){const v=[lane(u0,u1),...con(A)];O.push({l:c.l,v,sol:sol(v),ko:1})}return O}
// retire les voies intérieures qui ne desservent plus aucune maison
function elague(o,I,base){const V=o.filter(e=>e.t==='vo'&&!base.includes(e)),near=e=>I.some(m=>{const p=glo(m,0,m.d/2+m.f);return dLine(e.pts,p)<e.w/2+.6}),keep=new Set(V.filter(near));let ch=true;while(ch){ch=false;for(const e of V)if(!keep.has(e)&&[...keep].some(k=>dLine(k.pts,e.pts[0])<k.w/2+.6&&LEN(e)>0)){keep.add(e);ch=true}}return o.filter(e=>e.t==='rt'&&!base.includes(e)?[...keep].some(k=>k.pts.some(p=>dRect(e,p)<1.2)):e.t!=='vo'||base.includes(e)||keep.has(e))}

// ---- modèle 3 : mixte, le terrain est partagé en deux secteurs
function genMix(T,R,h){const q=Math.min(.9,Math.max(.1,val(h.pc,40)/100)),V=T.E.filter(e=>e.v);let n=[0,1];if(V.length){const s=V.reduce((a,e)=>{const l=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]);return[a[0]-e.out[0]*l,a[1]-e.out[1]*l]},[0,0]),l=Math.hypot(...s);if(l>1e-6)n=[s[0]/l,s[1]/l]}
 const D={voie:n,fond:[-n[0],-n[1]],gauche:[-n[1],n[0]],droite:[n[1],-n[0]]},pts=sample(T.P,1500);let best=null;
 for(const k of h.pos==='auto'?Object.keys(D):[h.pos]){const d=D[k],pr=p=>p[0]*d[0]+p[1]*d[1],l=pts.map(pr).sort((a,b)=>a-b),t=l[Math.min(l.length-1,Math.floor(l.length*q))],obj=val(h.obj),ang=angles(T).slice(0,4);
  const oc=obj==null?null:Math.max(1,Math.round(obj*.6)),c=genCol(T,R,h,{base:keepOld(T,h),reg:p=>pr(p)<=t,part:q,obj:oc,angles:ang}),i=genInd(T,R,h,{base:c.els,reg:p=>pr(p)>t,part:1-q,obj:obj==null?null:Math.max(1,obj-c.n),angles:ang});
  const s=(c.n&&i.n?1e5:0)+(c.ok&&i.ok?1e4:0)+c.n+i.n*1.3-i.els.reduce((s,e)=>s+(e.t==='vo'?LEN(e)*e.w:e.t==='rt'?324:0),0)/200;if(!best||s>best.s)best={s,els:i.els,n:c.n+i.n,ok:c.ok&&i.ok,pos:k,cut:{d,t}}}
 return best}
function generer(mod,T,R,h){const r=mod==='col'?genCol(T,R,h,{base:keepOld(T,h)}):mod==='ind'?genInd(T,R,h,{base:keepOld(T,h)}):genMix(T,R,h);let i=0;
 return{...r,els:r.els.filter(e=>e.t!=='old').map(({u,i:_,k,grp,...e})=>({...e,id:++i}))}}

// ---- bilan et conformité d'un plan, qu'il soit automatique ou modifié à la main
function bilan(T,R,h,els){const C=els.filter(e=>e.t==='col'),I=els.filter(e=>e.t==='ind'),K=els.filter(e=>e.t==='pk'),V=els.filter(e=>e.t==='vo'),Z=els.filter(e=>e.t==='rt'),sum=(l,f)=>l.reduce((s,e)=>s+f(e),0),old=h.keep?area(T.old):0,emp=sum([...C,...I],empE)+old;
 const nC=sum(C,e=>logE(e,h)),nI=I.length,sdpC=sum(C,e=>sdpE(e,h)),sdpI=sum(I,e=>sdpE(e,h)),shC=sum(C,e=>shabE(e,h)),shI=sum(I,e=>shabE(e,h)),n=nC+nI;
 const vis=val(h.vis,0)>0?Math.ceil(n/+h.vis):0,reqC=besoin(nC,sdpC,'col',R,h),reqI=besoin(nI,sdpI,'ind',R,h),req=reqC+reqI+vis,ss=Math.floor(sum(C,empE)*val(h.ss,0)/val(h.ms,30)),dev=sum(I,plFr),nap=sum(K,plPk),pl=ss+dev+nap;
 // occupation du sol mesurée sur une grille de points, sans compter deux fois les recouvrements
 const pts=T.pts=T.pts||sample(T.P,9000),B=[...C,...I],oc={bat:0,park:0,voie:0,jard:0,vert:0};for(const p of pts){const k=B.some(e=>dansE(e,p))||h.keep&&inP(p,T.old)?'bat':K.some(e=>dRect(e,p)===0)?'park':V.some(e=>dLine(e.pts,p)<=e.w/2)||Z.some(e=>dRect(e,p)===0)?'voie':I.some(e=>e.f>0&&dRect(e,p,e.d/2,e.d/2+e.f)===0)?'park':I.some(e=>dRect(e,p,-e.d/2-e.g,-e.d/2)===0)?'jard':'vert';oc[k]++}
 for(const k in oc)oc[k]*=T.A/(pts.length||1);const pt=oc.jard+oc.vert;
 const er={},add=(e,s)=>(er[e.id]=er[e.id]||[]).push(s),nf1=v=>String(Math.round(v*10)/10).replace('.',','),rv=val(R.rv);let mv=1/0,ml=1/0,needL=0;
 for(const e of B){const F=foot(e);if(!parts(e).every(q=>inside(T,foot(q)))){add(e,'sort du terrain');continue}const dv=dFoot(T,F,true),dl=dFoot(T,F,false),rl=recLim(R,hBat(e,h));mv=Math.min(mv,dv);ml=Math.min(ml,dl);needL=Math.max(needL,rl);if(rv!=null&&dv<rv-.06)add(e,`recul sur voie de ${nf1(dv)} m au lieu de ${nf1(rv)} m`);if(dl<rl-.06)add(e,`recul sur limite de ${nf1(dl)} m au lieu de ${nf1(rl)} m`)}
 for(const e of [...K,...Z])if(!inside(T,foot(e)))add(e,'sort du terrain');
 for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(over(a,b)){add(a,'chevauche un autre bâtiment');add(b,'chevauche un autre bâtiment');continue}if(a.t==='ind'&&b.t==='ind')continue;const d=dB(a,b),dm=a.t===b.t?val(h.db,16):val(h.dm,8);if(d<dm-.06){const s=`à ${nf1(d)} m d'un autre bâtiment (${nf1(dm)} m demandés)`;add(a,s);add(b,s)}}
 // critères de conception de l'agence
 for(const e of C){if(e.w>val(h.lx,35)+.05)add(e,`${nf1(e.w)} m de long (${nf1(val(h.lx,35))} m maximum)`);if(e.d>val(h.ep,16)+.05)add(e,`${nf1(e.d)} m d'épaisseur (${nf1(val(h.ep,16))} m maximum)`);if(enL(e)&&Math.max(e.w,e.b)>CARRE+.05)add(e,`forme en L hors du carré de ${CARRE} m`)}
 {const vu=new Set;for(const e of I){if(vu.has(e))continue;const l=[e];vu.add(e);for(let i=0;i<l.length;i++)for(const f of I)if(!vu.has(f)&&dPoly(foot(l[i]),foot(f))<.15){vu.add(f);l.push(f)}if(l.length<val(h.gm,2))add(e,'maison isolée : à jumeler');else if(l.length>val(h.gr,3))for(const f of l)add(f,`${l.length} maisons accolées (${val(h.gr,3)} maximum)`)}}
 for(const z of Z)for(const e of [...B,...K])if(over(e,z)){add(e,'empiète sur l\'aire de retournement');add(z,'recouverte par un autre élément')}
 for(const e of B){for(const k of K)if(over(e,k)){add(e,'empiète sur le stationnement');add(k,'empiète sur un bâtiment')}for(const v of V){const S=shr(e,.1);if(v.pts.some((p,i)=>i&&parts(S).some(q=>dPolyLine(foot(q),v.pts[i-1],p)<v.w/2-.1)))add(e,'empiète sur une voie')}}
 if(h.keep)for(const e of[...B,...K])for(const P of T.old)if(dPoly(foot(e),P[0].slice(0,-1))<.01)add(e,'chevauche le bâti conservé');
 const M=niveaux(R,h),hf=val(R.hf),ht=val(R.h),nv=val(R.niv);let Hf=0,Ht=0,Nv=0;for(const e of B){const a=hBat(e,h),b=hTot(e,h);Hf=Math.max(Hf,a);Ht=Math.max(Ht,b);Nv=Math.max(Nv,e.n+(e.c?1:0));if(hf!=null&&a>hf+.01)add(e,`${nf1(a)} m à l'égout ou en façade au lieu de ${nf1(hf)} m`);if(ht!=null&&b>ht+.01)add(e,`${nf1(b)} m de hauteur totale au lieu de ${nf1(ht)} m`);if(nv!=null&&e.n+(e.c?1:0)>nv)add(e,`${e.n+(e.c?1:0)} niveaux au lieu de ${nv}`)}
 const pc=v=>nf1(v/T.A*100)+' %',m2=v=>Math.round(v).toLocaleString('fr-FR')+' m²',has=B.length>0,ck=[];
 const line=(k,n,rule,v,ok)=>ck.push({k,n,rule,v:has||k==='pt'?v:'-',ok:rule==null?null:ok});
 line('rv','Recul sur voie',rv==null?null:nf1(rv)+' m min.',isFinite(mv)?nf1(mv)+' m':'-',!isFinite(mv)||mv>=rv-.06);
 line('rl','Recul sur limites',!isN(R.rl)&&!isN(R.rh)?null:nf1(has?needL:val(R.rl,0))+' m min.'+(val(R.rh,0)>0?' (H/'+nf1(+R.rh)+')':''),isFinite(ml)?nf1(ml)+' m':'-',!B.some(e=>(er[e.id]||[]).some(s=>/sur limite/.test(s))));
 line('ces','Emprise au sol',isN(R.ces)?nf1(+R.ces)+' % max.':null,m2(emp)+' ('+pc(emp)+')',emp<=T.A*+R.ces/100+.5);
 line('hf','Hauteur égout ou façade',hf==null?null:nf1(hf)+' m max.',nf1(Hf)+' m',Hf<=hf+.01);
 line('h','Hauteur totale',ht==null?null:nf1(ht)+' m max.',nf1(Ht)+' m',Ht<=ht+.01);if(nv!=null)line('niv','Niveaux',nv+' max.',String(Nv),Nv<=nv);
 for(const[k,n]of[['pt','Pleine terre'],['ev','Espaces verts'],['cbs','Surface éco-aménagée']])if(k==='pt'||isN(R[k]))line(k,n,isN(R[k])?nf1(+R[k])+' % min.':null,m2(pt)+' ('+pc(pt)+')',pt>=T.A*+R[k]/100-.5);
 const hyp=(nC&&stHyp('col',R,h))||(nI&&stHyp('ind',R,h));const ds=desserte(T,els);if(ds.txt)ck.push({k:'ds',n:'Voie de desserte',rule:'boucle ou aire 18 x 18 m',v:ds.txt,ok:!ds.ko});
 ck.push({k:'st',n:'Stationnement',rule:req+' places'+(hyp?' (hypothèse)':''),v:pl+' places',ok:pl>=req?(hyp?null:true):false,hyp});
 return{C,I,K,V,Z,ds,n,nC,nI,sdpC,sdpI,sdp:sdpC+sdpI,shC,shI,shab:shC+shI,emp,old,req,reqC,reqI,vis,pl,ss,dev,nap,oc,pt,ck,er,ty:repart(nC,h.ty.map(t=>t[1])),lots:I.length?sum(I,e=>e.w*(e.d+e.f+e.g))/I.length:0,max:M,ko:ck.some(c=>c.ok===false)||Object.keys(er).length>0,hyp}}
const dPolyLine=(F,a,b)=>{if(inPoly(a,F)||inPoly(b,F))return 0;let d=1/0;for(let i=0;i<F.length;i++)d=Math.min(d,dSS(F[i],F[(i+1)%F.length],a,b));return d};
