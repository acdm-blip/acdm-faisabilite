// Géométrie : projections, polygones, courbes de niveau, reculs, DXF
const CRS={2154:'+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +units=m +no_defs',
2975:'+proj=utm +zone=40 +south +ellps=GRS80 +units=m +no_defs',5490:'+proj=utm +zone=20 +ellps=GRS80 +units=m +no_defs',
2972:'+proj=utm +zone=22 +ellps=GRS80 +units=m +no_defs',4471:'+proj=utm +zone=38 +south +ellps=GRS80 +units=m +no_defs'};
const CRSN={2154:'Lambert 93',2975:'RGR92 / UTM 40S',5490:'RGAF09 / UTM 20N',2972:'RGFG95 / UTM 22N',4471:'RGM04 / UTM 38S'};
const crsFor=(lon,lat)=>lon>54&&lon<57?2975:lon>43&&lon<47&&lat<0?4471:lon<-50&&lon>-56&&lat<10?2972:lon<-55?5490:2154;
let crs=2154;
const fwd=p=>proj4(CRS[crs]).forward([p[0],p[1]]), inv=p=>proj4(CRS[crs]).inverse([p[0],p[1]]);
const ccZone=lat=>Math.min(50,Math.max(42,Math.round(lat)));
const ccDef=z=>`+proj=lcc +lat_0=${z} +lon_0=3 +lat_1=${z-.75} +lat_2=${z+.75} +x_0=1700000 +y_0=${(z-41)*1e6+2e5} +ellps=GRS80 +units=m +no_defs`;
// facteur d'échelle local (distance projetée / distance réelle) et direction du nord géographique
function local(c){const g=inv(c),r=g[1]*Math.PI/180,a=6378137,e2=.00669438,w=1-e2*Math.sin(r)**2,M=a*(1-e2)/w**1.5,d=.001,n=fwd([g[0],g[1]+d]);
 return{k:Math.hypot(n[0]-c[0],n[1]-c[1])/(M*d*Math.PI/180),north:Math.atan2(n[0]-c[0],n[1]-c[1])}}
// géométrie GeoJSON -> liste de polygones [anneaux]
const polys=g=>!g?[]:g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:g.type==='GeometryCollection'?g.geometries.flatMap(polys):[];
const lines=g=>!g?[]:g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:polys(g).flat();
const ringA=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=(r[j][0]-r[0][0])*(r[i][1]-r[0][1])-(r[i][0]-r[0][0])*(r[j][1]-r[0][1]);return s/2};
const area=P=>P.reduce((s,p)=>s+p.reduce((t,r,i)=>t+(i?-1:1)*Math.abs(ringA(r)),0),0);
const inRing=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};
const inP=(p,P)=>P.some(rs=>rs.reduce((c,r)=>inRing(p,r)?!c:c,false));
const bbox=P=>{const b=[1/0,1/0,-1/0,-1/0];for(const p of P)for(const r of p)for(const q of r){b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[0]);b[3]=Math.max(b[3],q[1])}return b};
const inB=(p,b)=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
const mid=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2];
// grille de points à l'intérieur (≈ n points)
function sample(P,n=1500){const b=bbox(P),s=Math.max(.2,Math.sqrt(area(P)/n)),o=[];for(let y=b[1]+s/2;y<b[3];y+=s)for(let x=b[0]+s/2;x<b[2];x+=s)if(inP([x,y],P))o.push([x,y]);return o}
// point d'étiquette : point intérieur le plus éloigné des bords
function labelPt(p){const b=bbox([p]);let best=mid(b),bd=-1;for(let i=1;i<10;i++)for(let j=1;j<10;j++){const q=[b[0]+(b[2]-b[0])*i/10,b[1]+(b[3]-b[1])*j/10];if(!inP(q,[p]))continue;let d=1/0;for(const r of p)for(let k=1;k<r.length;k++)d=Math.min(d,dSeg(q,r[k-1],r[k]));if(d>bd){bd=d;best=q}}return Object.assign(best,{r:Math.max(bd,0)})}
const dSeg=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/l)):0;return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)};
// courbes de niveau (marching squares) ; g={x,y,s,nx,ny,z:Float64Array}
function contour(g,L){const seg=[],Z=(i,j)=>g.z[j*g.nx+i],P=(i,j)=>[g.x+i*g.s,g.y+j*g.s],
 I=(a,b,za,zb)=>{const t=(L-za)/(zb-za);return[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]};
 for(let j=0;j<g.ny-1;j++)for(let i=0;i<g.nx-1;i++){const c=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],z=c.map(q=>Z(...q));if(z.some(v=>!isFinite(v)))continue;const e=[];
  for(let k=0;k<4;k++){const m=(k+1)%4;if((z[k]>=L)!==(z[m]>=L))e.push(k<2?I(P(...c[k]),P(...c[m]),z[k],z[m]):I(P(...c[m]),P(...c[k]),z[m],z[k]))}
  if(e.length===2)seg.push(e);else if(e.length===4){const m=(z[0]+z[1]+z[2]+z[3])/4>=L;(z[0]>=L)===m?seg.push([e[0],e[1]],[e[2],e[3]]):seg.push([e[3],e[0]],[e[1],e[2]])}}
 return chain(seg)}
