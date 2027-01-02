// Moteur de calcul des études de projet : géométrie, implantation automatique, bilan.
// Aucune dépendance à l'affichage. Repère local en mètres réels, x vers l'est, y vers le nord.
// Éléments d'un plan : col (immeuble), ind (maison et son lot), pk (nappe de stationnement), vo (voie de desserte).
const PL_W=2.5,PL_L=5,ALLEE=5.5,RET=18; // place 2,50 x 5,00 m, recul de 5,50 m, aire de retournement 18 x 18 m
const CARRE=35; // un immeuble en L doit tenir dans un carré de 35 m
const DEF={
 ver:21,dg:2,tc:.47,fa:3.5,pf:'',cg:'auto',or:'eo',mv:15,he:2.72,kc:'',toc:'tuile',toi:'ardoise',pu:20,pa:35,pb:45,lm:30,db:16,dm:8,vw:5.5,vis:'',obj:'',keep:false,
 fo:'barre',ep:16,lx:35,ln:16,nb:4,nc:'',cc:'auto',kp:85,ks:92,ss:0,ms:30,stc:'',ty:[[0,0],[6.4,40,38,42],[8.9,40,57,63],[11.4,20,70,90],[0,0]],
 ni:2,gm:2,gr:3,ec:3,fr:5.5,ja:8,jn:5,kpi:80,ksi:93,pm:'devant',sti:'',
 // maisons : surface habitable, largeur, part, profondeur, garage. Les deux premières sont les modèles T4 R+1 de l'agence (cotes hors tout),
 // avec garage en saillie puis sans garage ; cg : la seconde complète les rangées là où la première n'entre pas
 // (auto : seulement si elle fait gagner au moins un logement)
 mi:[[83.74,6.75,100,9.24,1],[84.63,5.65,0,10.15],[75,6,0,''],[110,7,0,'']],
 pc:40,pos:'auto',pay:true,hai:true,da:8,im:20,bt:60,rg:11,ch:1.5,ai:5,pp:5};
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
// maison avec garage en saillie : e.ga = côté du garage (1 ou -1), corps principal et garage d'un seul niveau
const GAR={w:3.09,d:1.08,h:3};
const garage=e=>{const p=glo(e,e.ga*(e.w-GAR.w)/2,(e.d+GAR.d)/2);return{t:'ind',x:p[0],y:p[1],a:e.a,w:GAR.w,d:GAR.d,n:1}};
const parts=e=>enL(e)?[{...e,b:0},aile(e)]:e.ga?[{...e,ga:0},garage(e)]:[e];
const empE=e=>e.w*e.d+(e.ga?GAR.w*GAR.d:0)+(enL(e)?e.d*(e.b-e.d):0);
const foot=e=>{if(e.ga){const h=e.w/2,v=e.d/2,s=e.ga,l=[[-h,-v],[h,-v],...(s>0?[[h,v+GAR.d],[h-GAR.w,v+GAR.d],[h-GAR.w,v],[-h,v]]:[[h,v],[-h+GAR.w,v],[-h+GAR.w,v+GAR.d],[-h,v+GAR.d]])];return l.map(q=>glo(e,...q))}if(!enL(e))return box(e,-e.w/2,-e.d/2,e.w/2,e.d/2);const s=e.s||1,h=e.w/2,v=e.d/2,l=[[-s*h,v],[s*h,v],[s*h,v-e.b],[s*(h-e.d),v-e.b],[s*(h-e.d),-v],[-s*h,-v]];return l.map(q=>glo(e,...q))};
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
const heE=(t,h)=>t==='ind'?Math.min(val(h.he,2.72),HM.hi):val(h.he,2.72);
// dernier étage des maisons sans combles : faux plafond à 2,50 m, puis charpente et couverture ; la toiture est relevée pour que son dessous passe au-dessus du faux plafond contre le mur
const PLAF=2.5,EPF=.05,TOITURE=.47,MURF=.35;
// hauteur du sol fini de cet étage à l'égout (pente la plus défavorable entre 35 et 60° pour les ardoises)
const hautC=h=>{const f=p=>TOITURE/Math.cos(p*RD)-MURF*Math.tan(p*RD);return PLAF+EPF+(toitK('ind',h)==='tuile'?f(val(h.pu,20)):Math.max(f(35),f(60)))};
// maisons en RDC + combles : façade remontée à 3,50 m (hypothèse fa) quand le PLU le permet ; rien au-dessous du plancher des combles
const facade=(R,h)=>rdcS(R,h)?Math.max(val(h.he,2.72),Math.min(val(h.fa,3.5),val(R.hf,val(h.fa,3.5)))):null;
const releve=(e,h)=>e.t==='ind'&&e.c&&e.n===1&&HM.fa!=null&&!plat(e,h)&&HM.fa>heE('ind',h)+.01;
const hBat=(e,h)=>releve(e,h)?HM.fa:e.t==='ind'&&!e.c&&!plat(e,h)?(e.n-1)*heE('ind',h)+hautC(h):e.n*heE(e.t,h);
// ---- toitures : tuiles (pente fixe), ardoises (pente ajustée à la hauteur permise), dernier étage en attique sous toit terrasse
const RELEVE=.4,RETRAIT=2,HSP=1.8; // relevé d'étanchéité, retrait de l'attique sur chaque façade, hauteur à partir de laquelle une surface compte
const toitK=(k,h)=>k==='col'?h.toc||'tuile':h.toi==='tuile'?'tuile':'ardoise',plat=(e,h)=>toitK(e.t,h)==='attique';
// un règlement fixe souvent d'autres hauteurs pour les toits terrasses : hfT à l'acrotère, hT au sommet
// R.ard : les hauteurs principales ne valent que pour des toits d'ardoises à deux pentes, les tuiles suivent alors celles des autres toitures
// R.hfg, R.hg : hauteurs des constructions de plus de R.gs m² d'emprise, quand le règlement les distingue
const grosE=(k,R,e)=>(isN(R.hfg)||isN(R.hg))&&k==='col'&&(!e||empE(e)>val(R.gs,0));
const hfR=(k,R,h,e)=>{const t=e&&metalE(e,h)?'tuile':toitK(k,h);return t==='attique'?val(R.hfT,val(R.hf)):t==='tuile'&&R.ard?val(R.hfE,val(R.hfT,val(R.hf))):grosE(k,R,e)?val(R.hfg,val(R.hf)):val(R.hf)};
const htR=(k,R,h,e)=>{const t=e&&metalE(e,h)?'tuile':toitK(k,h);return t==='attique'?val(R.hT,val(R.h)):t==='tuile'&&R.ard?val(R.hT,val(R.h)):grosE(k,R,e)?val(R.hg,val(R.h)):val(R.h)};
// pentes d'ardoises admises : celles du règlement quand il en fixe
const penteMin=(R,h)=>Math.max(val(h.pa,35),val(R.pta,0)),penteMax=(R,h)=>Math.max(penteMin(R,h),Math.min(val(h.pb,45),val(R.ptb,90)));
let HM={hi:9,col:null,ind:null,pa:35,pb:45,R:{}};const calage=(R,h)=>{HM={col:htR('col',R,h),ind:htR('ind',R,h),pa:penteMin(R,h),pb:penteMax(R,h),petit:toitK('col',h)==='ardoise'?val(R.h):null,R,hi:heR1(R,h),fa:facade(R,h)}};
// étage des maisons abaissé, jusqu'à 2,70 m, quand c'est ce qui permet un R+1 sous les hauteurs du règlement
// types de maisons employés : ceux qui ont une part, et le modèle sans garage qui complète les rangées
const compl=h=>h.cg==='oui'&&(h.mi||[]).some(t=>t[4]&&+t[2]>0)?h.mi.findIndex(t=>!t[4]&&+t[1]>0):-1,profM=h=>Math.max(0,...(h.mi||[]).filter((t,i)=>+t[2]>0||h.cg!=='non'&&i===compl({...h,cg:'oui'})).map(t=>val(t[3],0)))||10.15;
const heR1=(R,h)=>{const he=val(h.he,2.72),a=hfR('ind',R,h),b=htR('ind',R,h),p=toitK('ind',h)==='tuile'?val(h.pu,20):penteMin(R,h),C=hautC(h),x=Math.min(he,a==null?he:a-C,b==null?he:b-Math.tan(p*RD)*profM(h)/2-C),v=Math.floor(x*20+1e-6)/20;return x<he-1e-6&&v>=2.7?v:he};
const axeV=e=>e.t==='col'&&!enL(e)&&e.d>e.w+.05,porteeT=e=>axeV(e)?e.w:e.d,RD=Math.PI/180;
const penteE=(e,h)=>{if(plat(e,h))return 0;if(toitK(e.t,h)==='tuile')return val(h.pu,20);if(releve(e,h))return penteF(e,h);const mi=HM.pa,ma=HM.pb,ht=e.t==='col'&&!grosE('col',HM.R,e)&&HM.petit!=null?HM.petit:HM[e.t];return ht==null?ma:Math.max(mi,Math.min(ma,Math.atan(Math.max(0,ht-hBat(e,h))/(porteeT(e)/2))/RD))};
// façade remontée : le faîtage reste à la hauteur qu'il aurait sans ce relèvement, la pente diminue d'autant, sans passer sous celle du PLU si le faîtage y tient
const METAL=30,penteF=(e,h)=>{if(isN(h.pf))return Math.max(5,Math.min(60,+h.pf));const d=porteeT(e)/2,ht=HM.ind,g=y=>Math.atan(Math.max(0,y-HM.fa)/d)/RD,y0=heE('ind',h)+Math.tan(HM.pb*RD)*d,mx=ht==null?90:g(ht),mn=val(HM.R.pta,0);return Math.max(5,Math.min(mx,Math.max(mn,g(y0))))};
// sous 30°, l'ardoise laisse la place à une toiture métallique
const metalE=(e,h)=>e.t==='ind'&&toitK('ind',h)==='ardoise'&&releve(e,h)&&penteE(e,h)<METAL-.05,matE=(e,h)=>metalE(e,h)?'metal':toitK(e.t,h);
const hFac=(e,h)=>hBat(e,h)+(plat(e,h)?RELEVE:0);
const hTot=(e,h)=>hBat(e,h)+(plat(e,h)?(e.c?val(h.he,2.72):0)+RELEVE:Math.tan(penteE(e,h)*RD)*porteeT(e)/2);
// emprise de l'attique, et part utile du dernier niveau par rapport au niveau du dessous
const attE=e=>({...e,w:e.w-2*RETRAIT,d:e.d-2*RETRAIT,...(enL(e)?{b:e.b-2*RETRAIT}:{})}),perduT=(e,h)=>{const p=penteE(e,h)*RD;return Math.max(0,HSP+(e.t==='ind'?val(h.tc,.47)/Math.cos(p):0)-(releve(e,h)?HM.fa-heE('ind',h):0))/Math.tan(p)}; // maisons : charpente et couverture déduites (hypothèse tc)
const fracT=(e,h)=>plat(e,h)?empE(attE(e))/empE(e):isN(h.kc)?+h.kc/100:Math.max(0,1-2*perduT(e,h)/porteeT(e));
function niveaux(R,h,kind='col',po=kind==='col'?val(h.ep,16):10.15){const he=kind==='ind'?heR1(R,h):val(h.he,2.72),k=toitK(kind,h),hf=hfR(kind,R,h),ht=htR(kind,R,h),nv=val(R.niv),T=k==='attique',mt=T?RELEVE:Math.tan((k==='tuile'?val(h.pu,20):penteMin(R,h))*RD)*po/2,F=v=>kind==='ind'&&!T?1+Math.floor((v-hautC(h))/he+1e-6):Math.floor(v/he+1e-6);let n=null,c=false;
 if(hf!=null)n=F(hf-(T?RELEVE:0));if(ht!=null)n=n==null?F(ht-mt):Math.min(n,F(ht-mt));if(nv!=null)n=n==null?nv-(R.cr?1:0):Math.min(n,nv-(R.cr?1:0));if(n==null)return{n,c:k!=='tuile'};n=Math.max(1,n);const libre=nv==null||n+1<=nv;
 if(T){if(libre&&(ht==null||(n+1)*he+mt<=ht+1e-6))c=true;else if(n>1){n--;c=true}}else if(k==='ardoise')c=libre;return{n,c}}
// hauteur permise au-dessus de l'égout ou de la façade
const couronne=R=>{const f=val(R.hfg,val(R.hf)),t=val(R.hg,val(R.h));return f==null||t==null?null:t-f};
// une épaisseur réduite, de 3 m au plus, permet parfois un niveau de plus sous un toit d'ardoises
const epT=(R,h)=>{const e=val(h.ep,16);if(toitK('col',h)!=='ardoise')return e;const n=niveaux(R,h,'col',e).n,ht=htR('col',R,h);if(ht==null||n==null)return e;const x=p=>p*Math.tan(penteMin(R,h)*RD)/2+(niveaux(R,h,'col',p).n)*val(h.he,2.72)<=ht+1e-6;if(!x(e)){for(let p=e;p>=e-1.5;p-=.1)if(x(p))return Math.round(p*10)/10;return e}for(let p=e;p>=e-3;p-=.1)if(niveaux(R,h,'col',p).n>n)return Math.round(p*10)/10;return e};
// « en limite ou à x m minimum » : règle rla, le bâtiment touche la limite ou s'en écarte d'au moins x
const enLimite=R=>val(R.rla,0)>0;
// un mur posé sur la limite (ses deux bouts la touchent) est en limite ; les autres limites restent à rla
function ecartLim(T,F,rla){const M=F.map((p,i)=>[p,F[(i+1)%F.length]]).filter(([a,b])=>dEdge(T,a,false)<.1&&dEdge(T,b,false)<.1).map(([a,b])=>Math.atan2(b[1]-a[1],b[0]-a[0]));let d=1/0;
 for(const e of T.E){if(e.v)continue;const g=Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0]);if(M.some(a=>Math.abs(Math.sin(a-g))<.35))continue;for(let i=0;i<F.length;i++)d=Math.min(d,dSS(F[i],F[(i+1)%F.length],e.a,e.b))}return{ok:d>=rla-.06,d,lim:M.length>0}}
const recLim=(R,H)=>Math.max(val(R.rl,0),val(R.rla,0),val(R.rh,0)>0?H/+R.rh:0);
function bati(kind,R,h,po){calage(R,h);po=po||(kind==='col'?val(h.ep,16):profM(h));const m=niveaux(R,h,kind,po),w=val(kind==='col'?h.nc:h.ni),o=h.cc;let n=w==null?m.n??(kind==='col'?3:2):kind==='ind'&&m.n!=null?Math.min(w,m.n):w;
 if(kind==='ind'&&rdcS(R,h))return{n:1,c:!!m.c,kf:m.c?fracT({t:kind,w:30,d:po,n:1},h):0};
 // combles comptés seulement s'ils remplacent un niveau que la hauteur à l'égout ne permet pas
 const c=kind==='col'&&(o==='oui'||o==='auto'&&m.c&&(m.n==null||n===m.n));n=Math.max(1,Math.round(n));return{n,c,kf:c?fracT({t:kind,w:30,d:po,n},h):0}}

// hauteur à l'égout (ou nombre de niveaux) limitée au rez-de-chaussée : l'étude se réduit à des maisons individuelles en RDC + combles
// sous 5,40 m à l'égout, deux niveaux de 2,70 m ne tiennent pas
const rdcS=(R,h)=>{if(val(h.ni,2)<2)return false;const f=[val(R.hf),val(R.hfg)].filter(x=>x!=null),nv=val(R.niv);return f.length>0&&Math.max(...f)<5.4-1e-6||nv!=null&&nv-(R.cr?1:0)<2};
// ailleurs, les maisons se font uniquement en R+1, sans combles aménagés : vrai si le PLU ne le permet pas (niveaux maximum mis à 1 : choix assumé d'un plain-pied)
const r1Ko=(R,h)=>{if(val(h.ni,2)<2||rdcS(R,h))return false;calage(R,h);return bati('ind',R,{...h,ni:2}).n<2};

