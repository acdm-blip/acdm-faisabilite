// Plans types des maisons et détail intérieur des coupes
// Repère d'un plan : x depuis le mur du côté du garage, y depuis la façade d'entrée vers le jardin, en mètres, cotes hors tout.
// Les pièces sont décrites par leurs vides ; tout le reste est mur ou cloison. Mêmes données pour la planche et pour la coupe.
// po : portes [x, y, sens du mur, largeur, côté où la porte ouvre] ; fe : baies de façade [façade, x0, x1, type]
const PTM={
 g:{nom:'T4 avec garage',w:6.75,d:9.24,sh:83.74,xc:1.7,
  esc:{t:'x',r:[.32,4.47,3.5,5.35],d:[1.17,3.5],h0:1.17},
  niv:[
   {v:[['Garage',[.22,-.87,2.95,4.3]],['',[.32,4.45,3.05,5.35]],['Séjour cuisine',[.32,5.42,6.4,8.86]],['',[.32,5.35,1.17,5.42]],['',[3.05,5.3,3.11,5.42]],['',[3.11,3.86,6.4,5.42]],['Entrée',[3.11,.36,4.42,3.86]],['',[4.5,3.22,5.78,3.86]],['Gaine',[5.84,3.22,6.4,3.8]],['',[4.49,2.26,5.12,3.13]],['Salle d\'eau',[4.49,.36,6.4,2.2]],['',[5.19,2.2,6.4,3.13]]],
    po:[[3.03,1.74,'N',.83,'E'],[4.455,.95,'N',.83,'O'],[3.08,4.5,'N',.73,'E']],
    fe:[['av',3.17,4.12,'porte','Entrée'],['av',5.22,5.82,'haut','Salle d\'eau'],['ar',1.2,3.6,'pf','Séjour'],['ar',4.2,5.08,'pf','Cuisine']],
    tx:[['Garage',1.65,2.3,14.03],['Entrée',3.77,2.9,4.15],['Séjour cuisine',2.9,5.84,28.13],['Salle d\'eau',5.5,1.74,4.69]],
    ch:[[.22,2.95,.1,'2,73',1.6],[3.11,4.42,2.1,'1,30',3.9],[.32,6.4,6.27,'6,11',2.3],[4.49,6.4,1.12,'1,92',5.98]],
    cv:[[-.87,4.3,.75,'5,17',3.2],[.36,4.48,4.3,'4,12',3.55],[4.46,8.86,4.22,'4,40',5.1],[.36,3.14,5.5,'2,78',2.67]],
    mk:[['r',.34,6.75,.82,7.95],['r',1.55,6.75,2.4,7.9],['r',3.15,6.4,3.95,8.55],['r',3.15,6.4,3.4,8.55],['r',4.85,6.6,5.65,8.2],['r',4.45,6.75,4.8,7.2],['r',4.45,7.5,4.8,7.95],['r',5.7,6.75,6.05,7.2],['r',5.7,7.5,6.05,7.95],['r',5.8,3.86,6.4,5.1],['r',5.88,3.95,6.3,4.4],['r',4.52,3.24,5.12,3.84],['r',5.16,3.24,5.76,3.84],['c',4.8,2.7,.27],['r',4.55,.4,5.1,.82],['c',4.83,.6,.14],['r',5.72,.55,6.08,.95],['r',6.08,.5,6.38,1],['r',5.22,2.24,6.38,3.1]],
    ma:[[4.48,3.18,4.5,3.86],[5.78,3.18,5.84,3.86],[5.84,3.8,6.4,3.86]],
    l:[[[1.17,5.35],[1.17,6.03]],[[.32,6.03],[1.17,6.03]],[[.32,5.8],[1.17,5.8]],[[.32,5.57],[1.17,5.57]],[[1.17,5.35],[.32,5.3]],[[1.17,5.35],[.32,4.85]],[[1.17,5.35],[.75,4.47]],[[1.17,5.35],[1.17,4.47]],[[1.42,5.35],[1.42,4.47]],[[1.67,5.35],[1.67,4.47]],[[1.92,5.35],[1.92,4.47]],[[2.05,5.35],[2.25,4.47]],[[2.12,5.35],[2.32,4.47]],[[.34,8.78],[.34,8.78]]]},
   {v:[['Chambre 2',[.32,5.48,3.45,8.86]],['Dressing',[3.52,6.62,6.4,8.86]],['Escalier',[.32,4.47,3.5,5.42]],['Dégagement',[3.5,3.32,4.62,6.55]],['Chambre 1',[.32,.36,3.13,4.4]],['',[3.13,3.32,3.45,4.4]],['Chambre 3',[3.2,.36,6.4,3.25]],['WC',[4.69,3.32,6.02,4.23]],['Gaine',[6.07,3.32,6.4,4.23]],['Salle de bains',[4.69,4.3,6.4,6.55]]],
    po:[[3.48,5.6,'N',.83,'O'],[3.48,4.35,'S',.83,'O'],[4.5,3.285,'O',.83,'S'],[3.62,6.585,'E',.83,'N'],[4.655,6.48,'S',.83,'O'],[4.655,4.18,'S',.73,'O']],
    fe:[['av',1.2,2.1,'fe','Chambre 1'],['av',4.58,5.48,'fe','Chambre 3'],['ar',1.52,2.42,'fe','Chambre 2'],['ar',4.88,5.78,'fe','Dressing']],
    tx:[['Chambre 1',1.3,3.3,11.64],['Chambre 2',1.75,6.5,10.5],['Chambre 3',5.5,2.85,9.35],['Dressing',4.9,7.73,6.51],['Salle de bains',5.45,5.8,3.9],['WC',5,3.95,1.2],['Dgt',4.03,4.98,3.67]],
    ch:[[.32,3.13,.85,'2,80',1.3],[.32,3.45,8.5,'3,12',1.5],[3.2,6.4,.66,'3,24',4.9],[3.52,6.4,8.18,'2,92',4.3],[4.69,6.4,5.16,'1,72',4.95],[4.69,6.02,3.44,'1,32',5.38],[3.52,4.62,4.3,'1,10',4.03]],
    cv:[[.36,4.4,2.78,'4,05',1.9],[5.48,8.86,2.75,'3,38',7.6],[.36,3.25,4.2,'2,90',1.5],[6.62,8.86,6.15,'2,23',7.5],[4.3,6.55,6.28,'2,27',6.28],[3.32,4.23,5.62,'0,91',3.93],[3.32,6.55,4.5,'3,23',3.72]],
    mk:[['r',.34,6.95,2.24,8.35],['r',.34,6.95,.8,7.6],['r',.34,7.7,.8,8.35],['r',.34,1.4,2.24,2.8],['r',.34,1.4,.8,2.05],['r',.34,2.15,.8,2.8],['r',4.5,.95,6.38,2.35],['r',5.92,.95,6.38,1.6],['r',5.92,1.7,6.38,2.35],['r',.32,5.5,1.55,6.1],['r',.32,3.78,1.55,4.38],['r',3.22,.38,3.82,1.6],['r',4.72,4.34,6.38,5],['c',6.05,4.67,.05],['r',5.92,5.1,6.38,5.6],['r',5.35,3.58,5.78,3.98],['r',5.78,3.52,6,4.04]],
    l:[[[1.17,5.42],[1.17,4.47]],[[1.17,5.42],[.75,4.47]],[[1.17,5.42],[.32,4.85]],[[1.17,5.42],[.32,5.3]],...[1.42,1.67,1.92,2.17,2.42,2.67,2.92,3.17,3.42].map(x=>[[x,4.47],[x,5.42]]),[[.9,4.95],[3.4,4.95]],[[3.25,4.85],[3.4,4.95],[3.25,5.05]]]}]},
 n:{nom:'T4 sans garage',w:5.65,d:10.15,sh:84.63,xc:3.6,
  esc:{t:'y',r:[4.33,.35,5.32,4],d:[1.1,4],h0:.58},
  niv:[
   {v:[['Séjour cuisine',[.33,3.53,5.32,9.8]],['Salle d\'eau',[.33,.35,2.3,3.45]],['',[2.3,.35,2.64,1]],['',[2.37,2.05,3.02,3.45]],['Entrée',[3.08,.35,4.27,3.53]],['',[2.37,1.08,3.08,1.98]],['',[2.7,.35,3.08,1.08]],['Escalier',[4.33,.35,5.32,3.53]],['',[4.27,.35,4.33,1.25]]],
    po:[[2.335,1.1,'N',.83,'E'],[3.05,2.1,'N',1.3,'']],
    fe:[['av',3.15,4.1,'porte','Entrée'],['av',.82,1.42,'haut','Salle d\'eau'],['pg',6.65,9.15,'pf','Séjour, en pignon'],['ar',3.2,4.12,'fe','Séjour']],
    tx:[['Entrée',3.62,2.75,4.54],['Salle d\'eau',1.02,1.75,6.34],['Séjour cuisine',2.9,6.35,30.96],['Pl.',2.67,2.72,.97]],
    ch:[[.33,2.3,2.2,'1,97',1.2],[3.08,4.27,2.12,'1,20',3.6],[.33,5.32,9.03,'4,98',4.3],[2.37,3.02,2.25,'0,65',2.69]],
    cv:[[.35,3.5,1.86,'3,15',1.05],[.35,3.53,4.14,'3,22',3.2],[3.53,9.8,1.3,'6,29',7.2],[2.05,3.45,2.93,'1,40',3.17]],
    mk:[['r',.9,9.3,2.1,9.78],['r',2.4,7.55,3.25,8.7],['r',4.5,6.8,5.3,8.95],['r',5.08,6.8,5.3,8.95],['r',2.3,4.75,4,5.55],['r',2.45,4.35,2.9,4.7],['r',3.35,4.35,3.8,4.7],['r',2.45,5.6,2.9,5.95],['r',3.35,5.6,3.8,5.95],['r',.98,3.55,2.95,4.15],['r',1.05,3.63,1.75,4.05],['c',2.55,3.72,.09],['c',2.8,3.72,.09],['c',2.55,3.98,.09],['c',2.8,3.98,.09],['r',.35,4.2,.95,5.4],['r',.35,2.55,1.55,3.43],['r',1.7,3.05,2.26,3.43],['r',.35,.62,.58,1.05],['r',.58,.66,.98,1.02],['r',2.02,.38,2.62,.98]],
    ma:[[.93,3.53,.98,4.18],[.33,4.15,.98,4.18],[1.55,2.55,1.6,3.45]],
    l:[[[4.33,1.1],[5.32,.35]],[[4.33,1.1],[4.85,.35]],[[4.33,1.1],[5.32,.8]],...[1.1,1.36,1.63,1.89].map(y=>[[4.33,y],[5.32,y]]),[[4.33,2.2],[5.32,2.45]],[[4.33,2.28],[5.32,2.53]]]},
   {v:[['Chambre 2',[.33,5.08,2.79,9.8]],['Chambre 3',[2.86,5.08,5.32,9.8]],['Dégagement',[1.82,4,5.32,5.02]],['WC',[.33,4.2,1.75,5.02]],['',[.95,3.55,1.75,4.2]],['Gaine',[.33,3.55,.9,4.15]],['Chambre 1',[1.82,.35,4.27,3.93]],['',[.33,.35,1.82,3.48]],['Escalier',[4.33,.35,5.32,4]]],
    po:[[2.74,5.05,'O',.83,'N'],[2.92,5.05,'E',.83,'N'],[1.785,4.98,'S',.73,'E'],[2.9,3.965,'O',.83,'S']],
    fe:[['av',2.15,3.07,'fe','Chambre 1'],['ar',.97,1.89,'fe','Chambre 2'],['ar',3.03,3.95,'fe','Chambre 3']],
    tx:[['Chambre 1',1.15,2.75,13.35],['Chambre 2',1.5,6.5,11.64],['Chambre 3',4.15,6.5,11.69],['Dgt',3.9,4.6,3.53],['WC',1.27,4.32,1.61]],
    ch:[[.33,4.27,.8,'3,88',1.2],[.33,2.79,9.25,'2,45',1.2],[2.86,5.32,9.25,'2,46',4.3],[1.82,5.32,4.16,'3,53',3.2],[.33,1.75,4.7,'1,38',1.4]],
    cv:[[.35,3.93,2.15,'3,62',3.05],[5.08,9.8,2.58,'4,75',8.55],[5.08,9.8,3.2,'4,75',8.55],[4,5.02,5.1,'1,00',4.55],[3.55,5.02,1.66,'1,47',3.88]],
    mk:[['r',.35,7.1,2.25,8],['r',.35,7.1,.8,8],['r',3.4,7.1,5.3,8],['r',4.85,7.1,5.3,8],['r',2.35,1.1,4.25,2.5],['r',3.78,1.1,4.25,1.75],['r',3.78,1.85,4.25,2.5],['r',.35,4.45,.55,4.9],['r',.55,4.5,.95,4.85],['r',1.15,3.57,1.65,3.8]],
    l:[[[4.33,1.1],[5.32,.35]],[[4.33,1.1],[4.85,.35]],[[4.33,1.1],[5.32,.8]],...Array.from({length:11},(_,i)=>1.1+i*.264).map(y=>[[4.33,y],[5.32,y]]),[[4.82,1],[4.82,3.9]],[[4.72,3.75],[4.82,3.9],[4.92,3.75]]]}]}};
