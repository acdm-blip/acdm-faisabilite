// Plan de principe des immeubles : répartition des logements par niveau, hall, locaux vélos et poubelles
// Le calcul est dans moteur.js (etages) ; ici, le dessin en mètres, repris à l'écran, dans le PDF et le DXF.
const COT={T2:'#ffdf80',T3:'#a5d79b',T4:'#93bfea',hall:'#f7c4b8',pal:'#f2f2f2',circ:'#f2f2f2',esc:'#dcdcdc',velo:'#cdbfe8',bac:'#d8bd97',tec:'#e9e4da',cel:'#e9e4da'};
const NOK={hall:'Hall',velo:'Local 2 roues',bac:'Poubelles',tec:'Entretien',cel:'Annexe'},NIVN={rdc:'Rez-de-chaussée',comb:'Combles'};
const nomNiv=q=>q.k==='etage'?(q.nb>1?'Étages courants, R+1 à R+'+q.nb:'Étage R+1'):NIVN[q.k];
const cotH=e=>porte(e,cur0,HP).s;let cur0=[];
// dessin d'un niveau : le hall est en bas ; la vue est tournée, jamais inversée
function dessinEtage(e,q,els,u){cur0=els;const s=enL(e)?1:cotH(e),X=(a,b)=>s>0?[-a,-b]:[a,-b],O=[],E=etages(e,HP),f=(p,c,x={})=>O.push({k:'f',p,f:c,...x}),l=(p,w=.13,c='#111111',x={})=>O.push({k:'l',p,c,w,...x}),t=(p,z,v,x={})=>O.push({k:'t',x:p[0],y:p[1],s:String(v),z,a:'middle',c:'#111111',...x});
 const L=enL(e),sg=e.s||1,h=e.w/2,v=e.d/2,F=(L?[[-sg*h,v],[sg*h,v],[sg*h,v-e.b],[sg*(h-e.d),v-e.b],[sg*(h-e.d),-v],[-sg*h,-v]]:[[-h,-v],[h,-v],[h,v],[-h,v]]),R=r=>[X(r[0],r[1]),X(r[2],r[1]),X(r[2],r[3]),X(r[0],r[3])],dans=p=>inPoly(p,F);
 f(F.map(p=>X(...p)),'#3a3a3a');const circ=q.C.filter(c=>c.k==='circ'),autre=(c,p)=>q.C.find(x=>x!==c&&p[0]>x.r[0]&&p[0]<x.r[2]&&p[1]>x.r[1]&&p[1]<x.r[3]),kc=val(HP.kc,60)/100;
 for(const c of q.C){f(R(c.r),COT[c.k]);for(const x of c.ext||[]){const r=c.r,y=[...x];for(const i of[0,1]){if(Math.abs(x[i]-r[i+2])<.01)y[i]-=.3;if(Math.abs(x[i+2]-r[i])<.01)y[i+2]+=.3}f(R(y),COT[c.k])}}
 const cot=[];for(const c of q.C){const[a,b,z,y]=c.r,W=z-a,H=y-b,m=[(a+z)/2,(b+y)/2],T4=c.k[0]==='T';if(c.k==='circ')continue;
  // côtés : fenêtres en façade, portes sur la circulation
  for(const[p,g,d]of[[[a,b],[1,0],[0,-1]],[[a,y],[1,0],[0,1]],[[a,b],[0,1],[-1,0]],[[z,b],[0,1],[1,0]]]){const lg=g[0]?W:H,at=(k,o)=>[p[0]+g[0]*k+d[0]*o,p[1]+g[1]*k+d[1]*o],bande=(k0,k1,c)=>f([at(k0,0),at(k1,0),at(k1,MUR),at(k0,MUR)].map(q=>X(...q)),c),mi=at(lg/2,.5),fa=!dans(mi),lon=L&&c.fin;
   if(fa){const pr=H>=0&&(g[0]?Math.abs(p[1])>v-MUR-.05:Math.abs(p[0])>h-MUR-.05)||fa;if(T4&&pr){const n=Math.max(1,Math.round(lg/3.1)),wf=Math.min(1.6,lg*.5);for(let i=0;i<n;i++){const k=lg*(i+.5)/n;bande(k-wf/2,k+wf/2,'#ffffff');l([at(k-wf/2,MUR/2),at(k+wf/2,MUR/2)].map(q=>X(...q)),.08)}}
    else if((c.k==='hall'||c.k==='velo'||c.k==='bac')&&g[0]){const wf=c.k==='hall'?Math.min(1.8,lg-.3):Math.min(1.4,lg-.3);bande(lg/2-wf/2,lg/2+wf/2,'#ffffff')}}
   else if(c.po){if(g[c.po.i]&&d[1-c.po.i]===-c.po.t){const k=c.po.x-p[c.po.i];bande(k-.475,k+.475,'#ffffff')}}
   else{const x=circ.find(x=>{const o=at(lg/2,.5);return o[0]>x.r[0]-.01&&o[0]<x.r[2]+.01&&o[1]>x.r[1]-.01&&o[1]<x.r[3]+.01});if(x){const pas=c.k==='hall'||c.k==='pal'?Math.min(1.8,lg-.3):.95,k=T4?Math.min(lg/2,1.2):lg/2;bande(k-pas/2,k+pas/2,c.k==='esc'?COT.esc:'#ffffff')}}}
  if(c.k==='esc'){const ax=Math.min(1.7,W-.4),n=10,y0=b+2.3,y1=y-1.3;f(R([a+.15,b+.15,a+.15+ax,b+2.05]),'#ffffff',{c:'#111111',w:.13});l([X(a+.15,b+.15),X(a+.15+ax,b+2.05)],.08);l([X(a+.15+ax,b+.15),X(a+.15,b+2.05)],.08);if(y1-y0>1){for(let i=0;i<=n;i++){const k=y0+(y1-y0)*i/n;l([X(a,k),X(z,k)],.07)}l([X(m[0],y0),X(m[0],y1)],.18)}continue}
  if(q.k==='comb'){const r=E.p*(1-kc)/2;if(y>v-MUR-.05)m[1]-=r;else if(b<-v+MUR+.05&&W>=1&&Math.abs(H-E.p)<.03)m[1]+=r}const M=X(...m),nom=T4?c.k:NOK[c.k];if(!nom)continue;const zw=Math.min(1,W/u/(T4?3.6:nom.length*.62)),L2=T4?nf(c.sh)+' m²':nf(c.m)+' m²',deux=H/u>4.2;
  if(T4){t([M[0],M[1]+u*(deux?.75:.5)],1.25*Math.min(1,zw),nom,{b:1});t([M[0],M[1]-u*.75],Math.min(.95,zw),L2)}
  else if(zw<.85&&H>W){const T=[nom,L2+(c.k==='velo'?', '+E.vp+' pl.':'')],z=Math.min(.85,W/u/2.7,H/u/(Math.max(...T.map(x=>x.length))*.6));T.forEach((x,i)=>t([M[0]+Math.min(u*1.1,W*.42)*(i-.5),M[1]],z,x,{r:90}))}
  else{t([M[0],M[1]+u*.55],Math.min(.85,zw),nom);t([M[0],M[1]-u*.55],Math.min(.85,zw*1.3),L2);if(c.k==='velo')t([M[0],M[1]-u*1.65],Math.min(.8,W/u/5),E.vp+' places')}
  // cotes : largeurs entre murs séparatifs, hors du bâtiment ; dans la pièce pour l'aile d'un L
  const haut=Math.abs(y-(v-MUR))<.03,bas=Math.abs(b-(-v+MUR))<.03;const aileC=L&&!haut&&m[0]*sg>h-e.d;if(aileC){if(T4&&H/u>5.2)t([M[0],M[1]-u*1.8],.8,nf(H,2)+' m')}else if(haut||bas)cot.push({a,z,s:haut?1:-1,c})}
 for(const k of cot){const o=k.s*(v+u*1.1),p=X(k.a,o),r=X(k.z,o),w=k.z-k.a;l([p,r],.08);for(const x of[k.a,k.z]){const c=X(x,o);l([[c[0]-u*.22,c[1]-u*.22],[c[0]+u*.22,c[1]+u*.22]],.13);l([X(x,k.s*(v+u*.35)),X(x,k.s*(v+u*1.4))],.05,'#777777')}t([(p[0]+r[0])/2,p[1]+(p[1]>0?1:-1)*u*.62],Math.min(.85,w/u/2.4),nf(w,2),{b:k.c.k[0]==='T'?1:0})}
 // combles : limite de la partie habitable sous toiture
 if(q.k==='comb'){const r=E.p*(1-kc)+MUR;for(const y of L?[v-r]:[v-r,-v+r])l([X(-h+MUR,y),X(h-MUR,y)],.13,'#555555',{d:[1.2,.8]})}
 // entrée
 if(q.k==='rdc'){const p=X(E.u,v+u*3.3);f([[p[0],p[1]+u*1.0],[p[0]-u*.55,p[1]],[p[0]+u*.55,p[1]]],PAY.lim);t([p[0],p[1]-u*.6],.85,'Entrée',{b:1})}
 const P=F.map(p=>X(...p)),bx=[Math.min(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[0])),Math.max(...P.map(p=>p[1]))];
 const N=q.C.filter(c=>c.sh);t([bx[0],bx[3]+u*3.4],1.05,nomNiv(q)+' : '+N.length+' logement'+(N.length>1?'s':'')+(q.nb>1?' par niveau':''),{a:'start',b:1});
 return{O,cadre:[bx[0]-u*.8,bx[1]-u*4.6,bx[2]+u*.8,bx[3]+u*4.4]}}
