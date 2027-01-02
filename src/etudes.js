// ---- Mes études : sauvegarde automatique dans ce navigateur (IndexedDB)
// « meta » sert à la liste, « data » contient l'étude complète (même contenu que le fichier exporté)
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
let dbP=null;const db=()=>dbP=dbP||new Promise((ok,no)=>{const r=indexedDB.open('acdm',2);r.onupgradeneeded=()=>{const n=r.result.objectStoreNames;if(!n.contains('meta')){r.result.createObjectStore('meta',{keyPath:'id'});r.result.createObjectStore('data')}if(!n.contains('cfg'))r.result.createObjectStore('cfg')};r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();dbP=null};r.result.onclose=()=>{dbP=null};ok(r.result)};r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('base occupée'))}).catch(e=>{dbP=null;throw e});
// une opération = une transaction ; la réponse est donnée une fois tout écrit
const tx0=async(m,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction(['meta','data','cfg'],m),o={};t.oncomplete=()=>ok(o.v);t.onerror=t.onabort=()=>no(t.error||new Error('écriture refusée'));fn(t.objectStore('meta'),t.objectStore('data'),o,t.objectStore('cfg'))})};
const etu={list:()=>tx0('readonly',(m,d,o)=>{m.getAll().onsuccess=e=>o.v=e.target.result.sort((a,b)=>b.date-a.date)}),
 get:id=>tx0('readonly',(m,d,o)=>{o.v={};m.get(id).onsuccess=e=>o.v.meta=e.target.result;d.get(id).onsuccess=e=>o.v.data=e.target.result}),
 del:id=>tx0('readwrite',(m,d)=>{m.delete(id);d.delete(id)})};
let cur={id:null,rev:null,last:''},savT,savP=Promise.resolve(true),savKO=false;
// aucune saisie : simple recherche de terrain
const bare=()=>!(S.photos.length||['name','num','client','notes'].some(k=>S.project[k])||Object.entries(S.rules).some(([k,v])=>k!=='sc'&&!(S.auto[k]&&!S.auto[k].ok)&&(Array.isArray(v)?v.length:v)));
let etatT=['',false];const etat=(t,ko)=>{if(t!==undefined)etatT=[t,!!ko];const e=$('sav'),d=S.parcels.length&&!bare()||dir&&!dirOK?dirTxt():'';e.textContent=(etatT[0]+d).replace(/^ · /,'');e.className=etatT[1]||d&&(dirErr||!dirOK)?'ko':''};
function put(c,data,meta){return tx0('readwrite',(m,d,o)=>{m.getAll().onsuccess=e=>{const l=e.target.result,old=c.id&&l.find(x=>x.id===c.id);
  if(!c.id){const same=meta.bare&&l.find(x=>x.bare&&x.key===meta.key);c.id=same?same.id:uid()}
  let base=(old||l.find(x=>x.id===c.id))?.base??null;
  if(old&&old.rev!==c.rev){c.id=uid();base=null;toast('Cette étude a été modifiée ailleurs entre-temps : vos changements sont gardés dans une copie.',9000)}
  c.rev=uid();m.put({...meta,id:c.id,rev:c.rev,base});d.put(data,c.id)}})}
// enregistre tout de suite l'état affiché ; répond false si le navigateur refuse
function flush(){clearTimeout(savT);if(!S.parcels.length)return savP;const data=proj(),c=cur;if(data===c.last)return savP;c.last=data;
 const refs=S.parcels.map(p=>p.section.replace(/^0+/,'')+' '+(+p.numero)),meta={name:S.project.name||addrTxt()||'Terrain sans adresse',num:S.project.num||'',addr:S.project.name?addrTxt():'',com:S.parcels[0].commune||'',refs:refs.slice(0,3).join(', ')+(refs.length>3?'…':''),surf:surf(),pho:S.photos.length,key:S.parcels.map(p=>p.id).sort().join(),bare:bare(),date:Date.now()};
 return savP=savP.then(()=>put(c,data,meta)).then(()=>{savKO=false;if(c===cur){etat('Sauvegardé à '+new Date(meta.date).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));if(!S.parcels.length)recents()}if(navigator.storage?.persist&&!store.get('persist')){store.set('persist','1');navigator.storage.persist().catch(()=>{})}if(!meta.bare)dirSoon();return true},e=>{console.error(e);c.last='';if(!savKO)toast(/quota/i.test(e?.name)?'Espace plein : supprimez d\'anciennes études dans « Mes études », ou cliquez sur « Enregistrer » pour créer un fichier.':'Ce navigateur refuse la sauvegarde automatique. Cliquez sur « Enregistrer » pour garder votre étude dans un fichier.',12000);savKO=true;etat('Non sauvegardé',true);return false})}