const PORTG=[.34,2.83],HPG=2.2,HAUTB={porte:[0,2.15],pf:[0,2.15],fe:[.9,2.15],haut:[1.4,2.15]},FTOIT=[.78,1.18];
// modèle d'une maison du projet, s'il fait partie des plans types
const typeM=e=>e.t!=='ind'||plat(e,HP)||e.n>2?null:['g','n'].find(k=>!!e.ga===(k==='g')&&Math.abs(e.w-PTM[k].w)<.06&&Math.abs(e.d-PTM[k].d)<.06)||null;
// côté du mur x = 0 du plan : celui du garage, sinon un pignon libre pour la porte-fenêtre du séjour
const pigLib=(e,els,s)=>{const p=glo(e,s*(e.w/2+.3),0);return!els.some(f=>f!==e&&f.t==='ind'&&dRect({...f,ga:0},p)<.02)};
const sgM=(e,els)=>e.ga||(els&&!pigLib(e,els,1)&&pigLib(e,els,-1)?-1:1);
// surface des baies en tableau, comparée à 1/6 de la surface habitable (RE2020, arrêté du 4 août 2021, article 23)
function baiesM(q){const M=PTM[q.k],o=[],N=q.n>1||q.c?2:1;for(let i=0;i<N;i++)for(const[,a,b,t,n]of M.niv[i].fe){const c=i&&q.c,w=c?FTOIT[0]:b-a,h=c?FTOIT[1]:HAUTB[t][1]-HAUTB[t][0];o.push({n,t:c?'fenêtre de toit':{porte:'porte',pf:'porte-fenêtre',fe:'fenêtre',haut:'fenêtre'}[t],w,h,s:Math.round(w*h*100)/100,p:t==='porte'&&!c})}
 const sh=q.c?shabE(q.e,HP):N>1?M.sh:M.niv[0].tx.reduce((s,t)=>s+(t[0]==='Garage'?0:t[3]),0),tot=o.reduce((s,b)=>s+b.s,0);return{o,sh,tot,min:sh/6,ok:tot>=sh/6-.004,porte:o.filter(b=>b.p).reduce((s,b)=>s+b.s,0)}}