const immDe=els=>els.filter(e=>e.t==='col');
// ---- écran
let etB=0;
function svgEtages(o,W,H){const L=immDe(o.els);if(!L.length)return'';etB=Math.min(etB,L.length-1);const e=L[etB],N=etages(e,HP).niv;let u=.9;const mes=()=>{const D=N.map(q=>dessinEtage(e,q,o.els,u));let x=0;const g=D.map(d=>{const r=x-d.cadre[0];x+=d.cadre[2]-d.cadre[0]+u*2;return r});return{D,g,w:x-u*2,y0:Math.min(...D.map(d=>d.cadre[1])),y1:Math.max(...D.map(d=>d.cadre[3]))}};let m=mes();for(let i=0;i<3;i++){u=Math.max(m.w/W,(m.y1-m.y0)/H)*12;m=mes()}
 return`<svg viewBox="0 ${-m.y1} ${m.w} ${m.y1-m.y0}" role="img" aria-label="Plans d'étage de principe">${m.D.map((d,i)=>`<g transform="translate(${m.g[i]} 0)">${svgO(d.O,u,u/2.6)}</g>`).join('')}</svg>`}
const legende=()=>[...['T2','T3','T4'].map((t,i)=>[COT[t],t+', '+nf(larg(HP)[i],2)+' m']),[COT.hall,'Hall'],[COT.velo,'Local 2 roues'],[COT.bac,'Poubelles'],[COT.tec,'Entretien, annexe'],[COT.circ,'Circulations']];
const resumeE=(e)=>{const E=etages(e,HP);return[2,3,4].map(k=>E.ty[k-1]?E.ty[k-1]+' T'+k:'').filter(Boolean).join(', ')};
function etagesUI(c){const o=cur(),L=immDe(o.els);if(!L.length){c.innerHTML='<div><b>Plans d\'étage</b><span class="mut">Ce modèle ne comporte pas d\'immeuble.</span><button class="sm" data-c="x" aria-label="Fermer">✕</button></div>';return}const i=L.findIndex(e=>e.id===sel);if(i>=0)etB=i;etB=Math.min(etB,L.length-1);const e=L[etB],E=etages(e,HP);
 c.innerHTML=`<div><b>Plans d'étage de principe</b>${L.length>1?L.map((x,i)=>`<button class="sm${i===etB?' on':''}" data-et="${i}">Bât. ${lettre(i)}</button>`).join(''):''}<span class="mut">${E.n} logements : ${resumeE(e)}. ${E.ve} vélos exigés, ${E.vp} places.</span><span class="lgd">${legende().map(([k,s])=>`<i style="background:${k}"></i>${s}`).join(' ')}</span><button class="sm" data-c="x" aria-label="Fermer">✕</button></div>${svgEtages(o,c.clientWidth||900,Math.max(150,(c.clientHeight||350)-60))}`}