// ---- surfaces
// sh : surface habitable d'un niveau, connue pour une maison tirée d'un plan type ; sinon ratios
const nvU=(e,h)=>e.n+(e.c?fracT(e,h):0);
const shabE=(e,h)=>e.t==='col'?etages(e,h).shab:e.sh?e.sh*nvU(e,h):sdpE(e,h)*val(e.t==='col'?h.ks:h.ksi,92)/100;
const sdpE=(e,h)=>e.sh?e.sh*nvU(e,h)/(val(h.ksi,93)/100):empE(e)*nvU(e,h)*val(e.t==='col'?h.kp:h.kpi,85)/100;
// ---- plans d'étage des immeubles : couloir central, logements de part et d'autre, un noyau (hall, escalier, ascenseur) en façade d'entrée
const MUR=.2,COUL=1.6,NOYAU=2.8,HALL=2.2,CLOI=.95,M2V=1.5,DEG=.45,PORTES=1.3; // NOYAU : cage d'escalier de 2,80 x 2,80 m contre la façade, ascenseur devant ; PORTES : couloir gardé au droit des logements d'angle ; DEG : dégagement par m² de places vélos
// h.ty : par type, largeur minimale entre séparatifs, part visée, surface minimale et maximale
const LT=[[],[6.4,40,38,42],[8.9,40,57,63],[11.4,20,70,90]],larg=h=>[1,2,3].map(i=>Math.max(3,val(h.ty[i]?.[0],LT[i][0])||LT[i][0])),surfT=h=>[1,2,3].map(i=>{const a=val(h.ty[i]?.[2],LT[i][2])||LT[i][2],b=val(h.ty[i]?.[3],LT[i][3])||LT[i][3];return[a,Math.max(a,b)]}),pars=h=>{const p=[1,2,3].map(i=>Math.max(0,+h.ty[i]?.[1]||0));return p.some(v=>v)?p:[1,1,1]};
const moy=h=>{const S=surfT(h),p=pars(h),t=p[0]+p[1]+p[2];return S.reduce((a,s,i)=>a+(s[0]+s[1])/2*p[i],0)/t};
// cale un immeuble sur la longueur, à 10 cm près, où les surfaces tombent le mieux, sans dépasser q logements
function cale(e,h,q=1/0){if(enL(e))return logE(e,h)<=q?e:null;const w0=e.w;let b=null,l0=0;for(let l=Math.floor(w0*10+1e-6)/10;l>=15;l=Math.round((l-.3)*10)/10){if(l0&&l0-l>2.6)break;e.w=l;const E=etages(e,h);if(E.n>q)continue;l0=l0||l;const s=E.sc+(w0-l)*.04;if(!b||s<b.s-1e-9)b={s,l}}if(b){e.w=b.l;return e}e.w=w0;return w0<15&&logE(e,h)<=q?e:null}
// immeuble en L : chaque aile est raccourcie de 2,40 m au plus pour que les surfaces tombent juste, sans sortir de l'emprise trouvée
const memCL=new Map;
function caleL(e,h){const k=JSON.stringify([e.w,e.b,e.d,e.n,!!e.c,h.ty,h.kc,h.toc,e.c?penteE(e,h).toFixed(2):0]);let r=memCL.get(k);if(!r){for(let i=0;i<7;i++)for(let j=0;j<7;j++){const w=Math.round((e.w-i*.4)*10)/10,b=Math.round((e.b-j*.4)*10)/10,s=etages({...e,w,b,s:1},h).sc+(i+j)*.4*.04;if(!r||s<r.sc-1e-9)r={sc:s,w,b}}memCL.set(k,r)}const p=glo(e,(e.s||1)*(e.w-r.w)/2,0);return{...e,x:p[0],y:p[1],w:r.w,b:r.b}}
const velosT=t=>t==='T2'?1:2,pouM2=n=>Math.max(8,4+n*.5);
const memE=new Map;
// niveaux d'un immeuble : pièces {k, r:[u0,v0,u1,v1], m} avec v positif côté hall ; n logements, ty par type, shab, places de vélos.
// Chaque niveau est composé pour lui-même autour d'un noyau commun : les surfaces passent d'abord, puis le nombre de logements et la répartition.
function etages(e,h){const L=enL(e),AT=plat(e,h)&&!!e.c,cle=JSON.stringify([e.w,e.d,L?e.b:0,L?e.s||1:1,e.n,!!e.c,h.ty,h.kc,AT,e.c&&!AT?penteE(e,h).toFixed(2):0]);if(memE.has(cle))return memE.get(cle);
 const{w,d}=e,sg=L?e.s||1:1,W=larg(h),SU=surfT(h),pa=pars(h),pt=pa[0]+pa[1]+pa[2],p2=(d-4*MUR-COUL)/2,simple=!L&&p2<4.6,p=Math.max(2,simple?d-3*MUR-COUL:p2),up=e.n-1,kc=AT?1:isN(h.kc)?+h.kc/100:Math.max(0,Math.min(1,(p-perduT(e,h)+MUR)/p)),HE=simple?COUL+MUR:COUL/2+MUR/2;
 // travées d'un niveau en retrait de i m : longueur, et rectangle d'une pièce entre deux abscisses
 const trav=i=>{const B={A:{L:w-2*MUR-2*i,at:(a,b)=>[-w/2+MUR+i+a,d/2-MUR-p,-w/2+MUR+i+b,d/2-MUR-i]}};
  if(!simple)B.O={L:L?w-d-MUR-i:w-2*MUR-2*i,at:(a,b)=>[-w/2+MUR+i+a,-d/2+MUR+i,-w/2+MUR+i+b,-d/2+MUR+p]};
  if(L){const v0=-COUL/2-MUR;B.F={L:e.b-d/2-COUL/2-2*MUR-i,at:(a,b)=>[w/2-MUR-p,v0-b,w/2-MUR-i,v0-a]};B.G={L:e.b-d-MUR-i,at:(a,b)=>[w/2-d+MUR+i,-d/2-b,w/2-d+MUR+p,-d/2-a]}}return B};
 const NIV={etage:{i:0,k:1},rdc:{i:0,k:1},comb:{i:AT?RETRAIT:0,k:kc}};
 for(const t in NIV){const q=NIV[t];q.B=trav(q.i);q.p=p-q.i;q.pk=Math.max(.5,q.p*q.k);q.mem=new Map;
  // prolongements possibles des logements d'angle au bout du couloir
  const X=[0];for(const i of[0,1,2])for(const a of[SU[i][0],SU[i][1]]){const l=Math.max(W[i],(a/CLOI+HE*(MUR+PORTES))/(q.pk+HE));if((l*q.pk+(l-MUR-PORTES)*HE)*CLOI<=SU[i][1]+.01)X.push(l-MUR-PORTES);const y=(SU[i][1]/CLOI-W[i]*q.pk)/HE;if(y>=1.5&&y<W[i]-MUR-PORTES)X.push(y-.01)}
  X.sort((a,b)=>a-b);q.X=X.filter((x,i)=>!i||x-X[i-1]>.5).slice(0,L?5:7)}
 // un couloir qui irait jusqu'au pignon n'est admis qu'en dernier recours
 const FX=x=>x?-.03*x:1.2;
 // remplit une longueur ; a et z : bouts côté pignon {x : prolongement, l : le logement doit couvrir le prolongement et la porte} ; jeu : un reste est admis (locaux du rez-de-chaussée)
 const rempli=(q,len,a,z,jeu,nb)=>{const c=[len.toFixed(2),a&&a.x.toFixed(2),a&&a.l,z&&z.x.toFixed(2),z&&z.l,jeu].join('|');if(q.mem.has(c))return q.mem.get(c);const R=new Map,bo=(i,A,Z)=>{const s=((A?A.x:0)+(Z?Z.x:0))*HE;return[Math.max(W[i],A&&A.l&&A.x?A.x+MUR+PORTES:0,Z&&Z.l&&Z.x?Z.x+MUR+PORTES:0,(SU[i][0]/CLOI-s)/q.pk),(SU[i][1]/CLOI-s)/q.pk]};
  const note=(k,lo,hi,A)=>{const n=k.length,g=len-MUR*(n-1),ho=g<lo-1e-6?1/0:g>hi+1e-6&&!jeu?g-hi:0;if(ho===1/0)return;const re=jeu?Math.max(0,g-hi):0,s=ho*3+re*.1,cl=[0,0,0];for(const i of k)cl[i]++;const K=cl.join();if(!R.has(K)||R.get(K).s>s)R.set(K,{q:cl,k,s,ho,re,b:A,g:g-re-ho})};
  for(let x=0;x<7;x++)for(let y=0;y<5;y++)for(let t=0;t<4;t++){const n=x+y+t,nb=[x,y,t];if(!n||x*W[0]+y*W[1]+t*W[2]+MUR*(n-1)>len+1e-6||nb.some((v,i)=>v&&!pa[i]))continue;
   for(const i of[0,1,2]){if(!nb[i])continue;if(n===1){const b=bo(i,a,z);if(b[0]<=b[1]+1e-6)note([i],b[0],b[1],[b]);continue}for(const j of z?[0,1,2]:[-1]){const r=[...nb];r[i]--;if(j>=0){if(!r[j])continue;r[j]--}const k=[i],b=[bo(i,a,null)];for(const m of[2,1,0])for(let v=0;v<r[m];v++){k.push(m);b.push(bo(m))}if(j>=0){k.push(j);b.push(bo(j,null,z))}if(b.some(v=>v[0]>v[1]+1e-6))continue;note(k,b.reduce((s,v)=>s+v[0],0),b.reduce((s,v)=>s+v[1],0),b)}}}
  let l=[...R.values()].sort((u,v)=>u.s-v.s);if(l.some(o=>!o.ho))l=l.filter(o=>!o.ho);l=l.slice(0,L?3:6);if(jeu&&!(a&&a.x)&&!(z&&z.x))l.push({q:[0,0,0],k:[],b:[],s:Math.max(0,len)*.12,ho:0,re:Math.max(0,len),g:0});
  if(!l.length)l=[{q:[0,0,0],k:[],b:[],s:4+Math.max(0,len)*.5,ho:0,re:Math.max(0,len),g:0,vide:1}];q.mem.set(c,l);return l};
 const memN=new Map,notN=(x,y,z)=>{const k=x*400+y*20+z;let v=memN.get(k);if(v==null){const n=x+y+z;v=n?.5*(Math.abs(x/n-pa[0]/pt)+Math.abs(y/n-pa[1]/pt)+Math.abs(z/n-pa[2]/pt))-.12*n:2;memN.set(k,v)}return v};
 // meilleure composition d'un niveau pour un noyau placé en c ; G et D : longueurs laissées aux logements de part et d'autre
 const bout=(x,l=1)=>({x,l}),compose=(q,lg,ld,jeu)=>{let m=null;const X=q.X,ok=x=>!x||q.p>=x+MUR+PORTES;
  for(const xl of X)for(const xr of X){if(L&&!ok(xr))continue;const a=rempli(q,lg,bout(xl),null,jeu),z=rempli(q,ld,null,bout(xr),jeu);if(!L){const o=simple?[{q:[0,0,0],s:0}]:rempli(q,q.B.O.L,bout(xl),bout(xr));for(const u of a)for(const v of z)for(const t of o){const s=u.s+v.s+t.s+FX(xl)+FX(xr)+notN(u.q[0]+v.q[0]+t.q[0],u.q[1]+v.q[1]+t.q[1],u.q[2]+v.q[2]+t.q[2]);if(!m||s<m.s-1e-9)m={s,A:u,Z:v,O:simple?null:t,xl,xr}}}
   else for(const xw of X){const o=rempli(q,q.B.O.L,bout(xl),null),f=rempli(q,q.B.F.L,bout(xr,0),bout(xw)),g=rempli(q,q.B.G.L,null,bout(xw));for(const u of a)for(const v of z){const x=u.q[0]+v.q[0],y=u.q[1]+v.q[1],r=u.q[2]+v.q[2],s0=u.s+v.s+FX(xl)+FX(xr)+FX(xw);if(m&&s0-2>m.s)continue;for(const t of o)for(const i of f)for(const j of g){const s=s0+t.s+i.s+j.s+notN(x+t.q[0]+i.q[0]+j.q[0],y+t.q[1]+i.q[1]+j.q[1],r+t.q[2]+i.q[2]+j.q[2]);if(!m||s<m.s-1e-9)m={s,A:u,Z:v,O:t,F:i,G:j,xl,xr,xw}}}}}
  return m},veloQ=m=>{let v=0;for(const o of[m.A,m.Z,m.O,m.F,m.G])if(o)v+=o.q[0]+2*(o.q[1]+o.q[2]);return v},nbQ=m=>{let v=0;for(const o of[m.A,m.Z,m.O,m.F,m.G])if(o)v+=o.q[0]+o.q[1]+o.q[2];return v};
 const LA=NIV.rdc.B.A.L,C0=[];for(let c=W[0]+MUR;c<=(L?LA-W[0]-NOYAU-MUR:(LA-NOYAU)/2+.01);c+=L?.6:.3)C0.push(Math.round(c*100)/100);if(!C0.length)C0.push(Math.max(.5,(LA-NOYAU)/2));
 let K=C0.map(c=>{const o={c,s:0,ve:0,n:0};for(const t of[...(up>0?['etage']:[]),...(e.c?['comb']:[])]){const q=NIV[t],m=compose(q,c-q.i-MUR,LA-c-NOYAU-MUR-q.i),f=t==='etage'?up:1;o[t]=m;o.s+=m.s*f;o.ve+=veloQ(m)*f;o.n+=nbQ(m)*f}return o}).sort((a,b)=>a.s-b.s);
 // rez-de-chaussée : hall contre le noyau, locaux à la suite, d'un côté ou des deux
 let best=null;const q0=NIV.rdc;for(const o of K.slice(0,up>0||e.c?6:60)){let fait=null;for(let dv=L?8:5;dv<=(L?20:13);dv++){const ve=o.ve+dv,lv=Math.max(2.5,ve*M2V*(1+DEG)/p),lp=Math.max(2,pouM2(o.n+nbQ(fait?.m||{A:{q:[0,8,0]}}))/p);let b=null;
    for(const hs of[0,1])for(const vs of[0,1])for(const bs of[0,1]){const pris=[0,0];pris[hs]+=HALL+MUR;pris[vs]+=lv+MUR;pris[bs]+=lp+MUR;const lg=o.c-MUR-pris[0],ld=LA-o.c-NOYAU-MUR-pris[1];if(lg<-1e-6||ld<-1e-6)continue;const m=compose(q0,lg,ld,1);if(m&&(!b||m.s<b.m.s))b={m,hs,vs,bs,lv,lp,ve}}
    if(!b)break;if(veloQ(b.m)<=dv&&(!fait||b.m.s<fait.m.s))fait=b}
   if(!fait)continue;const s=(o.s+fait.m.s)/(up+1+(e.c?1:0));if(!best||s<best.s)best={...o,s,r:fait}}
 if(!best){const o=K[0];best={...o,s:o.s+3,r:null}}
 // mise en place
 const niv=[],mir=q=>sg<0?[-q[2],q[1],-q[0],q[3]]:q,piece=(k,r)=>{r=mir(r);return{k,r,m:(r[2]-r[0])*(r[3]-r[1])}},CN=best.c;let uH=0,hl=HALL,hors=0;
 const poses=(C,b,o,a0,ho)=>{// largeurs réparties entre leurs bornes ; renvoie les logements posés
  const l=[];if(!o||!o.k.length)return l;const lo=o.b.reduce((s,v)=>s+v[0],0),hi=o.b.reduce((s,v)=>s+v[1],0),t=hi-lo>1e-9?Math.max(0,Math.min(1,(o.g-lo)/(hi-lo))):0;let a=a0;const pl=o.ho/o.k.length;if(o.ho)hors+=o.k.length*ho;for(let i=0;i<o.k.length;i++){const z=a+o.b[i][0]+(o.b[i][1]-o.b[i][0])*t+pl,c=piece('T'+(o.k[i]+2),b.at(a,z));C.push(c);l.push(c);a=z+MUR}return l};
 const etage=t=>{const q=NIV[t],m=t==='rdc'?best.r?.m:best[t],C=[],B=q.B,ho=t==='etage'?up:1,i=q.i,c=CN-i;if(!m)return C;let A=[],Z=[];
  const vide=(b,o,a,z)=>{if(o&&!o.k.length&&z-a>.5)C.push(piece('cel',b.at(a,z)))};
  if(t==='rdc'){const r=best.r,cote=s=>{const o=s?m.Z:m.A;let hw=r.hs===s?HALL:0,vw=r.vs===s?r.lv:0,re=o.re;if(hw){const x=Math.min(re,3-HALL);hw+=x;re-=x}const l=[];if(hw){hl=hw;l.push(['hall',hw])}if(vw)l.push(['velo',vw+(re<1.7?re:0)]);if(r.bs===s)l.push(['bac',r.lp+(!vw&&re<1.7?re:0)]);if(re>=1.7)l.push(['tec',re-MUR]);else if(re>0&&!vw&&r.bs!==s&&hw){l[0][1]+=re;hl=l[0][1]}return l};
   let a=c-MUR;for(const[k,x]of cote(0)){C.push(piece(k,B.A.at(a-x,a)));if(k==='hall')uH=sg*(-w/2+MUR+a-x/2);a-=x+MUR}A=poses(C,B.A,m.A,0,ho);a=c+NOYAU+MUR;for(const[k,x]of cote(1)){C.push(piece(k,B.A.at(a,a+x)));if(k==='hall')uH=sg*(-w/2+MUR+a+x/2);a+=x+MUR}Z=poses(C,B.A,m.Z,a,ho)}
  else{A=poses(C,B.A,m.A,0,ho);Z=poses(C,B.A,m.Z,c+NOYAU+MUR,ho);vide(B.A,m.A,0,c-MUR);vide(B.A,m.Z,c+NOYAU+MUR,B.A.L)}
  C.push(piece('esc',B.A.at(c,c+NOYAU)));const O=poses(C,B.O,m.O,0,ho),F=poses(C,B.F,m.F,0,ho),G=poses(C,B.G,m.G,0,ho);if(B.O)vide(B.O,m.O,0,B.O.L);if(L){vide(B.F,m.F,0,B.F.L);vide(B.G,m.G,0,B.G.L)}
  // couloir : il s'arrête avant le pignon ; la surface au-delà revient aux logements d'angle
  const yb=simple?-d/2+MUR:-COUL/2,yh=yb+COUL,fin=l=>l[l.length-1],ux=w/2-d/2,xl=m.xl,xr=m.xr,G0=-w/2+MUR+i,G1=w/2-MUR-i;
  const r0=[G0+(xl?xl+MUR:0),yb,G1-(xr?xr+MUR:0),yh],ang=(c,axe,t,x,E,s,e)=>{if(!c)return;const M=axe||sg>0?1:-1;c.po={i:axe,t,x:M*(E-s*((x?x+MUR:0)+PORTES/2))};if(x){const r=mir(e);(c.ext=c.ext||[]).push(r)}};
  const ym=(yb+yh)/2,bas=simple?yb:ym+MUR/2;
  ang(A[0],0,1,xl,G0,-1,[G0,bas,G0+xl,yh+MUR]);ang(O[0],0,-1,xl,G0,-1,[G0,yb-MUR,G0+xl,ym-MUR/2]);ang(fin(Z),0,1,xr,G1,1,[G1-xr,bas,G1,yh+MUR]);ang(L?F[0]:fin(O),0,-1,xr,G1,1,[G1-xr,yb-MUR,G1,ym-MUR/2]);
  C.push(piece('circ',r0));if(L){const xw=m.xw,E=d/2-e.b+MUR+i,ua=ux-COUL/2,ub=ux+COUL/2;const ex=(c,t,r)=>{if(!c)return;const tt=sg<0?-t:t;c.po={i:1,t:tt,x:E+(xw?xw+MUR:0)+PORTES/2};if(xw)(c.ext=c.ext||[]).push(mir(r))};ex(fin(F),1,[ux+MUR/2,E,ub+MUR,E+xw]);ex(fin(G),-1,[ua-MUR,E,ux-MUR/2,E+xw]);C.push(piece('circ',[ua,E+(xw?xw+MUR:0),ub,-COUL/2]),piece('cel',[w/2-d+MUR+i,-d/2+MUR,w/2-d+MUR+p,-COUL/2-MUR]))}
  for(const c of C)if(c.k[0]==='T'&&c.k!=='tec'){const x=(c.ext||[]).reduce((s,e)=>s+(e[2]-e[0])*(e[3]-e[1]),0);c.sh=(c.m*q.k+x)*CLOI;c.m+=x}return C};
 niv.push({k:'rdc',nb:1,C:etage('rdc')});if(up>0)niv.push({k:'etage',nb:up,C:etage('etage')});if(e.c)niv.push({k:'comb',att:AT,nb:1,C:etage('comb')});
 const ty=[0,0,0,0,0];let shab=0,n=0,hs=0;for(const q of niv)for(const c of q.C)if(c.sh){const i=+c.k[1]-1;ty[i]+=q.nb;shab+=c.sh*q.nb;n+=q.nb;if(c.sh<SU[i-1][0]-.05||c.sh>SU[i-1][1]+.05){hs+=q.nb;c.hs=1}}
 const m2=k=>niv[0].C.filter(c=>c.k===k).reduce((s,c)=>s+c.m,0),ve=ty[0]+ty[1]+2*(ty[2]+ty[3]+ty[4]),o={niv,n,ty,shab,u:uH,hall:hl,ve,hs,vm:m2('velo'),vp:Math.floor(m2('velo')/(M2V*(1+DEG))+1e-6),bac:m2('bac'),kc,ok:m2('velo')>=ve*M2V*(1+DEG)-.01&&m2('bac')>0,p,sc:best.s};
 if(memE.size>6000)memE.clear();memE.set(cle,o);return o}
const logE=(e,h)=>e.t==='ind'?1:etages(e,h).n;
const plPk=e=>Math.floor(e.w/PL_W+1e-6)*e.r;
const PMR=3.3; // largeur d'une place adaptée
// devant une maison : une place standard et une place PMR. Leurs 5,80 m débordent un peu d'une façade de 5,65 m :
// les places d'un groupe se suivent donc, centrées sur le groupe (po = décalage de chaque maison)
const plFr=e=>e.f>=PL_L&&e.w>=PMR?e.w>=PL_W+PMR-.3?2:1:0;
function aligneP(els){const I=els.filter(e=>e.t==='ind'),D=PL_W+PMR;for(const e of I){delete e.po;if(e.ga||e.sd)continue;const G=I.map(f=>({f,q:loc(e,[f.x,f.y])})).filter(({f,q})=>Math.abs(q[1])<1.5&&Math.cos(f.a-e.a)>.99).sort((a,b)=>a.q[0]-b.q[0]);const i=G.findIndex(x=>x.f===e);let a=i,b=i;const col=(x,y)=>Math.abs(y.q[0]-x.q[0]-(x.f.w+y.f.w)/2)<.15,nu=x=>!x.f.ga&&!x.f.sd;while(a>0&&col(G[a-1],G[a])&&nu(G[a-1]))a--;while(b<G.length-1&&col(G[b],G[b+1])&&nu(G[b+1]))b++;
 // une place devant le garage voisin, contre la rangée, ne doit pas être recouverte
 const g=G.slice(a,b+1),W=g.map(x=>Math.max(x.f.w,D)),tot=W.reduce((s,v)=>s+v,0),u0=g[0].q[0]-g[0].f.w/2,u1=g[g.length-1].q[0]+g[g.length-1].f.w/2,A=a>0&&col(G[a-1],G[a])&&G[a-1].f.ga>0,Z=b<G.length-1&&col(G[b],G[b+1])&&G[b+1].f.ga<0;let u=A&&!Z?u0:Z&&!A?u1-tot:(u0+u1-tot)/2;for(let k=0;k<i-a;k++)u+=W[k];const po=Math.round((u+W[i-a]/2)*1e3)/1e3;if(Math.abs(po)>.005)e.po=po}return els}
const parLog=(k,R,h)=>val(k==='col'?h.stc:h.sti)??val(R.st)??STDEF[k];
const stHyp=(k,R,h)=>!isN(k==='col'?h.stc:h.sti)&&!isN(R.st)&&!isN(R.sm);
// règle de stationnement en clair : places exigibles par logement ou par surface
const regSt=(k,R,h,nom='logement')=>{const f=v=>String(Math.round(v*100)/100).replace('.',','),own=isN(k==='col'?h.stc:h.sti),L=[];if(own||isN(R.st)||!isN(R.sm))L.push(f(parLog(k,R,h))+' pl./'+nom);if(!own&&val(R.sm,0)>0)L.push('1 pl./'+f(+R.sm)+' m² de SDP');return L.join(' et ')};
function besoin(n,sdp,k,R,h){const own=val(k==='col'?h.stc:h.sti);let p=n*parLog(k,R,h);if(own==null&&!isN(R.st)&&isN(R.sm))p=0;if(own==null&&val(R.sm,0)>0)p=Math.max(p,sdp/+R.sm);return Math.ceil(p-1e-6)}
// répartition entière des logements par type, au plus proche des parts demandées
function repart(n,parts){const s=parts.reduce((a,b)=>a+(+b||0),0);if(!s)return parts.map(()=>0);const x=parts.map(p=>n*(+p||0)/s),o=x.map(Math.floor);let r=n-o.reduce((a,b)=>a+b,0);x.map((v,i)=>[v-o[i],i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).forEach(([,i])=>{if(r-->0)o[i]++});return o}
const maison=(t,R,h)=>{const[s,w,,pr]=t,b=bati('ind',R,h,val(pr,0)>0?+pr:null);if(val(pr,0)>0)return{w:+w,d:+pr,n:b.n,c:b.c,sh:s/2,...(t[4]?{ga:1}:{})};const k=val(h.kpi,88)*val(h.ksi,95)/1e4*(b.n+b.kf);let W=+w,d=s/k/W;if(d>12){W=Math.ceil(s/k/12*2)/2;d=s/k/W}return{w:W,d:Math.max(6,Math.ceil(d*10-1e-6)/10),n:b.n,c:b.c}};

// ---- grille de travail, tournée selon la direction étudiée
// les distances aux limites sont gardées en mémoire : seules les zones étudiées changent d'un essai à l'autre
function grid(T,th,reg){const M=T.grids=T.grids||new Map,k=th.toFixed(5);if(!M.has(k))M.set(k,grille(T,th));const g=M.get(k);return{...g,reg:reg?Uint8Array.from(g.pt,p=>reg(p)?1:0):g.ins}}
function grille(T,th){const[c,s]=axes(th),R=p=>[p[0]*c+p[1]*s,-p[0]*s+p[1]*c],G=p=>[p[0]*c-p[1]*s,p[0]*s+p[1]*c],b=bbox(T.P.map(p=>p.map(r=>r.map(R)))),st=Math.max(.5,Math.sqrt((b[2]-b[0])*(b[3]-b[1])/26000)),nx=Math.ceil((b[2]-b[0])/st)+1,ny=Math.ceil((b[3]-b[1])/st)+1,N=nx*ny;
 const g={th,st,nx,ny,x:b[0],y:b[1],G,R,ins:new Uint8Array(N),dv:new Float32Array(N),dl:new Float32Array(N),pt:new Array(N)};
 for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){const p=G([g.x+i*st,g.y+j*st]);g.pt[k]=p;g.ins[k]=inP(p,T.P)?1:0;if(g.ins[k]){g.dv[k]=dEdge(T,p,true);g.dl[k]=dEdge(T,p,false)}}
 return g}
// distance d'un point à un élément déjà posé (le lot entier pour une maison)
const dEl=(e,p,whole)=>e.t==='vo'?Math.max(0,dLine(e.pts,p)-e.w/2):e.t==='old'?(inP(p,[e.P])?0:Math.min(...e.P.map(r=>dLine(r,p)))):e.t==='ind'&&whole?Math.min(dRect(e,p,-e.d/2-e.g,e.d/2+e.f),...(e.sd?[pmrS(e),stdS(e)].map(F=>inPoly(p,F)?0:dLine([...F,F[0]],p)):[])):enL(e)||e.ga?Math.min(...parts(e).map(q=>dRect(q,p))):dRect(e,p);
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

// ---- orientation : façades principales à l'est et à l'ouest, donc longueur des bâtiments dans l'axe nord-sud
const TOL=30,ecartEO=a=>{const d=Math.abs(((a*180/Math.PI-90)%180+180)%180);return Math.min(d,180-d)};
// séjour d'une maison : côté jardin. Est, sud et ouest conviennent ; jamais le nord (à moins de 60° du nord)
const nordJ=a=>-Math.cos(a)>Math.sin(TOL*RD)+.01;
// logements d'un immeuble dont toutes les façades donnent au nord, par niveau courant
const nordC=(e,h)=>{const F=foot(e),c=axes(e.a);let n=0;for(const q of etages(e,h).niv)for(const x of q.C){if(!x.sh)continue;const[u0,v0,u1,v1]=x.r,m=q.att?RETRAIT+.9:.9,dedans=(u,v)=>inPoly(glo(e,u,v),F),f=[];for(const[du,dv]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=(u0+u1)/2+du*((u1-u0)/2+m),v=(v0+v1)/2+dv*((v1-v0)/2+m);if(!dedans(u,v))f.push(du*c[1]+dv*c[0])}if(f.length&&f.every(y=>y>Math.sin(TOL*RD)+.01))n+=q.nb}return n};
// directions du terrain, à angle droit près : les maisons essaient les deux sens de chacune
const angM=T=>angles(T).filter((_,i)=>!(i%2));
// directions du terrain qui conviennent ; à défaut, plein nord-sud
const angEO=T=>{const l=angles(T).filter(a=>ecartEO(a)<=TOL).sort((a,b)=>ecartEO(a)-ecartEO(b));return l.length?l:[Math.PI/2]};
// linéaire de voirie créée : axes des voies, allées bordées de places et aires de retournement
const lin=els=>els.reduce((s,e)=>s+(e.t==='vo'?LEN(e):e.t==='pk'?e.w:e.t==='rt'?RET:0),0);
// longueur de voie qui ne dessert aucune maison : détours et simples passages. Elle compte double dans le choix d'un plan de maisons
const passage=(els,I=els.filter(e=>e.t==='ind'))=>els.reduce((s,e)=>{if(e.t!=='vo')return s;for(let i=1;i<e.pts.length;i++){const a=e.pts[i-1],b=e.pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/2));for(let k=0;k<n;k++){const t=(k+.5)/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(!I.some(m=>Math.hypot(m.x-p[0],m.y-p[1])<20&&(q=>Math.abs(q[0])<m.w/2+1.5&&q[1]>m.d/2&&q[1]<m.d/2+m.f+e.w/2+1.5)(loc(m,p))))s+=L/n}}return s},0),coutV=els=>cout(els)+passage(els);
// poids d'un mètre de voirie, un logement valant 10
// tronçons de voie ni parallèles ni perpendiculaires aux bâtiments : un tracé droit et d'équerre est préféré
const biais=els=>{const r=els.find(e=>e.t==='col'||e.t==='ind');if(!r)return 0;const ec=a=>Math.abs(Math.sin(2*(a-r.a)))>.14;return els.reduce((s,e)=>{if(e.t==='pk')return s+(ec(e.a)?e.w:0);if(e.t!=='vo')return s;for(let i=1;i<e.pts.length;i++){const x=e.pts[i][0]-e.pts[i-1][0],y=e.pts[i][1]-e.pts[i-1][1],l=Math.hypot(x,y);if(l>2&&ec(Math.atan2(y,x)))s+=l}return s},0)},cout=els=>lin(els)+.6*biais(els)+300*etroits(TER,els).length;
// un accès n'est possible que si la façade sur rue est au moins aussi large que la voie
let TER=null;
function facades(T){if(T.fac)return T.fac;const G=[];for(const e of T.E){if(!e.v)continue;const t=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.1,l=G.filter(g=>g.some(f=>[f.a,f.b].some(p=>t(p,e.a)||t(p,e.b))));const n=[e,...l.flat()];for(const g of l)G.splice(G.indexOf(g),1);G.push(n)}return T.fac=G.map(g=>({g,L:g.reduce((s,e)=>s+Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),0)}))}
function etroits(T,els){if(!T)return[];const F=facades(T);if(!F.some(f=>f.L<12))return[];return els.filter(e=>e.t==='vo'&&[e.pts[0],e.pts[e.pts.length-1]].some(p=>{if(dEdge(T,p,true)>=1.6)return false;let b=null;for(const f of F)for(const s of f.g){const d=dLine([s.a,s.b],p);if(!b||d<b.d)b={d,L:f.L}}return b&&b.L<e.w}))}
const NPG=400;
const pdsV=h=>10/Math.max(1,val(h.mv,20));

// un projet n'a qu'un accès sur la voie publique : dès qu'il existe, les autres voies se raccordent au réseau interne
const surRue=(T,e)=>e.t==='vo'&&[e.pts[0],e.pts[e.pts.length-1]].some(p=>dEdge(T,p,true)<1.6);
const nbAcces=(T,els)=>{const L=[];for(const e of els)if(e.t==='vo')for(const p of[e.pts[0],e.pts[e.pts.length-1]])if(dEdge(T,p,true)<1.6&&!L.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<6))L.push(p);return L.length};
// maison dont les places s'ouvrent sur la voie publique, sans voie interne devant elle
const surVoieP=(T,e,V)=>{if(e.f<=0)return false;const p=glo(e,0,e.d/2+e.f);return dEdge(T,p,true)<2.5&&!V.some(v=>dLine(v.pts,p)<v.w/2+1)};

// arrivée face à un côté de l'aire de retournement, et non sur un angle
const faceRt=(e,p,w)=>{const[u,v]=loc(e,p).map(Math.abs);return Math.min(u,v)<=RET/2-w/2+.05};
// ---- desserte : plus court chemin praticable jusqu'à la voie publique ou à une voie déjà tracée
function route(g,T,els,src,w,prive){const{nx,ny,st}=g,pub=!prive&&!els.some(e=>surRue(T,e)),h=w/2,free=mask(g,k=>g.dl[k]>=h-.3,els,e=>e.t==='vo'||e.t==='rt'?null:e.t==='pk'||e.t==='ind'?h-.1:e.t==='col'?h+AI:h+1),N=nx*ny,D=new Float32Array(N).fill(1/0),from=new Int32Array(N).fill(-1),near=p=>{const q=g.R(p),i=Math.round((q[0]-g.x)/st),j=Math.round((q[1]-g.y)/st);return i<0||j<0||i>=nx||j>=ny?-1:j*nx+i},S0=src.map(near).filter(k=>k>=0&&g.ins[k]);
 // longueurs entières (10 droit, 14 en biais) rangées par paquets : parcours par distance croissante
 const but=new Uint8Array(N);for(let k=0;k<N;k++)if(pub&&g.ins[k]&&g.dv[k]<=st*1.5)but[k]=1;
 for(const e of els)if(e.t==='vo'){const q=e.pts.map(g.R),X=q.map(p=>p[0]),Y=q.map(p=>p[1]),lim=(a,o,n)=>Math.min(n-1,Math.max(0,Math.round((a-o)/st)));for(let j=lim(Math.min(...Y)-st,g.y,ny);j<=lim(Math.max(...Y)+st,g.y,ny);j++)for(let i=lim(Math.min(...X)-st,g.x,nx);i<=lim(Math.max(...X)+st,g.x,nx);i++)if(dLine(e.pts,g.pt[j*nx+i])<=st)but[j*nx+i]=1}else if(e.t==='rt')for(let k=0;k<N;k++)if(g.ins[k]&&dRect(e,g.pt[k])<=st*.8&&faceRt(e,g.pt[k],w))but[k]=1;
 const pq=Array.from({length:15},()=>[]);let reste=0,end=-1;for(const k of S0){D[k]=0;pq[0].push(k);reste++}
 for(let d=0;reste&&end<0;d++){const L=pq[d%15];for(let z=0;z<L.length;z++){const k=L[z];reste--;if(D[k]!==d)continue;if(but[k]){end=k;break}const i=k%nx,j=(k/nx)|0;
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b||i+a<0||j+b<0||i+a>=nx||j+b>=ny)continue;const q=k+a+b*nx;if(!free[q])continue;const n=d+(a&&b?14:10);if(n<D[q]){D[q]=n;from[q]=k;pq[n%15].push(q);reste++}}}L.length=0}
 if(end<0)return null;const c=[];for(let k=end;k>=0;k=from[k])c.unshift(k);
 const vis=(a,b)=>{const n=Math.max(Math.abs(a%nx-b%nx),Math.abs(((a/nx)|0)-((b/nx)|0)));for(let t=1;t<n;t++){const i=Math.round(a%nx+(b%nx-a%nx)*t/n),j=Math.round(((a/nx)|0)+(((b/nx)|0)-((a/nx)|0))*t/n);if(!free[j*nx+i])return false}return true};
 const o=[c[0]];for(let i=0;i<c.length-1;){let j=c.length-1;while(j>i+1&&!vis(c[i],c[j]))j--;o.push(c[j]);i=j}
 const pts=o.map(k=>g.pt[k]);if(pub&&g.dv[end]<=st*1.5){let q=null,bd=1/0;for(const e of T.E)if(e.v){const p=pts[pts.length-1],x=e.b[0]-e.a[0],y=e.b[1]-e.a[1],l=x*x+y*y,t=l?Math.max(0,Math.min(1,((p[0]-e.a[0])*x+(p[1]-e.a[1])*y)/l)):0,f=[e.a[0]+t*x,e.a[1]+t*y],d=Math.hypot(p[0]-f[0],p[1]-f[1]);if(d<bd){bd=d;q=f}}if(bd>.05)pts.push(q)}
 // la voie pénètre d'équerre dans l'aire de retournement, sur toute sa largeur
 {const p=pts[pts.length-1];for(const e of els)if(e.t==='rt'&&dRect(e,p)<=st){const[u,v]=loc(e,p),m=RET/2-1.5;pts.push(Math.abs(u)>=Math.abs(v)?glo(e,Math.sign(u)*m,v):glo(e,u,Math.sign(v)*m));break}}
 {const p=pts[pts.length-1],m=RET/2-h;for(const e of els)if(e.t==='rt'&&dRect(e,p)<=st){const[u,v]=loc(e,p);const r=pts[pts.length-2]||p,l=Math.hypot(p[0]-r[0],p[1]-r[1])||1,pris=[-1,-.8,-.6,-.4,-.2,0,.2,.4,.6,.8,1].filter(c=>dRect(e,[p[0]-(p[1]-r[1])/l*h*c,p[1]+(p[0]-r[0])/l*h*c])<=.8).length;
  // rien à faire si la voie débouche déjà sur la moitié de sa largeur
  if(pris<6&&Math.abs(u)>m+.1&&Math.abs(v)>m+.1){pts.push(glo(e,Math.sign(u)*m,Math.sign(v)*m));break}}}
 return{pts,len:pts.reduce((s,p,i)=>i?s+Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0,0)}}

