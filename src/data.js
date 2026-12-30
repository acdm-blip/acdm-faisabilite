// Collecte des données publiques
const GEO='https://data.geopf.fr',CARTO='https://apicarto.ign.fr/api/gpu/',GPU='https://www.geoportail-urbanisme.gouv.fr';
const WL={plan:'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2',ortho:'ORTHOIMAGERY.ORTHOPHOTOS',cad:'CADASTRALPARCELS.PARCELLAIRE_EXPRESS'};
const S={project:{name:'',client:'',num:'',author:'',notes:''},addr:null,parcels:[],ctx:{parcels:[],bat:[],roads:[]},plu:null,topo:null,risk:null,photos:[],rules:{},st:{},regl:null,auto:{}};
const tmo=ms=>{if(AbortSignal.timeout)return AbortSignal.timeout(ms);const c=new AbortController;setTimeout(()=>c.abort(),ms);return c.signal};
async function get(url,o={},tries=3){for(let i=0;;i++){let r;try{r=await fetch(url,{...o,signal:tmo(o.ms||30000)})}catch(e){if(i<tries-1){await wait(700*(i+1));continue}throw new Error(/Timeout|Abort/.test(e.name)?'le service ne répond pas (délai dépassé)':'service injoignable : vérifiez la connexion Internet')}
 if(r.ok)return r;if((r.status===429||r.status>=500)&&i<tries-1){await wait(1000*(i+1));continue}throw Object.assign(new Error('le service a répondu par une erreur '+r.status),{status:r.status})}}
const wait=ms=>new Promise(r=>setTimeout(r,ms)), json=async(u,o)=>(await get(u,o)).json();
const qs=o=>new URLSearchParams(o).toString();
async function geocode(q,type){const j=await json(GEO+'/geocodage/search?'+qs({q,limit:7,index:'address',...(type?{type}:{})}));
 return(j.features||[]).map(f=>({label:f.properties.label,city:f.properties.city,insee:f.properties.citycode,post:f.properties.postcode,type:f.properties.type,lon:f.geometry.coordinates[0],lat:f.geometry.coordinates[1]}))}
async function wfs(type,{b,cql,max=6000}){const out=[];for(let s=0;s<max;s+=1000){
 const j=await json(GEO+'/wfs/ows?'+qs({SERVICE:'WFS',VERSION:'2.0.0',REQUEST:'GetFeature',TYPENAMES:type,OUTPUTFORMAT:'application/json',SRSNAME:'EPSG:'+crs,COUNT:1000,STARTINDEX:s,...(b?{BBOX:b.map(v=>v.toFixed(2)).join(',')+',EPSG:'+crs}:{}),...(cql?{CQL_FILTER:cql}:{})}));
 out.push(...(j.features||[]));if((j.features||[]).length<1000)break}return out}
const PARC='CADASTRALPARCELS.PARCELLAIRE_EXPRESS:parcelle';
const mkParc=f=>{const p=f.properties;return{id:p.idu,pre:p.com_abs&&p.com_abs!=='000'?p.com_abs:'',section:p.section,numero:p.numero,contenance:+p.contenance||null,commune:p.nom_com,insee:p.code_dep&&p.code_com?p.code_dep+p.code_com:p.code_insee,P:polys(f.geometry)}};
async function parcelAt(lon,lat){crs=S.parcels.length?crs:crsFor(lon,lat);const c=fwd([lon,lat]);for(const d of[1,12,40,120]){const l=(await wfs(PARC,{b:[c[0]-d,c[1]-d,c[0]+d,c[1]+d]})).map(mkParc);if(!l.length)continue;
 const hit=l.find(f=>inP(c,f.P));if(hit)return{f:hit,exact:true};if(d>1){let best,bd=1/0;for(const f of l)for(const r of f.P.flat())for(let i=1;i<r.length;i++){const e=dSeg(c,r[i-1],r[i]);if(e<bd){bd=e;best=f}}return{f:best,exact:false,dist:bd}}}return null}