const sched=()=>{clearTimeout(savT);savT=setTimeout(flush,400)};
for(const t of['input','change','click','drop','paste'])document.addEventListener(t,sched);
document.addEventListener('visibilitychange',()=>document.hidden&&flush());addEventListener('pagehide',flush);
addEventListener('beforeunload',e=>{flush();if(savKO&&S.parcels.length){e.preventDefault();e.returnValue=''}});
// nouveau dossier : le précédent est déjà rangé dans « Mes études »
const fresh=()=>{const a=S.project.author;if(cur.id||cur.last)Object.assign(S.project,{name:'',client:'',num:'',notes:'',author:a});cur={id:null,rev:null,last:''};etat('')};
function apply(j){if(j.v!==1||!Array.isArray(j.parcels)||!CRS[j.crs])throw new Error('format');const ph=(j.photos||[]).filter(p=>/^data:image\//.test(p.src));crs=j.crs;Object.assign(S,{project:j.project,addr:j.addr,parcels:j.parcels,photos:ph,rules:j.rules,regl:j.regl||null,auto:j.auto||{}});
 if(S.rules.t_hau){S.rules.t_ht=S.rules.t_ht||S.rules.t_hau;delete S.rules.t_hau}if(HFL.includes(S.auto.h?.lab)){S.rules.hf=S.rules.h;S.auto.hf=S.auto.h;delete S.auto.h;S.rules.h=''}document.activeElement?.blur()}
async function openEtu(id){if(id===cur.id){$('etu').close();return}if(!await flush()&&!confirm('L\'étude affichée n\'a pas pu être sauvegardée. L\'abandonner ?'))return;
 try{const r=await etu.get(id);if(!r.data)throw new Error('absente');apply(JSON.parse(r.data));cur={id,rev:r.meta.rev,last:r.data};etat('Étude reprise');$('qA').value='';$('etu').close();changed(true)}catch(e){console.error(e);toast('Cette étude n\'a pas pu être ouverte.')}}
async function openFile(txt){const j=JSON.parse(txt);if(j.v!==1||!Array.isArray(j.parcels)||!CRS[j.crs])throw 0;const sy=j.sync;if(sy){delete j.sync;txt=JSON.stringify(j)}if(!await flush()&&!confirm('L\'étude affichée n\'a pas pu être sauvegardée. L\'abandonner ?'))return;
 // fichier identique à une étude déjà rangée : on la reprend au lieu de la dédoubler
 let same=null;try{if(sy){const r=await etu.get(String(sy.id));if(r.meta&&r.meta.rev===sy.rev)same=r}const key=j.parcels.map(p=>p.id).sort().join();for(const m of(await etu.list()).filter(m=>m.key===key)){const r=await etu.get(m.id);if(r.data===txt){same=r;break}}}catch(e){}
 apply(j);cur=same?{id:same.meta.id,rev:same.meta.rev,last:same.data}:{id:null,rev:null,last:''};etat(same?'Étude reprise':'');$('etu').close();changed(true);sched()}
const quand=d=>{const x=new Date(d),j=new Date;const h=x.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});j.setHours(0,0,0,0);return x>=j?'aujourd\'hui à '+h:x>=j-864e5?'hier à '+h:x.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})};
const ligne=(m,full)=>`<li><button class="et" data-eo="${esc(m.id)}"><b>${esc((m.num?m.num+' – ':'')+m.name)}</b>${m.id===cur.id?' <span class="okc">(affichée)</span>':''}<span class="mut">${esc([m.addr||(m.name.includes(m.com)?'':m.com),m.refs,nf(m.surf)+' m²',m.pho?m.pho+' photo'+(m.pho>1?'s':''):''].filter(Boolean).join(' · '))}<br>Modifiée ${esc(quand(m.date))}</span></button>${full?`<button class="sm" data-ef="${esc(m.id)}">Fichier</button><button class="sm" data-ed="${esc(m.id)}">Supprimer</button>`:''}</li>`;
let etL=[];const etuUI=()=>{const q=nrm($('etQ').value.trim()),l=etL.filter(m=>!q||nrm([m.num,m.name,m.addr,m.com,m.refs].join(' ')).includes(q));$('etQ').hidden=etL.length<8;$('etL').innerHTML=l.map(m=>ligne(m,true)).join('')||`<li class="mut">${etL.length?'Aucune étude ne correspond.':'Aucune étude pour l\'instant. Chaque terrain recherché apparaîtra ici.'}</li>`};
async function etuShow(){await flush();$('etQ').value='';try{etL=await etu.list();etuUI()}catch(e){etL=[];$('etQ').hidden=true;$('etL').innerHTML='<li class="err">Ce navigateur ne permet pas la sauvegarde automatique (navigation privée ?). Utilisez « Enregistrer » et « Ouvrir ».</li>'}if(!$('etu').open)$('etu').showModal()}
// rappel des dernières études tant qu'aucun terrain n'est choisi
async function recents(){let l=[];try{l=await etu.list()}catch(e){}const e=$('rec');if(e&&!S.parcels.length)e.innerHTML=l.length?`<h2>Reprendre une étude</h2><ul class="etl">${l.slice(0,5).map(m=>ligne(m)).join('')}</ul>${l.length>5?'<button data-em="1">Toutes mes études</button>':''}`:''}
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-eo],[data-ef],[data-ed],[data-em]');if(!b)return;const d=b.dataset;
 if(d.em)return etuShow();if(d.eo)return openEtu(d.eo);
 try{if(d.ef){const r=await etu.get(d.ef);if(r.data)save(r.data,fname((r.meta.num?r.meta.num+'_':'')+r.meta.name)+'.json','application/json')}
 if(d.ed){const m=etL.find(x=>x.id===d.ed);const sy=dir&&m.base;if(!confirm('Supprimer l\'étude « '+m.name+' »'+(sy?' de tous vos ordinateurs ? Une copie restera dans le sous-dossier « Corbeille » de OneDrive.':' définitivement de cet appareil ?')))return;clearTimeout(savT);await savP;if(sy){const x=await cfg.get('dels')||{},f=(await etu.get(d.ed)).meta;x[d.ed]=f?.base||m.base;await cfg.set('dels',x)}await etu.del(d.ed);if(sy)dirSoon(300);
  if(cur.id===d.ed){newSite();S.parcels=[];S.addr=null;changed()}etL=await etu.list();etuUI();recents()}}catch(x){toast('Action impossible : '+(x?.message||'erreur'))}});