// ---- PDF
function pageEtages(d,m){const els=P.m[m].els,L=immDe(els),G=[];// immeubles identiques réunis
 for(const e of L){cur0=els;const k=JSON.stringify([e.w,e.d,e.b||0,e.s||0,e.n,!!e.c,enL(e)?1:cotH(e)]),g=G.find(x=>x.k===k);g?g.l.push(e):G.push({k,l:[e]})}
 const f={x:10,y:10,w:398,h:206},plan=sc=>{const u=2.35*sc/1000,mm=1000/sc;let y=0;const R=[];let lg=0;for(const g of G){const D=etages(g.l[0],HP).niv.map(q=>dessinEtage(g.l[0],q,els,u)),hr=Math.max(...D.map(q=>q.cadre[3]))-Math.min(...D.map(q=>q.cadre[1])),w=D.reduce((s,q)=>s+(q.cadre[2]-q.cadre[0])*mm+6,-6);R.push({g,D,y,h:hr*mm+6,w});y+=hr*mm+8;lg=Math.max(lg,w)}return{R,h:y-2,w:lg,u,mm,sc}};
 let q=null;for(const sc of[100,125,150,200,250,300,350,400,500,750]){q=plan(sc);if(q.w<=f.w&&q.h<=f.h)break}
 const y0=f.y+Math.min(8,(f.h-q.h)/3);for(const r of q.R){const n=r.g.l.map(e=>'Bât. '+lettre(L.indexOf(e))).join(', '),e=r.g.l[0];tx(d,n+' - '+dimE(e)+' - '+nivC(e)+' - '+etages(e,HP).n+' logements'+(r.g.l.length>1?' chacun':''),f.x,y0+r.y+4,{z:10,b:1,c:NOIR});let x=f.x;const top=Math.max(...r.D.map(D=>D.cadre[3]));for(const D of r.D){const c=D.cadre;pdfO(d,D.O,a=>x+(a-c[0])*q.mm,b=>y0+r.y+6+(top-b)*q.mm,q.u*q.mm/.3528);x+=(c[2]-c[0])*q.mm+6}}
 // tableau et légende
 const S=L.map(e=>etages(e,HP)),som=k=>S.reduce((s,x)=>s+k(x),0),T3=[1,2,3].map(i=>som(x=>x.ty[i])),n=som(x=>x.n),pa=pars(HP),pt=pa.reduce((a,b)=>a+b,0),yt=220;
 tab(d,10,yt,262,'REPARTITION DES LOGEMENTS ET LOCAUX COMMUNS',[['Immeuble','T2','T3','T4','Total','Surf. habitable','Hall (largeur)','Vélos exigés','Places vélos','Local 2 roues','Local poubelles'].map(s=>({s,b:1})),...L.map((e,i)=>['Bât. '+lettre(i),S[i].ty[1],S[i].ty[2],S[i].ty[3],{s:S[i].n,b:1},nf(S[i].shab)+' m²',nf(S[i].hall,2)+' m',S[i].ve,{s:S[i].vp,w:!S[i].ok},nf(S[i].vm)+' m²',nf(S[i].bac)+' m²']),['Total',...T3,n,nf(som(x=>x.shab))+' m²','',som(x=>x.ve),som(x=>x.vp),nf(som(x=>x.vm))+' m²',nf(som(x=>x.bac))+' m²'].map(s=>({s,b:1})),['Part (visée)',...T3.map((v,i)=>nf(v/Math.max(1,n)*100)+' % ('+nf(pa[i]/pt*100)+' %)'),'','','','','','','']],6.4,.1);
 let x=280,y=yt+3;legende().forEach(([k,s],i)=>{const a=x+(i%2)*62,b=y+Math.floor(i/2)*5.4;d.setFillColor(...rgb(k));d.setDrawColor(...NOIR);d.setLineWidth(.1);d.rect(a,b-2.8,6,3.6,'FD');tx(d,s,a+8,b,{z:7.5,c:NOIR})});y+=22.5;
 tx(d,`Cotes : largeurs entre murs séparatifs. Surface habitable de chaque logement : surface réelle entre murs, moins 5 %. Le couloir s'arrête avant les pignons, avec 1,30 m pour les entrées des logements d'angle.${L.some(e=>e.c)?' Combles : trait tireté, limite de la partie habitable ('+nf(+HP.kc)+' % de la surface) ; les travées sont réunies pour garder des logements assez grands.':''} Vélos : 1 place par logement jusqu'à 2 pièces principales, 2 places à partir de 3, 1,5 m² par place hors dégagement (code de la construction et de l'habitation, art. L113-18 à L113-20, arrêté du 30 juin 2022) ; dégagement compté à ${nf(DEG*100)} % en plus. Plan de principe : gaines, structure et sécurité incendie à étudier.`,x,y,{z:6.5,w:126,c:GR});return'1/'+nf(q.sc)}