async function parcelRef(insee,section,num){section=section.toUpperCase().replace(/\W/g,'').padStart(2,'0');num=num.replace(/\D/g,'').padStart(4,'0');
 crs=({'974':2975,'971':5490,'972':5490,'973':2972,'976':4471})[insee.slice(0,3)]||2154;
 return(await wfs(PARC,{cql:`idu LIKE '${insee.replace(/\W/g,'')}%' AND section='${section}' AND numero='${num}'`,max:1000})).map(mkParc)}
async function parcelIdu(idu){idu=idu.toUpperCase();return parcelRef(idu.slice(0,5),idu.slice(8,10),idu.slice(10)).then(l=>l.filter(f=>f.id===idu))}
const union=()=>S.parcels.flatMap(f=>f.P);
const center=()=>mid(bbox(union()));
const toLL=P=>({type:'MultiPolygon',coordinates:P.map(p=>p.map(r=>r.map(q=>inv(q).map(v=>+v.toFixed(7)))))});
const surf=()=>S.parcels.reduce((s,f)=>s+(f.contenance||area(f.P)/local(center()).k**2),0);

const TASKS={
 async cad(){const c=center(),bb=bbox(union()),sc=+S.rules.sc||1000,w=Math.max(.225*sc,(bb[2]-bb[0])/2+30),h=Math.max(.15*sc,(bb[3]-bb[1])/2+30),b=[c[0]-w,c[1]-h,c[0]+w,c[1]+h];
  const [p,bt,r]=await Promise.all([wfs(PARC,{b}),wfs('CADASTRALPARCELS.PARCELLAIRE_EXPRESS:batiment',{b}),wfs('BDTOPO_V3:troncon_de_route',{b}).catch(()=>[])]);
  return()=>{S.ctx={parcels:p.map(mkParc),bat:bt.map(f=>({type:f.properties.type,P:polys(f.geometry)})),roads:r.map(f=>({n:roadName(f.properties),L:lines(f.geometry).map(l=>l.map(q=>[q[0],q[1]]))}))};S.bd=applyFlip(bounds(S.parcels,S.ctx.parcels),S.rules.flip);return`${p.length} parcelles, ${bt.length} bâtiments`}},
 async plu(){const U=union(),geom=JSON.stringify(simplify(toLL(U))),q=n=>json(CARTO+n+(geom.length<5500?'?'+qs({geom}):''),geom.length<5500?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({geom:JSON.parse(geom)})}).then(j=>j.features||[]);
  const names=['municipality','zone-urba','secteur-cc','prescription-surf','prescription-lin','prescription-pct','info-surf','info-lin','info-pct','assiette-sup-s','assiette-sup-l','assiette-sup-p','document'],res={},ko=[];
  for(let i=0;i<names.length;i+=3)await Promise.all(names.slice(i,i+3).map(async n=>{try{res[n]=await q(n)}catch(e){res[n]=[];ko.push(n);if(n==='zone-urba')throw e}}));
  const pts=sample(U,900),cov=f=>{const P=polys(f.geometry).map(p=>p.map(r=>r.map(fwd)));if(!P.length)return null;return pts.filter(p=>inP(p,P)).length/pts.length};
  const uniq=l=>{const m=new Map();for(const x of l){const k=[x.code,x.nom,x.txt].join('|'),o=m.get(k);o?o.pct=Math.min(1,(o.pct||0)+(x.pct||0)):m.set(k,x)}return[...m.values()].sort((a,b)=>(b.pct||0)-(a.pct||0))};
  const conv=(l,code)=>uniq(l.map(f=>{const p=f.properties;return{code:code(p),nom:p.libelle||p.nomsuplitt||p.nomass||'',txt:p.txt||p.typeass||'',url:p.urlfic||'',fic:p.nomfic||p.fichier||'',pct:cov(f)}}).filter(x=>x.pct===null||x.pct>.002));
  const zones=uniq([...res['zone-urba'],...res['secteur-cc']].map(f=>{const p=f.properties;return{code:p.libelle,nom:p.libelong||'',txt:p.typezone||p.typesect||'',url:/\.pdf(#.*)?$/i.test(p.nomfic||'')?gpuFile(p.partition,p.gpu_doc_id,p.nomfic):p.urlfic||'',fic:p.nomfic||'',date:p.datappro||p.datvalid||'',doc:p.gpu_doc_id||'',part:p.partition||'',pct:cov(f)}}).filter(z=>z.pct===null||z.pct>.002));
  const doc=(res.document.find(d=>/^DU_/.test(d.properties.partition||''))||res.document[0]||{}).properties||{},ref=[...res['prescription-surf'],...res['info-surf']].map(f=>f.properties).find(p=>/^DU_/.test(p.partition||''))||{},id=zones[0]?.doc||doc.gpu_doc_id||ref.gpu_doc_id,part=zones[0]?.part||doc.partition||ref.partition||'';let files=[];
  if(id)try{files=await docFiles(id,part)}catch(e){}
  const b0=bbox(U),c=mid(b0),W=[c[0]-260,c[1]-200,c[0]+260,c[1]+200];let around=[];try{around=(await wfs('wfs_du:zone_urba',{b:W})).map(f=>({code:f.properties.libelle,type:f.properties.typezone,P:polys(f.geometry)}))}catch(e){around=res['zone-urba'].map(f=>({code:f.properties.libelle,type:f.properties.typezone,P:polys(f.geometry).map(p=>p.map(r=>r.map(fwd)))}))}
  const mun=(res.municipality[0]||{}).properties||{};
  // communes d'un PLU intercommunal : pour écarter les règles propres aux autres communes
  let communes=[];{const m=part.match(/^DU_(\d{9})/);if(m)try{communes=(await wfs('BDTOPO_V3:commune',{cql:`codes_siren_des_epci LIKE '%${m[1]}%'`,max:1000})).map(f=>f.properties.nom_officiel).filter(Boolean)}catch(e){}}
  return()=>{S.plu={communes,com:mun.name||S.parcels[0]?.commune||'',rnu:mun.is_rnu===true,zones,docType:doc.du_type||'',docName:doc.grid_title||mun.name||'',id,part,files,around,ko,
   presc:conv([...res['prescription-surf'],...res['prescription-lin'],...res['prescription-pct']],p=>[p.typepsc,p.stypepsc].filter(Boolean).join('-')),
   info:conv([...res['info-surf'],...res['info-lin'],...res['info-pct']],p=>[p.typeinf,p.stypeinf].filter(Boolean).join('-')),
   sup:conv([...res['assiette-sup-s'],...res['assiette-sup-l'],...res['assiette-sup-p']],p=>(p.suptype||'').toUpperCase())};
   if(!zones.length&&S.plu.sup.some(s=>s.code==='AC4'))return'Zonage non publié : site patrimonial remarquable';
   if(!zones.length&&!S.plu.rnu&&!id)return'Aucun document publié sur le Géoportail de l\'urbanisme';
   return(zones.length?'Zone '+zones.map(z=>z.code).join(', '):S.plu.rnu?'Règlement national d\'urbanisme':'Pas de zonage au droit du terrain')+(ko.length?` (${ko.length} couche(s) indisponible(s))`:'')}},
 async topo(){const b=bbox(union()),m=12,w=b[2]-b[0]+2*m,h=b[3]-b[1]+2*m,s=Math.max(1,Math.max(w,h)/48,Math.sqrt(w*h/2200)),g={x:b[0]-m,y:b[1]-m,s,nx:Math.ceil(w/s)+1,ny:Math.ceil(h/s)+1},pts=[];
  for(let j=0;j<g.ny;j++)for(let i=0;i<g.nx;i++)pts.push(inv([g.x+i*s,g.y+j*s]));
  let z,src='IGN - LiDAR HD (MNT)',r=1;try{z=await alti(pts,'ign_lidar_hd_mnt_mono_wld')}catch(e){}
  if(!z||z.some(v=>!(v>-1000))){z=await alti(pts,'ign_rge_alti_wld');src='IGN - RGE ALTI';r=3}
  if(!z.some(v=>v>-1000))throw new Error('aucune donnée altimétrique à cet endroit');
  g.raw=z.map(v=>v>-1000?v:NaN);g.z=g.raw;if(g.s<=r+1)g.z=smooth(g,r);g.src=src;return()=>{S.topo=topoStats(g);return`de ${S.topo.min.toFixed(2)} à ${S.topo.max.toFixed(2)} m NGF`}},
 async risk(){const c=inv(center()),ll=c.map(v=>v.toFixed(6)).join(','),insee=S.parcels[0].id.slice(0,5);
  let j;for(let i=0;;i++)try{j=await json('https://georisques.gouv.fr/api/v1/resultats_rapport_risque?'+qs({latlon:ll}),{},1);break}catch(e){if(i>=5)throw new Error('Géorisques est momentanément indisponible');await wait(1500*(i+1))}
  const l=o=>Object.values(o||{}).filter(r=>r&&r.present).map(r=>({n:r.libelle,c:r.libelleStatutCommune||'',a:r.libelleStatutAdresse||''}));
  return()=>{S.risk={nat:l(j.risquesNaturels),tec:l(j.risquesTechnologiques),url:j.url||'https://www.georisques.gouv.fr/',pdf:'https://georisques.gouv.fr/api/v1/rapport_pdf?'+qs({latlon:ll})};return`${S.risk.nat.length+S.risk.tec.length} risque(s) recensé(s) sur la commune`}}
};
const TN={cad:'Cadastre et bâti',plu:'PLU et servitudes',topo:'Topographie',risk:'Risques naturels et technologiques'};
const noZone=()=>S.plu?.rnu?'Commune soumise au règlement national d\'urbanisme (RNU).':S.plu?.sup.some(s=>s.code==='AC4')?'Zonage non publié sur le Géoportail de l\'urbanisme. Le terrain est en site patrimonial remarquable (AC4) : demander en mairie le plan de sauvegarde (PSMV) ou de valorisation (PVAP).':'Aucun zonage publié pour ce terrain sur le Géoportail de l\'urbanisme : consulter la mairie.';
const roadName=p=>p.nom_voie_ban_gauche||p.nom_voie_ban_droite||p.nom_collaboratif_gauche||p.nom_1_gauche||p.cpx_numero||p.numero||'';
const simplify=g=>({...g,coordinates:g.coordinates.map(p=>p.map(r=>r.map(q=>q.map(v=>+v.toFixed(6)))))});
const gpuFile=(part,id,n)=>{if(!part||!id||!n)return'';const[f,h]=n.split('#');return`${GEO}/annexes/gpu/documents/${part}/${id}/${encodeURIComponent(f)}`+(/^page=\d+$/.test(h||'')?'#'+h:'')};
async function docFiles(id,part){const j=await json(`${GPU}/api/document/${id}/files`);return(Array.isArray(j)?j:[]).map(f=>typeof f==='string'?{n:f}:{n:f.name||f.path||'',t:f.title||''}).filter(f=>/\.pdf$/i.test(f.n)).map(f=>({...f,url:gpuFile(part,id,f.n)}))}
async function alti(pts,res){const U=GEO+'/altimetrie/1.0/calcul/alti/rest/elevation.json',z=[],body=l=>({lon:l.map(p=>p[0].toFixed(7)).join('|'),lat:l.map(p=>p[1].toFixed(7)).join('|'),resource:res,delimiter:'|',indent:'false',measures:'false',zonly:'true'});
 try{const j=await json(U,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body(pts))});if(j.elevations?.length===pts.length)return j.elevations.map(e=>typeof e==='number'?e:e.z)}catch(e){}
 for(let i=0;i<pts.length;i+=150){const j=await json(U+'?'+qs(body(pts.slice(i,i+150))));z.push(...j.elevations.map(e=>typeof e==='number'?e:e.z));await wait(220)}return z}
function topoStats(g){const U=union(),pts=sample(U,1500),zs=pts.map(p=>bil(g,p)).filter(isFinite);let sl=0,n=0,gx=0,gy=0;const k=local(center()).k;
 if(!zs.length)throw new Error('terrain hors de la zone altimétrique');
 for(const p of pts){const a=bil(g,[p[0]+1,p[1]]),b=bil(g,[p[0]-1,p[1]]),c=bil(g,[p[0],p[1]+1]),d=bil(g,[p[0],p[1]-1]),x=(a-b)/2*k,y=(c-d)/2*k;if(isFinite(x+y)){sl+=Math.hypot(x,y);gx+=x;gy+=y;n++}}
 const min=zs.reduce((a,b)=>Math.min(a,b)),max=zs.reduce((a,b)=>Math.max(a,b)),d=max-min,step=d<1.5?.25:d<4?.5:d<12?1:d<30?2:5,lv=[];let zmin=1/0,zmax=-1/0;for(const v of g.z)if(isFinite(v)){zmin=Math.min(zmin,v);zmax=Math.max(zmax,v)}
 for(let l=Math.ceil(zmin/step)*step;l<=zmax;l+=step)lv.push({z:l,L:contour(g,l+1e-6)});
 const slope=n?Math.hypot(gx,gy)/n*100:0,dir=['nord','nord-est','est','sud-est','sud','sud-ouest','ouest','nord-ouest'][(Math.round(Math.atan2(-gx,-gy)/(Math.PI/4))+8)%8];
 return{g,min,max,avg:zs.reduce((a,b)=>a+b,0)/zs.length,slope,slopeLoc:n?sl/n*100:0,dir,step,lv}}
// profils en travers passant par le centre
function profile(axis){const g=S.topo.g,b=bbox(union()),c=center(),o=[],a=axis?[c[0],b[1]-10]:[b[0]-10,c[1]],e=axis?[c[0],b[3]+10]:[b[2]+10,c[1]],n=120,l=Math.hypot(e[0]-a[0],e[1]-a[1]);
 for(let i=0;i<=n;i++){const p=[a[0]+(e[0]-a[0])*i/n,a[1]+(e[1]-a[1])*i/n],z=bil(g,p);if(isFinite(z))o.push({d:l*i/n/local(c).k,z,in:inP(p,union())})}return o}
async function wmsImg(layer,b,W,H,fmt='image/jpeg'){const m=Math.min(1,3800/Math.max(W,H));const r=await get(GEO+'/wms-r/wms?'+qs({SERVICE:'WMS',VERSION:'1.3.0',REQUEST:'GetMap',LAYERS:layer,STYLES:'',FORMAT:fmt,CRS:'EPSG:'+crs,BBOX:b.join(','),WIDTH:Math.round(W*m),HEIGHT:Math.round(H*m)}),{ms:60000}),bl=await r.blob();
 if(!/^image/.test(bl.type))throw new Error('fond de plan indisponible');return b64(bl)}
const b64=bl=>new Promise((r,j)=>{const f=new FileReader;f.onload=()=>r(f.result);f.onerror=()=>j(new Error('fichier illisible'));f.readAsDataURL(bl)});
const loadImg=src=>new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=()=>j(new Error('image illisible'));i.src=src});
async function shrink(src,max=1600,crop){const i=await loadImg(src),c=document.createElement('canvas');let sx=0,sy=0,sw=i.naturalWidth,sh=i.naturalHeight;
 if(crop!=null){sw=i.naturalWidth/4;sh=sw*.75;sx=((crop+360)%360)/360*i.naturalWidth;sy=(i.naturalHeight-sh)*.48} // vue 90° extraite d'un panorama 360°
 const k=Math.min(1,max/Math.max(sw,sh));c.width=Math.round(sw*k);c.height=Math.round(sh*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 if(crop!=null){const a=sx-sw/2,W=i.naturalWidth;for(const o of[-W,0,W])x.drawImage(i,0,sy,W,sh,(o-a)*k,0,W*k,sh*k)}else x.drawImage(i,0,0,c.width,c.height);return{src:c.toDataURL('image/jpeg',.86),w:c.width,h:c.height}}
const bearing=(a,b)=>{const r=Math.PI/180,x=(b[0]-a[0])*Math.cos(a[1]*r),y=b[1]-a[1];return(Math.atan2(x,y)/r+360)%360};
// points de vue sur la voie, face aux limites sur rue
function viewpoints(){const c=center(),v=(S.bd||[]).filter(e=>e.v),o=[];const pts=v.length?v.map(e=>[(e.a[0]+e.b[0])/2+e.out[0]*4,(e.a[1]+e.b[1])/2+e.out[1]*4]):[S.addr?fwd([S.addr.lon,S.addr.lat]):c];
 for(let i=0;i<4&&pts.length;i++){let best=pts[Math.floor(pts.length/2)],bd=-1;if(i)for(const p of pts){const d=Math.min(...o.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));if(d>bd){bd=d;best=p}}if(i&&bd<8)break;o.push(best)}return o.map(p=>inv(p))}