$('bEtu').onclick=etuShow;$('etX').onclick=()=>$('etu').close();$('etQ').oninput=etuUI;
$('etN').onclick=async()=>{if(!await flush()&&!confirm('L\'étude affichée n\'a pas pu être sauvegardée. L\'abandonner ?'))return;newSite();S.parcels=[];S.addr=null;$('qA').value='';changed();$('etu').close();msg('Saisissez l\'adresse ou la parcelle du nouveau terrain.');$('qA').focus()};
// passage au logiciel d'études de projet (version en ligne uniquement : même navigateur, mêmes études)
if(location.protocol!=='file:'){$('bPrj').hidden=false;$('bPrj').onclick=async()=>{if(!S.parcels.length)return location.href='projet/';if(rBusy)return toast('La lecture du règlement est en cours. Attendez la fin pour reprendre toutes les règles.');if(await flush()&&cur.id){const id=cur.id;if(dirWait)await dirSync();location.href='projet/#etude='+(cur.id||id)}else toast('L\'étude n\'a pas pu être sauvegardée. Cliquez sur « Enregistrer », puis ouvrez le fichier dans les études de projet.',9000)}}
render();recents();dirInit();
window.acdmOk=true;if(/n'a pas pu démarrer/.test($('blk').textContent))$('blk').hidden=true;