const VEC={N:[0,1],S:[0,-1],E:[1,0],O:[-1,0]};
// ---- plan d'un niveau ; u = hauteur d'un texte courant en mètres
function dessinMaison(k,i,e,u,terr=3){const M=PTM[k],q=M.niv[i],O=[],C=i>0&&e.c,N='#1e1e1e',G='#8a8f94',R=([a,b,c,d])=>[[a,b],[c,b],[c,d],[a,d]],f=(p,c,x={})=>O.push({k:'f',p,f:c,...x}),l=(p,w=.1,c=N,x={})=>O.push({k:'l',p,c,w,...x}),t=(x,y,z,s,a={})=>O.push({k:'t',x,y,s:String(s),z,a:'middle',c:'#111111',...a}),ga=k==="g";
 if(!i){const a=ga?1.09:.6;f(R([a,M.d,a+4,M.d+terr]),'#f3efe6',{c:G,w:.1});t(a+2,M.d+terr/2,.95,'Terrasse 4,00 x 3,00 m',{c:'#555555',co:1})}
 if(ga&&i){f(R([0,-GAR.d,GAR.w,0]),'#eeeeec',{c:G,w:.13});t(GAR.w/2,-GAR.d*.72,.8,'Toiture du garage',{c:'#555555',co:1})}
 f(ga&&!i?[[0,-GAR.d],[GAR.w,-GAR.d],[GAR.w,0],[M.w,0],[M.w,M.d],[0,M.d]]:R([0,0,M.w,M.d]),N);
 for(const[n,r]of q.v)f(R(r),n==='Garage'?'#f4f4f2':n==='Gaine'?'#b9bcc0':'#ffffff');
 for(const r of q.ma||[])f(R(r),N);
 for(const m of q.mk||[])m[0]==='r'?f(R(m.slice(1)),'#ffffff',{c:G,w:.09}):l(Array.from({length:21},(_,j)=>[m[1]+m[3]*Math.cos(j*Math.PI/10),m[2]+m[3]*Math.sin(j*Math.PI/10)]),.09,G);
 for(const p of q.l||[])l(p,.09,'#55595e');
 // portes : passage dans la cloison, vantail et débattement
 for(const[x,y,s,w,o]of q.po){const d=VEC[s],n=VEC[o],h=[x+d[0]*w,y+d[1]*w];f(d[0]?R([Math.min(x,h[0]),y-.09,Math.max(x,h[0]),y+.09]):R([x-.09,Math.min(y,h[1]),x+.09,Math.max(y,h[1])]),'#ffffff');if(!n){l([[x,y],h],.1);continue}l([[x,y],[x+n[0]*w,y+n[1]*w]],.28);l(Array.from({length:13},(_,j)=>{const a=j*Math.PI/24;return[x+w*(n[0]*Math.cos(a)+d[0]*Math.sin(a)),y+w*(n[1]*Math.cos(a)+d[1]*Math.sin(a))]}),.08,G,{d:[.8,.6]})}
 // baies ; sous une toiture, les chambres s'éclairent par des fenêtres de toit
 if(!C)for(const[s,a,b,ty]of q.fe){if(s==='pg'){f(R([0,a,.33,b]),'#ffffff');for(const x of[.14,.2])l([[x,a],[x,b]],.1);l([[0,a],[0,b]],.1);continue}const ya=s==='av'?0:M.d-.36,yb=s==='av'?.36:M.d;f(R([a,ya,b,yb]),'#ffffff');const m=s==='av'?.2:M.d-.2;if(ty==='porte'){l([[a,0],[b,0]],.1);l([[a,m],[a,m+b-a]],.28);l(Array.from({length:13},(_,j)=>{const c=j*Math.PI/24;return[a+(b-a)*Math.sin(c),m+(b-a)*Math.cos(c)]}),.08,G,{d:[.8,.6]})}else{for(const z of[m-.03,m+.03])l([[a,z],[b,z]],.1);l([[a,s==='av'?0:M.d],[b,s==='av'?0:M.d]],.1)}}
 if(ga&&!i){f(R([PORTG[0],-GAR.d,PORTG[1],-.87]),'#ffffff');l([[PORTG[0],-.93],[PORTG[1],-.93]],.28);f(R([.45,-.5,2.72,3.9]),'#f4f4f2',{c:G,w:.08,d:1});}
 if(C){const r=Math.min(M.d/2,perduT(e,HP));for(const[a,b]of[[.36,r],[M.d-r,M.d-.36]])f(R([.32,a,M.w-.32,b]),'#c9cdd2',{o:.45});for(const y of[r,M.d-r])l([[.32,y],[M.w-.32,y]],.13,'#555555',{d:[1.2,.8]});t(M.w*.73,M.d-.36-u*.75,.75,'Hauteur de moins de 1,80 m',{c:'#444444',co:1});
  for(const[s,a,b]of q.fe){const y=s==='av'?M.d/4:M.d*.75,m=(a+b)/2;f(R([m-.39,y-.5,m+.39,y+.5]),'#ffffff',{c:'#4f6b85',w:.15});l([[m-.39,y-.5],[m+.39,y+.5]],.06,'#4f6b85')}}
 // deux cotes par pièce, entre murs finis
 const RC='#b3261e',piece=(a,b,s,m)=>{l([a,b],.09,RC);for(const p of[a,b])l([[p[0]-u*.2,p[1]-u*.2],[p[0]+u*.2,p[1]+u*.2]],.2,RC);const v=a[0]===b[0];t(m[0]-(v?u*.55:0),m[1]+(v?0:u*.55),.72,s,{c:RC,h:1,co:1,...(v?{r:90}:{})})};for(const[a,b,y,s,x]of q.ch)piece([a,y],[b,y],s,[x,y]);for(const[a,b,x,s,y]of q.cv)piece([x,a],[x,b],s,[x,y]);
 for(let[n,x,y,s]of q.tx){if(C)for(const f of q.fe){const Y=f[0]==='av'?M.d*.25:M.d*.75;if(Math.abs(y-Y)<.5+u*.8&&x>f[1]-.9&&x<f[2]+.9)y=Y+(f[0]==='av'?1:-1)*(.5+u*.9)}const z=n.length>12?.9:1,T=(dy,z,q,a)=>t(x,y+dy*u,z,q,{h:1,by:y,dy:dy*u,...a});if(n==='Pl.'||n==='Dgt'||n==='WC'){T(C?0:.5,.8,n==='Dgt'?'Dégag.':n,{b:1});if(!C)T(-.55,.7,nf(s,2)+' m²');continue}T(C?0:.6,z,n,{b:1});if(!C){T(-.6,.85,nf(s,2)+' m²')}}
 // cotes hors tout
 const cote=(a,b,s)=>{const v=a[0]===b[0];l([a,b],.09);for(const p of[a,b])l([[p[0]-u*.25,p[1]-u*.25],[p[0]+u*.25,p[1]+u*.25]],.18);t((a[0]+b[0])/2-(v?u*.65:0),(a[1]+b[1])/2+(v?0:u*.65),.9,s,v?{r:90,co:1}:{co:1})},bas=(ga?-GAR.d:0)-u*2.1;
 cote([0,bas],[M.w,bas],nf(M.w,2));cote([-u*1.3,0],[-u*1.3,M.d],nf(M.d,2));if(ga&&!i)cote([-u*1.3,-GAR.d],[-u*1.3,0],nf(GAR.d,2));
 return{O,cadre:[-u*3,bas-u*1.2,M.w+u*1.2,M.d+(i?u*2:terr+u*1.5)]}}