const svLink=()=>{const v=viewpoints()[0],h=Math.round(bearing(v,inv(center())));return'https://www.google.com/maps/@?'+qs({api:1,map_action:'pano',viewpoint:v[1].toFixed(6)+','+v[0].toFixed(6),heading:h})};
async function streetView(key){const T=inv(center()),B='https://maps.googleapis.com/maps/api/streetview',seen=new Set,out=[];
 for(const v of viewpoints()){const m=await json(B+'/metadata?'+qs({location:v[1]+','+v[0],radius:50,source:'outdoor',key}));if(m.status==='ZERO_RESULTS')continue;if(m.status!=='OK')throw new Error('Google refuse la demande : '+(m.error_message||m.status));if(seen.has(m.pano_id))continue;seen.add(m.pano_id);
  const L=[m.location.lng,m.location.lat],h=bearing(L,T);for(const[d,n]of out.length?[[0,'Vue vers le terrain']]:[[0,'Vue vers le terrain'],[-65,'Vue de la rue, à gauche'],[65,'Vue de la rue, à droite']]){const r=await get(B+'?'+qs({size:'640x480',pano:m.pano_id,heading:Math.round((h+d+360)%360),fov:80,pitch:3,key,return_error_code:'true'}));
   out.push({...await shrink(await b64(await r.blob())),cap:n,pos:L,head:(h+d+360)%360,by:'Google Street View'+(m.date?', '+m.date:'')+(m.copyright?' '+m.copyright:'')})}}return out}
