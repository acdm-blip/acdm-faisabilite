// Toiture proposée d'office : d'après les toits voisins (BD TOPO de l'IGN), sinon d'après la position par rapport à la Loire ;
// puis d'après le couronnement permis par le PLU (3 m ou plus au-dessus de l'égout : combles ou attique).
const RV=200; // rayon du voisinage, en mètres
// latitude de la Loire, tous les 0,05 degré de longitude de l'estuaire (-2,15) à Digoin (3,85), en millièmes au-dessus de 46 (source : BD TOPO)
const LOIRE=[1290,1302,1297,1291,1284,1278,1254,1214,1205,1205,1193,1194,1209,1220,1245,1278,1309,1338,1344,1351,1370,1370,1367,1373,1378,1384,1389,1369,1354,1365,1377,1413,1421,1419,1415,1418,1412,1404,1367,1338,1308,1278,1253,1244,1223,1221,1238,1237,1255,1267,1296,1315,1329,1356,1372,1383,1392,1399,1406,1401,1396,1399,1407,1423,1444,1464,1477,1488,1514,1558,1594,1625,1653,1664,1686,1725,1782,1815,1853,1866,1889,1897,1902,1891,1864,1871,1859,1850,1841,1805,1773,1771,1761,1737,1715,1692,1675,1655,1609,1579,1497,1381,1297,1195,1038,960,978,970,879,871,839,831,834,809,786,759,706,640,573,524,514];
const latLoire=lon=>{const x=Math.max(0,Math.min(LOIRE.length-1,(lon+2.15)/.05)),i=Math.min(LOIRE.length-2,Math.floor(x));return 46+(LOIRE[i]+(LOIRE[i+1]-LOIRE[i])*(x-i))/1e3};
// matériaux des toits voisins : le premier chiffre du code donne le matériau principal (1 tuiles, 2 ardoises)
async function toitsVoisins(){const c=center(),k=local(c).k,r=RV*k,l=await wfs('BDTOPO_V3:batiment',{b:[c[0]-r,c[1]-r,c[0]+r,c[1]+r],max:3000}),n={ardoise:0,tuile:0,autre:0,r:RV};for(const f of l){const m=String(f.properties.materiaux_de_la_toiture||'');if(f.properties.construction_legere)continue;if(m[0]==='1')n.tuile++;else if(m[0]==='2')n.ardoise++;else if(/^[349]/.test(m))n.autre++}return n}
function secteur(){const n=P.env,t=n?n.ardoise+n.tuile:0,mx=n?(n.ardoise>n.tuile?'ardoise':'tuile'):null;
 if(t>=10&&n[mx]/t>=.6)return{k:mx,src:'toits',txt:`${nf(n[mx]/t*100)} % des toits voisins connus sont en ${LBL[mx]} (${nf(n[mx])} sur ${nf(t)}, à ${RV} m environ)`};
 if(crs!==2154)return{k:'tuile',src:'hors',txt:'terrain hors de France métropolitaine : toiture à choisir'};
 const[lon,lat]=inv(center()),nord=lat>=latLoire(lon);return{k:nord?'ardoise':'tuile',src:'loire',txt:`terrain au ${nord?'nord':'sud'} de la Loire${n?', toits voisins trop peu nombreux ou partagés':', toits voisins non consultés'}`}}
// une toiture tient-elle sous la hauteur totale permise, à sa pente minimale ?
function tient(t,k){const r=R(),h={...HP,[t==='col'?'toc':'toi']:k},po=t==='col'?epT(r,h):val(HP.mi?.[0]?.[3],10.15),b=bati(t,r,{...h,ep:t==='col'?po:h.ep}),ht=htR(t,r,h),e={t,w:30,d:po,n:b.n,c:b.c},ok=(ht==null||hTot(e,h)<=ht+.01)&&!(t==='ind'&&r1Ko(r,h));calage(r,HP);return ok}
// toiture du secteur, ou la première qui tient sous le plafond du PLU
function toitTient(t,k){const k2=[k,'tuile',...(t==='col'?['attique']:[])].find(x=>tient(t,x))||k;return{k:k2,txt:k2===k?'':`des ${LBL[k]} dépasseraient la hauteur permise : ${LBL[k2]}`}}
// toiture des immeubles : celle du secteur, ou un attique si elle n'exploite pas le couronnement permis
function choixToit(){const s=secteur(),r=R(),m=couronne(r),q=toitTient('col',s.k);if(q.txt)return{s,m,col:q.k,txt:q.txt};if(m==null)return{s,m,col:s.k,txt:'hauteur à l\'égout ou totale non renseignée : couronnement à vérifier'};
 if(m<3-1e-6)return{s,m,col:s.k,txt:`${nf(m,1)} m permis au-dessus de l'égout : moins de 3 m, pas de couronnement à exploiter`};
 const v=k=>{const h={...HP,toc:k},b=bati('col',r,{...h,ep:epT(r,h)});return{c:b.c,v:b.n+b.kf}},a=v(s.k),t=v('attique');calage(r,HP);
 const p=`${nf(m,1)} m permis au-dessus de l'égout : `;if(a.c&&a.v>=t.v-.5)return{s,m,col:s.k,txt:p+'combles à exploiter'};if(t.c&&t.v>a.v+.05)return{s,m,col:'attique',txt:p+'attique, car '+(s.k==='tuile'?'un toit de tuiles à '+nf(val(HP.pu,20))+'° ne donne pas de combles habitables':'il donne plus de surface que des combles')};
 {const h={...HP,toc:'attique',he:2.8},b=bati('col',r,h);calage(r,HP);if(val(HP.he,2.72)>2.8&&b.c&&b.n>=a.v)return{s,m,col:s.k,txt:p+'un attique tiendrait avec des étages de 2,80 m (relevé d\'acrotère compris), à régler dans « Hypothèses »'}}
 return{s,m,col:s.k,txt:p+'ni combles ni attique ne donnent plus de surface avec ces hauteurs (un attique demande '+nf(RELEVE*100)+' cm de relevé à l\'acrotère)'}}