// types présents dans une liste d'éléments : un exemple et leur nombre
function typesP(els){const o=[];for(const e of els){const k=typeM(e);if(!k)continue;const c=!!e.c,q=o.find(x=>x.k===k&&x.c===c&&x.n===e.n);q?q.nb++:o.push({k,c,n:e.n,e,nb:1})}return o.sort((a,b)=>a.k<b.k?-1:1)}
const nomTM=q=>'Maison '+PTM[q.k].nom+(q.c?', adaptée en RDC + combles':'');
// ---- PDF : une planche par type de maison du dossier
function typesDossier(L){const o=[];for(const m of L)for(const q of typesP(P.m[m].els)){const x=o.find(y=>y.k===q.k&&y.c===q.c&&y.n===q.n);x?x.par.push([m,q.nb]):o.push({...q,par:[[m,q.nb]]})}return o}
const SCM=100;
function planchesMaison(L){const o=[],t=typesDossier(L);while(t.length)o.push(t.splice(0,2));return o}
function pageMaisons(d,l){l.forEach((q,i)=>blocMaison(d,q,10+i*203));return'1/'+SCM}
function blocMaison(d,q,x0){const M=PTM[q.k],mm=1000/SCM,u=2.5*SCM/1000,N=q.n>1||q.c?[0,1]:[0],ba=160,pos=[x0+14,x0+14+M.w*mm+25],FW=197;tx(d,nomTM(q)+' - '+q.par.map(([m,n])=>n+' '+(n>1?'maisons':'maison')+' ('+NOM[m].toLowerCase()+')').join(', '),x0,14,{z:11,b:1,c:NOIR});
 const D=N.map(i=>dessinMaison(q.k,i,q.e,u)),yb=ba+D[0].cadre[1]*mm;N.forEach((i,n)=>{const X=a=>pos[n]+a*mm,Y=b=>yb-b*mm;pdfO(d,D[n].O,X,Y,u*mm/.3528);tx(d,i?(q.c?'Combles':'Étage'):'Rez-de-chaussée',X(M.w/2),ba+4,{z:10,b:1,c:NOIR,a:'center'});
  // repère de la coupe détaillée
  const x=X(M.xc),h=Y(M.d)-4,b=Y(M.niv[i].v.length&&q.k==='g'&&!i?-GAR.d:0)+4;d.setDrawColor(...RED);d.setLineWidth(.2);d.setLineDashPattern([4,.8,.8,.8],0);d.line(x,h,x,h+4);d.line(x,b-4,x,b);d.setLineDashPattern([],0);tx(d,"B'",x+1.2,h+2,{z:9,b:1,c:RED});tx(d,'B',x+1.2,b,{z:9,b:1,c:RED})});
 const W1=82,x=x0,x2=x0+W1+6,W=FW-W1-6,Y0=170,rdc=M.niv[0].tx.filter(t=>t[0]!=='Garage'),et=M.niv[1].tx,S=l=>l.reduce((s,t)=>s+t[3],0),L=t=>[({Dgt:'Dégagement','Pl.':'Placard'})[t[0]]||t[0],nf(t[3],2)+' m²'],tot=shabE(q.e,HP);
 const R1=[...rdc.map(L),[{s:'Rez-de-chaussée'},{s:nf(S(rdc),2)+' m²',b:1}],...(q.c?[['Combles, partie de plus de 1,80 m de haut','environ '+nf(Math.max(0,tot-S(rdc)))+' m²']]:N.length>1?[...et.map(L),[{s:'Étage'},{s:nf(S(et),2)+' m²',b:1}]]:[]),[{s:'Surface habitable'},{s:q.c?'environ '+nf(tot)+' m²':nf(N.length>1?M.sh:S(rdc),2)+' m²',b:1}],...(q.k==='g'?[['Garage','14,03 m²']]:[]),['Terrasse','12,00 m²']];
 tab(d,x,Y0,W1,'SURFACES',R1,7);let y=Y0;const B=baiesM(q),mq=B.min-B.tot,n2=v=>v.toFixed(2).replace('.',',');
 y=tab(d,x2,y,W,'SURFACE DES BAIES (RE2020)',[...B.o.map(b=>[b.n+', '+b.t,n2(b.w)+' x '+n2(b.h)+' m',n2(b.s)+' m²']),[{s:'Total des baies'},'',{s:n2(B.tot)+' m²',b:1}],[{s:'Minimum : 1/6 de la surface habitable'},nf(B.sh,2)+' / 6',{s:n2(B.min)+' m²',b:1}],[{s:'Résultat'},'1/'+nf(B.sh/B.tot,1),{s:B.ok?'Respecté':'Manque '+n2(mq)+' m²',b:1}]],7,.56)+4;
 y=tx(d,'Baies mesurées en tableau, porte d\'entrée comprise. Largeurs du plan type, hauteurs supposées : 2,15 m pour les portes, 1,25 m pour les fenêtres, 0,75 m pour la salle d\'eau.'+(q.c?' Fenêtres de toit supposées de 0,78 x 1,18 m.':'')+(!B.ok&&q.k==='n'?' Correction possible : porte-fenêtre de 1,80 x 2,15 m à la place de la fenêtre du séjour, soit '+n2(B.tot-1.15+3.87)+' m² au total.':''),x2,y,{z:6.6,w:W,c:B.ok?GR:RED})+1;
 const mi=q.k==='n'?q.par.reduce((s,[m])=>s+P.m[m].els.filter(e=>typeM(e)==='n'&&!!e.c===q.c&&!pigLib(e,P.m[m].els,1)&&!pigLib(e,P.m[m].els,-1)).length,0):0;if(mi)y=tx(d,mi+(mi>1?' maisons sont placées':' maison est placée')+' entre deux voisines, sans pignon libre : la porte-fenêtre de 2,50 m passe côté jardin, à la place de la fenêtre du séjour, soit '+n2(B.tot-B.o.find(b=>b.n==='Séjour').s)+' m² de baies. La correction ci-dessus ne suffit alors pas.',x2,y,{z:6.6,w:W,c:RED})+1;
 for(const s of[q.k==='g'?'Le garage se place à gauche ou à droite selon la position de la maison : le plan est alors inversé.':'La baie en pignon suppose une maison en bout de rangée, côté libre. Sinon, le séjour s\'ouvre sur la façade du jardin.',q.c?'Plan type prévu en R+1, à adapter ici en RDC + combles : chambres et pièces d\'eau à redistribuer sous la toiture.':'',"BB' : position de la coupe détaillée"+(q.k==='g'?', dans l\'axe du garage.':'.'),'Plan de principe redessiné d\'après le plan type de l\'agence, mobilier à titre indicatif.'])if(s)y=tx(d,s,x2,y,{z:6.6,w:W,c:GR})+1;}
