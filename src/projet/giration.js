// Planche de giration : demi-tour d'un véhicule de service sur la chaussée dessinée, sans toucher aux places ni aux espaces verts
// Gabarit de principe (benne à ordures, engin de secours) : longueur, largeur, porte-à-faux arrière, rayon de braquage au milieu de l'essieu arrière
const VEH={L:9.5,w:2.55,ro:3.2,R:8.2};
const caisse=(s,m=0)=>{const c=Math.cos(s[2]),z=Math.sin(s[2]),w=VEH.w/2-m;return[[-VEH.ro+m,-w],[VEH.L-VEH.ro-m,-w],[VEH.L-VEH.ro-m,w],[-VEH.ro+m,w]].map(([v,r])=>[s[0]+v*c-r*z,s[1]+v*z+r*c])};
// entrées du projet : bout d'une voie ou d'une allée de stationnement posé sur la voie publique, et direction vers l'intérieur
// une allée de stationnement ne sert d'entrée que si aucune voie n'atteint la rue
const entrees=els=>{const B=t=>els.filter(e=>e.t===t).flatMap(e=>{const l=axeC(e),n=l.length;return[[l[0],l[1],e],[l[n-1],l[n-2],e]]}).map(([p,q,e])=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return{p,u:[(q[0]-p[0])/d,(q[1]-p[1])/d],w:largC(e),b:dEdge(T,p,true)}}).filter(x=>x.b<1.6),V=B('vo');return V.length?V:B('pk').sort((a,b)=>a.b-b.b).slice(0,1)};
const memG=new Map;
// recherche du trajet le moins long, un changement de sens comptant comme 60 m ; résultat : trajet, sens de marche, nombre de changements
async function giration(els){const cle=JSON.stringify([els,T.c,T.A,HP.ch,HP.rg,HP.keep]);if(memG.has(cle))return memG.get(cle);
 const fini=r=>{if(memG.size>8)memG.delete(memG.keys().next().value);memG.set(cle,r);return r},E=entrees(els),M=dessin(els).voirie;if(!E.length||!M.length)return fini({sans:1});
 const Q=M.flat(2),xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]),x0=Math.min(...xs)-1,y0=Math.min(...ys)-1,h=.1,W=Math.ceil((Math.max(...xs)-x0+1)/h),H=Math.ceil((Math.max(...ys)-y0+1)/h),G=new Uint8Array(W*H);
 // chaussée tracée ligne par ligne
 for(const P of M)for(let k=0;k<H;k++){const y=y0+(k+.5)*h,X=[];for(const r of P)for(let i=0,q=r.length-1;i<r.length;q=i++){const a=r[i],b=r[q];if((a[1]>y)!==(b[1]>y))X.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))}X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)for(let c=Math.ceil((X[i]-x0)/h-.5);c<=Math.floor((X[i+1]-x0)/h-.5);c++)G[k*W+c]=1}
 const lib=(x,y)=>{const i=Math.floor((x-x0)/h),k=Math.floor((y-y0)/h);return i>=0&&k>=0&&i<W&&k<H&&G[k*W+i]===1};
 const a0=-VEH.ro+.05,a1=VEH.L-VEH.ro-.05,w=VEH.w/2-.05,V=[];for(let v=a0;v<a1;v+=.4)V.push(v);V.push(a1);
 const ok=(x,y,t)=>{const c=Math.cos(t),z=Math.sin(t);for(let i=V.length-1;i>=0;i--){const v=V[i],px=x+v*c,py=y+v*z;if(!lib(px-w*z,py+w*c)||!lib(px+w*z,py-w*c))return false;if((!i||i===V.length-1)&&(!lib(px,py)||!lib(px-w/2*z,py+w/2*c)||!lib(px+w/2*z,py-w/2*c)))return false}return true};
 const nT=72,cl=.3,nx=Math.ceil(W*h/cl)+1,ny=Math.ceil(H*h/cl)+1,pas=.5,da=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));if(nx*ny*nT*2>6e7)return fini({grand:1});
 let b=null;for(const e of E){const th=Math.atan2(e.u[1],e.u[0]),t=p=>(p[0]-e.p[0])*e.u[0]+(p[1]-e.p[1])*e.u[1];
  // départ : au plus près de la rue, calé sur la largeur de la voie
  let s0=null;for(const a of[VEH.ro+.4,VEH.ro+1,VEH.ro+2,VEH.ro+3])for(const q of[0,-.4,.4,-.8,.8])if(!s0){const x=e.p[0]+e.u[0]*a-e.u[1]*q,y=e.p[1]+e.u[1]*a+e.u[0]*q;if(ok(x,y,th))s0=[x,y,th]}if(!s0)continue;
  const best=new Float32Array(nx*ny*nT*2).fill(1e9),B=[],put=(c,n)=>{const i=Math.round(c*4);(B[i]=B[i]||[]).push(n)},cel=(s,g)=>{const k=((Math.round(s[2]/(2*Math.PI)*nT)%nT)+nT)%nT;return((Math.round((s[1]-y0)/cl)*nx+Math.round((s[0]-x0)/cl))*nT+k)*2+(g>0?1:0)};
  const fin=s=>E.some(f=>{const a=(s[0]-f.p[0])*f.u[0]+(s[1]-f.p[1])*f.u[1];return a<VEH.L-VEH.ro+1&&a>0&&Math.abs(-(s[0]-f.p[0])*f.u[1]+(s[1]-f.p[1])*f.u[0])<f.w&&da(s[2],Math.atan2(-f.u[1],-f.u[0]))<.2});
  put(0,{s:s0,g:1,c:0,r:0,d:0,k:0,p:null});let n=0,res=null;
  for(let i=0;i<B.length&&!res;i++){const L=B[i];if(!L)continue;while(L.length){const q=L.pop(),z=cel(q.s,q.g);if(best[z]<q.c-1e-3)continue;if(fin(q.s)){res=q;break}if(++n%40000===0)await new Promise(r=>setTimeout(r));
    for(const g of[1,-1])for(const k of[-1,-.5,0,.5,1]){const cu=k/VEH.R,a=q.s[2]+g*pas*cu/2,s=[q.s[0]+g*pas*Math.cos(a),q.s[1]+g*pas*Math.sin(a),q.s[2]+g*pas*cu];const rv=g!==q.g?1:0,c=q.c+pas*(g<0?1.3:1)+rv*60+Math.abs(k-q.k)*.25,y=cel(s,g);if(best[y]<=c+1e-3||!ok(s[0],s[1],s[2]))continue;best[y]=c;put(c,{s,g,c,r:q.r+rv,d:q.d+pas,k,p:q})}}B[i]=null}
  if(res&&(!b||res.c<b.c)){const t=[];for(let q=res;q;q=q.p)t.push({s:q.s,g:q.g});t.reverse();t[0].g=t[1]?.g??1;b={ok:1,c:res.c,r:res.r,d:res.d,t}}}
 return fini(b||{ok:0})}