// applique le choix automatique, sauf si un plan retouché à la main en dépend ; renvoie les toitures qui ont changé
function autoToit(force){const fige=t=>!force&&Object.values(P.m).some(m=>m?.man&&m.els.some(e=>e.t===t)),a=P.ta||{},o=[];if(!T)return o;const x=choixToit();if(a.col!==false&&!fige('col')&&HP.toc!==x.col){HP.toc=x.col;o.push('col')}const i=toitTient('ind',x.s.k).k;if(a.ind!==false&&!fige('ind')&&HP.toi!==i){HP.toi=i;o.push('ind')}return o}
// un plan retouché à la main garde son implantation : seuls les niveaux suivent la toiture
function refaitToit(t){for(const m in P.m)if(P.m[m].man)for(const e of P.m[m].els)if(e.t===t){const b=bati(t,R(),HP,e.d);e.n=b.n;e.c=b.c}}
// étude réduite à des maisons en RDC + combles
function rdcTxt(){const r=R();if(!rdcS(r,HP))return'';const n=val(r.niv),f=[val(r.hf),val(r.hfg)].filter(x=>x!=null);return`Le PLU limite ici ${f.length&&Math.max(...f)<5.4?'la hauteur à l\'égout à '+nf(Math.max(...f),1)+' m':'les constructions à '+(r.cr?'un rez-de-chaussée avec couronnement':nf(n)+' niveau')}, soit un rez-de-chaussée : l'étude se limite à des maisons individuelles en RDC + combles.`}
// pourquoi un modèle est vide
const videTxt=m=>m!=='ind'&&rdcTxt()||m!=='col'&&r1Txt()||'';
// pourquoi aucune maison n'est proposée
function r1Txt(){const r=R();if(!r1Ko(r,HP))return'';if(HP.toi!=='tuile'){const v=!r1Ko(r,{...HP,toi:'tuile'});calage(r,HP);if(v)return'Les maisons sont prévues uniquement en R+1. Avec des ardoises, un R+1 dépasserait la hauteur permise : aucune maison n\'est proposée. Choisissez une toiture en tuiles.'}const he=2.7,f=hfR('ind',r,HP),t=htR('ind',r,HP),n=val(r.niv),q=n!=null&&n<2?'à un seul niveau':f!=null&&f<2*he-1e-6?nf(f,1)+' m à l\'égout':nf(t,1)+' m au total';return`Les maisons sont prévues uniquement en R+1. Le PLU limite ici la hauteur ${q.startsWith('à un')?q:'à '+q}, ce qui ne permet pas un R+1 : aucune maison n'est proposée.`}
const phrase=s=>s[0].toUpperCase()+s.slice(1)+'.';
function toitTxt(b){const x=choixToit(),a=P.ta||{},l=[phrase(x.s.txt)+' Toiture du secteur : '+LBL[x.s.k]+'.'];if(b.C.length)l.push(phrase(x.txt)+(a.col===false?' Toiture des immeubles choisie à la main : '+LBL[HP.toc]+'.':HP.toc!==x.col?' Plan retouché à la main : toiture gardée, '+LBL[HP.toc]+'.':''));if(b.I.length){const q=toitTient('ind',x.s.k).txt;if(a.ind===false)l.push('Toiture des maisons choisie à la main : '+LBL[HP.toi]+'.');else if(HP.toi!==toitTient('ind',x.s.k).k)l.push('Plan retouché à la main : maisons gardées en '+LBL[HP.toi]+'.');else if(q)l.push('Maisons, '+q+'.')}return l}