// ---- écran
// les plans sont couchés, entrée à gauche : le panneau est plus large que haut
function svgMaison(q,W,H){const N=q.n>1||q.c?[0,1]:[0],tour=O=>O.map(r=>r.k==='t'?{...r,x:r.by??r.y,y:-r.x+(r.dy||0),r:r.co?(r.r?0:90):0}:{...r,p:r.p.map(([x,y])=>[y,-x])});let u=.3,D,w,y0,y1;const mes=()=>{D=N.map(i=>{const d=dessinMaison(q.k,i,q.e,u),[a,b,c,e]=d.cadre;const Z=tour(d.O),rg=r=>r.k==='t'&&r.c==='#b3261e';return{O:[...Z.filter(r=>!rg(r)),...Z.filter(rg)],c:[b,-c,e,-a]}});w=D.reduce((s,d)=>s+d.c[2]-d.c[0]+u*2,0);y0=Math.min(...D.map(d=>d.c[1]));y1=Math.max(...D.map(d=>d.c[3]))};mes();for(let i=0;i<3;i++){u=Math.max(w/W,(y1-y0)/H)*9.5;mes()}let x=0;return`<svg viewBox="0 ${-y1} ${w} ${y1-y0}" role="img" aria-label="Plans types de la maison">${D.map(d=>{const g=`<g transform="translate(${x-d.c[0]} 0)">${svgO(d.O,u,u/2.6)}</g>`;x+=d.c[2]-d.c[0]+u*2;return g}).join('')}</svg>`}
// ---- DXF : plans types posés au nord-est du terrain, à l'échelle 1
function dxfMaisons(E,o,tr){const b=bbox(T.P),p0=tr(T.G([b[2]+40,b[3]])),u=.2;let x=0;for(const q of typesP(o.els))for(const i of q.n>1||q.c?[0,1]:[0]){const D=dessinMaison(q.k,i,q.e,u),g=p=>[p0[0]+x+p[0],p0[1]+12+p[1]];E.push({t:'tx',l:'MAISONS_TEXTES',p:g([0,-3]),s:nomTM(q)+' - '+(i?(q.c?'Combles':'Etage'):'RDC'),h:.3});for(const r of D.O)if(r.k==='t')E.push({t:'tx',l:'MAISONS_TEXTES',p:g([r.x-r.s.length*.27*r.z*u,r.y-r.z*u*.25]),s:r.s,h:r.z*u*.75});else E.push({t:'pl',l:r.f==='#1e1e1e'?'MAISONS_MURS':r.k==='f'&&r.f==='#ffffff'&&!r.c?'MAISONS_VIDES':'MAISONS_TRAITS',c:r.k==='f'?1:0,p:r.p.map(g)});x+=PTM[q.k].w+4}}
const CAL_MAISONS=[['MAISONS_MURS',7],['MAISONS_VIDES',9],['MAISONS_TRAITS',8],['MAISONS_TEXTES',7]];
// ---- intérieur d'une maison coupée en travers : position de la coupe lue dans le plan type
// y = distance à la façade d'entrée ; S(y) la replace le long de la coupe ; vue : le côté regardé est celui des x croissants
function intM(b,c,els){const k=typeM(b.e);if(!k||b.plat)return null;const{e}=b,[ua,va]=loc(e,c.at(b.a)),[ub,vb]=loc(e,c.at(b.b));if(Math.abs(va-vb)<e.d*.96||Math.abs(ua-ub)>.4)return null;const sg=sgM(e,els),x=Math.max(.4,Math.min(e.w-.4,e.w/2-sg*(ua+ub)/2)),g=va>vb,m=g?1:-1,S=y=>g?b.a+y:b.b-y,M=PTM[k],L=e.n+(e.c?1:0),niv=[];
 for(let i=0;i<Math.min(2,L);i++){const q=M.niv[i],V=q.v.filter(([,r])=>x>r[0]&&x<r[2]).map(([n,r])=>({n,a:r[1],b:r[3]})).sort((p,r)=>p.a-r.a),W=[];for(const v of V){const p=W[W.length-1];if(p&&v.a<=p.b+.01){p.b=Math.max(p.b,v.b);p.n=p.n||v.n}else W.push({...v})}
  // passages de porte dans les cloisons coupées, baies de façade
  const po=q.po.filter(([X,,s,w])=>VEC[s][0]&&x>Math.min(X,X+VEC[s][0]*w)&&x<Math.max(X,X+VEC[s][0]*w)).map(p=>p[1]),fe=s=>q.fe.find(f=>f[0]===s&&x>f[1]&&x<f[2]),vide=(X,Y)=>q.v.some(([,r])=>X>=r[0]-.01&&X<=r[2]+.01&&Y>=r[1]&&Y<=r[3]);
  // portes vues au-delà de la coupe, si rien ne les cache
  const vue=q.po.filter(([X,Y,s,w,o])=>{if(VEC[s][0]||X<=x||!o)return false;const ym=Y+VEC[s][1]*w/2;for(let z=x;z<X-.1;z+=.05)if(!vide(z,ym))return false;return true}).map(([,Y,s,w])=>[Math.min(Y,Y+VEC[s][1]*w),Math.max(Y,Y+VEC[s][1]*w)]);
  niv.push({W,po,av:fe('av'),ar:fe('ar'),vue})}
 const r=M.esc.r,tr=L>1&&x>r[0]&&x<r[2]?[r[1],r[3]]:null;return{k,M,x,g,m,S,niv,tr,gar:k==='g'&&x<GAR.w-.05,vue:m===-sg,L}}