async function panoramax(){const T=inv(center()),b=bbox(union()),m=35,a=inv([b[0]-m,b[1]-m]),e=inv([b[2]+m,b[3]+m]);
 const j=await json('https://api.panoramax.xyz/api/search?'+qs({bbox:[a[0],a[1],e[0],e[1]].map(v=>v.toFixed(6)).join(','),limit:200})),out=[],U=union();
 const l=(j.features||[]).map(f=>{const p=f.geometry.coordinates,q=fwd(p),fov=f.properties['pers:interior_orientation']?.field_of_view,az=f.properties['view:azimuth'],h=bearing(p,T),off=az==null?999:Math.abs((h-az+540)%360-180);let di=1/0;for(const r of U.flat())for(let i=1;i<r.length;i++)di=Math.min(di,dSeg(q,r[i-1],r[i]));return{f,p,q,h,az,di,pan:fov===360,off,date:f.properties.datetime||''}}).filter(o=>!inP(o.q,U)&&o.az!=null&&(o.pan||o.off<50)).sort((x,y)=>Math.round(x.di/6)-Math.round(y.di/6)||y.date.localeCompare(x.date));let bad=0;
 for(const o of l){if(out.length>=6||bad>5)break;if(out.some(x=>Math.hypot(x.q[0]-o.q[0],x.q[1]-o.q[1])<10))continue;const s=o.f.assets?.sd?.href||o.f.assets?.hd?.href;if(!s)continue;try{const im=await shrink(await b64(await(await get(s,{ms:20000},1)).blob()),1600,o.pan?180+o.h-o.az:null);out.push({...im,q:o.q,cap:'Vue vers le terrain',pos:o.p,head:o.pan?o.h:o.az,by:'Panoramax, '+(o.f.providers?.[0]?.name||'contributeur')+', '+o.date.slice(0,10)+(o.f.properties.license?', '+o.f.properties.license:'')})}catch(x){bad++}}
 if(!out.length&&bad)throw new Error('photos momentanément indisponibles');return out.map(({q,...r})=>r)}