// ---- DXF : niveaux posés à l'est du terrain, à l'échelle 1
function dxfEtages(E,o,tr){const L=immDe(o.els);if(!L.length)return;const b=bbox(T.P),p0=tr(T.G([b[2]+40,b[3]])),cal={T2:'ETAGES_T2',T3:'ETAGES_T3',T4:'ETAGES_T4',hall:'ETAGES_HALL',velo:'ETAGES_LOCAL_2_ROUES',bac:'ETAGES_POUBELLES'},K=Object.fromEntries(Object.entries(COT).reverse().map(([k,c])=>[c,cal[k]||'ETAGES_CIRCULATIONS'])),u=.6;let y=0;
 L.forEach((e,i)=>{const D=etages(e,HP).niv.map(q=>dessinEtage(e,q,o.els,u)),top=Math.max(...D.map(d=>d.cadre[3]));let x=0;E.push({t:'tx',l:'ETAGES_TEXTES',p:[p0[0],p0[1]+y+1.5],s:nomE(o.els,e)+' - '+etages(e,HP).n+' logements',h:1});
  for(const d of D){const g=p=>[p0[0]+x+p[0]-d.cadre[0],p0[1]+y+p[1]-top];for(const q of d.O)if(q.k==='t')E.push({t:'tx',l:'ETAGES_TEXTES',p:g([q.x-(q.a==='middle'?q.s.length*.27*q.z*u:0),q.y-q.z*u*.25]),s:q.s,h:q.z*u*.75});else E.push({t:'pl',l:q.k==='f'?(q.f==='#3a3a3a'?'ETAGES_MURS':q.f==='#ffffff'?'ETAGES_BAIES':K[q.f]||'ETAGES_TRAITS'):'ETAGES_TRAITS',c:q.k==='f'?1:0,p:q.p.map(g)});x+=d.cadre[2]-d.cadre[0]+3}
  y-=top-Math.min(...D.map(d=>d.cadre[1]))+5})}
const CAL_ETAGES=[['ETAGES_MURS',7],['ETAGES_BAIES',9],['ETAGES_TRAITS',8],['ETAGES_T2',2],['ETAGES_T3',3],['ETAGES_T4',5],['ETAGES_HALL',1],['ETAGES_LOCAL_2_ROUES',6],['ETAGES_POUBELLES',30],['ETAGES_CIRCULATIONS',8],['ETAGES_TEXTES',7]];
