const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let toastT;const toast=(m,t=5000)=>{$('toast').textContent=m;clearTimeout(toastT);if(t)toastT=setTimeout(()=>$('toast').textContent='',t)};
const store={get:k=>{try{return localStorage.getItem('acdm.'+k)}catch(e){return null}}}; // logo de l'agence, réglé dans l'outil d'urbanisme