// dessin : sols, murs, cloisons, baies, garage ; det ajoute les finitions, l'escalier, les portes vues et les noms
function dessinInt(b,I,{f,l,t,u,det,zt}){const{e,as,he}=b,z0=as.z0,etg=heE(e.t,HP),{S,M,x,m}=I,D=M.d,P=(y0,h0,y1,h1,c=COU.poche,o={})=>f([[S(y0),h0],[S(y1),h0],[S(y1),h1],[S(y0),h1]],c,o),T=(y,z,s,o)=>t(S(y),z,s,o),G='#8a8f94',gris='#eef0f1',mur=.35;
 // fond des pièces vues au-delà
 if(I.gar){const p=-GAR.d;P(p,z0-PLATE,0,z0-PLA,COU.forme);P(p,z0,0,z0+2.72,'#ffffff');P(p,z0-PLA,0,z0);P(p,z0+2.5,0,z0+2.72);P(p,z0+2.72,p+.2,z0+GAR.h);P(p,z0+HPG,p+.24,z0+2.5);P(p-.1,z0-PLATE-.5,p+.35,z0-PLATE)}
 else if(I.k==='g'&&!I.vue&&det)P(-GAR.d,z0,0,z0+GAR.h,gris,{c:G,w:.13});
 // planchers, percés par l'escalier
 const nf1=b.libre?e.n-1:e.n;for(let i=1;i<=nf1;i++){const y=z0+i*etg,q=i===1&&I.tr?[[0,I.tr[0]],[I.tr[1],D]]:[[0,D]];for(const[a,c]of q){P(a,y-PLA,c,y);if(det)l([[S(Math.max(a,mur)),y-.06],[S(Math.min(c,D-mur)),y-.06]],'#c8c8c8',.1)}}
 if(det)l([[S(I.gar?-.87:mur),z0-.06],[S(D-mur),z0-.06]],'#c8c8c8',.1);
 // portes vues au fond
 if(det&&I.vue)I.niv.forEach((q,i)=>{for(const[a,c]of q.vue)if(!(i&&e.c&&zt&&zt(S((a+c)/2))<z0+i*etg+2.04))P(a,z0+i*etg,c,z0+i*etg+2.04,gris,{c:G,w:.13})});
 // murs de façade : structure et doublage isolant, baies coupées
 const facade=(y,s,q,bas,ht)=>{const ext=y+s*.2,int=y+s*mur,pan=(h0,h1)=>{if(h1-h0<.01)return;if(det){P(ext,h0,int,h1,COU.isol);P(y,h0,ext,h1);l([[S(int),h0],[S(int),h1]],'#111111',.15)}else P(y,h0,int,h1)};if(!q)return pan(bas,ht);const[a,c]=HAUTB[q[3]];pan(bas,bas+a);pan(bas+c,ht);const v=y+s*.24;P(y,bas+a,int,bas+c,'#ffffff');for(const d of q[3]==='porte'?[0]:[-.025,.025])l([[S(v+d),bas+a],[S(v+d),bas+c]],q[3]==='porte'?'#111111':'#4f6b85',q[3]==='porte'?.35:.15);if(det){for(const h of[bas+a,bas+c-.06])P(v-.045,h,v+.045,h+.06,'#6b6e70');if(a)P(y-s*.05,bas+a-.05,ext,bas+a,'#6b6e70');if(q[3]!=='porte')P(y+s*.05,bas+c,y+s*.2,bas+c+.2,'#ffffff',{c:'#111111',w:.1})}};
 for(let i=0;i<Math.max(1,I.L);i++){const q=I.niv[i],bas=z0+i*etg,der=i===I.L-1,ht=der?z0+he:bas+etg-PLA,sous=i&&e.c;if(ht<=bas)continue;if(!i&&I.gar){P(0,z0+2.2,mur,z0+etg-PLA)}else facade(0,1,sous?null:q.av,bas,ht);facade(D,-1,sous?null:q.ar,bas,ht);
  // cloisons
  if(det||!i&&I.gar)for(let j=1;j<q.W.length;j++){const a=q.W[j-1].b,c=q.W[j].a,o=q.po.some(y=>y>a-.1&&y<c+.1),h1=i===1&&e.c||i===e.n-1&&b.libre?bas+PLAF:bas+etg-PLA,h=zt&&i===I.L-1?Math.min(h1,zt(S((a+c)/2))):h1;if(!det&&(a+c)/2<4)continue;if(a<mur+.01||c>D-mur-.01||h<bas)continue;P(a,o?Math.min(h,bas+2.04):bas,c,h,c-a>.12?COU.poche:'#6a6d70');if(o&&det)for(const s of[a,c])l([[S(s),bas],[S(s),bas+2.04]],G,.1)}}
 // garage : porte sectionnelle fermée, rail et position ouverte
 if(I.gar){const y=-.9;if(det){P(y-.03,z0,y+.03,z0+HPG,'#b9bec2',{c:'#111111',w:.18});for(let i=1;i<5;i++)l([[S(y-.05),z0+HPG*i/5],[S(y+.05),z0+HPG*i/5]],'#111111',.18);l([[S(y+.08),z0+.1],[S(y+.08),z0+HPG-.15],[S(y+.14),z0+HPG+.02],[S(y+.3),z0+HPG+.1],[S(y+2.5),z0+HPG+.1]],'#555555',.13,{d:[1.4,.8]})}else l([[S(y),z0],[S(y),z0+HPG]],'#111111',.3)}
 if(det){escM(I,{f,P,l,S,z0,etg,G});meuble(I,{f,l,P,S,z0,etg,G});
  // noms des pièces et profondeurs
  I.niv.forEach((q,i)=>{for(const w of q.W){const a=Math.max(w.a,-.87),c=w.b,n=w.n||'',L=c-a;if(!n||L<1.1&&n!=='Escalier')continue;const bas=z0+i*etg;let h=bas+(i?2.25:2);if(i===1&&e.c&&zt)h=Math.min(h,Math.min(zt(S(Math.max(a,.9))),zt(S(Math.min(c,D-.9))))-.3);if(n==='Escalier'||h<bas+.9)continue;const z=Math.min(1,L/u/(n.length*.6));T(n==='Garage'?3.45:(a+c)/2,h,n,{z,b:1,h:0})}});
  const y=z0-PLATE-.85,W=I.niv[0].W,cot=(a,c,v,z=.85)=>{l([[S(a),v],[S(c),v]],'#b3261e',.13);for(const s of[a,c])l([[S(s)-u*.28,v-u*.28],[S(s)+u*.28,v+u*.28]],'#b3261e',.25);t(S((a+c)/2),v+u*.65,nf(c-a,2),{z:Math.min(z,(c-a)/u/2.4),c:'#b3261e'})};for(const w of W)if(w.b-w.a>.5)cot(w.a,w.b,y);cot(0,D,y-u*2);if(I.gar)cot(-GAR.d,0,y-u*2);
  if(I.gar){const s=S(-GAR.d)-m*u*.8,v=z0+1.25;l([[S(-.93),v],[s-m*u*.6,v+.35]],'#b3261e',.13);['Porte de garage','sectionnelle','h. '+nf(HPG,2)+' m'].forEach((q,i)=>t(s-m*u*.8,v+.35-i*u*1.15,q,{a:m>0?'end':'start',c:'#b3261e',z:.9}))}}}