// recul sur limites : le plus grand du minimum fixe et de la fraction de hauteur (ex. H/2)
const reculLim=()=>{const r=S.rules,H=+r.hf||+r.h||(+r.niv||0)*3;return Math.max(+r.rl||0,+r.rh>0?H/+r.rh:0)};
// calcul de capacité
function capacity(){const r=S.rules,n=k=>r[k]===''||r[k]==null||isNaN(+r[k])?null:+r[k],A=surf();if(!S.parcels.length)return null;
 const env=S.bd?.length&&(n('rv')!=null||n('rl')!=null||reculLim()>0)?envelope(S.parcels,S.bd,n('rv')||0,reculLim()):null,k2=local(center()).k**2;if(env)env.area/=k2;
 const cand=[['Terrain entier',A]];if(n('ces')!=null)cand.push(['Emprise au sol maximale du PLU',A*n('ces')/100]);if(n('pt')!=null)cand.push(['Emprise maximale hors pleine terre',A*(1-n('pt')/100)]);if(env)cand.push(['Reculs sur voie et limites'+(n('rl')==null&&!reculLim()?' (limites : non renseigné)':n('rv')==null?' (voie : non renseigné)':''),Math.min(env.area,A)]);
 const lim=cand.reduce((a,b)=>b[1]<a[1]?b:a),constrained=cand.length>1,lev=n('niv')??((n('hf')??n('h'))!=null?Math.max(1,Math.floor((n('hf')??n('h'))/3)):null);
 const sdp=constrained&&lev?lim[1]*lev*(n('kp')??85)/100:null,shab=sdp?sdp*(n('ks')??92)/100:null,log=shab&&n('sl')?Math.floor(shab/n('sl')):null;
 const pts=S.ctx.bat.length?sample(union(),2500):[],bb=S.ctx.bat.map(b=>({P:b.P,b:bbox(b.P)})),ex=pts.length?pts.filter(p=>bb.some(b=>inB(p,b.b)&&inP(p,b.P))).length/pts.length*A:0;
 return{A,env,cand,lim,constrained,lev,sdp,shab,log,park:log!=null&&n('st')!=null||sdp&&n('sm')?Math.max(log!=null&&n('st')!=null?Math.ceil(log*n('st')):0,sdp&&n('sm')?Math.ceil(sdp/n('sm')):0):null,exist:ex,pt:n('pt')!=null?A*n('pt')/100:null}}
