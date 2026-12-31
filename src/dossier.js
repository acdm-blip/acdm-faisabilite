// ---- dossier OneDrive : un dossier du poste, synchronisé par OneDrive, choisi une fois (Chrome ou Edge sur ordinateur)
// Un fichier par étude, « Faisabilite_…__<id>.json ». rev = version, base = dernière version commune avec le dossier.
// Règle : on ne remplace que ce qui n'a pas été modifié ici ; sinon les deux versions sont gardées. Les suppressions vont dans « Corbeille ».
const FSA=!!window.showDirectoryPicker,NOMF=/__([a-z0-9]{10,60})\.json$/,NOMC=/__([a-z0-9]{10,60})[-\s(].*\.json$/;
let dir=null,dirOK=false,dirRun=null,dirAgain=false,dirT,dirErr='',dirAt=0,dirWait=false;
const cfg={get:k=>tx0('readonly',(m,d,o,c)=>{c.get(k).onsuccess=e=>o.v=e.target.result}),set:(k,v)=>tx0('readwrite',(m,d,o,c)=>{v==null?c.delete(k):c.put(v,k)})};
const dirTxt=()=>!dir?'':!dirOK?' · OneDrive à reconnecter':dirErr?' · OneDrive : erreur':dirWait?' · copie dans OneDrive…':' · copié dans OneDrive';
const cleanMeta=m=>{const s=k=>String(m?.[k]??'').slice(0,300),n=k=>+m?.[k]||0;return{name:s('name')||'Étude',num:s('num'),addr:s('addr'),com:s('com'),refs:s('refs'),surf:n('surf'),pho:n('pho'),key:String(m?.key??''),bare:!!m?.bare,date:n('date')||Date.now()}};
const ecrire=async(d,name,txt)=>{const h=await d.getFileHandle(name,{create:true}),w=await h.createWritable();try{await w.write(txt);await w.close()}catch(e){await w.abort?.().catch(()=>{});throw e}return h};
const jeter=async h=>{const t=await(await h.getFile()).text();await ecrire(await dir.getDirectoryHandle('Corbeille',{create:true}),h.name,t);await dir.removeEntry(h.name)};
const ajoutNom=(txt,suf)=>{const j=JSON.parse(txt);j.project=j.project||{};j.project.name=(j.project.name||j.addr?.label||j.parcels[0]?.commune||'Étude')+suf;return j};
// version du dossier vers cet appareil, seulement si l'étude locale n'a pas bougé entre-temps
async function recevoir(id,j,meta,rev,base,exp){if(j.v!==1||!Array.isArray(j.parcels)||!CRS[j.crs])return false;delete j.sync;const txt=JSON.stringify(j);
 const ok=await tx0('readwrite',(m,d,o)=>{m.get(id).onsuccess=e=>{if((e.target.result?.rev??null)!==exp)return;m.put({...meta,id,rev,base});d.put(txt,id);o.v=true}});
 if(ok&&cur.id===id&&proj()===cur.last){apply(JSON.parse(txt));cur={id,rev,last:txt};changed();toast('Étude mise à jour depuis OneDrive.')}return ok}
// l'étude locale devient une étude distincte
async function dedoubler(id,suf){const nid=uid(),r=await etu.get(id);if(!r.data)return;const j=suf?ajoutNom(r.data,suf):null,txt=j?JSON.stringify(j):r.data,rev=uid();
 const ok=await tx0('readwrite',(m,d,o)=>{m.get(id).onsuccess=e=>{if(e.target.result?.rev!==r.meta.rev)return;m.delete(id);d.delete(id);m.put({...r.meta,id:nid,rev,base:null,name:j?j.project.name:r.meta.name});d.put(txt,nid);o.v=true}});
 if(ok&&cur.id===id){const pur=proj()===cur.last;if(j)S.project.name=j.project.name;cur={id:nid,rev,last:pur?proj():''};render()}return ok}
async function envoyer(id,h,cache){const r=await etu.get(id);if(!r.data)return;const name=h?h.name:fname((r.meta.num?r.meta.num+'_':'')+r.meta.name)+'__'+id+'.json',meta=cleanMeta(r.meta),rev=r.meta.rev;
 const f=await(await ecrire(dir,name,r.data.slice(0,-1)+',"sync":'+JSON.stringify({id,rev,meta})+'}')).getFile();cache[name]={lm:f.lastModified,sz:f.size,id,rev,meta};
 await tx0('readwrite',(m)=>{m.get(id).onsuccess=e=>{const x=e.target.result;if(x)m.put({...x,base:rev})}})}
async function passe(){if(await dir.queryPermission({mode:'readwrite'})!=='granted'){dirOK=false;return}
 const cache=await cfg.get('cache')||{},dels=await cfg.get('dels')||{},dels0=JSON.stringify(dels),files=new Map,conf=[],bin=new Set,illis=new Set;let pb='';
 for await(const h of dir.values()){let m;if(h.kind==='directory'){if(h.name==='Corbeille')for await(const x of h.values())if(m=x.name.match(NOMF))bin.add(m[1])}else if(m=h.name.match(NOMF))files.set(m[1],h);else if(NOMC.test(h.name))conf.push(h)}
 const lire=async(h,full)=>{const f=await h.getFile(),c=cache[h.name];if(!full&&c&&c.lm===f.lastModified&&c.sz===f.size)return c;const j=JSON.parse(await f.text());if(!j.sync?.rev)return null;return{...(cache[h.name]={lm:f.lastModified,sz:f.size,id:String(j.sync.id),rev:String(j.sync.rev),meta:cleanMeta(j.sync.meta)}),j}};
 for(const h of conf)try{let r=await lire(h);if(!r)continue;const p=files.get(r.id),q=p&&await lire(p).catch(()=>null);if(p&&!q||q&&q.rev===r.rev)continue;const nid=(r.id+'c'+r.rev).slice(0,60);
   if(!files.has(nid)&&!bin.has(nid)&&!(await etu.get(nid)).meta){if(!r.j)r=await lire(h,true);const j=ajoutNom(JSON.stringify(r.j),' (autre version)');if(!await recevoir(nid,j,{...r.meta,name:j.project.name,bare:false},r.rev,null,null))continue}
   await jeter(h);delete cache[h.name]}catch(e){pb=e.message}
 const loc=new Map((await etu.list()).map(m=>[m.id,m]));
 for(const[id,h]of files)try{let r=await lire(h);if(!r){illis.add(id);continue}const L=loc.get(id);
   if(dels[id]){const same=dels[id]===r.rev;if(same)await jeter(h);delete dels[id];if(same){delete cache[h.name];bin.add(id);continue}}
   const full=async()=>r.j||(r=await lire(h,true)).j;
   if(!L)await recevoir(id,await full(),r.meta,r.rev,r.rev,null);
   else if(L.rev===r.rev){if(L.base!==r.rev)await tx0('readwrite',m=>{m.get(id).onsuccess=e=>{const x=e.target.result;if(x)m.put({...x,base:r.rev})}})}
   else if(L.base===r.rev)await envoyer(id,h,cache);
   else if(L.base===L.rev)await recevoir(id,await full(),r.meta,r.rev,r.rev,L.rev);
   else{const j=await full();if(await dedoubler(id,' (version de ce poste)')){await recevoir(id,j,r.meta,r.rev,r.rev,null);toast('Étude modifiée sur deux ordinateurs : les deux versions sont gardées dans « Mes études ».',12000)}}
  }catch(e){if(e.name==='NotAllowedError')throw e;console.error(h.name,e);illis.add(id);pb='« '+h.name+' » illisible pour l\'instant'}
 for(const L of await etu.list())if(!files.has(L.id)&&!illis.has(L.id)){
   if(bin.has(L.id)){if(L.base===L.rev&&cur.id!==L.id)await tx0('readwrite',(m,d)=>{m.get(L.id).onsuccess=e=>{if(e.target.result?.rev===L.rev){m.delete(L.id);d.delete(L.id)}}});else if(!(L.base===L.rev))await dedoubler(L.id)}
   else if(L.base!==L.rev&&(!L.bare||L.base))await envoyer(L.id,null,cache)}
 for(const L of await etu.list())if(!L.base&&!L.bare&&!files.has(L.id)&&!bin.has(L.id))await envoyer(L.id,null,cache);
 for(const n in cache)if(!files.has(cache[n].id)&&!loc.has(cache[n].id))delete cache[n];
 await cfg.set('cache',cache);if(JSON.stringify(dels)!==dels0)await cfg.set('dels',dels);dirErr=pb;dirAt=Date.now()}
function dirSync(){clearTimeout(dirT);dirT=null;if(!dir||!dirOK)return Promise.resolve();if(dirRun){dirAgain=true;return dirRun}
 const go=async l=>{if(l===null){dirAgain=true;return}try{await passe()}catch(e){console.error(e);if(e.name==='NotAllowedError')dirOK=false;dirErr=e.name==='NotFoundError'?'dossier introuvable, vérifiez OneDrive':e.message||'erreur'}};
 return dirRun=(navigator.locks?navigator.locks.request('acdm-dossier',{ifAvailable:true},go):go()).catch(e=>{dirErr=e.message}).then(async()=>{dirRun=null;if(!dirT&&!dirAgain)dirWait=false;if(dirAgain){dirAgain=false;clearTimeout(dirT);dirT=setTimeout(dirSync,1500)}await dirMaj()})}
const dirSoon=(ms=2500)=>{if(!dir||!dirOK)return;dirWait=true;etat();clearTimeout(dirT);dirT=setTimeout(dirSync,ms)};
async function dirMaj(){dirUI();etat();if($('etu').open)try{etL=await etu.list();etuUI()}catch(e){}recents()}
function dirUI(){const b=$('dirB'),d=$('dirI');b.hidden=!(dir&&!dirOK);
 d.innerHTML=!FSA?'<p class="mut"><b>OneDrive :</b> la synchronisation automatique fonctionne avec Chrome ou Edge sur ordinateur. Ici, utilisez « Fichier » ou « Ouvrir » avec un fichier rangé dans OneDrive.</p>':!dir?'<p><button data-dc="1">Choisir mon dossier OneDrive</button></p><p class="mut">Pour retrouver vos études sur tous vos ordinateurs, choisissez sur chacun le même dossier, situé dans OneDrive.</p>':`<p class="${dirErr?'err':'mut'}"><b>OneDrive :</b> dossier « ${esc(dir.name)} » ${!dirOK?'à reconnecter':dirErr?': '+esc(dirErr):dirAt?'vérifié à '+new Date(dirAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'connecté'}. ${dirOK?'<button class="sm" data-ds="1">Actualiser</button>':'<button class="sm" data-dr="1">Reconnecter</button>'}<button class="sm" data-dc="1">Changer</button><button class="sm" data-dx="1">Déconnecter</button></p>`}
async function dirPick(){let h;try{h=await showDirectoryPicker({id:'acdm',mode:'readwrite'})}catch(e){if(e.name!=='AbortError')toast('Dossier non accessible : '+e.message,9000);return}
 if(dirRun)await dirRun;const same=dir&&await dir.isSameEntry(h).catch(()=>false);
 if(!same)await tx0('readwrite',(m,d,o,c)=>{c.delete('cache');c.delete('dels');m.getAll().onsuccess=e=>e.target.result.forEach(x=>m.put({...x,base:null}))});
 await cfg.set('dir',h);dir=h;dirOK=await h.queryPermission({mode:'readwrite'})==='granted'||await h.requestPermission({mode:'readwrite'})==='granted';dirErr='';await flush();await dirSync();dirUI()}
async function dirInit(){try{if(FSA)dir=await cfg.get('dir')||null;if(dir)dirOK=await dir.queryPermission({mode:'readwrite'})==='granted'}catch(e){dir=null}dirUI();etat();if(dirOK)dirSync()}
document.addEventListener('click',async e=>{const d=e.target.dataset||{};try{if(d.dc)await dirPick();if(d.ds)await dirSync();
 if(d.dr){dirOK=await dir.requestPermission({mode:'readwrite'})==='granted';dirErr='';dirUI();etat();if(dirOK)await dirSync();else toast('Accès au dossier OneDrive non autorisé.')}
 if(d.dx&&confirm('Arrêter la copie dans OneDrive sur cet ordinateur ? Vos études restent ici et dans le dossier.')){clearTimeout(dirT);await cfg.set('dir',null);dir=null;dirOK=dirWait=false;dirErr='';dirUI();etat()}}catch(x){console.error(x);toast('OneDrive : '+x.message,9000)}});
setInterval(()=>{if(!document.hidden)dirSync()},30000);addEventListener('focus',()=>dirSync());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirWait)dirSync()});
addEventListener('beforeunload',e=>{if(dir&&dirOK&&dirWait&&!dirErr){dirSync();e.preventDefault();e.returnValue=''}});