// table de sommes : dit en une opération si un rectangle de la grille est entièrement libre
function somme(g,m){const X=g.nx+1,A=new Uint32Array(X*(g.ny+1));for(let j=0;j<g.ny;j++){let l=0;for(let i=0;i<g.nx;i++){l+=m[j*g.nx+i];A[(j+1)*X+i+1]=A[j*X+i+1]+l}}return(i0,j0,i1,j1)=>i0>=0&&j0>=0&&i1<g.nx&&j1<g.ny&&A[(j1+1)*X+i1+1]-A[j0*X+i1+1]-A[(j1+1)*X+i0]+A[j0*X+i0]===(i1-i0+1)*(j1-j0+1)}
// ---- bouclage d'une desserte par son extrémité libre, sinon aire de retournement de 18 x 18 m
function boucle(g,T,els,p,dir,w,obst){const q=[p[0]+dir[0]*(w/2+.3),p[1]+dir[1]*(w/2+.3)];const rt=route(g,T,[...els,...obst],[q],w,true);if(!rt||rt.len>75)return null;rt.pts.unshift(p);return{t:'vo',pts:rt.pts,w}}
function retourne(g,els,p,sf){const h=Math.ceil(RET/g.st-1e-6),ok=somme(g,mask(g,k=>g.dv[k]>=3&&g.dl[k]>=.2,els,e=>e.t==='vo'?null:e.t==='col'?AI:.01)),c=g.R(p),i0=Math.round((c[0]-g.x)/g.st),j0=Math.round((c[1]-g.y)/g.st);let best=null;
 for(let j=j0-h-1;j<=j0+1;j++)for(let i=i0-h-1;i<=i0+1;i++){if(!ok(i,j,i+h,j+h))continue;const u=g.x+(i+h/2)*g.st,v=g.y+(j+h/2)*g.st,s=Math.min(Math.abs(u-c[0]),Math.abs(v-c[1]))+.2*Math.max(Math.abs(u-c[0]),Math.abs(v-c[1]));if(!best||s<best.s)best={s,u,v}}
 if(!best)return null;const q=g.G([best.u,best.v]);return{t:'rt',x:q[0],y:q[1],a:g.th,w:RET,d:RET}}

// ---- circulation : carrefours, rayons de giration, retournement en T, continuité, cheminements piétons
// places d'une nappe : rangée s (côté des v positifs ou négatifs) et rang k ; à une seule rangée, l'allée est du côté des v négatifs
const rangs=e=>e.r===2?[1,-1]:[1];
const placeB=(e,s,k,m=0)=>{const u=-e.w/2+k*PL_W,b=e.d/2;return box(e,u+m,s>0?b-PL_L+m:-b+m,u+PL_W-m,s>0?b-m:-b+PL_L-m)};
// places d'une maison l'une derrière l'autre le long du pignon (e.sd : côté, 1 ou -1) : la place PMR devant, l'autre contre le pignon, et un seuil de 1,20 m jusqu'à la porte
const boxS=(e,u0,v0,u1,v1)=>box(e,Math.min(e.sd*u0,e.sd*u1),v0,Math.max(e.sd*u0,e.sd*u1),v1);
const pmrS=(e,m=0)=>boxS(e,e.w/2+m,e.d/2+e.f-PL_L+m,e.w/2+PMR-m,e.d/2+e.f-m),stdS=(e,m=0)=>boxS(e,e.w/2+m,e.d/2+e.f-2*PL_L+m,e.w/2+PL_W-m,e.d/2+e.f-PL_L-m);
// maison avec garage : une place dans le garage, une place de 3,30 m devant, et un chemin de 1,20 m jusqu'à la porte d'entrée
const boxG=(e,a,v0,b,v1)=>{const u=x=>e.ga*(e.w/2-x);return box(e,Math.min(u(a),u(b)),v0,Math.max(u(a),u(b)),v1)},plG=(e,m=0)=>boxG(e,m,e.d/2+e.f-PL_L+m,PMR-m,e.d/2+e.f-m);
const devP=e=>!(e.f>0)?[]:e.ga?[plG(e),boxG(e,GAR.w,e.d/2,GAR.w+1.3,e.d/2+GAR.d+1.2)]:e.sd?[pmrS(e),stdS(e),boxS(e,e.w/2-1.6,e.d/2,e.w/2,e.d/2+1.2)]:[box(e,-e.w/2,e.d/2,e.w/2,e.d/2+e.f)];
const surDev=(e,p)=>e.sd||e.ga?e.f>0&&devP(e).some(F=>inPoly(p,F)):e.f>0&&dRect(e,p,e.d/2,e.d/2+e.f)===0;
const placesH=(e,m=0)=>{if(e.ga)return e.f>=PL_L?[{P:plG(e,m),pmr:true,c:glo(e,e.ga*(e.w-PMR)/2,e.d/2+e.f-PL_L/2),a:e.a}]:[];if(e.sd)return[{P:stdS(e,m),pmr:false,c:glo(e,e.sd*(e.w/2+PL_W/2),e.d/2+e.f-1.5*PL_L),a:e.a},{P:pmrS(e,m),pmr:true,c:glo(e,e.sd*(e.w/2+PMR/2),e.d/2+e.f-PL_L/2),a:e.a}];const n=plFr(e),o=e.po||0,v0=e.d/2+e.f-PL_L+m,v1=e.d/2+e.f-m,b=(u0,u1,pmr)=>({P:box(e,u0+m,v0,u1-m,v1),pmr,c:glo(e,(u0+u1)/2,(v0+v1)/2),a:e.a});return n===2?[b(o-(PL_W+PMR)/2,o-(PL_W+PMR)/2+PL_W,false),b(o+(PL_W+PMR)/2-PMR,o+(PL_W+PMR)/2,true)]:n?[b(o-PMR/2,o+PMR/2,true)]:[]},placesF=(e,m)=>placesH(e,m).map(p=>p.P);
const axeC=e=>e.t==='vo'?e.pts:[glo(e,-e.w/2,e.r===1?-PL_L/2:0),glo(e,e.w/2,e.r===1?-PL_L/2:0)],largC=e=>e.t==='vo'?e.w:ALLEE;
// position du point d'un axe le plus proche de p, comptée depuis le début
const surAxe=(l,p)=>{let b=null,f=0;for(let i=1;i<l.length;i++){const a=l[i-1],x=l[i][0]-a[0],y=l[i][1]-a[1],L=Math.hypot(x,y),t=L?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/L/L)):0,q=[a[0]+t*x,a[1]+t*y],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(!b||d<b.d-1e-9)b={d,q,s:f+t*L,i};f+=L}b.L=f;return b};
const aDist=(l,s)=>{for(let i=1;i<l.length;i++){const L=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);if(s<=L||i===l.length-1){const t=L?Math.min(1,s/L):0;return[l[i-1][0]+(l[i][0]-l[i-1][0])*t,l[i-1][1]+(l[i][1]-l[i-1][1])*t]}s-=L}return l[0]};
// carrefour de deux axes : leur point de croisement, même quand l'un s'arrête au bord de l'autre ; rien quand ils se prolongent
function croisAxe(e,l,bout,f,q){const p=l[bout?l.length-1:0],o=l[bout?l.length-2:1],m=axeC(f),a=m[q.i-1],b=m[q.i],u=[p[0]-o[0],p[1]-o[1]],v=[b[0]-a[0],b[1]-a[1]],D=u[0]*v[1]-u[1]*v[0],nu=Math.hypot(...u),nv=Math.hypot(...v);if(!nu||!nv)return q.q;if(Math.abs(D)<.34*nu*nv)return null;
 const t=((a[0]-p[0])*v[1]-(a[1]-p[1])*v[0])/D,x=[p[0]+u[0]*t,p[1]+u[1]*t],lim=(largC(e)+largC(f))/2+1.2;return Math.hypot(x[0]-p[0],x[1]-p[1])<=lim&&Math.hypot(x[0]-q.q[0],x[1]-q.q[1])<=lim?x:q.q}
// carrefours et virages : branches, et zone à dégager à chaque angle pour un engin de secours
// rayon intérieur R et surlargeur 15/R (arrêté du 31 janvier 1986) ; l'engin utilise toute la largeur des voies
function noeuds(T,els,R0=GIR){const N=els.filter(e=>e.t==='vo'||e.t==='pk'),Z=els.filter(e=>e.t==='rt'),X=[],out=[],E0=3+15/R0;
 N.forEach((e,i)=>{const l=axeC(e);for(const z of[0,1]){const p=l[z?l.length-1:0];N.forEach((f,j)=>{if(i===j)return;const q=surAxe(axeC(f),p);if(q.d<=largC(f)/2+.9){const x=croisAxe(e,l,z,f,q);if(x)X.push(x)}})}if(e.t==='vo')for(let k=1;k<l.length-1;k++)X.push(l[k])});
 const vus=[];for(const x of X){if(vus.some(v=>Math.hypot(v[0]-x[0],v[1]-x[1])<4.5)||Z.some(z=>dRect(z,x)<1.2))continue;vus.push(x);let br=[];
  for(const e of N){const l=axeC(e),q=surAxe(l,x);if(q.d>largC(e)/2+.9)continue;for(const[lg,sg]of[[q.s,-1],[q.L-q.s,1]]){if(lg<3)continue;const p=aDist(l,q.s+sg*Math.min(6,lg)),d=Math.hypot(p[0]-q.q[0],p[1]-q.q[1])||1,fin=sg<0?l[0]:l[l.length-1];
    br.push({e,w:largC(e),lg,d:[(p[0]-q.q[0])/d,(p[1]-q.q[1])/d],long:lg>=BRAS||dEdge(T,fin,true)<1.6||Z.some(z=>dRect(z,fin)<1.2)||N.some(f=>f!==e&&surAxe(axeC(f),fin).d<=largC(f)/2+.9)})}}
  for(const b of br)b.a=Math.atan2(b.d[1],b.d[0]);br.sort((a,b)=>a.a-b.a);br=br.filter((b,i)=>!br.some((c,j)=>j<i&&Math.abs(Math.atan2(Math.sin(b.a-c.a),Math.cos(b.a-c.a)))<.35));if(br.length<2)continue;
  // branche réservée aux véhicules légers (e.vl) : petit rayon, le retournement des camions se fait à un autre carrefour
  const vl=br.some(b=>b.e.vl),R=vl?3:R0,E=vl?3:E0;
  const n={x,br,co:[]};br.forEach((a,i)=>{const b=br[(i+1)%br.length];let t=b.a-a.a;if(t<=0)t+=2*Math.PI;if(br.length===2&&t>Math.PI)return;if(t<.8||t>2.3)return;const sn=Math.sin(t),cs=Math.cos(t),da=Math.min(R,R+E-a.w),db=Math.min(R,R+E-b.w),P=(u,v)=>[x[0]+a.d[0]*u+b.d[0]*v,x[1]+a.d[1]*u+b.d[1]*v],C=P(b.w/2/sn,a.w/2/sn),Ov=(a.w/2+da)/sn,Ou=(b.w/2+db)/sn,O=P(Ou,Ov);
   // courbe à trois centres : la trajectoire du véhicule (R) au milieu, raccordée aux deux bords par des rayons de 3 m tangents
   const bord=(d,n,e,r3)=>{const rc=Math.min(r3,e),of=Math.sqrt(Math.max(0,(R-rc)**2-(e-rc)**2)),p=[O[0]-n[0]*e-d[0]*of,O[1]-n[1]*e-d[1]*of],c=[p[0]+n[0]*rc,p[1]+n[1]*rc],l=Math.hypot(c[0]-O[0],c[1]-O[1])||1;return{p,c,rc,q:[O[0]+(c[0]-O[0])/l*R,O[1]+(c[1]-O[1])/l*R]}},tour3=(c,r,p,q,n)=>{const a0=Math.atan2(p[1]-c[1],p[0]-c[0]);let dt=Math.atan2(q[1]-c[1],q[0]-c[0])-a0;dt=Math.atan2(Math.sin(dt),Math.cos(dt));return Array.from({length:n+1},(_,k)=>[c[0]+r*Math.cos(a0+dt*k/n),c[1]+r*Math.sin(a0+dt*k/n)])};
   const na=[-a.d[1],a.d[0]],nb=[b.d[1],-b.d[0]],trace=r3=>{const A=bord(a.d,na,da,r3),B=bord(b.d,nb,db,r3);if((A.p[0]-C[0])*a.d[0]+(A.p[1]-C[1])*a.d[1]<.2||(B.p[0]-C[0])*b.d[0]+(B.p[1]-C[1])*b.d[1]<.2)return null;
   const ligne=(n,m)=>[C,...tour3(A.c,A.rc,A.p,A.q,n),...tour3(O,R,A.q,B.q,m).slice(1),...tour3(B.c,B.rc,B.q,B.p,n).slice(1)];return{L:ligne(8,24),P:ligne(2,6),O,E,R,na,nb,t}},t3=trace(3);if(t3)n.co.push({i,...t3,serre:()=>[1.5,.4].map(trace).filter(Boolean)})});out.push(n)}
 return out}
// recouvrement franc d'une zone de giration par un polygone
const touche=(P,F)=>{const c=[0,1].map(i=>P.reduce((s,p)=>s+p[i],0)/P.length),S=P.map(p=>[p[0]+(c[0]-p[0])*.06,p[1]+(c[1]-p[1])*.06]);return dPoly(S,F)<.03};
const presque=(e,x)=>Math.hypot(e.x-x[0],e.y-x[1])<(e.t==='ind'?26:e.w/2+(e.b||e.d)+14);
// une place ne peut pas empiéter sur une voie, une aire de retournement ou l'allée d'une autre nappe
const surRoule=(F,e,els)=>els.some(f=>f!==e&&(f.t==='vo'?f.pts.some((p,i)=>i&&dPolyLine(F,f.pts[i-1],p)<f.w/2-.35):f.t==='rt'?dRect(f,[e.x,e.y])<e.w/2+12&&dPoly(foot(shr(f,.35)),F)===0:f.t==='pk'&&Math.hypot(f.x-F[0][0],f.y-F[0][1])<f.w/2+14&&(v=>dPoly(box(f,-f.w/2+.3,v-ALLEE/2+.35,f.w/2-.3,v+ALLEE/2-.35),F)===0)(f.r===1?-PL_L/2:0)));
// passage réel d'un engin dans un carrefour : la bande balayée (rayon intérieur R, largeur E) est parcourue point par point, avec 8 m de
// ligne droite de part et d'autre ; rend les obstacles rencontrés
function balaye(c,Q){const hit=new Set,a0=Math.atan2(-c.na[1],-c.na[0]);let d=Math.atan2(-c.nb[1],-c.nb[0])-a0;d=Math.atan2(Math.sin(d),Math.cos(d));const pts=[];for(let r=c.R+.15;r<c.R+c.E-.1;r+=.45){for(let k=0;k<=24;k++){const a=a0+d*k/24;pts.push([c.O[0]+r*Math.cos(a),c.O[1]+r*Math.sin(a)])}}
 for(const p of pts)for(const q of Q)if(!hit.has(q)&&Math.hypot(q.c[0]-p[0],q.c[1]-p[1])<q.r&&inPoly(p,q.P))hit.add(q);return[...hit]}
// un angle est dégagé s'il ne touche ni bâtiment ni place de maison ; les places d'une nappe gênantes sont supprimées
function angleLibre(T,els,x,P){if(!P.every(p=>inP(p,T.P)||dEdge(T,p,true)<2))return false;return!els.some(e=>e.t==='old'?dPoly(P,e.P[0].slice(0,-1))<.01:(e.t==='col'||e.t==='ind')&&presque(e,x)&&(parts(e).some(q=>touche(P,foot(q)))||e.t==='ind'&&placesF(e,.1).some(q=>touche(P,q))))}
const BRAS=12; // longueur minimale d'une branche pour manoeuvrer : une benne de 26 t mesure un peu moins de 11 m
const WS=.5;
// à résultat voisin, un T est préféré à une aire de retournement
const palettes=els=>els.filter(e=>e.t==='rt').length;
let GIR=11,BT=60,AI=5;const seule=e=>e.t==='pk'&&e.d<12,AK=e=>e&&seule(e)?AI:Math.min(AI,3);
// mètres manquants autour des immeubles pour atteindre 9 m entre façade et voirie : départage les positions d'accès
const serre=els=>{const N=els.filter(e=>e.t==='vo'||e.t==='rt'||seule(e));return els.filter(e=>e.t==='col').reduce((s,e)=>s+Math.max(0,9-Math.min(9,...N.map(n=>dVoirie(e,n)))),0)};
const dVoirie=(e,n)=>n.t==='vo'?Math.max(0,Math.min(...parts(e).flatMap(q=>n.pts.slice(1).map((p,i)=>dPolyLine(foot(q),n.pts[i],p))))-n.w/2):dB(e,n);
// carrefour utilisable pour un retournement en T : trois branches assez longues, avec deux angles voisins dégagés
function girations(T,els){const n=noeuds(T,els);for(const q of n){for(const c of q.co){c.ok=angleLibre(T,els,q.x,c.P);
  // place comptée : le raccord avec le bord se réduit, la trajectoire du véhicule reste la même
  if(!c.ok)for(const z of c.serre())if(angleLibre(T,els,q.x,z.P)){Object.assign(c,z,{ok:true});break}delete c.serre}const k=q.br.length;q.T=k>=3&&!q.br.some(b=>b.e.vl)&&q.br.some((b,i)=>{const av=(i+k-1)%k,ap=(i+1)%k;return b.long&&q.br[av].long&&q.br[ap].long&&q.co.some(c=>c.i===av&&c.ok)&&q.co.some(c=>c.i===i&&c.ok)})}return n}
// continuité : une voie ne traverse pas de places et débouche sur une surface roulable d'au moins 3 m de large
function ruptures(T,els){const N=els.filter(e=>e.t==='vo'||e.t==='pk'||e.t==='rt'),K=els.filter(e=>e.t==='pk'),I=els.filter(e=>e.t==='ind'),out=[],roule=(p,e0)=>N.some(e=>e!==e0&&(e.t==='rt'?dRect(e,p)<.35:e.t==='vo'?dLine(e.pts,p)<=e.w/2+.35:(q=>Math.abs(q[0])<=e.w/2+.35&&Math.abs(q[1]-(e.r===1?-PL_L/2:0))<=ALLEE/2+.2)(loc(e,p))));
 for(const v of els){if(v.t!=='vo')continue;const zone=[...K.flatMap(e=>rangs(e).map(s=>box(e,-e.w/2+.3,s>0?e.d/2-PL_L+.3:-e.d/2+.3,e.w/2-.3,s>0?e.d/2-.3:-e.d/2+PL_L-.3))),...I.filter(e=>dLine(v.pts,[e.x,e.y])<16).flatMap(e=>placesF(e,.3))];if(zone.some(F=>v.pts.some((p,i)=>i&&dPolyLine(F,v.pts[i-1],p)<v.w/2-.3)))out.push(v)}
 for(const e of N){if(e.t==='rt')continue;const l=axeC(e);for(const[p,q]of[[l[0],l[1]],[l[l.length-1],l[l.length-2]]]){if(dEdge(T,p,true)<1.6||!N.some(f=>f!==e&&(f.t==='rt'?dRect(f,p)<1.2:surAxe(axeC(f),p).d<=largC(f)/2+.9)))continue;const L=Math.hypot(p[0]-q[0],p[1]-q[1])||1,d=[(p[0]-q[0])/L,(p[1]-q[1])/L];
   const z=els.find(f=>f.t==='rt'&&dRect(f,p)<1.2);if(z&&!faceRt(z,p,largC(e)-.5)&&!out.includes(e)){out.push(e);continue}
   if(![-1.5,-.75,0,.75,1.5].every(k=>[.3,1.2].some(m=>roule([p[0]+d[0]*m-d[1]*k,p[1]+d[1]*m+d[0]*k],e)||roule([p[0]-d[0]*m-d[1]*k,p[1]-d[1]*m+d[0]*k],e)))&&!out.includes(e))out.push(e)}}
 return out}