// escalier : marches coupées ou vues, et garde-corps
function escM(I,{f,P,l,S,z0,etg,G}){if(I.L<2)return;const E=I.M.esc,[a0,b0,a1,b1]=E.r,n=14,hm=etg/n;if(E.t==='x'){if(I.x<a0||I.x>a1)return;const h=E.h0+Math.max(0,(I.x-E.d[0])/(E.d[1]-E.d[0]))*(etg-E.h0),k=Math.max(1,Math.round(h/hm));P(b0,z0+k*hm-.2,b1-.02,z0+k*hm);if(I.vue)for(let i=k+1;i<=n;i++)l([[S(b0),z0+i*hm],[S(b1),z0+i*hm]],G,.13);l([[S(b1),z0+k*hm],[S(b1),z0+etg+.95]],'#555555',.2)}
 else if(I.x>a0&&I.x<a1){const q=[],m=11,d=(E.d[1]-E.d[0])/m;let h=3*hm;q.push([S(E.d[0]),z0],[S(E.d[0]),z0+h]);for(let i=0;i<m;i++){q.push([S(E.d[0]+i*d),z0+Math.min(etg,h+hm)],[S(E.d[0]+(i+1)*d),z0+Math.min(etg,h+hm)]);h+=hm}q.push([S(E.d[1]),z0+etg-.3],[S(E.d[0]+.5),z0]);f(q,COU.poche)}}
