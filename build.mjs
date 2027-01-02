import fs from 'fs';import esbuild from 'esbuild';
const r=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8'), safe=s=>s.replace(/<\/script/gi,'<\\/script').replace(/\/\/# sourceMappingURL.*$/gm,'');
const css=r('node_modules/leaflet/dist/leaflet.css').replace(/url\(images[^)]*\)/g,'none')+r('src/style.css');
const js=['node_modules/leaflet/dist/leaflet.js','node_modules/jspdf/dist/jspdf.umd.min.js','node_modules/proj4/dist/proj4.js','node_modules/fflate/umd/index.js','node_modules/pdfjs-dist/legacy/build/pdf.min.js','src/geo.js','src/data.js','src/regl.js','src/pdf.js','src/app.js','src/dossier.js','src/etudes.js'];
let h=r('src/index.html').replace('/*CSS*/',()=>css).replace('<!--JS-->',()=>js.map(f=>'<script>'+safe(f.includes('pdfjs')?r(f):esbuild.transformSync(r(f),{target:['es2018'],minifyWhitespace:f.startsWith('node_modules'),charset:'utf8'}).code)+'</script>').join('\n')+'\n<script type="text/plain" id="pdfworker">'+safe(r('node_modules/pdfjs-dist/legacy/build/pdf.worker.min.js'))+'</script>');
fs.writeFileSync(new URL('ACDM-Faisabilite.html',import.meta.url),h);console.log((h.length/1e6).toFixed(2)+' Mo');

// version en ligne (dossier docs/, publié par GitHub Pages ou tout hébergeur)
fs.mkdirSync(new URL('docs/',import.meta.url),{recursive:true});const w=(f,c)=>fs.writeFileSync(new URL('docs/'+f,import.meta.url),c);
w('index.html',h.replace('<!--WEB-->','<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png">'));
w('manifest.webmanifest',JSON.stringify({name:'ACDM – Études de faisabilité',short_name:'Faisabilité',lang:'fr',start_url:'./',display:'standalone',background_color:'#f4f5f5',theme_color:'#1d2126',icons:[{src:'icon.png',sizes:'512x512',type:'image/png'}]}));
w('robots.txt','User-agent: *\nDisallow: /\n');w('.nojekyll','');

// logiciel d'études de projet (docs/projet/), qui reprend les études de l'outil d'urbanisme
const tr=f=>safe(esbuild.transformSync(r(f),{target:['es2018'],minifyWhitespace:f.startsWith('node_modules'),charset:'utf8'}).code);
const pj=['node_modules/jspdf/dist/jspdf.umd.min.js','node_modules/proj4/dist/proj4.js','node_modules/polygon-clipping/dist/polygon-clipping.umd.min.js','src/projet/base.js','src/projet/polices.js','src/geo.js','src/data.js','src/pdf.js'],mo='<script>'+tr('src/projet/moteur.js')+'</script>';
// le fil de calcul reçoit la géométrie et le moteur, lus dans la page
const gm='<script type="text/plain" id="moteurW">'+tr('src/geo.js')+tr('src/projet/moteur.js')+'</script>';
let q=r('src/projet/index.html').replace('/*CSS*/',()=>r('src/style.css')+r('src/projet/style.css')).replace('<!--JS-->',()=>pj.map(f=>'<script>'+tr(f)+'</script>').join('\n')+mo+gm+['dessin','plan','paysage','reculs','coupe','topo','contexte','etage','maison','giration','axono','docs','app'].map(f=>'<script>'+tr('src/projet/'+f+'.js')+'</script>').join('\n'));
fs.writeFileSync(new URL('ACDM-Projets.html',import.meta.url),q);fs.mkdirSync(new URL('docs/projet/',import.meta.url),{recursive:true});
w('projet/index.html',q.replace('<!--WEB-->','<link rel="icon" href="../icon.png"><link rel="apple-touch-icon" href="../icon.png">'));console.log('projet : '+(q.length/1e6).toFixed(2)+' Mo');