// ce que donne la règle retenue sur ce terrain
function applied(k){const r=S.rules,n=f=>r[f]===''||r[f]==null||isNaN(+r[f])?null:+r[f],A=surf(),m=f=>n(f)!=null?nf(A*n(f)/100)+' m²':'';if(!A)return'';if(k==='emp')return m('ces')&&m('ces')+' max.';if(k==='ptt')return m('pt')&&m('pt')+' min.';if(k==='ev')return m('ev')&&m('ev')+' min.';if(k==='eco')return m('cbs')&&m('cbs')+' min.';if(k==='lim'&&n('rh')){const h=n('hf')??n('h');return h?'recul '+nf(Math.max(n('rl')||0,h/n('rh')),1)+' m min.':''}if(k==='voi')return n('rv')>0?'recul '+nf(n('rv'),n('rv')%1?1:0)+' m':'';if(k==='lim')return n('rl')>0?'recul '+nf(n('rl'),n('rl')%1?1:0)+' m':'';if(k==='hf')return n('hf')?nf(n('hf'),n('hf')%1?1:0)+' m':'';if(k==='ht')return n('h')?nf(n('h'),n('h')%1?1:0)+' m':'';if(k==='sta'){const c=capacity();return c?.park!=null?c.park+' places env.':''}return''}