function chain(seg){const key=p=>p[0].toFixed(3)+','+p[1].toFixed(3),M=new Map(),used=new Set(),out=[];
 seg.forEach((s,i)=>s.forEach(p=>{const k=key(p);M.has(k)?M.get(k).push(i):M.set(k,[i])}));
 seg.forEach((s,i)=>{if(used.has(i))return;used.add(i);const l=[s[0],s[1]];
  for(const end of[1,0])for(;;){const p=end?l[l.length-1]:l[0],n=(M.get(key(p))||[]).find(k=>!used.has(k));if(n===undefined)break;used.add(n);const q=key(seg[n][0])===key(p)?seg[n][1]:seg[n][0];end?l.push(q):l.unshift(q)}
  out.push(l)});return out}
// limites de l'unité foncière : morceaux classés « voie » (domaine public non cadastré) ou « lim » (séparative)
function bounds(sel,ctx){const all=sel.map(f=>f.P),near=ctx.map(f=>({P:f.P,b:bbox(f.P)})),out=[];let per=0;
 for(const P of all)for(const p of P)for(const r of p)for(let i=1;i<r.length;i++)per+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);
 const st=Math.max(1,per/1500);
 all.forEach((P,pi)=>{for(const p of P)for(const r of p)for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6)continue;const n=Math.ceil(l/st),nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;
  for(let k=0;k<n;k++){const A=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],B=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],m=[(A[0]+B[0])/2,(A[1]+B[1])/2];
   const o=inP([m[0]+nx*.05,m[1]+ny*.05],[...P])?-1:1,q=d=>[m[0]+o*nx*d,m[1]+o*ny*d];
   if(all.some((Q,qi)=>qi!==pi&&inP(q(.15),Q)))continue;
   const v=!near.some(f=>{const t=q(1);return inB(t,f.b)&&inP(t,f.P)});
   out.push({a:A,b:B,v,out:[o*nx,o*ny]})}}});
 const ang=(p,q)=>Math.atan2(q.b[1]-q.a[1],q.b[0]-q.a[0])-Math.atan2(p.b[1]-p.a[1],p.b[0]-p.a[0]);
 // regroupement en côtés, pour correction manuelle
 let id='';out.forEach((e,i)=>{const p=out[i-1];if(!p||p.v!==e.v||Math.hypot(p.b[0]-e.a[0],p.b[1]-e.a[1])>.01||Math.cos(ang(p,e))<.94)id=e.a.map(v=>v.toFixed(1)).join('/');e.side=id});return out}