// entrée d'un immeuble : au milieu de la façade la plus proche du stationnement
function porte(e,els,h){const u=etages(e,h).u,K=els.filter(q=>q.t==='pk'),r=K.length?K:els.filter(q=>q.t==='vo'||q.t==='rt');return[1,-1].filter(s=>!enL(e)||s>0).map(s=>({s,u,p:glo(e,u,s*(e.d/2+1.2))})).map(x=>({...x,q:(r.length?Math.min(...r.map(q=>dEl(q,x.p))):0)+(inP(x.p,T0P(els))?0:1e3)})).sort((a,b)=>a.q-b.q)[0]}
let zoneP=null;const T0P=()=>zoneP;
// cheminements : chaque nappe est reliée au hall le plus proche, chaque hall à une nappe. Traverser une rangée supprime une place
function amenager(T,els,h){aligneP(els);zoneP=T.P;GIR=val(h.rg,11);BT=val(h.bt,60);const cle=JSON.stringify([els,h.ch,GIR,h.keep,h.pp,h.ty,h.kc,h.toc,HM.col]),M=T.amen=T.amen||new Map;if(M.has(cle))return M.get(cle);
 const tout=[...els,...keepOld(T,h)],nds=girations(T,tout),ote=new Map,otee=(e,s,k)=>ote.get(e.id)?.has(s+','+k),oter=(e,s,k)=>{if(!ote.has(e.id))ote.set(e.id,new Set);ote.get(e.id).add(s+','+k)},K=els.filter(e=>e.t==='pk'),C=els.filter(e=>e.t==='col'),chem=[],lc=val(h.ch,1.5),nk=e=>Math.floor(e.w/PL_W+1e-6),pmr=[],pris=new Set,pk1=(e,s,k)=>e.id+'/'+s+'/'+k;let dist=null;
 for(const q of nds)for(const c of q.co)if(c.ok)for(const e of K)if(presque(e,q.x))for(const s of rangs(e))for(let k=0;k<nk(e);k++)if(touche(c.P,placeB(e,s,k,.1)))oter(e,s,k);
 for(const e of K)for(const s of rangs(e))for(let k=0;k<nk(e);k++)if(!otee(e,s,k)){const P=placeB(e,s,k,.12),c=glo(e,-e.w/2+(k+.5)*PL_W,s*(e.d/2-PL_L/2));if(surRoule(P,e,els)||nds.some(q=>presque(e,q.x)&&q.co.some(x=>x.ok&&balaye(x,[{P,c,r:3}]).length)))oter(e,s,k)}
 if(K.length&&C.length&&lc>0){const g=grid(T,C[0].a%Math.PI),{nx,ny,st}=g,NN=nx*ny,co=new Uint8Array(NN),H=C.map(e=>({e,...porte(e,els,h)})),vert=[...C,...els.filter(e=>e.t==='ind'),...keepOld(T,h)],rou=els.filter(e=>e.t==='vo'||e.t==='rt');
  const m=mask(g,()=>true,vert,e=>e.t==='ind'?.3:.75);for(let k=0;k<NN;k++){if(!m[k])continue;const p=g.pt[k];let c=10;for(const e of K){const q=loc(e,p);if(Math.abs(q[0])<e.w/2+.5&&Math.abs(q[1])<e.d/2+.5){const al=Math.abs(q[1]-(e.r===1?-PL_L/2:0))<ALLEE/2;c=al?30:0;break}}if(c&&rou.some(e=>dEl(e,p)<=0))c=30;co[k]=c}
  const cell=p=>{const q=g.R(p);let i=Math.round((q[0]-g.x)/st),j=Math.round((q[1]-g.y)/st),b=-1,bd=9;for(let a=-3;a<4;a++)for(let c=-3;c<4;c++){const x=i+a,y=j+c;if(x<0||y<0||x>=nx||y>=ny||!co[y*nx+x])continue;const d=Math.hypot(a,c);if(d<bd){bd=d;b=y*nx+x}}return b};
  for(const o of H){const D=o.D=new Float32Array(NN).fill(1/0),F=o.F=new Int32Array(NN).fill(-1),k0=cell(o.p);if(k0<0)continue;const pq=Array.from({length:44},()=>[]);D[k0]=0;pq[0].push(k0);let reste=1;for(let d=0;reste;d++){const L=pq[d%44];for(let z=0;z<L.length;z++){const k=L[z];reste--;if(D[k]!==d)continue;const i=k%nx,j=(k/nx)|0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b||i+a<0||j+b<0||i+a>=nx||j+b>=ny)continue;const q=k+a+b*nx;if(!co[q])continue;const n=d+Math.round(co[q]*(a&&b?1.4:1));if(n<D[q]){D[q]=n;F[q]=k;pq[n%44].push(q);reste++}}}L.length=0}}
  const lie=(e,o)=>{let b=null;const v0=e.r===1?-PL_L/2:0,essai=(ext,int,perte,sk)=>{const k=cell(ext);if(k<0||!isFinite(o.D[k]))return;const c=o.D[k]*st/10+perte*10+Math.hypot(ext[0]-int[0],ext[1]-int[1]);if(!b||c<b.c-1e-6)b={c,k,int,ext,sk,o,e}};
   for(const s of rangs(e))for(let k=0;k<nk(e);k++){const u=-e.w/2+(k+.5)*PL_W;essai(glo(e,u,s*(e.d/2+1.1)),glo(e,u,s*(e.d/2-PL_L)),otee(e,s,k)?0:1,[s,k])}
   if(e.r===1)for(let u=-e.w/2+1;u<e.w/2;u+=1)essai(glo(e,u,-e.d/2-1),glo(e,u,-e.d/2),0);for(const s of[1,-1])for(const w of[-1.8,1.8])essai(glo(e,s*(e.w/2+1.1),v0+w),glo(e,s*(e.w/2-.2),v0+w),0);return b};
  const pose=b=>{if(!b)return;const{F}=b.o,c=[];for(let k=b.k;k>=0;k=F[k])c.push(k);const vis=(a,z)=>{const n=Math.max(Math.abs(a%nx-z%nx),Math.abs(((a/nx)|0)-((z/nx)|0)));for(let t=1;t<n;t++){const i=Math.round(a%nx+(z%nx-a%nx)*t/n),j=Math.round(((a/nx)|0)+(((z/nx)|0)-((a/nx)|0))*t/n);if(co[j*nx+i]!==co[a])return false}return true},q=[c[0]];for(let i=0;i<c.length-1;){let j=c.length-1;while(j>i+1&&!vis(c[i],c[j]))j--;q.push(c[j]);i=j}
   if(b.sk){const uc=-b.e.w/2+(b.sk[1]+.5)*PL_W,u=Math.max(uc-.5,Math.min(uc+.5,loc(b.e,b.o.p)[0]));b.ext=glo(b.e,u,b.sk[0]*(b.e.d/2+.8));b.int=glo(b.e,u,b.sk[0]*(b.e.d/2-PL_L))}const pts=[b.int,b.ext,...q.slice(1,-1).map(k=>g.pt[k]),b.o.p,glo(b.o.e,b.o.u,b.o.s*b.o.e.d/2)];chem.push({pts,w:lc,b});if(b.sk)oter(b.e,...b.sk);b.o.lie=1};
  // une petite nappe n'a pas son propre chemin : la nappe voisine est déjà reliée
  const gr=K.filter(e=>plPk(e)>=8);for(const e of gr.length?gr:K.slice(0,1))pose(H.map(o=>lie(e,o)).filter(Boolean).sort((a,b)=>a.c-b.c)[0]);for(const o of H)if(!o.lie)pose(K.map(e=>lie(e,o)).filter(Boolean).sort((a,b)=>a.c-b.c)[0]);
  dist=p=>{const k=cell(p);return k<0?1/0:Math.min(...H.map(o=>o.D[k]))};
  for(const o of H)if(!o.lie)(chem.sans=chem.sans||[]).push(o.e.id)}
 // places PMR des immeubles : d'abord contre un cheminement, qui leur cède 0,80 m, sinon au plus près des halls en regroupant des places
 if(C.length&&K.length){const pct=val(h.pp,5)/100,tot=()=>K.reduce((s,e)=>s+plPk(e)-(ote.get(e.id)?.size||0),0);let n=Math.ceil(tot()*pct-1e-9);const lib=(e,s,k)=>k>=0&&k<nk(e)&&!otee(e,s,k)&&!pris.has(pk1(e,s,k)),mets=(e,s,u0,ks)=>{const u1=u0+PMR,v=s*(e.d/2-PL_L/2);pmr.push({P:box(e,u0,v-PL_L/2,u1,v+PL_L/2),c:glo(e,(u0+u1)/2,v),a:s>0?e.a:e.a+Math.PI,pmr:true,id:e.id});for(const k of ks)pris.add(pk1(e,s,k))};
  const vus=new Set;for(const c of chem){if(!n)break;const b=c.b;if(!b.sk)continue;const[s,k]=b.sk,cl=pk1(b.e,s,k);if(vus.has(cl))continue;vus.add(cl);if(dist&&dist(b.ext)>25)continue;const q=[1,-1].find(q=>lib(b.e,s,k+q));if(!q)continue;const x0=-b.e.w/2+k*PL_W;mets(b.e,s,q>0?x0+PL_W-(PMR-PL_W):x0-PL_W,[k+q]);n--;const uc=x0+PL_W/2-q*(PMR-PL_W)/2;for(const d of chem)if(d.b.sk&&d.b.e===b.e&&d.b.sk[0]===s&&d.b.sk[1]===k){d.pts[0]=glo(b.e,uc,s*(b.e.d/2-PL_L));d.pts[1]=glo(b.e,uc,s*(b.e.d/2+.8))}}
  for(let t=0;t<40&&n>0;t++){let b=null;for(const j of[3,2,1]){if(j>n)continue;for(const e of K)for(const s of rangs(e))for(let k=0;k+j<nk(e);k++){if(!Array.from({length:j+1},(_,i)=>i).every(i=>lib(e,s,k+i)))continue;const p=glo(e,-e.w/2+(k+(j+1)/2)*PL_W,s*(e.d/2+1.1)),d=dist?dist(p):Math.min(...C.map(c=>Math.hypot(c.x-p[0],c.y-p[1])*10));if(!b||d<b.d)b={d:isFinite(d)?d:1e9,e,s,k,j}}if(b)break}
   if(!b)break;const{e,s,k,j}=b,u0=-e.w/2+k*PL_W;for(let i=0;i<j;i++)mets(e,s,u0+i*PMR,[k+i]);oter(e,s,k+j);n-=j;n=Math.min(n,Math.max(0,Math.ceil(tot()*pct-1e-9)-pmr.length))}}
 const nPk=pmr.length;for(const e of els)if(e.t==='ind')pmr.push(...placesH(e).filter(p=>p.pmr));
 for(const c of chem)delete c.b;
 // contrôle final : aucune place conservée ni aucun bâtiment dans la bande balayée par les engins
 const obs=[...K.flatMap(e=>rangs(e).flatMap(s=>Array.from({length:nk(e)},(_,k)=>k).filter(k=>!otee(e,s,k)&&!pris.has(pk1(e,s,k))).map(k=>({e,P:placeB(e,s,k,.12)})))),...pmr.slice(0,nPk).map(p=>({e:els.find(e=>e.id===p.id),P:p.P})),...els.filter(e=>e.t==='ind').flatMap(e=>placesF(e,.12).map(P=>({e,P}))),...els.filter(e=>e.t==='ind'||e.t==='col').flatMap(e=>parts(e).map(q=>({e,P:foot(q)})))].map(o=>{const c=[0,1].map(i=>o.P.reduce((s,p)=>s+p[i],0)/o.P.length);return{...o,c,r:Math.max(...o.P.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])))+.1}}),bloc=new Set;
 for(const q of nds)for(const c of q.co)if(c.ok&&c.O)for(const o of balaye(c,obs))if(o.e)bloc.add(o.e);
 for(const e of els)if(e.t==='ind'&&placesF(e,.12).some(F=>surRoule(F,e,els)))bloc.add(e);
 const A={bloc:[...bloc],nds,pmr,nPk,adapte:(e,s,k)=>pris.has(pk1(e,s,k)),gir:nds.flatMap(q=>q.co),chem,sans:chem.sans||[],ote,rup:ruptures(T,els),nb:e=>plPk(e)-(ote.get(e.id)?.size||0),otee};if(M.size>8)M.delete(M.keys().next().value);M.set(cle,A);return A}

// ---- nappes de stationnement reliées à la voie ; répond le nombre de places posées
// rangées en vis-à-vis d'abord ; une seule rangée si le terrain ne permet pas mieux
// borde de places les tronçons droits d'une voie déjà tracée : le tronçon devient une allée à deux rangées, ou une seule
function borde(T,els,need,h){let got=0;for(let tour=0;tour<8&&got<need;tour++){let b=null;
  for(const v of els){if(v.t!=='vo')continue;const au=els.filter(e=>e!==v&&e.t!=='bad'),lb=p=>inP(p,T.P)&&dEdge(T,p,true)>1.5&&dEdge(T,p,false)>.5&&au.every(e=>dEl(e,p,true)>(e.t==='col'?AI:e.t==='old'?1:.05));
   for(let i=1;i<v.pts.length;i++){const A=v.pts[i-1],B=v.pts[i],L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<3*PL_W)continue;const d=[(B[0]-A[0])/L,(B[1]-A[1])/L],pt=(u,w)=>[A[0]+d[0]*u-d[1]*w,A[1]+d[1]*u+d[0]*w],m0=i>1?3:.3,m1=i<v.pts.length-1?3:.3;
    for(const dec of[0,1.25]){const n=Math.floor((L-m0-m1-dec)/PL_W+1e-6),C=[1,-1].map(s=>Array.from({length:Math.max(0,n)},(_,k)=>[0,.5,1].every(x=>[.1,2.5,4.9].every(w=>lb(pt(m0+dec+(k+.02+x*.96)*PL_W,s*(ALLEE/2+w)))))));
     for(const[cotes,r]of[[[0,1],2],[[0],1],[[1],1]]){let run=0;for(let k=0;k<=n;k++){if(k<n&&cotes.every(c=>C[c][k])){run++;continue}const nb=Math.min(run,Math.ceil((need-got)/r)),q=nb*r;if(nb>=3&&(!b||q>b.q)){const u=m0+dec+(k-run)*PL_W,s=cotes[0]?-1:1,w=nb*PL_W,F=[[u,s*(ALLEE/2+PL_L)],[u+w,s*(ALLEE/2+PL_L)],[u+w,-s*(ALLEE/2+(r===2?PL_L:0))],[u,-s*(ALLEE/2+(r===2?PL_L:0))]].map(p=>pt(...p));
       // contrôle exact de toute l'emprise, allée comprise
       if(inside(T,F)&&au.every(e=>e.t==='vo'||e.t==='old'||dPoly(e.t==='ind'?shrinkPoly(lot(e)):shrinkPoly(foot(e)),shrinkPoly(F))>0))b={q,v,i,d,r,nb,u,s,pt}}run=0}}}}}
  if(!b)break;const{v,i,nb,u,r,s,pt,d}=b,w=nb*PL_W,c=pt(u+w/2,r===1?s*PL_L/2:0),an=Math.atan2(d[1],d[0]),mo=[{t:'vo',w:v.w,pts:[...v.pts.slice(0,i),pt(u,0)]},{t:'vo',w:v.w,pts:[pt(u+w,0),...v.pts.slice(i)]}].filter(e=>LEN(e)>.25);
  els.splice(els.indexOf(v),1,...mo);els.push({t:'pk',x:c[0],y:c[1],a:r===1&&s<0?an+Math.PI:an,w,d:r*PL_L+ALLEE,r});got+=b.q}
 return got}
// places perdues dans les angles à dégager pour la giration
const perteG=(T,els)=>{const vu=new Set,K=els.filter(e=>e.t==='pk');if(!K.length)return 0;for(const q of noeuds(T,els))for(const c of q.co)K.forEach((e,i)=>{if(presque(e,q.x))for(const s of rangs(e))for(let k=0;k<Math.floor(e.w/PL_W+1e-6);k++)if(!vu.has(i+'/'+s+'/'+k)&&touche(c.P,placeB(e,s,k,.1)))vu.add(i+'/'+s+'/'+k)});return vu.size};
// le besoin est couvert par les places réellement utilisables : celles que la giration supprime sont remplacées
function parkings(g,T,els,need,h){const E0=[...els],un=(E,n)=>{const got=parkings1(g,T,E,n,h);return got-perteG(T,E)};let E=[...E0],net=un(E,need),b={E,net};
 for(let t=0,n=need;t<2&&b.net<need;t++){const m=need-b.net;if(m>8)break;
  // d'abord un complément au plan trouvé, puis une nouvelle recherche avec le besoin majoré
  E=[...b.E];parkings1(g,T,E,m,h);net=E.reduce((s,e)=>s+(e.t==='pk'&&!E0.includes(e)?plPk(e):0),0)-perteG(T,E);if(net>b.net)b={E,net};if(b.net>=need)break;n+=m+1;E=[...E0];net=un(E,n);if(net>b.net)b={E,net}}
 els.length=0;els.push(...b.E);return b.net}
// mètres de trop entre un hall et la nappe la plus proche, au-delà de 15 m
const loinP=els=>{const K=els.filter(e=>e.t==='pk');return K.length?els.filter(e=>e.t==='col').reduce((s,e)=>s+Math.max(0,Math.min(...K.map(k=>dB(e,k)))-15),0):0};
// stationnement morcelé : plusieurs petites nappes et places perdues dans les angles, à éviter
const morcele=(T,els)=>els.reduce((s,e)=>s+(e.t==='pk'?(plPk(e)<12?1.5:.4):0),0)+.5*perteG(T,els);
// places le long des voies d'abord ; une nappe séparée seulement pour ce qui manque
function parkings1(g,T,els,need,h){const E0=[...els],g0=borde(T,E0,need,h),fin=E=>{els.length=0;els.push(...E)};let nap=need-g0;if(nap<=0){fin(E0);return g0}
 const E1=[...E0];let q1=g0+nappes(g,T,E1,nap,h);const E2=[...E1],plus=borde(T,E2,400,h);
 if(plus>=6){const E3=[...E0],n3=Math.max(8,nap-plus);let q3=g0+nappes(g,T,E3,n3,h);if(q3<need)q3+=borde(T,E3,need-q3,h);if((q3>=need||q3>q1)&&(q1<need||lin(E3)<lin(E1)-.5)){fin(E3);return q3}if(q1<need){fin(E2);return q1+plus}}
 fin(E1);return q1}
function nappes(g,T,els,need,h){let got=0;const vw=val(h.vw,5),bad=[];
 for(let t=0;t<9&&got<need;t++){const m=mask(g,k=>g.reg[k]&&g.dl[k]>=1&&g.dv[k]>=1,[...els,...bad],e=>e.t==='bad'?0:e.t==='ind'?.5:e.t==='vo'||e.t==='rt'?0:e.t==='pk'?0.5:e.t==='col'?AK():3);let b=null;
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
 let imp=0,ret=0,bou=0,isole=false;
 // un bout de voie libre à plus de LIBRE m du premier carrefour demande sa propre aire de retournement
 // deux voies bout à bout ne font pas un carrefour : la longueur continue sur la suivante
 const marche=(i,l,d,vus)=>{vus=new Set([...vus,i]);const e=N[i],au=N.map((f,j)=>({f,j})).filter(x=>!vus.has(x.j)),bouts=au.filter(x=>x.f.t!=='rt').flatMap(({f,j})=>{const s=seg(f);return[{p:s[0],j},{p:s[s.length-1],j}]}).filter(b=>tou(e,b.p)),T0=LEN(e);let fait=0;
  for(let k=1;k<l.length;k++){const L=Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]);for(let x=0;x<=L;x+=1){const p=[l[k-1][0]+(l[k][0]-l[k-1][0])*x/(L||1),l[k-1][1]+(l[k][1]-l[k-1][1])*x/(L||1)],q=new Set([...au.filter(y=>tou(y.f,p)).map(y=>y.j),...bouts.filter(b=>Math.hypot(b.p[0]-p[0],b.p[1]-p[1])<e.w/2+.5).map(b=>b.j)]);if(!q.size)continue;
    const j=[...q][0],f=N[j],fin=l[l.length-1];if(T0-fait-x<2*e.w+1&&f.t==='vo'){const pr=au.filter(y=>tou(y.f,fin)||bouts.some(b=>b.j===y.j&&Math.hypot(b.p[0]-fin[0],b.p[1]-fin[1])<e.w));const bt=x=>{const s=x.f.pts;return x.f.t==='vo'?[s[0],s[s.length-1]].map(z=>Math.hypot(z[0]-fin[0],z[1]-fin[1])):null},lg=pr.filter(x=>x.f.t!=='vo'||LEN(x.f)>8),nx=lg.length?lg:pr;
     // toutes les voies se touchent par leurs bouts et une seule continue : pas de carrefour
     if(nx.length===1&&dEdge(T,fin,true)>1.6&&pr.every(x=>bt(x)&&Math.min(...bt(x))<e.w+(LEN(x.f)>8?4:9))){const[a,b]=bt(nx[0]),s=nx[0].f.pts;return marche(nx[0].j,a<b?s:[...s].reverse(),d+T0,new Set([...vus,...pr.filter(x=>x!==nx[0]).map(x=>x.j)]))}}
    return{d:d+fait+x,p}}fait+=L}return{d:d+T0}};
 // un carrefour en T dégagé, ou une aire de retournement au départ, permet de se retourner : ses branches peuvent aller jusqu'à BT m
 const nds=girations(T,els),gene=nds.some(q=>q.co.some(c=>!c.ok)),rup=ruptures(T,els).length,enT=p=>p&&(nds.some(q=>q.T&&Math.hypot(q.x[0]-p[0],q.x[1]-p[1])<7)||N.some(e=>e.t==='rt'&&dRect(e,p)<2));
 N.forEach((e,i)=>{if(e.t!=='vo')return;const au=N.filter((_,j)=>j!==i);for(const l of[e.pts,[...e.pts].reverse()]){if(dEdge(T,l[0],true)<1.6||au.some(f=>tou(f,l[0])))continue;{const m=marche(i,l,0,[]);if(m.d>(enT(m.p)?BT:LIBRE)+.5)imp++}}});let te=0;for(const c of new Set(N.map((_,i)=>fi(i)))){const m=N.filter((_,i)=>fi(i)===c),K=J.filter(j=>[...j.m].some(x=>x!==V&&fi(x)===c)),v=K.some(j=>j.m.has(V)),ar=K.reduce((s,j)=>s+j.m.size,0);if(!v)isole=true;else if(m.some(e=>e.t==='rt'))ret++;else if(ar>=m.length+K.length+1)bou++;else if(nds.some(q=>q.T&&m.some(e=>e.t!=='rt'&&surAxe(axeC(e),q.x).d<4)))te++;else imp++}
 return{ko:isole||imp>0||gene||rup>0,isole,imp,ret,bou,te,gene,rup,txt:isole?'Non reliée':imp?'Impasse':te?'Retournement en T':ret?'Retournement':'Bouclée'}}
const LEN=e=>e.pts.reduce((s,p,i)=>i?s+Math.hypot(p[0]-e.pts[i-1][0],p[1]-e.pts[i-1][1]):0,0);
// surface minérale et bâtie approchée, pour écarter vite les solutions sans assez de pleine terre
const dur=els=>els.reduce((s,e)=>s+(e.t==='vo'?LEN(e)*e.w:e.t==='ind'?(e.ga?empE(e)+PMR*PL_L+1.3*(GAR.d+1.2):e.w*(e.d+e.f)):e.t==='old'?area([e.P]):e.t==='col'?empE(e):e.w*e.d),0);
const vertMin=(T,R)=>T.A*Math.max(val(R.pt,0),val(R.ev,0),val(R.cbs,0))/100;
const empMax=(T,R)=>T.A*Math.min(isN(R.ces)?+R.ces/100:1,1-vertMin(T,R)/T.A);
const keepOld=(T,h)=>h.keep?T.old.map(P=>({t:'old',P})):[];

// passages à laisser libres depuis la voie publique (extrémités et milieu de la plus longue façade sur voie)
function acces(T,w){const L=[];for(const e of T.E){if(!e.v)continue;const q=L[L.length-1],p=q&&q[q.length-1];p&&Math.hypot(p.b[0]-e.a[0],p.b[1]-e.a[1])<.1&&p.out[0]*e.out[0]+p.out[1]*e.out[1]>.9?q.push(e):L.push([e])}const len=e=>Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),tot=l=>l.reduce((s,e)=>s+len(e),0),l=L.sort((a,b)=>tot(b)-tot(a))[0];if(!l)return[];const t=tot(l),m=w/2+1;
 return[...new Set([Math.min(m,t/2),t/2,Math.max(t-m,t/2)])].map(x=>{let e=l[0];for(const q of l){e=q;if(x<=len(q)+1e-6)break;x-=len(q)}const k=x/len(e),p=[e.a[0]+(e.b[0]-e.a[0])*k,e.a[1]+(e.b[1]-e.a[1])*k];return{t:'vo',w:w+1,pts:[p,[p[0]-e.out[0]*22,p[1]-e.out[1]*22]]}})}

// ---- modèle 1 : immeubles collectifs
// plus grand immeuble en L possible, essayé dans les quatre sens
function placeL(g,m,ep,Lx,capA,eo,b0,h){const vN=new Map,pN=(w,b,a,s)=>{const k=[w,b,a,s].join();if(!vN.has(k)){const e=caleL({t:'col',x:0,y:0,a:g.th+a,w,d:ep,b,s,n:b0.n,c:b0.c},h);vN.set(k,e?auNord(e,h)*40:0)}return vN.get(k)};const ok=somme(g,m),{st}=g,e=Math.ceil(ep/st-1e-6);let best=null;const T0=[35,31,27].filter(v=>v<=Math.max(Lx,0)+1e-6);
 for(const w of T0)for(const b of T0){const A=ep*(w+b-ep);if(b<ep+8||eo&&b>w||A>capA||best&&A<best.A)continue;const W=Math.ceil(w/st-1e-6),Q=Math.ceil(b/st-1e-6);
  for(let j=0;j+Q<g.ny;j+=2)for(let i=0;i+W<g.nx;i+=2)for(const haut of[1,0])for(const s of[1,-1]){const j1=haut?j+Q-e:j,ia=s>0?i+W-e:i;if(!ok(i,j1,i+W,j1+e)||!ok(ia,j,ia+e,j+Q))continue;const k=(j+(Q>>1))*g.nx+i+(W>>1),sc=A-g.dv[k]*2-pN(w,b,haut?0:Math.PI,haut?s:-s);
   if(!best||sc>best.sc)best={sc,A,w,b,u:g.x+(i+W/2)*st,v:g.y+(j1+e/2)*st,a:haut?0:Math.PI,s:haut?s:-s}}}
 return best}
// variante en L : le premier immeuble posé autour de la voie est en L, les suivants sont des barres
const poseL=(g,m,ep,reste,b,h,eo)=>{const q=placeL(g,m,ep,Math.min(CARRE,val(h.lx,35)),reste,eo,b,h);if(!q)return null;const p=g.G([q.u,q.v]);return caleL({t:'col',x:p[0],y:p[1],a:g.th+q.a,w:q.w,d:ep,b:q.b,s:q.s,n:b.n,c:b.c},h)};
// voie droite depuis la voie publique, bordée de places des deux côtés et terminée par une aire de retournement
function mails(T,g,els,h){const{nx,ny,st}=g,ok=somme(g,mask(g,k=>g.reg[k]&&g.dl[k]>=1&&g.dv[k]>=1.5,els,e=>e.t==='old'?1:e.t==='col'?AI:3)),out=[],hr=Math.ceil(RET/st-1e-6);
 for(const rg of[2,1]){const D=rg*PL_L+ALLEE,q=Math.ceil(D/st-1e-6);
  for(const[ax,s]of[[0,1],[0,-1],[1,1],[1,-1]]){const n=ax?ny:nx,m=ax?nx:ny,pas=Math.max(1,Math.round(2/st)),rect=(a0,a1,c0,c1)=>{const x=s>0?a0:n-1-a1,y=s>0?a1:n-1-a0;return ax?ok(c0,x,c1,y):ok(x,c0,y,c1)},P=(a,c)=>{const k=g[ax?'y':'x']+(s>0?a:n-1-a)*st,z=g[ax?'x':'y']+c*st;return g.G(ax?[z,k]:[k,z])};
   for(const sens of rg===1?[1,-1]:[1])for(let c=0;c+q<m;c+=pas){let a=0;while(a<n&&!rect(a,a,c,c+q))a++;if(a>=n)continue;const cx=rg===2?c+q/2:sens>0?c+ALLEE/2/st:c+q-ALLEE/2/st;
    // l'entrée doit donner sur la voie publique, en face et à moins de 8 m
    let z=a,p=P(z,cx);while(inP(p,T.P)&&(a-z)*st<9){z-=.5;p=P(z,cx)}if((a-z)*st>8||dEdge(T,p,true)>.6*st+.1)continue;let b=a;while(b+1<n&&rect(b+1,b+1,c,c+q))b++;
    const a0=axes(g.th),dir=ax?[-a0[1]*s,a0[0]*s]:[a0[0]*s,a0[1]*s],cote=dir[0]*(P(a,c+1)[1]-P(a,c)[1])-dir[1]*(P(a,c+1)[0]-P(a,c)[0])>0?1:-1;
    const fait=np=>{const lg=Math.ceil(np/rg)*PL_W,e=a+lg/st;if(e>b+1e-6)return null;let rt=null;const i0=Math.ceil(e-1e-6);for(const d of[0,-1,1,-.5,.5]){const c0=Math.round(cx-hr/2+d*(RET-ALLEE)/2/st);if(c0>=0&&c0+hr<m&&rect(i0,i0+hr,c0,c0+hr)){const w=P(i0+hr/2,c0+hr/2);rt={t:'rt',x:w[0],y:w[1],a:g.th,w:RET,d:RET};break}}if(!rt)return null;
     const w=P(a+lg/2/st,c+D/2/st+(rg===1&&sens<0?q-D/st:0)),an=Math.atan2(dir[1],dir[0]),pk={t:'pk',x:w[0],y:w[1],a:rg===1&&sens*cote<0?an+Math.PI:an,w:lg,d:D,r:rg},u=[-1,1].map(k=>glo(pk,k*lg/2,rg===1?-PL_L/2:0)).sort((x,y)=>Math.hypot(x[0]-p[0],x[1]-p[1])-Math.hypot(y[0]-p[0],y[1]-p[1]))[0];return[pk,{t:'vo',pts:[u,p],w:Math.max(val(h.vw,5),ALLEE)},rt]};
    // longueur maximale qui laisse la place du retournement
    let mx=Math.floor((b-a)*st/PL_W)*rg;while(mx>0&&!fait(mx))mx-=rg;if(mx>=2*rg)out.push({fait,mx})}}
  if(out.length)break}
 return out}