// fenêtres de toit coupées, dans les combles
function toitM(b,I,{f,l,zh,zb}){if(!b.e.c)return;const q=PTM[I.k].niv[1].fe;for(const s of['av','ar']){const w=q.find(f=>f[0]===s&&Math.abs(I.x-(f[1]+f[2])/2)<FTOIT[0]/2);if(!w)continue;const y=I.M.d*(s==='av'?.25:.75),x=I.S(y),p=Math.atan2(Math.abs(zh(x+.3)-zh(x-.3)),.6),h=FTOIT[1]/2*Math.cos(p),X=[x-h,x+h];f([[X[0],zh(X[0])+.05],[X[1],zh(X[1])+.05],[X[1],zb(X[1])-.02],[X[0],zb(X[0])-.02]],'#ffffff');for(const d of[.02,-.05])l(X.map(x=>[x,zh(x)+d]),'#4f6b85',.18);for(const x of X)l([[x,zh(x)+.05],[x,zb(x)]],'#111111',.18)}}
// voiture dans le garage, lit et table en silhouette
function meuble(I,{f,l,P,S,z0,etg,G}){if(I.gar){const c=1.75,p=[[-2.05,.34],[-2.08,.8],[-1.5,.95],[-1,1.43],[.5,1.43],[1.15,.96],[1.98,.8],[2.05,.34]],q=([a,h])=>[S(c-a*.98),z0+h];f(p.map(q),'#dfe3e6',{c:G,w:.13});f([[-1.35,.98],[-.95,1.35],[.44,1.35],[.95,.98]].map(q),'#f6f8f9',{c:G,w:.1});for(const a of[-1.28,1.3])f(Array.from({length:18},(_,i)=>q([a+.33*Math.cos(i*Math.PI/9),.33+.33*Math.sin(i*Math.PI/9)])),'#8d9296',{c:G,w:.1})}
 if(I.k==='g'&&I.x<2.24&&I.L>1){const z=z0+etg;P(6.95,z+.12,8.35,z+.5,'#e9ebec',{c:G,w:.13});P(6.95,z+.12,7,z+.95,'#d5d8da',{c:G,w:.1})}
 if(I.k==='g'){P(7.1,z0,7.15,z0+.4,G);P(8.05,z0,8.1,z0+.4,G);P(6.95,z0+.4,8.25,z0+.46,'#d5d8da',{c:G,w:.1})}else{P(4.8,z0,4.85,z0+.7,G);P(5.45,z0,5.5,z0+.7,G);P(4.7,z0+.7,5.6,z0+.75,'#d5d8da',{c:G,w:.1});if(I.L>1){const z=z0+etg;P(7.1,z+.12,8,z+.5,'#e9ebec',{c:G,w:.13})}}}
// ---- ligne de la coupe détaillée : en travers d'une maison, dans l'axe du garage quand il y en a un
function coupeBB(o){const I=o.els.filter(e=>typeM(e));let e=null;if(I.length){const v=S.topo?coupe(o).bat.map(b=>b.e):[],g=I.some(e=>e.ga),l=I.filter(e=>!g||e.ga);e=l.find(e=>v.includes(e))||l[0]}if(!e)return null;const sg=sgM(e,o.els),p=glo(e,sg*(e.w/2-PTM[typeM(e)].xc),0),q=glo(e,0,1),l=traverse(p,[(q[0]-e.x)*sg,(q[1]-e.y)*sg]);if(!l)return null;const o2={...o,cp:l},b=coupe(o2).bat.find(b=>b.e===e);return b?{o:o2,b}:null}