const rExt=()=>Math.hypot(VEH.R+VEH.w/2,VEH.L-VEH.ro),rInt=()=>VEH.R-VEH.w/2;
// bande balayée : enveloppes successives du véhicule, réunies par sens de marche
function balayage(t){const o={av:[],ar:[]};for(let i=0;i<t.length-1;i+=2){const j=Math.min(t.length-1,i+2);let m=i;for(let k=i+1;k<=j;k++)if(t[k].g!==t[i+1].g){m=k-1;break}const e=m>i?m:j,F=enveloppe([...caisse(t[i].s),...caisse(t[e].s)]);o[t[i+1].g>0?'av':'ar'].push(poly(F));if(m>i)i=m-2}return{av:o.av.length?unir(o.av):[],ar:o.ar.length?unir(o.ar):[]}}
const CGIR={av:[226,112,44],ar:[36,92,170]};
function pageGiration(d,m,g){const els=P.m[m].els,f={x:8,y:8,w:304,h:262},sc=echelle(f),F=planPdf(d,f,sc,els,{lab:0,reg:0}),x=320,W=92,op=o=>d.setGState(new d.GState({opacity:o,'stroke-opacity':o}));
 fenetre(d,f,()=>{op(.45);d.setFillColor(255,255,255);d.rect(f.x,f.y,f.w,f.h,'F');op(1);
  for(const p of dessin(els).voirie){d.setDrawColor(...NOIR);d.setLineWidth(.2);path(d,F,[p.map(r=>r.map(T.G))],'S')}
  if(g.ok){const B=balayage(g.t);for(const k of['av','ar'])if(B[k].length){d.setFillColor(...CGIR[k]);d.setDrawColor(...CGIR[k]);d.setLineWidth(.15);op(.35);path(d,F,B[k].map(p=>p.map(r=>r.map(T.G))),'F');op(1);path(d,F,B[k].map(p=>p.map(r=>r.map(T.G))),'S')}
   // axe suivi, par tronçon de même sens, avec flèches
   const Z=[];g.t.forEach((q,i)=>{if(!i)return;const l=Z[Z.length-1];if(!l||l.g!==q.g)Z.push({g:q.g,l:[g.t[i-1].s,q.s]});else l.l.push(q.s)});
   Z.forEach(z=>{d.setDrawColor(...CGIR[z.g>0?'av':'ar']);d.setFillColor(...CGIR[z.g>0?'av':'ar']);d.setLineWidth(.45);pline(d,F,z.l.map(T.G));const n=Math.max(1,Math.round(z.l.length/24));for(let i=0;i<n;i++){const s=z.l[Math.floor((i+.6)/n*(z.l.length-1))],u=[Math.cos(s[2])*z.g,Math.sin(s[2])*z.g];path(d,F,[[fleche(s,u,1).map(T.G)]],'F')}});
   // véhicule aux points remarquables : entrée, changements de sens, sortie
   const A=[[g.t[0].s,'Entrée'],...Z.slice(1).map((z,i)=>[z.l[0],String(i+1)]),[g.t[g.t.length-1].s,'Sortie']];A.forEach(([s,n],i)=>{if(i===A.length-1&&g.t.length)return;const c=Math.cos(s[2]),z=Math.sin(s[2]),pt=(v,r)=>T.G([s[0]+v*c-r*z,s[1]+v*z+r*c]),w=VEH.w/2,a=VEH.L-VEH.ro;d.setDrawColor(...NOIR);d.setLineWidth(.3);d.setFillColor(255,255,255);op(.6);path(d,F,[[caisse(s).map(T.G)]],'F');op(1);path(d,F,[[caisse(s).map(T.G)]],'S');pline(d,F,[pt(a-2,-w),pt(a-2,w)]);d.setLineWidth(.5);for(const v of[0,4.5])for(const r of[-w+.2,w-.2])pline(d,F,[pt(v-.5,r),pt(v+.5,r)]);
    if(i){const[x1,y1]=F.to(pt(1.6,0));d.setFillColor(...NOIR);d.circle(x1,y1,2.1,'F');tx(d,n,x1,y1+1.1,{z:8.5,b:1,a:'center',c:[255,255,255]})}})}});
 const nch=n=>n?`${n} changement${n>1?'s':''} de sens`:'sans marche arrière';
 let y=tab(d,x,9,W,'GIRATION DES VEHICULES DE SERVICE',[['Véhicule simulé','Benne à ordures, secours'],['Longueur x largeur',nf(VEH.L,2)+' x '+nf(VEH.w,2)+' m'],['Rayon extérieur',nf(rExt(),1)+' m'],['Rayon intérieur',nf(rInt(),1)+' m'],['Demi-tour sur le projet',g.ok?{s:'Possible, '+nch(g.r),b:1}:g.sans?'Pas de voie interne':{s:g.grand?'Non calculé':'Impossible',b:1,w:1}],...(g.ok?[['Trajet, entrée à sortie',nf(g.d)+' m'],['Places et espaces verts','Aucun empiètement']]:[])]);
 if(g.ok){y+=7;for(const[k,s]of[['av','Marche avant'],...(g.r?[['ar','Marche arrière']]:[])]){op(.35);d.setFillColor(...CGIR[k]);d.rect(x+1,y-3.4,9,4.4,'F');op(1);d.setDrawColor(...CGIR[k]);d.setLineWidth(.45);d.line(x+1,y-1.2,x+10,y-1.2);tx(d,s,x+13,y,{z:8,c:NOIR});y+=6.5}if(g.r){d.setFillColor(...NOIR);d.circle(x+5.5,y-1.1,2.1,'F');tx(d,'1',x+5.5,y,{z:8.5,b:1,a:'center',c:[255,255,255]});tx(d,'Changement de sens',x+13,y,{z:8,c:NOIR});y+=6.5}}
 y=tx(d,(g.ok?'Le véhicule entre, fait demi-tour et ressort en marche avant, sans quitter la chaussée. ':g.sans?'Les véhicules de service restent sur la voie publique. ':g.grand?'Terrain trop étendu pour la simulation. ':'Aucun demi-tour trouvé pour ce véhicule : il devrait rester sur la voie publique ou ressortir en marche arrière. À reprendre ou à valider avec les services concernés. ')+'Simulation de principe : gabarits et rayons à faire valider par les services de secours et de collecte des déchets.',x,y+4,{z:6.5,c:g.ok||g.sans?GR:RED,w:W});
 nord(d,F,x+W-16,257);echelleG(d,F,x+6,264);return'1/'+nf(sc)}