// chaque immeuble demande sa cage d'escalier et son ascenseur : on vise des bâtiments proches des dimensions maximales (35 x 16 m).
// Dès qu'il y en a deux, aucun ne doit être nettement plus court ; un immeuble seul peut l'être, mais il est moins bien noté.
const petitI=(l,h)=>{if(l.length<2)return null;const m=Math.min(val(h.lm,30),val(h.lx,35)*.9),q=l.filter(e=>!enL(e)).sort((a,b)=>Math.max(a.w,a.d)-Math.max(b.w,b.d))[0];return q&&Math.max(q.w,q.d)<m-.05?q:null};
// façade d'un immeuble tournée vers le nord (à moins de 60°), en mètres
const facN=e=>{const F=foot(e);let A=0,s=0;F.forEach((p,i)=>{const q=F[(i+1)%F.length];A+=p[0]*q[1]-q[0]*p[1]});F.forEach((p,i)=>{const q=F[(i+1)%F.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l>.1&&-(q[0]-p[0])/l*Math.sign(A)>.5)s+=l});return s};
// un immeuble en L est admis avec quelques logements au nord, mais on cherche à en exposer le moins possible (David, 2 janvier 2027)
const auNord=(e,h)=>enL(e)?nordC(e,h)*.4+facN(e)*.05:0;
const trapu=(l,h)=>l.reduce((s,e)=>s+(e.t==='col'?enL(e)?auNord(e,h):Math.max(0,val(h.lx,35)-3-e.w)*.12:0),0);
// bâtiments autour d'une voie bordée de stationnement ; la longueur de la voie s'ajuste au nombre de places à fournir
// o.col : immeubles, o.ind : maisons, les deux pour le modèle mixte (o.regC : secteur des immeubles, o.capC : leur emprise)
function genMail(T,R,h,o){const{base,rv,ang,capT,obj,vm}=o,vis=n=>val(h.vis,0)>0?Math.ceil(n/+h.vis):0,b=bati('col',R,h),kk=(b.n+b.kf)*.66,rlC=recLim(R,b.n*val(h.he,2.72)+(h.toc==='attique'?RELEVE:0)),{MT,SQ}=o.ind?typesM(T,R,h,1):{MT:[],SQ:[]};if(o.ind&&!MT.length)return null;
 const rlI=o.ind?recLim(R,hBat({t:'ind',n:MT[0].n,c:MT[0].c},h)):0,gr=Math.max(1,val(h.gr,3)),gm=Math.min(gr,Math.max(1,val(h.gm,2))),AV=3,capC=o.capC??capT;let best=null;
 const EP=o.col?[val(h.ep,16)]:[0];
 // un essai : la voie v, les immeubles, puis les rangées de maisons, avec au plus limC et limI logements
 const essai=(g,g0,v,ep,loin,limC,limI)=>{const els=[...base,...v];let emp=0,nC=0,nI=0;
  if(o.col)for(let i=0;i<val(h.nb,4);i++){let reste=Math.min(capC-emp,capT-emp);const q=Math.min(limC,obj!=null?obj-nI:1/0)-nC;if(q<=0)break;if(isFinite(q))reste=Math.min(reste,Math.ceil(q*moy(h)/kk*1.001));const Lx=Math.min(val(h.lx,35),reste/ep);if(Lx<val(h.ln,16))break;
   const m=mask(g,k=>g.reg[k]&&g.dv[k]>=rv&&g.dl[k]>=rlC,els,e=>e.t==='vo'||e.t==='rt'?AI:e.t==='pk'?AK(e):val(h.db,16)),eL=h.fo==='L'&&!i;let e=eL?poseL(g,m,ep,reste,b,h,o.eo!==0):null;if(!e){if(eL)break;const r=bande(g,m,ep,val(h.ln,16),Lx,(l,k)=>l+g.dv[k]*loin);if(!r)break;const p=g.G([r.u,r.v]);e={t:'col',x:p[0],y:p[1],a:g.th,w:Math.floor(r.L*100+1e-6)/100,d:ep,n:b.n,c:b.c}}if(!cale(e,h,q)||petitI([...els.filter(x=>x.t==='col'),e],h))break;els.push(e);emp+=empE(e);nC+=logE(e,h)}
  const empC=emp;
  if(o.col&&obj!=null)limI=Math.min(limI,obj-nC);
  if(o.ind){const{sums,rang}=rangeur(T,g0,els,{h,SQ,rv,rl:rlI,vw:val(h.vw,5),ja:val(h.ja,8),gr,gm,ec:val(h.ec,3)});for(let t=0;t<9&&nI<limI;t++){const C=sums();let l=null,sc=-1/0;for(let v=g0.y;v<g0.y+g0.ny*g0.st;v+=g0.st*3)for(const s of[1,-1]){const a=rang(C,v,s,AV,false,nI);if(!a.length)continue;const bas=s>0?v:-v,q=a.length*100+(loin<0?-1:1)*(v-g0.y)/10;if(q>sc){sc=q;l=a}}
   if(!l)break;for(const k of[...new Set(l.map(e=>e.grp))]){const G=l.filter(e=>e.grp===k),a=G.reduce((s,e)=>s+empE(e),0);if(nI+G.length>limI||emp+a>capT)continue;els.push(...G);nI+=G.length;emp+=a}if(l.every(e=>!els.includes(e)))break}}
  if(o.col&&!nC||o.ind&&!nI||o.col&&o.ind&&nI<(nC+nI)*.25)return null;const S=t=>els.reduce((s,e)=>s+(e.t===t?sdpE(e,h):0),0),sf=Math.max(0,(nC?besoin(nC,S('col'),'col',R,h):0)+(nI?besoin(nI,S('ind'),'ind',R,h):0)+vis(nC+nI)+(nC?val(h.perte,0)+Math.floor(besoin(nC,S('col'),'col',R,h)*val(h.pp,5)/100):0)-els.reduce((s,e)=>s+(e.t==='ind'?plFr(e):0),0)-Math.floor(empC*val(h.ss,0)/val(h.ms,30)));return{els,nC,nI,n:nC+nI,sf,sdp:S('col')+S('ind'),vert:T.Ag-dur(els)>=vm}};
 const note=x=>1e4+x.n*10+x.sdp/1e4-cout(x.els)*pdsV(h)-serre(x.els)*WS-trapu(x.els,h)*10,garde=x=>{const s=note(x);if(!best||s>best.s)best={s,els:x.els,n:x.n,nC:x.nC,nI:x.nI,ok:true}};
 for(const th of ang){const g0=grid(T,th,o.reg),g=o.regC?grid(T,th,o.regC):g0;let L=[];
  for(const M of mails(T,g0,base,h))for(const ep of EP)for(const loin of o.ind?[-.12]:[-.12,.12])L.push({M,ep,loin});
  // les maisons demandent plus de calcul : un premier essai choisit les voies à approfondir
  if(o.ind&&L.length>6){for(const c of L){const np=Math.min(c.M.mx,2*Math.round(T.Ag/250)),v=c.M.fait(np)||c.M.fait(c.M.mx),x=v&&essai(g,g0,v,c.ep,c.loin,obj??1/0,obj??1/0),pl=v?plPk(v[0]):0;c.s=x?Math.min(x.n,x.n*Math.max(pl,c.M.mx)/Math.max(1,x.sf))*10-lin(x.els)*pdsV(h):-1/0}L=L.filter(c=>c.s>-1/0).sort((a,b)=>b.s-a.s).slice(0,o.col?3:5).flatMap(c=>[c,{...c,loin:.12}])}
  for(const{M,ep,loin}of L){let np=o.ind?Math.min(M.mx,2*Math.round(T.Ag/250)):M.mx,limC=obj==null?1/0:o.ind?Math.max(1,Math.round(obj*.6)):obj,limI=obj??1/0,ajout=false;const vu=new Set;
   for(let t=0;t<7;t++){const cle=[np,limC,limI].join();if(vu.has(cle))break;vu.add(cle);const v=M.fait(np)||M.fait(np-1);if(!v)break;const x=essai(g,g0,v,ep,loin,limC,limI);if(!x)break;const pl=plPk(v[0]);if(!x.sf)break;
    if(pl>=x.sf&&x.vert){garde(x);}
    if(pl<x.sf&&np<M.mx-1){np=Math.min(M.mx,x.sf+x.sf%2);continue}
    if(pl<x.sf&&!ajout&&x.sf-pl<=60){ajout=true;const E=[...x.els],q=parkings(g0,T,E,x.sf-pl,h);if(pl+q>=x.sf&&T.Ag-dur(E)>=vm&&!desserte(T,E).ko)garde({...x,els:E})}
    if(pl<x.sf||!x.vert){const k=pl<x.sf?pl/x.sf:.9;if(o.ind&&(!o.col||x.nI>2&&x.nI>=x.nC)){limI=Math.min(x.nI-1,Math.floor(x.nI*k));if(limI<gm)break}else{limC=Math.min(x.nC-1,Math.floor(x.nC*k));if(limC<1)break}continue}
    if(pl-x.sf<2)break;np=Math.max(4,x.sf+x.sf%2)}}}
 return best}
// accès direct jusqu'à un carrefour en T : chaque branche porte des maisons ou une nappe de stationnement bordée d'immeubles.
// L'accès est essayé tout le long de la façade sur voie ; aucune palette n'est nécessaire.
function genTee(T,R,h,o){const{base,ang,capT,obj,vm}=o,rv=val(R.rv,0),b=bati('col',R,h),rlC=recLim(R,b.n*val(h.he,2.72)+(h.toc==='attique'?RELEVE:0)),vw=val(h.vw,5),fr=Math.max(PL_L,val(h.fr,5.5)),gr=Math.max(1,val(h.gr,3)),gm=Math.min(gr,Math.max(1,val(h.gm,2))),{MT,SQ}=o.ind?typesM(T,R,h):{MT:[],SQ:[]};let best=null;if(o.ind&&!MT.length)return null;
 const MG=Math.max(.6,girM(vw)+.75),BR=BRAS+vw/2+.3,D=2*PL_L+ALLEE,kk=(b.n+b.kf)*.66,L=[];
 for(const th of ang){const g=grid(T,th),{st,nx,ny}=g,libre=somme(g,mask(g,k=>g.dl[k]>=1&&g.dv[k]>=1,base,()=>1)),bras=(u,v,s)=>{const j=Math.round((v-D/2-g.y)/st),q=Math.ceil(D/st-1e-6);let n=0;for(;n*PL_W<BT-BRAS;n++){const a=u+s*(BR+n*PL_W),z=a+s*PL_W,i0=Math.floor((Math.min(a,z)-g.x)/st+1e-6),i1=Math.ceil((Math.max(a,z)-g.x)/st-1e-6);if(i0<0||i1>=nx||j<0||j+q>=ny||!libre(i0,j,i1,j+q))break}return n};
  const U=[];for(const e of T.E)if(e.v){const a=g.R(e.a)[0],c=g.R(e.b)[0],lo=Math.min(a,c)+vw/2+1,hi=Math.max(a,c)-vw/2-1;if(hi<=lo)continue;const n=Math.max(1,Math.ceil((hi-lo)/1.3));for(let i=0;i<=n;i++){const u=lo+(hi-lo)*i/n;if(!U.some(x=>Math.abs(x-u)<1))U.push(u)}}while(U.length>24){for(let i=U.length-2;i>0;i-=2)U.splice(i,1)}
  if(!U.length)continue;const rg=o.ind?rangeur(T,g,[...base],{h,SQ,rv,rl:recLim(R,hBat({t:'ind',n:MT[0].n,c:MT[0].c},h)),vw,ja:val(h.ja,8),gr,gm,ec:val(h.ec,3)}):null,C=rg&&rg.sums(),l=[];
  for(let v=g.y+vw/2;v<g.y+ny*st;v+=st*4)for(const u of U){const p=g.G([u,v]),dv=dEdge(T,p,true);if(!inP(p,T.P)||dv<vw)continue;const N={'1':bras(u,v,1),'-1':bras(u,v,-1)};
   if(o.ind)for(const s of[1,-1]){if(N[-s]<4)continue;const tr=s>0?[-1e9,u+vw/2+MG]:[u-vw/2-MG,1e9],q=[...rg.rang(C,v+vw/2,1,fr,true,0,tr),...rg.rang(C,v-vw/2,-1,fr,true,9,tr)].filter(e=>s*(e.u+s*e.w/2-u)<=BT+vw/2);if(q.length<2)continue;l.push({g,th,u,v,s,I:q,np:N[-s],e:q.length*10+Math.min(N[-s],18)*7-dv*pdsV(h)})}
   else if(N[1]+N[-1]>=6)l.push({g,th,u,v,n:N,np:N[1]+N[-1],e:(N[1]+N[-1])*8-dv*pdsV(h)})}
  L.push(...l)}
 L.sort((a,c)=>c.e-a.e);const vus=[],sel=[];for(const c of L){if(vus.filter(x=>x.th===c.th&&x.s===c.s&&Math.abs(x.u-c.u)<1.5&&Math.abs(x.v-c.v)<3.5).length)continue;vus.push(c);sel.push(c);if(sel.length>=(o.ind?70:40))break}
 const net=l=>gm>1?l.filter(q=>l.filter(x=>x.k===q.k&&x.grp===q.grp).length>=gm):l,EP=[val(h.ep,16)];
 for(const c of sel){const{g,u,v}=c,ax=(x,y=v)=>g.G([x,y]),pk=(s,n)=>{const p=ax(u+s*(BR+n*PL_W/2));return{t:'pk',x:p[0],y:p[1],a:g.th,w:n*PL_W,d:D,r:2}};
  for(const ep of EP){let nk=c.np,limC=1/0,I=c.I||[];if(obj!=null){I=net(I.slice(0,Math.max(gm,Math.round(obj*.4))));limC=obj-I.length}
   for(let t=0;t<6;t++){if(nk<2)break;let K,uA,uB;if(o.ind){K=[pk(-c.s,nk)];const far=I.length?Math.max(...I.map(q=>c.s*(q.u-u)+q.w/2)):0,e1=u+c.s*Math.max(BR,far),e2=u-c.s*BR;uA=Math.min(e1,e2);uB=Math.max(e1,e2)}else{const m=c.n[1]<c.n[-1]?1:-1,a=Math.min(c.n[m],Math.ceil(nk/2)),z=Math.min(c.n[-m],nk-a);K=[[m,a],[-m,z]].filter(x=>x[1]>1).map(x=>pk(...x));uA=u-BR;uB=u+BR}
    const F=[[uA,-1],[uB,-1],[uB,1],[uA,1]].map(([x,s])=>ax(x,v+s*vw/2));if(!inside(T,F))break;const els=[...base,...I,...K];const rt=route(g,T,els,[ax(u)],vw);if(!rt||rt.len<vw||rt.len>90)break;els.push({t:'vo',pts:[ax(uA),ax(uB)],w:vw},{t:'vo',pts:rt.pts,w:vw});
    let emp=I.reduce((s,e)=>s+empE(e),0),nC=0;for(let i=0;i<val(h.nb,4);i++){let reste=capT-emp;const q=limC-nC;if(q<=0)break;if(isFinite(q))reste=Math.min(reste,Math.ceil(q*moy(h)/kk*1.001));const Lx=Math.min(val(h.lx,35),reste/ep);if(Lx<val(h.ln,16))break;const m=mask(g,k=>g.reg[k]&&g.dv[k]>=rv&&g.dl[k]>=rlC,els,e=>e.t==='vo'?AI:e.t==='pk'?AK(e):e.t==='ind'?val(h.dm,8):e.t==='old'?val(h.db,16):val(h.db,16)),eL=h.fo==='L'&&!i;let e=eL?poseL(g,m,ep,reste,b,h,o.eo!==0):null;if(!e){if(eL)break;const r=bande(g,m,ep,val(h.ln,16),Lx,(l,k)=>l-Math.max(0,Math.min(...K.map(e=>dRect(e,g.pt[k])))-ep/2-15));if(!r)break;const p=g.G([r.u,r.v]);e={t:'col',x:p[0],y:p[1],a:g.th,w:Math.floor(r.L*100+1e-6)/100,d:ep,n:b.n,c:b.c}}if(!cale(e,h,q)||petitI([...els.filter(x=>x.t==='col'),e],h))break;els.push(e);emp+=empE(e);nC+=logE(e,h)}
    if(!nC)break;const S=t=>els.reduce((s,e)=>s+(e.t===t?sdpE(e,h):0),0),nI=I.length,n=nC+nI,bC=besoin(nC,S('col'),'col',R,h),need=Math.max(0,bC+Math.floor(bC*val(h.pp,5)/100)+val(h.perte,0)+(nI?besoin(nI,S('ind'),'ind',R,h):0)+(val(h.vis,0)>0?Math.ceil(n/+h.vis):0)-I.reduce((s,e)=>s+plFr(e),0)-Math.floor((emp-I.reduce((s,e)=>s+empE(e),0))*val(h.ss,0)/val(h.ms,30))),got=K.reduce((s,e)=>s+plPk(e),0);
    if(o.ind&&nI<n*.25)break;
    const garde=E=>{if(T.Ag-dur(E)<vm||desserte(T,E).ko)return;const s=1e4+n*10+(S('col')+S('ind'))/1e4-cout(E)*pdsV(h)-serre(E)*WS-trapu(E,h)*10;const s2=o.ind?nC+nI*1.1-coutV(E)*pdsV(h)/10-serre(E)-palettes(E)-loinP(E)/4-morcele(T,E)-trapu(E,h):s;if(!best||s2>best.s2)best={s,s2,els:E,n,nC,nI,ok:true}};
    if(got>=need){garde(els);const m=Math.ceil(need/2);if(m>=nk)break;nk=Math.max(2,m);continue}
    if(nk<c.np){nk=Math.min(c.np,Math.ceil(need/2));continue}
    if(need-got<=40){const E=[...els];if(got+parkings(g,T,E,need-got,h)>=need)garde(E)}
    const l=Math.min(nC-1,Math.floor(nC*(got+(o.ind?0:0))/need));if(l<4)break;limC=l}}}
 return best}
// voie principale droite depuis l'accès, et branches droites d'équerre bordées de places des deux côtés, comme les dents d'un peigne.
// Une première branche sert les immeubles ; les suivantes sont ajoutées une à une, la plus économe en voirie d'abord.
function genPeigne(T,R,h,o){const{base,ang,capT,obj,vm}=o,rv=val(R.rv,0),b=bati('col',R,h),rlC=recLim(R,b.n*val(h.he,2.72)+(h.toc==='attique'?RELEVE:0)),vw=val(h.vw,5),ep=val(h.ep,16),D=2*PL_L+ALLEE,Q0=vw/2+PL_L+.5,kk=(b.n+b.kf)*.66,L=[];let best=null;
 for(const th of ang){const g=grid(T,th),{st,nx,ny}=g,lib=els=>somme(g,mask(g,k=>g.dl[k]>=1&&g.dv[k]>=1,els,e=>e.t==='col'?AK():e.t==='old'?1:.5)),voi=els=>somme(g,mask(g,k=>g.dl[k]>=.3,els,e=>e.t==='col'?AI-.3:e.t==='old'?1:.3));
  const V0=voi(base),L0=lib(base);
  for(const ax of[1,0]){// ax 1 : voie principale perpendiculaire aux immeubles
   const pt=(a,c)=>g.G(ax?[c,a]:[a,c]),rect=(F,a0,a1,c0,c1)=>{const[u0,u1,v0,v1]=ax?[c0,c1,a0,a1]:[a0,a1,c0,c1],i0=Math.floor((u0-g.x)/st+.05),i1=Math.ceil((u1-g.x)/st-.05),j0=Math.floor((v0-g.y)/st+.05),j1=Math.ceil((v1-g.y)/st-.05);return i0>=0&&j0>=0&&i1<=nx&&j1<=ny&&F(i0,j0,i1,j1)},[a0g,a1g,c0g,c1g]=ax?[g.y,g.y+ny*st,g.x,g.x+nx*st]:[g.x,g.x+nx*st,g.y,g.y+ny*st];
   const dent=(F,a,c,s)=>{let n=0;while(n*PL_W<BT-Q0){const x=c+s*(Q0+n*PL_W),y=x+s*PL_W;if(!rect(F,a-D/2,a+D/2,Math.min(x,y),Math.max(x,y)))break;n++}return n};
   for(let c=c0g+vw/2+1;c<c1g-vw/2-1;c+=1.5)for(const dir of[1,-1]){let a=dir>0?a0g:a1g;while(a>a0g-1&&a<a1g+1&&!inP(pt(a,c),T.P))a+=dir*.25;if(dEdge(T,pt(a,c),true)>.5||!inP(pt(a+dir*3,c),T.P))continue;
    // longueur praticable de la voie principale
    let m=3;while(m<120&&rect(V0,Math.min(a+dir*3,a+dir*m),Math.max(a+dir*3,a+dir*m)+.5,c-vw/2,c+vw/2))m+=1;if(m<12)continue;
    for(let x=D/2+1;x<=m-vw/2;x+=3)for(const s of[1,-1]){const n=dent(L0,a+dir*x,c,s);if(n<4)continue;L.push({g,pt,rect,dent,lib,voi,th,ax,c,dir,a,m,x,s,n,e:Math.min(n,14)*8-x*pdsV(h)*.8})}}}}
 L.sort((p,q)=>q.e-p.e);const sel=[];for(const c of L){if(sel.some(x=>x.th===c.th&&x.ax===c.ax&&x.s===c.s&&x.dir===c.dir&&Math.abs(x.c-c.c)<2.9&&Math.abs(x.a+x.dir*x.x-c.a-c.dir*c.x)<5.5))continue;sel.push(c);if(sel.length>=NPG)break}
 const vis=n=>val(h.vis,0)>0?Math.ceil(n/+h.vis):0;
 // res 1 : voie principale réservée sur toute la profondeur ; 0 : jusqu'à la première branche ; 2 et 3 : immeubles tous du même côté de la voie
 for(const c of sel)for(const res of[2,1,0,3]){const{g,pt,rect,dent,lib,voi,a,dir,s}=c;let limC=obj??1/0,n1=c.n;
  const pk=(x,s,n)=>{const p=pt(a+dir*x,c.c+s*(Q0+n*PL_W/2));return{t:'pk',x:p[0],y:p[1],a:c.ax?c.th:c.th+Math.PI/2,w:n*PL_W,d:D,r:2}},voie=x=>({t:'vo',w:vw,pts:[pt(a,c.c),pt(a+dir*x,c.c)]}),am=(x,s)=>({t:'vo',w:vw,pts:[pt(a+dir*x,c.c),pt(a+dir*x,c.c+s*Q0)]});
  for(let t=0;t<5;t++){const els=[...base],K1=pk(c.x,s,n1),gar=[...els,voie(res===1?c.m:c.x),K1];let emp=0,nC=0;const B=[];
   for(let i=0;i<val(h.nb,4);i++){let reste=capT-emp;const q=limC-nC;if(q<=0)break;if(isFinite(q))reste=Math.min(reste,Math.ceil(q*moy(h)/kk*1.001));const Lx=Math.min(val(h.lx,35),reste/ep);if(Lx<val(h.ln,16))break;
    const m=mask(g,k=>g.reg[k]&&g.dv[k]>=rv&&g.dl[k]>=rlC&&(res<2||(((c.ax?g.R(g.pt[k])[0]:g.R(g.pt[k])[1])-c.c)*s>0)===(res===2)),[...gar,...B],e=>e.t==='vo'?AI:e.t==='pk'?AK(e):val(h.db,16)),eL=h.fo==='L'&&!i;let e=eL?poseL(g,m,ep,reste,b,h,o.eo!==0):null;if(!e){if(eL)break;const r=bande(g,m,ep,val(h.ln,16),Lx,(l,k)=>l-Math.max(0,dRect(K1,g.pt[k])-ep/2-6)*.5+Math.min(0,dEl(gar[base.length],g.pt[k])-l/2-9)*(c.ax?.15:0));if(!r)break;const p=g.G([r.u,r.v]);e={t:'col',x:p[0],y:p[1],a:g.th,w:Math.floor(r.L*100+1e-6)/100,d:ep,n:b.n,c:b.c}}if(!cale(e,h,q)||petitI([...B,e],h))break;B.push(e);emp+=empE(e);nC+=logE(e,h)}
   if(!nC)break;const sdp=B.reduce((x,e)=>x+sdpE(e,h),0),bC=besoin(nC,sdp,'col',R,h),need=Math.max(0,bC+Math.floor(bC*val(h.pp,5)/100)+val(h.perte,0)+vis(nC)-Math.floor(emp*val(h.ss,0)/val(h.ms,30)));
   if(1e4+nC*10+1-(need/2*PL_W+c.x+Q0)*pdsV(h)<Math.max(best?best.s:-1/0,o.mini??-1/0))break;
   const F=lib([...base,...B]),Fv=voi([...base,...B]),compte=E=>E.reduce((x,e)=>x+(e.t==='pk'?plPk(e):0),0)-perteG(T,E);let got=0;
   // un plan : voie principale, branches, puis places au bord de la voie principale
   const plan=(K,z0=0)=>{const E=[...base,...B,voie(Math.max(...K.map(k=>k.x))+z0),...K.flatMap(k=>[pk(k.x,k.s,k.n),am(k.x,k.s)])];let q=compte(E);if(q<need){const Y=[...E];borde(T,Y,need-q+2,h);const z=compte(Y);if(z>q)return{K,E:Y,q:z,z0}}return{K,E,q,z0}};
   const suite=(p,nb)=>{const fin=Math.max(...p.K.map(k=>k.x)),l=[],man=need-p.q;for(let x=D/2+1;x<=c.m-vw/2;x+=.5){if(x>fin&&!rect(Fv,Math.min(a+dir*fin,a+dir*x),Math.max(a+dir*fin,a+dir*x),c.c-vw/2,c.c+vw/2))break;for(const s of[1,-1]){if(p.K.some(k=>k.s===s&&Math.abs(k.x-x)<D+.2||k.s!==s&&Math.abs(k.x-x)>.2&&Math.abs(k.x-x)<8))continue;const nm=dent(F,a+dir*x,c.c,s);if(nm<4)continue;const n=Math.min(nm,Math.ceil((man+6)/2)),u=Math.min(man,2*n-5);if(u>0)l.push({k:(Math.max(0,x-fin)+Q0+n*PL_W)/u+(u<man?.25:0),x,s,n})}}
    const o=[];for(const m of l.sort((a,b)=>a.k-b.k)){if(o.some(z=>z.s===m.s&&Math.abs(z.x-m.x)<4))continue;o.push(m);if(o.length>=nb)break}return o.map(({x,s,n})=>plan([...p.K,{x,s,n}]))};
   let P0=[plan([{x:c.x,s,n:Math.min(n1,Math.ceil(need/2)+2)}])],bon=[];for(let z=0;z<5&&P0.length;z++){for(const p of P0)got=Math.max(got,p.q);bon.push(...P0.filter(p=>p.q>=need));P0=P0.filter(p=>p.q<need).flatMap(p=>suite(p,z?1:3))}
   if(bon.length){const petit=E=>E.reduce((x,e)=>x+(e.t==='pk'&&plPk(e)<8?4:0),0);bon.sort((a,b)=>lin(a.E)+petit(a.E)-lin(b.E)-petit(b.E));for(let p of bon.slice(0,3)){
     // en impasse : la voie principale se prolonge du nécessaire pour former un T au droit de la dernière branche
     if(desserte(T,p.E).ko){const fin=Math.max(...p.K.map(k=>k.x)),z=BRAS+.5;if(fin+z>c.m||!rect(Fv,Math.min(a+dir*fin,a+dir*(fin+z)),Math.max(a+dir*fin,a+dir*(fin+z)),c.c-vw/2,c.c+vw/2))continue;p=plan(p.K,z);if(p.q<need||desserte(T,p.E).ko)continue}
     // branches raccourcies tant que le compte y est
     for(let ch=true;ch;){ch=false;for(let k=p.K.length-1;k>=0;k--){if(p.K[k].n<4)continue;const y=plan(p.K.map((t,i)=>i===k?{...t,n:t.n-1}:t),p.z0);if(y.q>=need&&lin(y.E)<lin(p.E)-.1&&!desserte(T,y.E).ko){p=y;ch=true}}}
     const E=p.E;if(T.Ag-dur(E)<vm||desserte(T,E).ko)continue;const s=1e4+nC*10+sdp/1e4-(cout(E)+petit(E)/2)*pdsV(h)-serre(E)*WS-trapu(E,h)*10;if(!best||s>best.s)best={s,els:E,n:nC,nC,nI:0,ok:true}}break}
   const l=Math.min(nC-1,Math.floor(nC*got/need));if(l<4)break;limC=l}}
 return best}