const applyFlip=(bd,flip)=>{for(const e of bd){e.auto??=e.v;e.v=(flip||[]).includes(e.side)?!e.auto:e.auto}return bd}
// emprise constructible théorique après reculs
function envelope(sel,bd,rv,rl){const P=sel.flatMap(f=>f.P),b=bbox(P),s=Math.max(.15,Math.max(b[2]-b[0],b[3]-b[1])/180),g={x:b[0]-2*s,y:b[1]-2*s,s,nx:Math.ceil((b[2]-b[0])/s)+5,ny:Math.ceil((b[3]-b[1])/s)+5};
 g.z=new Float64Array(g.nx*g.ny);let n=0;
 for(let j=0;j<g.ny;j++)for(let i=0;i<g.nx;i++){const p=[g.x+i*s,g.y+j*s];let v;if(!inP(p,P)){let d=1/0;for(const e of bd)d=Math.min(d,dSeg(p,e.a,e.b));v=-Math.max(d,.001)-(Math.min(rv,rl))}else{v=1/0;for(const e of bd)v=Math.min(v,dSeg(p,e.a,e.b)-(e.v?rv:rl))}g.z[j*g.nx+i]=v;
  // surface : fraction de cellule couverte
  if(isFinite(v))n+=Math.max(0,Math.min(1,.5+v/s))}
 return{area:n*s*s,loops:contour(g,1e-6).filter(l=>l.length>3)}}
const bil=(g,p)=>{const u=(p[0]-g.x)/g.s,v=(p[1]-g.y)/g.s,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=g.nx-1||j>=g.ny-1)return NaN;const a=u-i,b=v-j,z=(m,n)=>g.z[n*g.nx+m];return z(i,j)*(1-a)*(1-b)+z(i+1,j)*a*(1-b)+z(i,j+1)*(1-a)*b+z(i+1,j+1)*a*b};
// lissage (moyenne glissante ≈ 6 m) : efface les marches du modèle numérique
function smooth(g,r){const R=Math.max(1,Math.round(r/g.s)),pass=(z,dx,dy)=>z.map((v,k)=>{if(!isFinite(v))return v;const i=k%g.nx,j=Math.floor(k/g.nx);let s=0,n=0;const m=Math.min(R,dx?Math.min(i,g.nx-1-i):Math.min(j,g.ny-1-j));for(let t=-m;t<=m;t++){const q=z[(j+t*dy)*g.nx+i+t*dx];if(isFinite(q)){s+=q;n++}}return s/n});let z=g.z;for(let i=0;i<2;i++)z=pass(pass(z,1,0),0,1);return z}
// DXF R12 (compatible AutoCAD, ArchiCAD, Revit, SketchUp…), Windows-1252
function dxf(ents,layers){const o=[];const w=(...a)=>{for(let i=0;i<a.length;i+=2)o.push(a[i],a[i+1])};
 w(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$DWGCODEPAGE',3,'ANSI_1252',0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,1,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,0,0,'ENDTAB',0,'TABLE',2,'LAYER',70,layers.length);
 for(const[l,c]of layers)w(0,'LAYER',2,l,70,0,62,c,6,'CONTINUOUS');w(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 const n=v=>v.toFixed(3);
 for(const e of ents){if(e.t==='pl'){w(0,'POLYLINE',8,e.l,66,1,10,'0.0',20,'0.0',30,n(e.z||0),70,e.c?1:0);for(const p of e.p)w(0,'VERTEX',8,e.l,10,n(p[0]),20,n(p[1]),30,n(e.z||0));w(0,'SEQEND',8,e.l)}
  else if(e.t==='pt')w(0,'POINT',8,e.l,10,n(e.p[0]),20,n(e.p[1]),30,n(e.z||0));
  else w(0,'TEXT',8,e.l,10,n(e.p[0]),20,n(e.p[1]),30,'0.0',40,e.h||1,1,String(e.s).replace(/[\r\n]/g,' '))}
 w(0,'ENDSEC',0,'EOF');const s=o.join('\r\n')+'\r\n',u=new Uint8Array(s.length);for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);u[i]=c<256?c:63}return u}