// l'orientation est-ouest passe d'abord ; les autres ne servent que si elle ne donne aucune solution
const oriente=(f,T,R,h,o)=>{if(h.or!=='eo'||o.angles)return f(T,R,h,o);const r=f(T,R,h,{...o,angles:angEO(T),eo:1});if(r.ok)return r;const l=f(T,R,h,{...o,angles:angles(T)});return l.ok||l.s>r.s+1?l:r};
const genCol=(T,R,h,o={})=>oriente(genCol1,T,R,h,o),genInd=(T,R,h,o={})=>genInd1(T,R,h,{...o,angles:o.angles||angM(T)});
function genCol1(T,R,h,o){const base=o.base||[],b=bati('col',R,h),H=b.n*val(h.he,2.72)+(h.toc==='attique'?RELEVE:0),rv=val(R.rv,0),rl=recLim(R,H),part=o.part||1,capT=empMax(T,R)*part-base.reduce((s,e)=>s+(e.t==='old'?area([e.P]):0),0),obj=o.obj??val(h.obj),E0=val(h.ep,16),nU=b.n+b.kf,kk=nU*.66;let best=null;
 const vm=vertMin(T,R)*(o.reg?part:1)-(o.reg?T.Ag*(1-part):0),ang=o.angles||angles(T),PR=h.fo==='barre'||o.eo&&h.fo==='auto'?[[E0,0]]:h.fo==='L'?[[E0,1],[E0,9]]:[[E0,1],[E0,2],[E0,0]];
 if(!base.some(e=>surRue(T,e)))best=genMail(T,R,h,{base,rv,ang,capT,obj,vm,reg:o.reg,col:1});
 if(!o.reg&&!base.some(e=>surRue(T,e))){const x=genTee(T,R,h,{base,ang,capT,obj,vm});if(x&&(!best||x.s>best.s))best=x;const y=genPeigne(T,R,h,{base,ang,capT,obj,vm,mini:best?.s});if(y&&(!best||y.s>best.s))best=y}
 for(const[ep,nL]of PR)for(const th of nL===9||!nL?ang:ang.filter((_,i)=>i%2===0)){const g=grid(T,th,o.reg),cap=Math.min(capT,val(h.nb,4)*val(h.lx,35)*ep*1.55);
  const deja=base.some(e=>e.t==='vo');for(const ac of deja?[1,5.5+val(h.vw,5)/2]:[null,...acces(T,val(h.vw,5))]){const seen=new Set;for(const f of[1,.9,.8,.7,.62,.54,.46,.38,.3,.22,.14]){const els=[...base];let emp=0,nb=0,l=0;
   for(let i=0;i<val(h.nb,4);i++){let reste=cap*f-emp;if(obj!=null){const r=obj-els.filter(e=>e.t==='col').reduce((s,e)=>s+logE(e,h),0);if(r<=0)break;reste=Math.min(reste,Math.ceil(r*moy(h)/kk*1.001))}
    const m=mask(g,k=>g.reg[k]&&g.dv[k]>=rv&&g.dl[k]>=rl,ac&&!deja?[...els,ac]:els,e=>e.t==='vo'?(deja?Math.max(ac,AI):AI-.5):e.t==='rt'?AI:e.t==='pk'?AK(e):e.t==='ind'?val(h.dm,8):val(h.db,16));let e=null;
    if(l<nL){const q=placeL(g,m,ep,Math.min(CARRE,val(h.lx,35)),reste,o.eo,b,h);if(q){const p=g.G([q.u,q.v]);e=caleL({t:'col',x:p[0],y:p[1],a:th+q.a,w:q.w,d:ep,b:q.b,s:q.s,n:b.n,c:b.c},h);l++}}
    if(!e&&nL!==9){const Lx=Math.min(val(h.lx,35),reste/ep);if(Lx<val(h.ln,16))break;const q=bande(g,m,ep,val(h.ln,16),Lx,(l,k)=>l-g.dv[k]*.12);if(q){const p=g.G([q.u,q.v]);e={t:'col',x:p[0],y:p[1],a:th,w:Math.floor(q.L*100+1e-6)/100,d:ep,n:b.n,c:b.c}}}
    if(!e||!cale(e,h,obj!=null?obj-els.filter(x=>x.t==='col').reduce((s,x)=>s+logE(x,h),0):1/0)||petitI([...els.filter(x=>x.t==='col'),e],h))break;els.push(e);emp+=empE(e);nb++}
   if(nL&&!l)continue;const B=els.filter(e=>e.t==='col'),key=B.map(e=>[e.x,e.y,e.w,e.b||0].map(v=>v.toFixed(1))).join();if(!B.length||seen.has(key))continue;seen.add(key);
   const n=B.reduce((s,e)=>s+logE(e,h),0),sdp=B.reduce((s,e)=>s+sdpE(e,h),0),need=besoin(n,sdp,'col',R,h)+val(h.perte,0)+Math.floor(besoin(n,sdp,'col',R,h)*val(h.pp,5)/100)+(val(h.vis,0)>0?Math.ceil(n/+h.vis):0),ss=Math.floor(emp*val(h.ss,0)/val(h.ms,30)),sf=Math.max(0,need-ss);
   // inutile de chercher des places si la solution ne peut pas être meilleure, ou si elles ne peuvent pas tenir
   if(best?.ok&&1e4+n*10-sf*PL_W/2*pdsV(h)<=best.s)break;if(best&&T.Ag-dur(els)-sf*PL_W*(PL_L+ALLEE/2)<vm)continue;
   const got=sf?parkings(g,T,els,sf,h):0,okV=T.Ag-dur(els)>=vm,okP=got>=sf,okD=!desserte(T,els).ko,ok=okP&&okV&&okD,s=(ok?1e4:0)+(ok?n*10+sdp/1e4:-Math.max(0,sf-got)*10-(okV?0:500)-(okD?0:60)+n)-cout(els)*pdsV(h)-serre(els)*WS-trapu(els,h)*10;
   if(!best||s>best.s)best={s,els,n,ok};if(ok)break}}}
 return best||{s:-1/0,els:[...base],n:0,ok:false}}

// rangées de maisons posées sur une grille : sums prépare les zones libres, rang remplit une ligne ; trou = passage à laisser pour une voie
let serieR=0;
function rangeur(T,g,els,{h,SQ,rv,rl,vw,ja,gr,gm,ec}){const{nx,ny,st}=g;
   const sums=()=>{const A=mask(g,k=>g.reg[k]&&g.dv[k]>=rv&&g.dl[k]>=rl,els,e=>e.t==='vo'?1:e.t==='ind'?.01:e.t==='rt'||e.t==='pk'?1:val(h.dm,8)),I=mask(g,k=>g.reg[k],els,e=>e.t==='vo'?0:e.t==='ind'?.01:1.5),W=mask(g,k=>g.reg[k]&&g.dl[k]>=.4,els,e=>e.t==='vo'?null:e.t==='ind'?.01:e.t==='col'?AI:1),cs=m=>{const c=new Uint16Array(nx*(ny+1));for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)c[(j+1)*nx+i]=c[j*nx+i]+m[j*nx+i];return c};return{A:cs(A),I:cs(I),W:cs(W)}};
   const full=(c,i,a,b)=>{let j0=Math.ceil((a-g.y)/st-1e-6),j1=Math.floor((b-g.y)/st+1e-6);return j0>=0&&j1<ny&&c[(j1+1)*nx+i]-c[j0*nx+i]===j1-j0+1};
   // une rangée : v = ligne d'accès, s = sens vers le jardin, f = profondeur devant la maison
   const rang=(C,v,s,f,lane,k0,trou0)=>{const a=ligne(C,v,s,f,lane,k0,trou0,null);if(!SQ.alt)return a;const b=ligne(C,v,s,f,lane,k0,trou0,SQ.alt);return b.length>a.length?b:a};
   // gz : colonne au droit du garage, dont la saillie avance de GAR.d
   const ligne=(C,v,s,f0,lane,k0,trou0,alt)=>{const Tr=!trou0?[]:Array.isArray(trou0[0])?trou0:[trou0],trou=Tr[0];const cle=++serieR;if(h.or==='eo'&&nordJ(s>0?g.th+Math.PI:g.th))return[];const col=(i,m,gz=m.ga)=>{const d=m.d,f=devM(m,f0),b=gz?f-GAR.d:f;return!Tr.some(t=>g.x+i*st>t[0]&&g.x+i*st<t[1])&&full(C.I,i,...(s>0?[v+st,v+f+d+ja]:[v-f-d-ja,v-st]))&&full(C.A,i,...(s>0?[v+b,v+f+d]:[v-f-d,v-b]))&&(!lane||full(C.W,i,Math.min(v,v-s*vw),Math.max(v,v-s*vw)))},L=[];let n=0,grp=0;const libre=(i,w,m)=>{for(let j=0;j<=w;j++)if(i+j>=nx||!col(i+j,m))return false;return true},
    // première colonne qui ne convient pas à la maison m posée en x ; le garage est du côté de l'axe local positif
    bute=(x,m)=>{const i0=Math.floor(x/st+1e-6),i1=Math.ceil((x+m.w)/st-1e-6),ga=j=>m.ga&&(s>0?j*st<=x+GAR.w+st:j*st>=x+m.w-GAR.w-st);let j=i0;for(;j<=i1&&j<nx&&col(j,m,ga(j));j++);return j<=i1?j:-1};
    // les maisons d'un groupe se touchent exactement et les intervalles sont respectés au centimètre : la grille ne sert qu'à vérifier la place
    let x=0;while(x/st<nx){let m=SQ[(k0+L.length)%SQ.length],j=bute(x,m);const i0=Math.floor(x/st+1e-6);if(j>=0&&alt&&m.ga){const k=bute(x,alt);if(k<0){m=alt;j=-1}else j=Math.min(j,k)}const f=devM(m,f0);if(j>=0){x=(j+(n?Math.ceil(ec/st):1))*st;if(n)grp++;n=0;continue}
     const u=g.x+x+m.w/2,vc=v+s*(f+m.d/2),p=g.G([u,vc]);L.push({t:'ind',x:p[0],y:p[1],a:s>0?g.th+Math.PI:g.th,w:m.w,d:m.d,n:m.n,c:m.c,ty:m.ty,...(m.sh?{sh:m.sh}:{}),...(m.ga?{ga:m.ga}:{}),f,g:ja,u,i:i0,grp,k:cle});
     x+=m.w;n++;if(n>=gr){n=0;grp++;x+=ec}}
    // une maison seule rejoint le groupe voisin (3 + 1 devient 2 + 2) ou disparaît
    if(gm>1){for(const q of[...L]){const G=L.filter(x=>x.grp===q.grp);if(G.length!==1)continue;const pv=L.filter(x=>x.grp===q.grp-1);if(gm===2&&pv.length>2){const z=pv[pv.length-1],u=q.u-(q.w+z.w)/2,i0=Math.round((u-z.w/2-g.x)/st);if(q.u-z.u<z.w+q.w+ec+2*st&&libre(i0-1,Math.ceil(z.w/st)+1,z)){const v0=g.R([z.x,z.y])[1],c=g.G([u,v0]);z.u=u;z.x=c[0];z.y=c[1];z.grp=q.grp;continue}}L.splice(L.indexOf(q),1)}
     for(const q of[...L])if(L.filter(x=>x.grp===q.grp).length<gm)L.splice(L.indexOf(q),1)}
    // les maisons situées avant le passage sont serrées contre lui : la voie n'a pas de longueur perdue au carrefour
    if(trou){const G=L.filter(q=>q.u<trou[0]);if(G.length){const m=Math.floor((trou[0]-Math.max(...G.map(q=>q.u+q.w/2)))/st+1e-6);for(let k=m;k>0;k--){if(!G.every(q=>libre(Math.floor((q.u-q.w/2-g.x)/st+1e-6)+k,Math.ceil(q.w/st+.5),q)))continue;for(const q of G){const p=g.G([q.u+k*st,g.R([q.x,q.y])[1]]);q.u+=k*st;q.x=p[0];q.y=p[1]}break}}}
    const mal=new Set(L.filter(e=>{const F=foot(e);return dFoot(T,F,false)<rl-.05||dFoot(T,F,true)<rv-.05||!inside(T,F)||els.some(q=>q.t==='ind'&&Math.hypot(q.x-e.x,q.y-e.y)<20&&dPoly(foot(q),F)<ec-.1)}).map(e=>e.grp));
    return L.filter(e=>!mal.has(e.grp)).sort((a,b)=>a.u-b.u)};
   return{sums,rang}}
// profondeur devant une maison : avec garage, une place de 5 m devant le garage
const devM=(m,f)=>m.ga?PL_L+GAR.d:f;
// pied : stationnement le long des voies, donc seulement des maisons sans garage
function typesM(T,R,h,pied){const TY=h.mi.map((t,i)=>({...maison(t,R,h),p:+t[2]||0,ty:i})),ic=compl(h);let MT=TY.filter(m=>m.p>0&&m.w>0&&!(pied&&m.ga));if(pied&&!MT.length)MT=TY.filter(m=>m.w>0&&!m.ga).slice(0,1).map(m=>({...m,p:1}));const alt=!pied&&ic>=0&&MT.some(m=>m.ga)?TY[ic]:null,tot=MT.reduce((s,m)=>s+m.p,0),c=MT.map(()=>0),l=[];
 // ordre des types : alterne en respectant les parts demandées
 if(MT.length)for(let i=0;i<400;i++){let b=0,bv=-1/0;MT.forEach((m,j)=>{const v=m.p/tot*(i+1)-c[j];if(v>bv){bv=v;b=j}});c[b]++;l.push(MT[b])}l.alt=alt;return{MT,SQ:l}}

// une voie principale entre tout droit depuis la rue et distribue une ou plusieurs voies d'équerre, d'un côté ou des deux. Les maisons d'une voie
// est-ouest ont leur séjour au sud, celles d'une voie nord-sud à l'est ou à l'ouest : ensemble, elles occupent tout le terrain.
function equerre(T,base,GG,p){const{h,rv,rl,vw,gm,fr}=p,MG=Math.max(.6,girM(vw)+.75),BR=BRAS+vw/2+.3,RG=GG.map(g=>({g,r:rangeur(T,g,base,p)})).map(x=>({...x,C:x.r.sums()})),L=[],O=[];
 const net=l=>gm>1?l.filter(q=>l.filter(x=>x.k===q.k&&x.grp===q.grp).length>=gm):l,LOTS=new Map,lo=e=>{let l=LOTS.get(e);if(!l){l=lot(e);LOTS.set(e,l)}return l},gene=(e,o)=>Math.hypot(o.x-e.x,o.y-e.y)<30&&dPoly(lo(o),lo(e))<.02,libre=(l,O)=>net(l.filter(e=>!O.some(o=>gene(e,o))));
 for(const[iM,iS]of[[0,1],[1,0]]){const M=RG[iM],S=RG[iS],g=M.g,gs=S.g,pt=(u,v)=>g.G([u,v]),W=somme(g,mask(g,k=>g.dl[k]>=.3&&g.reg[k],base,e=>e.t==='col'?AI-.3:1)),{st,nx,ny}=g,rect=(u0,u1,v0,v1)=>{const i0=Math.floor((u0-g.x)/st+.05),i1=Math.ceil((u1-g.x)/st-.05),j0=Math.floor((v0-g.y)/st+.05),j1=Math.ceil((v1-g.y)/st-.05);return i0>=0&&j0>=0&&i1<=nx&&j1<=ny&&W(i0,j0,i1,j1)},kv=gs.R(pt(0,1))[0]-gs.R(pt(0,0))[0];
  for(let v=g.y+vw/2+.5;v<g.y+ny*st-vw/2;v+=1)for(const dir of[1,-1]){let a=dir>0?g.x:g.x+nx*st;const fin=a+dir*nx*st;while((fin-a)*dir>0&&!inP(pt(a,v),T.P))a+=dir*.25;if(dEdge(T,pt(a,v),true)>.5||!inP(pt(a+dir*3,v),T.P))continue;
   let m=3;while(m<150&&rect(Math.min(a+dir*3,a+dir*m),Math.max(a+dir*3,a+dir*m)+.5,v-vw/2,v+vw/2))m++;if(m<20)continue;
   // rangées le long de la voie principale, interrompues au droit des voies d'équerre
   const rM=(C,X)=>[1,-1].flatMap(sd=>M.r.rang(C,v+sd*vw/2,sd,fr,true,sd>0?0:20,X.filter(q=>q.sd===sd).map(q=>[q.u-vw/2-MG,q.u+vw/2+MG]))).filter(e=>{const d=dir*(e.u+dir*e.w/2-a);return d<=m&&dir*(e.u-dir*e.w/2-a)>=0&&X.some(q=>Math.abs(d-q.x)<=BT+vw/2)});
   const A=rM(M.C,[{sd:0,x:m/2}]),K=[];
   for(let x=vw;x<m-BR;x+=.5)for(const sd of[1,-1]){const u=a+dir*x;let n=BR;if(!rect(u-vw/2,u+vw/2,Math.min(v,v+sd*n),Math.max(v,v+sd*n)))continue;while(n<BT&&rect(u-vw/2,u+vw/2,Math.min(v,v+sd*(n+1)),Math.max(v,v+sd*(n+1))))n++;
    const z=gs.R(pt(u,v)),us=z[0],vs=z[1],sens=sd*Math.sign(kv),zs=sens>0?[-1e9,us+vw/2+MG]:[us-vw/2-MG,1e9],rc=(C,R,c)=>R.rang(C,vs+c*vw/2,c,fr,true,c>0?40:60,zs).filter(e=>sens*(e.u+sens*e.w/2-us)<=n),B1=rc(S.C,S.r,1),B2=rc(S.C,S.r,-1);
    // maisons des deux côtés de la voie, ou d'un seul quand la place manque
    for(const[cs,B]of[[[1,-1],[...B1,...B2]],[[1],B1],[[-1],B2]])if(B.length>1&&(cs.length<2||B1.length&&B2.length))K.push({x,sd,u,n,us,sens,B,cs,rS:(C,R)=>cs.flatMap(c=>rc(C,R,c))})}
   if(!K.length)continue;
   // enchaînement des voies d'équerre de chaque côté, par programmation dynamique : la place prise par l'une s'arrête où commence l'autre
   const cote=sd=>{const Q=K.filter(q=>q.sd===sd).sort((x,y)=>x.x-y.x),As=A.filter(e=>(g.R([e.x,e.y])[1]>v)===(sd>0));for(const q of Q){const U=q.B.flatMap(e=>lo(e).map(z=>dir*(g.R(z)[0]-a)));q.lo=Math.min(q.x-vw/2,...U);q.hi=Math.max(q.x+vw/2,...U);const perdues=As.filter(e=>{const z=dir*(e.u-a);return z>q.x-vw/2-MG-e.w/2&&z<q.x+vw/2+MG+e.w/2||q.B.some(o=>gene(e,o))}).length;q.val=(q.B.length-perdues)*10-Math.max(BR,...q.B.map(e=>q.sens*(e.u+q.sens*e.w/2-q.us)))*pdsV(h)}
    Q.forEach((q,i)=>{q.best=q.val;q.av=null;for(let k=0;k<i;k++){const o=Q[k];if(o.hi<=q.lo+.05&&o.best+q.val>q.best){q.best=o.best+q.val;q.av=o}}});
    const R=[];for(const q of[...Q].sort((x,y)=>y.best-x.best)){if(q.best<=0||R.some(o=>Math.abs(o.x-q.x)<2&&!o.av===!q.av))continue;R.push(q);if(R.length>4)break}return R.map(q=>{const X=[];for(let o=q;o;o=o.av)X.push(o);return{X,s:q.best}})};
   const P=[{X:[],s:0},...cote(1)],N=[{X:[],s:0},...cote(-1)];for(const x of P)for(const y of N){const X=[...x.X,...y.X];if(!X.length)continue;const fin=Math.max(...X.map(q=>q.x+BR),...A.map(e=>dir*(e.u-a)));L.push({X,s:x.s+y.s+A.length*10-fin*pdsV(h),iM,M,S,a,dir,v,m,rM,pt})}}}
 // les meilleures sont refaites avec la place réellement prise par les voies et les maisons déjà posées, dans les deux ordres
 L.sort((a,b)=>b.s-a.s);const vus=[];let nb=0;for(const c of L){const sg=c.X.map(q=>q.sd*Math.round(q.x/3)+'/'+q.cs).sort().join();if(vus.some(q=>q.iM===c.iM&&q.sg===sg&&Math.abs(q.v-c.v)<2))continue;vus.push({iM:c.iM,sg,v:c.v});if(++nb>16)break;
  const{pt,v,a,dir,X}=c,voie=(x,y)=>({t:'vo',pts:[pt(...x),pt(...y)],w:vw}),V=[voie([a,v],[a+dir*c.m,v]),...X.map(q=>voie([q.u,v],[q.u,v+q.sd*q.n]))];
  for(const ord of[0,1]){const els=[...base,...V],l=[],B=X.map(()=>[]);let A=[];const pose=(R,f)=>{const r=rangeur(T,R.g,[...els,...l],p),x=libre(f(r.sums(),r),l);l.push(...x);return x},princ=()=>{A=pose(c.M,C=>c.rM(C,X))};
   if(ord)princ();X.forEach((q,i)=>{B[i]=pose(c.S,(C,r)=>q.rS(C,r))});if(!ord)princ();
   if(l.length<4)continue;const X2=X.filter((q,i)=>B[i].length),B2=B.filter(b=>b.length);if(!X2.length)continue;
   const eM=Math.max(...X2.map(q=>q.x+BR),...A.map(e=>dir*(e.u+dir*e.w/2-a)));if(eM>c.m+.5)continue;
   const vo=[voie([a,v],[a+dir*eM,v]),...X2.map((q,i)=>voie([q.u,v],[q.u,v+q.sd*Math.max(BR,...B2[i].map(e=>q.sens*(e.u+q.sens*e.w/2-q.us)))]))];if(desserte(T,[...base,...vo,...l]).ko)continue;O.push({s:l.length*10-lin(vo)*pdsV(h),z:{l,v:vo},q:[],cle:'e'+O.length,ja:p.ja})}}
 return O.sort((a,b)=>b.s-a.s)}

// ---- modèle 2 : maisons groupées le long de la voie publique ou de voies intérieures
function genInd1(T,R,h,o){const base=o.base||[],{MT,SQ}=typesM(T,R,h,h.pm==='groupe');if(!MT.length)return{s:-1/0,els:[...base],n:0,ok:false};
 const H=hBat({t:'ind',n:MT[0].n,c:MT[0].c},h),rv=val(R.rv,0),rl=recLim(R,H),jn=Math.min(val(h.ja,8),val(h.jn,5)),vw=val(h.vw,5),fr=h.pm!=='groupe'?Math.max(PL_L,val(h.fr,5.5)):2,ja=val(h.ja,8),gr=Math.max(1,val(h.gr,3)),gm=Math.min(gr,Math.max(1,val(h.gm,2))),ec=val(h.ec,3),part=o.part||1,capE=empMax(T,R)*part-base.reduce((s,e)=>s+(e.t==='old'?area([e.P]):0),0),obj=o.obj??val(h.obj); 
 let best=null;
 if(h.pm!=='devant')best=genMail(T,R,h,{base,rv,rl,ang:o.angles||angles(T),capT:capE,obj,vm:vertMin(T,R)*(o.reg?part:1)-(o.reg?T.Ag*(1-part):0),reg:o.reg,ind:1});
 for(const th of o.angles){const g=grid(T,th,o.reg),GG=[g,grid(T,th+(ecartEO(th)>45?-1:1)*Math.PI/2,o.reg)];
  const evalue=L=>{
   // réduction du nombre de maisons jusqu'au respect de l'emprise, de l'objectif, du stationnement et de la pleine terre
   const far=L.filter(e=>e.t==='ind').sort((a,b)=>dEdge(T,[a.x,a.y],true)-dEdge(T,[b.x,b.y],true)),other=L.filter(e=>e.t!=='ind');let n=far.length;const pris=n=>{const l=far.slice(0,n);return gm>1?l.filter(e=>l.filter(x=>x.k===e.k&&x.grp===e.grp).length>=gm):l};if(obj!=null)n=Math.min(n,obj);while(n&&pris(n).reduce((s,e)=>s+empE(e),0)>capE)n--;
   for(let t=0;t<9&&n>0;t++){const I=pris(n);if(!I.length)break;const N=I.length,E=[...elague(other,I,base),...I],need=besoin(N,I.reduce((s,e)=>s+sdpE(e,h),0),'ind',R,h)+(val(h.vis,0)>0?Math.ceil(N/+h.vis):0),dev=I.reduce((s,e)=>s+plFr(e),0),sf=Math.max(0,need-dev),got=sf?parkings(g,T,E,sf,h):0,vert=T.Ag-dur(E),okV=vert>=vertMin(T,R),okP=got>=sf,okD=!desserte(T,E).ko,ok=okV&&okP&&okD,s=(ok?1e4:0)+(ok?N*10:N-Math.max(0,sf-got)*5-(okV?0:300)-(okD?0:60))+I.filter(e=>e.ga).length-coutV(E)*pdsV(h)-I.reduce((s,e)=>s+Math.max(0,ja-e.g),0)/Math.max(1,N);
    if(!best||s>best.s)best={s,els:E,n:N,ok};if(ok||okV&&okP)break;n=Math.min(n-1,Math.floor(n*.88))}};
  // plusieurs premières voies sont essayées : la meilleure au départ n'est pas toujours celle qui permet la suivante
  const MG=Math.max(.6,girM(vw)+.75);let prem=null;for(let dep=0;dep<(o.part?2:16)&&(!dep||dep<prem.length);dep++){const els=[...base];let cnt=0;if(dep){els.push(...prem[dep].z.l,...prem[dep].z.v);cnt=prem[dep].z.l.length}
   // deux sens de rangée, à angle droit : séjours à l'est et à l'ouest, ou au sud
   const RG=GG.map(g=>{const trous=[];for(const e of T.E)if(e.v){const a=g.R(e.a)[0],b=g.R(e.b)[0],n=Math.floor(Math.abs(b-a)/6);for(let i=0;i<=n;i++){const u=Math.min(a,b)+Math.abs(b-a)*(i+.5)/(n+1);if(!trous.some(x=>Math.abs(x-u)<4))trous.push(u)}}while(trous.length>14)trous.splice(Math.floor(trous.length/2),1);return{g,trous,perces:[],...rangeur(T,g,els,{h,SQ,rv,rl,vw,ja,gr,gm,ec})}});
   if(dep&&prem[dep].u!=null)prem[dep].q.forEach(i=>RG[i].perces.push(prem[dep].u));
   const tous=[];for(let t=dep?1:0;t<6;t++){let done=null;for(let gi=0;gi<2;gi++){const{g,sums,rang,trous,perces}=RG[gi],{ny,st}=g,C=sums(),cand=[];for(let v=g.y+vw/2;v<g.y+ny*st;v+=st*2){const a=rang(C,v+vw/2,1,fr,true,cnt),b=rang(C,v-vw/2,-1,fr,true,cnt+a.length),n=a.length+b.length;if(n)cand.push({v,l:[...a,...b],n,s:n*10-dEdge(T,g.G([(Math.min(...[...a,...b].map(q=>q.u))+Math.max(...[...a,...b].map(q=>q.u)))/2,v]),true)*pdsV(h)})}
    cand.sort((a,b)=>b.s-a.s);for(const c of cand.slice(0,12)){if(c.n<2)continue;if(t&&done&&c.n*10<done.s)continue;const V=[c];if(cand.indexOf(c)<(o.part?3:6))for(const u of t?[...new Set([...perces,...trous])]:trous){const z=[u-vw/2-MG,u+vw/2+MG];
      // passage entre deux blocs de maisons : à travers les deux rangées, ou une seule quand la voie s'arrête au carrefour
      for(const[ta,tb]of[[z,z],[z,null],[null,z]]){const a=rang(C,c.v+vw/2,1,fr,true,cnt,ta),b=rang(C,c.v-vw/2,-1,fr,true,cnt+a.length,tb);if(ta&&tb?a.length+b.length>1:(ta?a:b).length&&(ta?b:a).length)V.push({v:c.v,l:[...a,...b],n:a.length+b.length,u})}}
     for(const x of V)for(const z of ruelle(g,T,els,x,vw,gm)){const s=z.l.length*10-z.sol*pdsV(h)-(z.ko?30:0);if(z.l.length>1&&s>(t?-10:-60)){if(!t)tous.push({s,z,u:x.u,q:[gi],cle:gi+'|'+Math.round(c.v/9)+'|'+(x.u==null?'':Math.round(x.u/9))});if(!done||s>done.s)done={s,z,u:x.u,q:gi}}}}}
    if(!t){const vu=new Set;prem=tous.sort((a,b)=>b.s-a.s).filter(x=>!vu.has(x.cle)&&vu.add(x.cle)).slice(0,9);if(!o.part){const E=[];
     // un jardin moins profond n'est retenu que s'il permet au moins une maison de plus
     for(const j of[...new Set([ja,(ja+jn)/2,jn])].filter(j=>j<=ja))for(const e of equerre(T,base,GG,{h,SQ,rv,rl,vw,ja:j,gr,gm,ec,fr}).slice(0,4))E.push({...e,s:e.s-(ja-j)});
     prem=[...prem.slice(0,1),...E.sort((a,b)=>b.s-a.s).slice(0,7),...prem.slice(1)]}}
    if(!done)break;els.push(...done.z.l,...done.z.v);cnt+=done.z.l.length;if(done.u!=null&&!RG[done.q].perces.includes(done.u))RG[done.q].perces.push(done.u);evalue(els)}
   if(dep&&cnt===prem[dep].z.l.length)evalue(els)}}
 return best||{s:-1/0,els:[...base],n:0,ok:false}}
// ruelle desservant une ou deux rangées : reliée à la voie d'un côté, bouclée ou terminée par une aire de retournement de l'autre
let LIBRE=20; // longueur admise en impasse sans aire de retournement ni T, en mètres, comptée depuis le bord du carrefour (hypothèse im)
// recul à garder le long d'une voie de largeur w, depuis l'angle d'un carrefour à angle droit, pour la giration
const girM=w=>{const d=Math.min(GIR,GIR+3+15/GIR-w);return d-Math.sqrt(GIR*GIR-d*d)};
function ruelle(g,T,els,c,vw,gm){const O=[],vire=x=>{const a=axes(g.th),p=x.rt.pts;if(x.rt.len<4||p.length<2)return 0;const l=Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])||1;return x.bout*((p[1][0]-p[0][0])*a[0]+(p[1][1]-p[0][1])*a[1])/l<-.3?40:0},mm=l=>{const u=l.flatMap(q=>[q.u-q.w/2,q.u+q.w/2]);return[Math.min(...u),Math.max(...u)]},net=l=>gm>1?l.filter(q=>l.filter(x=>x.k===q.k&&x.grp===q.grp).length>=gm):l,sol=lin;
 const lie=(l,u0,u1,plus=[])=>{const p=[[u0+vw/2,c.v],[u1-vw/2,c.v]].map(g.G);if(c.u!=null&&c.u>u0&&c.u<u1)p.push(g.G([c.u,c.v]));const rt=route(g,T,[...els,...l,...plus],p,vw);return rt&&rt.len<=90?{rt,bout:Math.hypot(rt.pts[0][0]-p[0][0],rt.pts[0][1]-p[0][1])<Math.hypot(rt.pts[0][0]-p[1][0],rt.pts[0][1]-p[1][1])?-1:1}:null};
 const [u0,u1]=mm(c.l),A=lie(c.l,u0,u1);if(!A)return O;const lane=(a,b)=>({t:'vo',pts:[g.G([a,c.v]),g.G([b,c.v])],w:vw}),con=x=>x.rt.len>.5?[{t:'vo',pts:x.rt.pts,w:vw}]:[],ax=axes(g.th);
 // 1. bouclage par l'autre extrémité
 {const s=-A.bout,pe=g.G([s>0?u1:u0,c.v]),d=[ax[0]*s,ax[1]*s],q=boucle(g,T,els,pe,d,vw,[...c.l,{t:'pk',...((p)=>({x:p[0],y:p[1]}))(g.G([(u0+u1)/2,c.v])),a:g.th,w:u1-u0-.5,d:vw}]);if(q){const v=[lane(u0,u1),...con(A),q];const n=q.pts.length>1?[q.pts[1][0]-q.pts[0][0],q.pts[1][1]-q.pts[0][1]]:d;O.push({l:c.l,v,sol:sol(v)+vire(A)+(n[0]*d[0]+n[1]*d[1]<-.3*Math.hypot(...n)?40:0)})}}
 const court=(L,ul,s,lim=LIBRE)=>net(L.filter(q=>s*((q.u+s*q.w/2)-ul)<=lim+vw/2));
 // 2. aire de retournement au bout, en retirant les maisons qu'elle recouvre ; une seconde à l'autre bout s'il est à plus de LIBRE m de l'accès
 {const h=Math.ceil(RET/g.st-1e-6),ok=somme(g,mask(g,k=>g.dv[k]>=3&&g.dl[k]>=.2&&g.reg[k],els,e=>e.t==='vo'?null:e.t==='col'?AI:.01));
  const pose=(L,s)=>{const m=mm(L),ub=s>0?m[1]:m[0];let best=null;for(let t=RET/2;t>-RET;t-=1.5)for(const dv of[0,RET/2-vw/2,-(RET/2-vw/2)]){const i=Math.round((ub+s*t-RET/2-g.x)/g.st),j=Math.round((c.v+dv-RET/2-g.y)/g.st);if(!ok(i,j,i+h,j+h))continue;const uc=g.x+(i+h/2)*g.st,vc=g.y+(j+h/2)*g.st,p=g.G([uc,vc]),e={t:'rt',x:p[0],y:p[1],a:g.th,w:RET,d:RET};
   const l=net(L.filter(q=>s*(q.u-uc)<RET/2&&!over(e,{...q,...(z=>({x:z[0],y:z[1]}))(glo(q,0,(q.f-q.g)/2)),d:q.d+q.f+q.g})));if(l.length>1&&(!best||l.length>best.l.length))best={l,e,uc}}return best};
  const s=-A.bout,P1=pose(c.l,s);
  if(P1){const fin=(l,Z,ko)=>{const m=mm(l),us=Z.map(z=>z.uc),a=Math.min(m[0],...us),b=Math.max(m[1],...us),R=Z.map(z=>z.e),B=lie(l,a,b);if(!B)return null;const v=[lane(a,b),...con(B),...R],ul=g.R(B.rt.pts[0])[0],bout=s>0?ul-a:b-ul;return{o:{l,v,sol:sol(v)+vire(B),...(ko&&bout>LIBRE+vw/2?{ko:1}:{})},bout,B}};
   const x=fin(P1.l,[P1],1);if(x){O.push(x.o);if(x.bout>LIBRE+vw/2){
   // le bras opposé est ramené à la longueur admise sans retournement
   {const w=court(P1.l,g.R(x.B.rt.pts[0])[0],-s);if(w.length>1&&w.length<P1.l.length){const y=fin(w,[P1],1);if(y)O.push(y.o)}}
   const P2=pose(P1.l,-s);if(P2&&Math.abs(P2.uc-P1.uc)>RET){const y=fin(P2.l,[P1,P2]);if(y)O.push(y.o)}}}}}
 // 3. deux bras courts de part et d'autre du carrefour, le retournement étant assuré ailleurs sur le réseau
 if(c.u!=null||els.some(e=>e.t==='rt'))for(const lim of els.some(e=>e.t==='rt')&&BT>LIBRE?[LIBRE,BT]:[LIBRE]){const ul=g.R(A.rt.pts[0])[0],w=court(court(c.l,ul,1,lim),ul,-1,lim);if(w.length>1){const m=mm(w),a=Math.min(m[0],ul),b=Math.max(m[1],ul),B=lie(w,a,b);if(B){const v=[lane(a,b),...con(B)];O.push({l:w,v,sol:sol(v)+vire(B),...(els.some(e=>e.t==='rt')?{}:{ko:1})})}}}
 // 4. carrefour en T : la voie d'accès arrive entre deux blocs, chaque branche permet la manoeuvre et aucune palette n'est nécessaire
 if(c.u!=null){const rt=route(g,T,[...els,...c.l],[g.G([c.u,c.v])],vw),tg=(L,s)=>net(L.filter(q=>s*((q.u+s*q.w/2)-c.u)<=BT+vw/2));if(rt&&rt.len<=90&&rt.len>vw){const w=tg(tg(c.l,1),-1);if(w.length>1){const m=mm(w),k=BRAS+vw/2+.3,a=Math.min(m[0],c.u-k),b=Math.max(m[1],c.u+k),v=[lane(a,b),{t:'vo',pts:rt.pts,w:vw}],F=[[a,-1],[b,-1],[b,1],[a,1]].map(([u,s])=>g.G([u,c.v+s*vw/2]));if(inside(T,F)&&!els.some(e=>e.t!=='vo'&&e.t!=='old'&&dPoly(foot(shr(e)),F)<.05))O.push({l:w,v,sol:sol(v),te:1})}}}
 if(!O.length){const v=[lane(u0,u1),...con(A)];O.push({l:c.l,v,sol:sol(v),ko:1})}
 // une voie ne traverse ni maison ni jardin
 const deg=o=>{const n=noeuds(T,[...els,...o.v]);for(const q of n)for(const c of q.co){const F=o.l.filter(e=>presque(e,q.x)&&(touche(c.P,foot(e))||placesF(e,.1).some(z=>touche(c.P,z))));if(F.length)o.l=net(o.l.filter(e=>!F.includes(e)))}return o.l.length>1};
 return O.filter(deg).filter(o=>![...els.filter(e=>e.t==='ind'),...o.l].some(e=>{const L=lot(e);return o.v.some(v=>v.t==='vo'&&v.pts.some((p,i)=>i&&dPolyLine(L,v.pts[i-1],p)<v.w/2-.3))})).map(o=>({...o,sol:o.sol+passage(o.v,[...els.filter(e=>e.t==='ind'),...o.l])}))}
// retire les voies intérieures qui ne desservent plus aucune maison
function elague(o,I,base){const V=o.filter(e=>e.t==='vo'&&!base.includes(e)),near=e=>I.some(m=>{const p=glo(m,0,m.d/2+m.f);return dLine(e.pts,p)<e.w/2+.6}),keep=new Set(V.filter(near));let ch=true;while(ch){ch=false;for(const e of V)if(!keep.has(e)&&[...keep].some(k=>dLine(k.pts,e.pts[0])<k.w/2+.6&&LEN(e)>0)){keep.add(e);ch=true}}return o.filter(e=>e.t==='rt'&&!base.includes(e)?[...keep].some(k=>k.pts.some(p=>dRect(e,p)<1.2)):e.t!=='vo'||base.includes(e)||keep.has(e))}

// ---- modèle 3 : mixte, le terrain est partagé en deux secteurs
const genMix=(T,R,h)=>{const r=genMix1(T,R,h,h.or==='eo');if(h.or!=='eo'||r.ok)return r;const l=genMix1(T,R,h,false);return l.s>r.s+1?l:r};
function genMix1(T,R,h,eo){const q=Math.min(.9,Math.max(.1,val(h.pc,40)/100)),V=T.E.filter(e=>e.v);let n=[0,1];if(V.length){const s=V.reduce((a,e)=>{const l=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]);return[a[0]-e.out[0]*l,a[1]-e.out[1]*l]},[0,0]),l=Math.hypot(...s);if(l>1e-6)n=[s[0]/l,s[1]/l]}
 const D={voie:n,fond:[-n[0],-n[1]],gauche:[-n[1],n[0]],droite:[n[1],-n[0]]},pts=sample(T.P,1500);let best=null;const capX=empMax(T,R)-keepOld(T,h).reduce((s,e)=>s+area([e.P]),0);
 if(h.pos==='auto'){const x=genTee(T,R,h,{base:keepOld(T,h),ang:eo?angEO(T).slice(0,2):angles(T).slice(0,4),capT:capX,obj:val(h.obj),vm:vertMin(T,R),ind:1});if(x){const c=x.els.filter(e=>e.t==='col'),m=x.els.filter(e=>e.t==='ind'),G=l=>[0,1].map(i=>l.reduce((s,e)=>s+(i?e.y:e.x),0)/l.length),a=G(c),b=G(m),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])/l,(b[1]-a[1])/l];best={s:11e4+x.s2,els:x.els,n:x.n,ok:true,pos:'auto',cut:{d,t:((a[0]+b[0])*d[0]+(a[1]+b[1])*d[1])/2}}}}
 for(const k of h.pos==='auto'?Object.keys(D):[h.pos]){const d=D[k],pr=p=>p[0]*d[0]+p[1]*d[1],l=pts.map(pr).sort((a,b)=>a-b),t=l[Math.min(l.length-1,Math.floor(l.length*q))],obj=val(h.obj),ang=eo?angEO(T).slice(0,2):angles(T).slice(0,4);
  const oc=obj==null?null:Math.max(1,Math.round(obj*.6)),c=genCol(T,R,h,{base:keepOld(T,h),reg:p=>pr(p)<=t,part:q,obj:oc,angles:ang,eo}),i=genInd(T,R,h,{base:c.els,reg:p=>pr(p)>t,part:1-q,obj:obj==null?null:Math.max(1,obj-c.n),angles:ang});
  if(h.pm!=='devant'){const x=genMail(T,R,h,{base:keepOld(T,h),rv:val(R.rv,0),ang,capT:capX,capC:capX*q*1.2,obj:val(h.obj),vm:vertMin(T,R),regC:p=>pr(p)<=t+4,col:1,ind:1});if(x){const s=11e4+x.nC+x.nI*1.1-coutV(x.els)*pdsV(h)/10-serre(x.els)-2*palettes(x.els)-loinP(x.els)/4-morcele(T,x.els)-trapu(x.els,h);if(!best||s>best.s)best={s,els:x.els,n:x.n,ok:true,pos:k,cut:{d,t}}}}
  const oi=obj==null?null:Math.max(1,Math.round(obj*.4)),i2=genInd(T,R,h,{base:keepOld(T,h),reg:p=>pr(p)>t,part:1-q,obj:oi,angles:ang}),c2=i2.n?genCol(T,R,h,{base:i2.els,reg:p=>pr(p)<=t,part:q,obj:obj==null?null:Math.max(1,obj-i2.n),angles:ang,eo}):null;
  for(const[a,b,els]of[[c,i,i.els],...(c2?[[c2,i2,c2.els]]:[])]){const s=(a.n&&b.n?1e5:0)+(a.ok&&b.ok?1e4:0)+a.n+b.n*1.1-coutV(els)*pdsV(h)/10-serre(els)-2*palettes(els)-loinP(els)/4-morcele(T,els)-trapu(els,h);if(!best||s>best.s)best={s,els,n:a.n+b.n,ok:a.ok&&b.ok,pos:k,cut:{d,t}}}}
 return best}
// maisons avec garage seules (a), ou complétées par le modèle sans garage (b) s'il fait gagner au moins un logement
const nbLog=(r,h)=>r.els.reduce((s,e)=>s+(e.t==='ind'?1:e.t==='col'?logE(e,h):0),0),deuxM=(mod,h)=>mod!=='col'&&h.cg==='auto'&&compl({...h,cg:'oui'})>=0,mieuxM=(a,b,h)=>b.ok&&(!a.ok||nbLog(b,h)>nbLog(a,h))?b:a;
function generer(mod,T,R,h0){if(deuxM(mod,h0)){const a=generer(mod,T,R,{...h0,cg:'non'});return a.r1?a:mieuxM(a,generer(mod,T,R,{...h0,cg:'oui'}),h0)}
 R={...R,ptv:''};if(val(R.rc,0)>0){const c=+R.rc;h0={...h0};for(const[k,v]of[['ec',3],['dm',8],['db',16]])h0[k]=Math.max(val(h0[k],v),c)}TER=T;let r=null;if(mod!=='col'&&r1Ko(R,h0)||mod!=='ind'&&rdcS(R,h0))return{els:[],n:0,ok:false,r1:1};const regle=h=>{LIBRE=val(h.im,20);BT=val(h.bt,60);GIR=val(h.rg,11);AI=val(h.ai,5)};
 // les cheminements suppriment des places : elles sont prévues d'avance, puis complétées si besoin
 for(let t=0,perte=mod==='ind'?0:1;t<3;t++){const h={...h0,perte,ep:epT(R,h0)};calage(R,h);regle(h);const x=mod==='col'?genCol(T,R,h,{base:keepOld(T,h)}):mod==='ind'?genInd(T,R,h,{base:keepOld(T,h)}):genMix(T,R,h);let i=0;
  const y={...x,els:[...x.els.filter(e=>e.t!=='old'&&e.t!=='ind'),...x.els.filter(e=>e.t==='ind').sort((a,b)=>a.k-b.k||a.u-b.u)].map(({u,i:_,k,grp,...e})=>({...e,id:++i}))};if(!y.els.length)return r||y;let b=bilan(T,R,h0,y.els),man=Math.max(0,b.req-b.pl);
  // quelques places à ajouter le long des voies, sans refaire toute la recherche
  if(man&&y.ok){const ref=y.els.find(e=>e.t==='pk')||y.els.find(e=>e.a!=null);for(const plus of[man,man+2]){const E=y.els.map(e=>({...e}));parkings(grid(T,ref.a%Math.PI),T,E,plus,h);E.forEach((e,i)=>e.id=i+1);const c=bilan(T,R,h0,E);if(c.pl>=c.req&&!c.ko){y.els=E;b=c;man=0;break}}}
  if(!man&&y.ok)y.els=elagueP(T,R,h0,fusion(T,R,h0,y.els));
  if(y.ok)y.els=affleure(T,R,h0,y.els);
  y.man=man;if(!r||y.ok&&(!r.ok||man<r.man))r=y;if(!man||!y.ok||mod==='ind')break;perte+=man}
 if(r&&r.ok)r.els=degage(T,R,h0,r.els);return r}
// dégagement au bout d'une voie en impasse : la dernière place garde de quoi reculer (hypothèse dg, 2 m), si le plan reste aussi bon
function degage(T,R,h,els){const D=val(h.dg,2);if(D<.5)return els;let E=els,b0=bilan(T,R,h,E);if(b0.ko)return E;
 for(const{id,bout}of E.filter(e=>e.t==='vo'||e.t==='pk').flatMap(e=>[0,1].map(bout=>({id:e.id,bout})))){const e=E.find(x=>x.id===id),l=bout?[...axeC(e)].reverse():axeC(e),p=l[0],L=Math.hypot(p[0]-l[1][0],p[1]-l[1][1]);if(L<1||dEdge(T,p,true)<1.6)continue;
  if(E.some(f=>f!==e&&(f.t==='rt'?dRect(f,p)<1.2:(f.t==='vo'||f.t==='pk')&&surAxe(axeC(f),p).d<=largC(f)/2+.9)))continue;
  const d=[(p[0]-l[1][0])/L,(p[1]-l[1][1])/L],n=Math.floor(e.w/PL_W+1e-6),pres=P=>P.some(q=>Math.abs((q[0]-p[0])*d[0]+(q[1]-p[1])*d[1])<.9&&Math.hypot(q[0]-p[0],q[1]-p[1])<ALLEE/2+1.2);
  if(!(e.t==='pk'&&rangs(e).some(s=>!b0.am.otee(e,s,bout?n-1:0))||E.some(i=>i.t==='ind'&&placesF(i,0).some(pres))))continue;
  const lg=largC(e)/2;for(const m of[D,D*.75,D*.5]){const q=[p[0]+d[0]*m,p[1]+d[1]*m];
   // la haie de la limite reste entière : 1,20 m libre au bout de la voie
   if([-lg,0,lg].some(v=>{const c=[q[0]-d[1]*v,q[1]+d[0]*v];return !inP(c,T.P)||Math.min(dEdge(T,c,true),dEdge(T,c,false))<1.2}))continue;const N=e.t==='vo'?E.map(x=>x!==e?x:{...e,pts:bout?[...e.pts.slice(0,-1),q]:[q,...e.pts.slice(1)]}):[...E,{t:'vo',pts:[p,q],w:ALLEE,id:Math.max(...E.map(x=>x.id))+1}],b=bilan(T,R,h,N);
   if(!b.ko&&b.pl>=Math.min(b0.pl,b.req)&&b.nC===b0.nC&&b.nI===b0.nI&&b.am.rup.length<=b0.am.rup.length&&b.am.sans.length<=b0.am.sans.length){E=N;b0=b;break}}}
 return E}

// finition : une voie file droit jusqu'à la limite et s'arrête au droit de la dernière place qu'elle dessert
function affleure(T,R,h,els){let E=els,b0=bilan(T,R,h,E);const mieux=L=>{const b=bilan(T,R,h,L);if((b.ko&&!b0.ko)||b.pl<Math.min(b0.pl,b.req)||b.am.rup.length>b0.am.rup.length||b.am.sans.length>b0.am.sans.length)return;E=L;b0=b};
 for(const id of E.filter(e=>e.t==='vo').map(e=>e.id))for(const bout of[0,1]){const e=E.find(x=>x.id===id),l=bout?[...e.pts].reverse():[...e.pts],rem=n=>E.map(x=>x===e?{...e,pts:bout?[...n].reverse():n}:x),seg=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(dEdge(T,l[0],true)<1.6){if(l.length>2&&seg(l[0],l[1])<3){const k=seg(l[0],l[1]),L=seg(l[1],l[2]),d=[(l[1][0]-l[2][0])/L,(l[1][1]-l[2][1])/L];if(((l[0][0]-l[1][0])*d[0]+(l[0][1]-l[1][1])*d[1])/k>.9)mieux(rem([[l[1][0]+d[0]*k,l[1][1]+d[1]*k],...l.slice(2)]))}continue}
  const N=E.filter(x=>x!==e&&(x.t==='vo'||x.t==='pk'||x.t==='rt'));if(N.some(f=>f.t==='rt'?dRect(f,l[0])<1.2:surAxe(axeC(f),l[0]).d<=largC(f)/2+.9))continue;
  const L=seg(l[0],l[1]),d=[(l[0][0]-l[1][0])/L,(l[0][1]-l[1][1])/L];let m=-1/0;for(const i of E)if(i.t==='ind'&&i.f>0)for(const F of placesF(i,0))for(const p of F)if(dLine(e.pts,p)<e.w/2+.7)m=Math.max(m,(p[0]-l[1][0])*d[0]+(p[1]-l[1][1])*d[1]);
  if(m>2&&Math.abs(m-L)>.02&&Math.abs(m-L)<4)mieux(rem([[l[1][0]+d[0]*m,l[1][1]+d[1]*m],...l.slice(1)]))}
 return E}

// deux nappes dans le même alignement, séparées par un jeu de moins de 1,20 m, n'en font qu'une
function fusion(T,R,h,els){let E=els,b0=null;for(let ch=true;ch;){ch=false;const K=E.filter(e=>e.t==='pk');for(const e of K)for(const f of K){if(ch||e===f||e.r!==f.r||Math.abs(Math.cos(e.a-f.a))<.9999||e.r===1&&Math.cos(e.a-f.a)<0)continue;const q=loc(e,[f.x,f.y]),j=Math.abs(q[0])-(e.w+f.w)/2;if(Math.abs(q[1])>.4||j<-.05||j>1.2)continue;
  b0=b0||bilan(T,R,h,E);const s=Math.sign(q[0]),w=e.w+f.w;for(const u of[s*f.w/2,s*(f.w/2+j)]){const c=glo(e,u,0),n={...e,x:c[0],y:c[1],w},L=E.filter(x=>x!==f&&!(x.t==='vo'&&LEN(x)<1.5&&x.pts.every(p=>dRect(n,p)<.6))).map(x=>x===e?n:x),b=bilan(T,R,h,L);if(b.pl>=b.req&&(b0.ko||!b.ko)&&!b.am.rup.length){E=L;b0=b;ch=true;break}}}}return E}
// une nappe dont le projet peut se passer disparaît, avec les voies qui ne servaient qu'à elle
function elagueP(T,R,h,els){let E=els,b=bilan(T,R,h,E);if(b.ko)return E;for(let ch=true;ch;){ch=false;const K=E.filter(e=>e.t==='pk').sort((x,y)=>plPk(x)-plPk(y));let m=null;for(const e of K){if(b.pl-plPk(e)<b.req-3)continue;const V=E.filter(x=>x.t==='vo').slice(0,4);for(let i=(1<<V.length)-1;i>=0;i--){const L=E.filter(x=>x!==e&&!(V.includes(x)&&i>>V.indexOf(x)&1)),l=lin(L);if(l>lin(E)-1||m&&l>=m.l||!L.some(x=>x.t==='vo'||x.t==='pk'))continue;const c=bilan(T,R,h,L);if(!c.ko&&c.pl>=c.req&&!c.am.rup.length&&!c.am.sans.length)m={L,l,c}}}if(m){E=m.L;b=m.c;ch=true}}
 for(let ch=true;ch;){ch=false;for(const v of E.filter(e=>e.t==='vo')){let L=E.filter(x=>x!==v),c=bilan(T,R,h,L);
   // il manque une ou deux places : elles trouvent souvent leur place au bord de l'aire de retournement
   if(c.pl<c.req&&c.req-c.pl<3)autour:for(const z of c.Z)for(let q=0;q<4;q++)for(const n of[c.req-c.pl,c.req-c.pl+1])for(const o of[0,-3,3,-6,6]){const a=z.a+q*Math.PI/2,w=n*PL_W;if(Math.abs(o)+w/2>RET/2)continue;const y={...z,a},p=glo(y,o,RET/2+PL_L-(PL_L+ALLEE)/2),M=[...L,{t:'pk',x:p[0],y:p[1],a,w,d:PL_L+ALLEE,r:1,id:Math.max(...E.map(x=>x.id))+1}],k=bilan(T,R,h,M);if(!k.ko&&k.pl>=k.req&&!k.am.rup.length&&!k.am.sans.length){L=M;c=k;break autour}}
   // il manque une ou deux places : un immeuble un peu plus court vaut mieux qu'une longue voie de plus
   if(c.pl<c.req&&c.req-c.pl<3&&lin(E)-lin(L)>=1.5*val(h.mv,15))for(const e of c.C){if(enL(e))continue;const x=cale({...e},h,logE(e,h)-1);if(!x||logE(x,h)<logE(e,h)-1)continue;const M=L.map(y=>y===e?x:y),k=bilan(T,R,h,M);if(!k.ko&&k.pl>=k.req){L=M;c=k;break}}
   if(L.some(x=>x.t==='vo')&&!c.ko&&c.pl>=c.req&&!c.am.rup.length&&!c.am.sans.length&&nbAcces(T,c.V)>0){E=L;ch=true;break}}}return E}
// ---- bilan et conformité d'un plan, qu'il soit automatique ou modifié à la main
// une maison est desservie si une surface roulable borde ses deux places
const desservie=(e,N)=>[-1,1].every(s=>{const p=glo(e,e.sd?e.sd*(e.w/2+PMR/2)+s*.5:s*(e.w/2-1.2),e.d/2+e.f);return N.some(n=>n.t==='rt'?dRect(n,p)<.7:dLine(axeC(n),p)<largC(n)/2+.7)});
function bilan(T,R,h,els){let LOC=null;LIBRE=val(h.im,20);AI=val(h.ai,5);calage(R,h);const am=amenager(T,els,h);const C=els.filter(e=>e.t==='col'),I=els.filter(e=>e.t==='ind'),K=els.filter(e=>e.t==='pk'),V=els.filter(e=>e.t==='vo'),Z=els.filter(e=>e.t==='rt'),sum=(l,f)=>l.reduce((s,e)=>s+f(e),0),old=h.keep?area(T.old):0,emp=sum([...C,...I],empE)+old;
 const nC=sum(C,e=>logE(e,h)),nI=I.length,sdpC=sum(C,e=>sdpE(e,h)),sdpI=sum(I,e=>sdpE(e,h)),shC=sum(C,e=>shabE(e,h)),shI=sum(I,e=>shabE(e,h)),n=nC+nI;
 const vis=val(h.vis,0)>0?Math.ceil(n/+h.vis):0,reqC=besoin(nC,sdpC,'col',R,h),reqI=besoin(nI,sdpI,'ind',R,h),req=reqC+reqI+vis,ss=Math.floor(sum(C,empE)*val(h.ss,0)/val(h.ms,30)),dev=sum(I,plFr),nap=sum(K,am.nb),pl=ss+dev+nap;
 // occupation du sol mesurée sur une grille de points, sans compter deux fois les recouvrements
 const pts=T.pts=T.pts||sample(T.P,9000),B=[...C,...I],oc={bat:0,park:0,voie:0,jard:0,vert:0};for(const p of pts){const k=B.some(e=>dansE(e,p))||h.keep&&inP(p,T.old)?'bat':K.some(e=>dRect(e,p)===0)?'park':V.some(e=>dLine(e.pts,p)<=e.w/2)||Z.some(e=>dRect(e,p)===0)||am.gir.some(c=>inPoly(p,c.P))||am.chem.some(c=>dLine(c.pts,p)<=c.w/2)?'voie':I.some(e=>surDev(e,p))?'park':I.some(e=>dRect(e,p,-e.d/2-e.g,-e.d/2)===0)?'jard':'vert';oc[k]++}
 for(const k in oc)oc[k]*=T.A/(pts.length||1);const pt=oc.jard+oc.vert;
 const er={},add=(e,s)=>(er[e.id]=er[e.id]||[]).push(s),nf1=v=>String(Math.round(v*10)/10).replace('.',','),rv=val(R.rv);let mv=1/0,ml=1/0,needL=0;
 for(const e of B){const F=foot(e);if(!parts(e).every(q=>inside(T,foot(q)))){add(e,'sort du terrain');continue}const dv=dFoot(T,F,true),dl=dFoot(T,F,false),rl=recLim(R,hFac(e,h));mv=Math.min(mv,dv);ml=Math.min(ml,dl);needL=Math.max(needL,rl);if(rv!=null&&dv<rv-.06)add(e,`recul sur voie de ${nf1(dv)} m au lieu de ${nf1(rv)} m`);const xl=enLimite(R)?ecartLim(T,F,rl):null;if(xl?!xl.ok:dl<rl-.06)add(e,`recul sur limite de ${nf1(xl?xl.d:dl)} m au lieu de ${nf1(rl)} m`)}
 for(const e of [...K,...Z])if(!inside(T,foot(e)))add(e,'sort du terrain');
 for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(over(a,b)){add(a,'chevauche un autre bâtiment');add(b,'chevauche un autre bâtiment');continue}if(a.t==='ind'&&b.t==='ind')continue;const d=dB(a,b),dm=a.t===b.t?val(h.db,16):val(h.dm,8);if(d<dm-.06){const s=`à ${nf1(d)} m d'un autre bâtiment (${nf1(dm)} m demandés)`;add(a,s);add(b,s)}}
 for(const e of etroits(T,V))add(e,'façade sur rue plus étroite que la voie : accès impossible');
 for(const e of am.rup)add(e,e.t==='vo'?'voie interrompue ou traversant des places':'allée mal raccordée à la voie');
 for(const e of am.bloc)add(e,'bloque le passage des véhicules');
 for(const q of am.nds)for(const c of q.co)if(!c.ok){const g=B.filter(e=>presque(e,q.x)&&(parts(e).some(z=>touche(c.P,foot(z)))||e.t==='ind'&&placesF(e,.1).some(z=>touche(c.P,z))));for(const e of g.length?g:V.filter(v=>dLine(v.pts,q.x)<1))add(e,`gêne le rayon de giration de ${nf1(GIR)} m`)}
 // critères de conception de l'agence
 if(C.length){const E=C.map(e=>etages(e,h)),v=sum(E,x=>x.ve),q=sum(E,x=>x.vp);C.forEach((e,i)=>{if(!E[i].ok)add(e,`locaux vélos et poubelles trop petits (${E[i].ve} vélos à loger)`)});LOC={v,q,ok:E.every(x=>x.ok)}}
 for(const e of C){if(e.w>val(h.lx,35)+.05)add(e,`${nf1(e.w)} m de long (${nf1(val(h.lx,35))} m maximum)`);if(e.d>val(h.ep,16)+.05)add(e,`${nf1(e.d)} m d'épaisseur (${nf1(val(h.ep,16))} m maximum)`);if(enL(e)&&Math.max(e.w,e.b)>CARRE+.05)add(e,`forme en L hors du carré de ${CARRE} m`)}
 {const vu=new Set;for(const e of I){if(vu.has(e))continue;const l=[e];vu.add(e);for(let i=0;i<l.length;i++)for(const f of I)if(!vu.has(f)&&dPoly(foot(l[i]),foot(f))<.15){vu.add(f);l.push(f)}if(l.length<val(h.gm,2))add(e,'maison isolée : à jumeler');else if(l.length>val(h.gr,3))for(const f of l)add(f,`${l.length} maisons accolées (${val(h.gr,3)} maximum)`)}}

 for(const e of I)if(surVoieP(T,e,V))add(e,'accès direct sur la voie publique');else if(e.f>0&&!desservie(e,[...V,...K,...Z]))add(e,'aucune voie devant les places');
 // places le long du pignon : sur le terrain, et libres des autres bâtiments, maisons et stationnements
 for(const e of I)if(e.sd&&e.f>0){const q=[pmrS(e,.1),stdS(e,.1)];if(!q.every(F=>inside(T,F)))add(e,'places hors du terrain');else if(q.some(F=>B.some(b=>b!==e&&parts(b).some(z=>dPoly(foot(z),F)===0))||K.some(k=>dPoly(foot(k),F)===0)||I.some(b=>b!==e&&b.f>0&&placesH(b,.1).some(z=>dPoly(z.P,F)===0))))add(e,'places gênées par un autre élément')}
 for(const z of Z)for(const e of [...B,...K])if(over(e.t==='pk'&&e.r===1?{t:'pk',...(p=>({x:p[0],y:p[1]}))(glo(e,0,e.d/2-PL_L/2)),a:e.a,w:e.w,d:PL_L}:e,z)){add(e,'empiète sur l\'aire de retournement');add(z,'recouverte par un autre élément')}
 for(const e of B){for(const k of K)if(over(e,k)){add(e,'empiète sur le stationnement');add(k,'empiète sur un bâtiment')}for(const v of V){const S=shr(e,.1);if(v.pts.some((p,i)=>i&&parts(S).some(q=>dPolyLine(foot(q),v.pts[i-1],p)<v.w/2-.1)))add(e,'empiète sur une voie')}}
 if(h.keep)for(const e of[...B,...K])for(const P of T.old)if(dPoly(foot(e),P[0].slice(0,-1))<.01)add(e,'chevauche le bâti conservé');
 const nv=val(R.niv),H={};let Nv=0;for(const e of B){const hf=hfR(e.t,R,h,e),ht=htR(e.t,R,h,e),a=hFac(e,h)+(e.dz||0),b=hTot(e,h)+(e.dz||0),q=H[e.t]=H[e.t]||{a:0,b:0,hf,ht,p:plat(e,h)};q.a=Math.max(q.a,a);q.b=Math.max(q.b,b);Nv=Math.max(Nv,e.n+(e.c?1:0));if(hf!=null&&a>hf+.01)add(e,`${nf1(a)} m ${q.p?'à l\'acrotère':'à l\'égout'} au lieu de ${nf1(hf)} m`);if(ht!=null&&b>ht+.01)add(e,`${nf1(b)} m de hauteur totale au lieu de ${nf1(ht)} m`);if(nv!=null&&e.n+(e.c?1:0)>nv)add(e,`${e.n+(e.c?1:0)} niveaux au lieu de ${nv}`);else if(nv!=null&&R.cr&&e.n>nv-1)add(e,'le dernier niveau doit être en combles ou en attique');if(releve(e,h)&&!metalE(e,h)&&penteE(e,h)<val(R.pta,0)-.05)add(e,`toit d'ardoises à ${nf1(penteE(e,h))}° au lieu de ${nf1(R.pta)}° au moins`)}
 const pc=v=>nf1(v/T.A*100)+' %',m2=v=>Math.round(v).toLocaleString('fr-FR')+' m²',has=B.length>0,ck=[];
 const line=(k,n,rule,v,ok)=>ck.push({k,n,rule,v:has||k==='pt'?v:'-',ok:rule==null?null:ok});
 line('rv','Recul sur voie',rv==null?null:isN(R.rvm)?`de ${nf1(rv)} à ${nf1(+R.rvm)} m`:nf1(rv)+' m min.',isFinite(mv)?nf1(mv)+' m':'-',!isFinite(mv)||mv>=rv-.06&&(!isN(R.rvm)||mv<=+R.rvm+.06||null));
 // recul mesuré aussi depuis les voies internes, pignons compris : selon les PLU, elles valent ou non une voie ouverte au public
 if(rv>0&&has&&V.length){const d=Math.min(...B.flatMap(e=>[...V,...Z].map(n=>dVoirie(e,n))));ck.push({k:'ri',n:'Recul sur la voie interne',rule:nf1(rv)+' m, selon le PLU',v:nf1(d)+' m',ok:d>=rv-.06||null})}
 // distance entre ensembles de constructions accolées (de proche en proche), quand le PLU en fixe une
 if(val(R.rc,0)>0&&B.length>1){let d=1/0;const gr=new Map;B.forEach((b,i)=>{if(gr.has(b))return;const l=[b];gr.set(b,i);for(let k=0;k<l.length;k++)for(const f of B)if(!gr.has(f)&&dB(l[k],f)<.15){gr.set(f,i);l.push(f)}});for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){if(gr.get(B[i])===gr.get(B[j]))continue;const x=dB(B[i],B[j]);d=Math.min(d,x);if(x<+R.rc-.06){add(B[i],`à ${nf1(x)} m d'une autre construction (${nf1(+R.rc)} m demandés)`);add(B[j],`à ${nf1(x)} m d'une autre construction (${nf1(+R.rc)} m demandés)`)}}if(isFinite(d))line('rc','Distance entre constructions',nf1(+R.rc)+' m min.',nf1(d)+' m',d>=+R.rc-.06)}
 line('rl','Recul sur limites',!isN(R.rl)&&!isN(R.rh)&&!enLimite(R)?null:(enLimite(R)?'en limite ou ':'')+nf1(has?needL:recLim(R,0))+' m min.'+(val(R.rh,0)>0?' (H/'+nf1(+R.rh)+')':''),isFinite(ml)?nf1(ml)+' m':'-',!B.some(e=>(er[e.id]||[]).some(s=>/sur limite/.test(s))));
 line('ces','Emprise au sol',isN(R.ces)?nf1(+R.ces)+' % max.':R.nr?'non réglementée':null,m2(emp)+' ('+pc(emp)+')',isN(R.ces)?emp<=T.A*+R.ces/100+.5:true);
 // immeubles et maisons peuvent relever de hauteurs différentes selon leur toiture
 {const q=Object.keys(H).sort(),l=q.length?q.map(k=>({...H[k],k})):[{a:0,b:0,hf:hfR('col',R,h),ht:htR('col',R,h)}],nom={col:'immeubles',ind:'maisons'};for(const[k,n,x,y]of[['hf',l.every(e=>e.p)?'Hauteur à l\'acrotère':l.some(e=>e.p)?'Hauteur égout ou acrotère':'Hauteur à l\'égout','a','hf'],['h',l.every(e=>e.p)?'Hauteur totale (sommet)':'Hauteur totale (faîtage)','b','ht']]){const m=l.length>1&&l[0][y]!==l[1][y],rg=l.some(e=>e[y]==null)?null:m?l.map(e=>nf1(e[y])+' m '+nom[e.k]).join(', '):nf1(l[0][y])+' m max.';line(k,n,rg,m||l.length>1&&nf1(l[0][x])!==nf1(l[1][x])?l.map(e=>nf1(e[x])+' m').join(' / '):nf1(Math.max(...l.map(e=>e[x])))+' m',l.every(e=>e[y]==null||e[x]<=e[y]+.01))}}
 if(C.length){const p=petitI(C,h);ck.push({k:'lm',n:'Dimensions des immeubles',rule:`au plus près de ${nf1(val(h.lx,35))} x ${nf1(val(h.ep,16))} m`,v:[...new Set(C.map(e=>enL(e)?'L '+nf1(e.w)+' x '+nf1(e.b)+' m':nf1(Math.max(e.w,e.d))+' x '+nf1(Math.min(e.w,e.d))+' m'))].join(', '),ok:!p});if(p)add(p,`seulement ${nf1(Math.max(p.w,p.d))} m de long pour une cage d'escalier`)}
 {const m=couronne(R);if(C.length&&m!=null&&m>=3-1e-6){const c=C.some(e=>e.c);ck.push({k:'cr',n:'Couronnement des immeubles',rule:'à exploiter (+ '+nf1(m)+' m permis)',v:c?(C.some(e=>e.c&&plat(e,h))?'Attique':'Combles'):'Non exploité',ok:c?true:null})}}
 {const A=C.filter(e=>e.c&&plat(e,h));if(A.length){const q=A.map(e=>Math.round(fracT(e,h)*100)),a=Math.min(...q),b=Math.max(...q);ck.push({k:'at',n:'Attique / niveau inférieur',rule:'retrait de '+nf1(RETRAIT)+' m, 70 % visés',v:(a===b?a:a+' à '+b)+' %',ok:true})}}
 if(I.length&&heE('ind',h)<val(h.he,2.72)-.01)ck.push({k:'eh',n:'Étage des maisons',rule:'abaissé pour un R+1',v:String(heE('ind',h).toFixed(2)).replace('.',',')+' m',ok:true});
 if(nv!=null)line('niv','Niveaux',R.cr?(nv>2?'R+'+(nv-2):'RDC')+' + couronnement':nv+' max.',String(Nv),Nv<=nv);
 for(const[k,n]of[['pt','Pleine terre'],['ev','Espaces verts'],['cbs','Surface éco-aménagée']])if(k==='pt'||isN(R[k]))line(k,n,isN(R[k])?nf1(+R[k])+' % min.':null,m2(pt)+' ('+pc(pt)+')',pt>=T.A*+R[k]/100-.5);
 if(isN(R.ptv)&&has){const m=val(R.rv,0)||5,q=margeV(T,els,am,h.keep,m);ck.push({k:'pv',n:'Pleine terre le long des voies',rule:nf1(+R.ptv)+' % min. sur '+nf1(m)+' m',v:m2(q.v)+' ('+nf1(q.pc)+' %)',ok:q.pc>=+R.ptv-.05})}
 const hyp=(nC&&stHyp('col',R,h))||(nI&&stHyp('ind',R,h));const N1=[...V,...K,...Z],ds=desserte(T,els);if(ds.txt)ck.push({k:'ds',n:'Voie de desserte',rule:'boucle, T ou aire 18 x 18 m',v:ds.txt,ok:!ds.ko});
 if(V.length&&ds.txt)ck.push({k:'gi',n:'Rayons de giration',rule:nf1(GIR)+' m intérieur',v:am.gir.some(c=>!c.ok)||am.bloc.length?'Gênés':'Dégagés',ok:!am.gir.some(c=>!c.ok)&&!am.bloc.length});
 if(C.length&&V.length+Z.length){const d=Math.min(...C.flatMap(e=>[...V,...Z,...K.filter(seule)].map(n=>dVoirie(e,n))));ck.push({k:'ai',n:'Immeubles / voirie',rule:nf1(AI)+' m à prévoir',v:nf1(d)+' m',ok:d>=AI-.3||null})}
 if(C.length){const x=sum(C,e=>etages(e,h).hs),S=surfT(h);ck.push({k:'sl',n:'Surfaces des T2 et T3',rule:`T2 ${nf1(S[0][0])} à ${nf1(S[0][1])} m², T3 ${nf1(S[1][0])} à ${nf1(S[1][1])} m²`,v:x?x+' logement'+(x>1?'s':'')+' hors limites':'Respectées',ok:x?null:true})}
 if(C.length&&K.length)ck.push({k:'pi',n:'Chemins vers les halls',rule:'à prévoir',v:am.sans.length?am.sans.length+' hall(s) non relié(s)':'Reliés',ok:!am.sans.length||null});
 if(h.or==='eo'&&has){const x=I.filter(e=>nordJ(e.a)).length,y=sum(C,e=>nordC(e,h));ck.push({k:'or',n:'Orientation des séjours',rule:'jamais au nord',v:x+y?(x+y)+' logement'+(x+y>1?'s':'')+' au nord':'Aucun au nord',ok:x?false:y?null:true})}
 const na=nbAcces(T,V)+I.filter(e=>surVoieP(T,e,V)).length;if(na)ck.push({k:'ac',n:'Accès voie publique',rule:'un seul',v:String(na),ok:na<2&&!I.some(e=>surVoieP(T,e,V))});
 ck.push({k:'st',n:'Stationnement',rule:(nC&&nI&&regSt('col',R,h)!==regSt('ind',R,h)?regSt('col',R,h,'logt collectif')+', '+regSt('ind',R,h,'maison'):regSt(nC?'col':'ind',R,h))+(vis?', 1 visiteur pour '+val(h.vis)+' logts':'')+', soit '+req+' places'+(hyp?' (hypothèse)':''),v:pl+' places',ok:pl>=req?(hyp?null:true):false,hyp});
 if(LOC)ck.push({k:'ve',n:'Vélos des immeubles',rule:LOC.v+' places (CCH)',v:LOC.q+' places',ok:LOC.ok});
 const pmC=K.length&&C.length?Math.ceil(nap*val(h.pp,5)/100-1e-9):0,pmA=am.pmr.length;if(pmC||nI)ck.push({k:'pm',n:'Places PMR (3,30 m)',rule:[pmC?nf1(val(h.pp,5))+' % en collectif, soit '+pmC:'',nI?'1 par maison':''].filter(Boolean).join(', '),v:pmA+(pmC&&nI?` (${am.nPk} + ${pmA-am.nPk})`:'')+' places',ok:am.nPk>=pmC&&pmA-am.nPk>=nI});
 return{C,I,K,V,Z,ds,am,otes:sum(K,plPk)-nap,paves:(nap+dev-I.filter(e=>e.ga).length-am.pmr.length)*PL_W*PL_L,lin:lin(els),n,nC,nI,sdpC,sdpI,sdp:sdpC+sdpI,shC,shI,shab:shC+shI,emp,old,req,reqC,reqI,vis,pl,ss,dev,nap,oc,pt,ck,er,ty:C.reduce((a,e)=>etages(e,h).ty.map((v,i)=>a[i]+v),[0,0,0,0,0]),lots:I.length?sum(I,e=>e.w*(e.d+e.f+e.g))/I.length:0,ko:ck.some(c=>c.ok===false)||Object.keys(er).length>0,hyp}}
// pleine terre dans la marge de recul le long des voies : voie publique et voies internes, sur l'ensemble de l'opération.
// Le bâti et la chaussée sont hors du compte ; les places de stationnement et les chemins y restent, comme surfaces sans pleine terre.
function margeV(T,els,am,keep,m){const V=els.filter(e=>e.t==='vo'),Z=els.filter(e=>e.t==='rt'),K=els.filter(e=>e.t==='pk'),I=els.filter(e=>e.t==='ind'),B=[...I,...els.filter(e=>e.t==='col')];let n=0,v=0;const Q=T.P.flat(2),X=Q.map(p=>p[0]),Y=Q.map(p=>p[1]),x1=Math.max(...X),y1=Math.max(...Y),st=.3;
 for(let x=Math.min(...X)+st/2;x<x1;x+=st)for(let y=Math.min(...Y)+st/2;y<y1;y+=st){const p=[x,y],d=Math.min(dEdge(T,p,true),...V.map(e=>dLine(e.pts,p)-e.w/2),...Z.map(e=>dRect(e,p)));if(d>m||!inP(p,T.P)||V.some(e=>dLine(e.pts,p)<=e.w/2)||Z.some(e=>dRect(e,p)===0)||am.gir.some(c=>inPoly(p,c.P))||B.some(e=>dansE(e,p))||keep&&inP(p,T.old))continue;n++;
  if(!K.some(e=>dRect(e,p)===0)&&!am.chem.some(c=>dLine(c.pts,p)<=c.w/2)&&!I.some(e=>surDev(e,p)))v++}
 const k=st*st;return{s:n*k,v:v*k,pc:n?v/n*100:100}}
const dPolyLine=(F,a,b)=>{if(inPoly(a,F)||inPoly(b,F))return 0;let d=1/0;for(let i=0;i<F.length;i++)d=Math.min(d,dSS(F[i],F[(i+1)%F.length],a,b));return d};
