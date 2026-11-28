/* MINEVORA WWW — launcher-matched website behavior. Browser-safe, no Windows-only actions. */
(()=>{'use strict';
// Preserve deep links from the former one-page MINEVORA website.
if(/\/v4\/(?:index\.html)?$/.test(location.pathname)&&location.hash){
 const map={'#kategorie-dodatkow':'dodatki/','#funkcje':'dodatki/','#ui26-funkcje':'dodatki/',
 '#skin-studio':'skin-studio/','#pvp-hud':'pvp-hud/','#serwery-minecraft':'serwery/',
 '#modpacki':'paczki/','#aktualizacja-15611':'pobierz/','#pobierz':'pobierz/','#poradnik':'poradnik/','#host':'host/'};
 const redirect=map[location.hash.toLowerCase()];
 if(redirect)location.replace(new URL(redirect,location.href).href);
}
const langSelect=document.getElementById('lang');
const text=(pl,en)=>document.documentElement.lang==='en'?en:pl;
function applyLang(lang){lang=lang==='en'?'en':'pl';document.documentElement.lang=lang;try{localStorage.setItem('minevora_site_language',lang);}catch(_){ }
 if(langSelect)langSelect.value=lang;
 for(const n of document.querySelectorAll('[data-pl][data-en]'))n.textContent=n.getAttribute('data-'+lang);
 for(const n of document.querySelectorAll('[data-placeholder-pl][data-placeholder-en]'))n.placeholder=n.getAttribute('data-placeholder-'+lang);
 document.dispatchEvent(new CustomEvent('minevora:languagechange'));
}
let chosen='pl';try{chosen=localStorage.getItem('minevora_site_language')||'pl';}catch(_){ }applyLang(chosen);
langSelect?.addEventListener('change',()=>applyLang(langSelect.value));
const iconBase=new URL('assets/rc32-hf29-source-icons.svg',document.querySelector('script[src*="launcher-site-rc32.js"]').src);
function icon(id){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.classList.add('rc32-icon');s.setAttribute('aria-hidden','true');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href',iconBase.href+'#'+id);s.append(u);return s;}
// Real projects only: Modrinth API. The website never claims to have installed anything.
const addons=document.getElementById('rc32-addons');
if(addons){const q=document.getElementById('addonSearch'),cat=document.getElementById('addonCategory'),version=document.getElementById('addonVersion');const more=document.getElementById('addonMore');let offset=0,req=0,category='mod',busy=false,controller=null;
 function setCat(next){category=next;for(const b of document.querySelectorAll('[data-addon-type]')){const active=b.dataset.addonType===category;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}offset=0;load(true)}
 for(const b of document.querySelectorAll('[data-addon-type]'))b.addEventListener('click',()=>setCat(b.dataset.addonType));
 async function load(reset){if(busy&&!reset)return;controller?.abort();controller=new AbortController();const current=++req;busy=true;more.disabled=true;const msg=document.getElementById('addonState');if(reset){offset=0;addons.replaceChildren();}msg.textContent=text('Pobieranie projektów z Modrinth…','Loading Modrinth projects…');
  const facets=[['project_type:'+category]];if(version.value.trim())facets.push(['versions:'+version.value.trim()]);const search=new URLSearchParams({limit:'20',offset:String(offset),index:'relevance',query:q.value.trim(),facets:JSON.stringify(facets)});
  try{const res=await fetch('https://api.modrinth.com/v2/search?'+search,{headers:{Accept:'application/json'},signal:controller.signal});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();if(current!==req)return;
   const hits=Array.isArray(data.hits)?data.hits:[];
   for(const hit of hits){const article=document.createElement('article');article.className='rc32-addonrow';const logo=document.createElement('img');logo.loading='lazy';logo.alt='';logo.src=hit.icon_url||'';logo.addEventListener('error',()=>{logo.src='';logo.style.opacity='0'});
    const info=document.createElement('div');const name=document.createElement('h3');name.textContent=String(hit.title||'Modrinth');const desc=document.createElement('p');desc.textContent=String(hit.description||'').slice(0,280);const meta=document.createElement('small');meta.textContent='Minecraft: '+(Array.isArray(hit.versions)?hit.versions.slice(0,3).join(', '):'—')+'  ·  '+text('Pobrania: ','Downloads: ')+Intl.NumberFormat(document.documentElement.lang).format(Number(hit.downloads)||0);info.append(name,desc,meta);
    const link=document.createElement('a');link.className='rc32-button';link.target='_blank';link.rel='noopener noreferrer';const slug=/^[\w.-]+$/.test(String(hit.slug))?hit.slug:'';link.href=slug?'https://modrinth.com/'+category+'/'+encodeURIComponent(slug):'https://modrinth.com/';link.textContent=text('＋ ZOBACZ','＋ VIEW');article.append(logo,info,link);addons.append(article);}
   offset+=hits.length;more.hidden=!hits.length||offset>=Number(data.total_hits||0);msg.textContent=text('Pokazano: ','Showing: ')+offset+' / '+(Number(data.total_hits)||0)+' — '+category.toUpperCase();
   if(!hits.length&&!offset){const div=document.createElement('p');div.className='rc32-empty';div.textContent=text('Brak wyników. Zmień filtry.','No results. Change filters.');addons.append(div);}
  }catch(err){if(err.name==='AbortError'||current!==req)return;msg.textContent=text('Nie udało się połączyć z Modrinth. Sprawdź połączenie i spróbuj ponownie.','Modrinth is unavailable. Check your connection and retry.');if(reset){const a=document.createElement('a');a.href='https://modrinth.com/mods';a.className='rc32-button';a.target='_blank';a.rel='noopener noreferrer';a.textContent='Modrinth';addons.append(a);}}
  finally{if(current===req){busy=false;more.disabled=false;}}
 }
 more.addEventListener('click',()=>load(false));
 let debounce;for(const el of [q,version])el.addEventListener(el===q?'input':'change',()=>{clearTimeout(debounce);debounce=setTimeout(()=>load(true),el===q?300:0)});
 if(document.visibilityState==='visible')requestAnimationFrame(()=>setCat('mod'));else document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setCat('mod')},{once:true});
}
const skinInput=document.getElementById('skinUpload');
if(skinInput){skinInput.addEventListener('change',()=>{const file=skinInput.files?.[0],stage=document.getElementById('skinStage'),canvas=document.getElementById('skinCanvas');if(!file||!stage||!canvas)return;const state=document.getElementById('skinFeedback');if(!/^image\/png$/.test(file.type)||file.size>1024*1024){state.textContent=text('Wybierz plik PNG mniejszy niż 1 MB.','Choose a PNG file smaller than 1 MB.');return;}
 const blob=URL.createObjectURL(file),image=new Image();image.onload=()=>{URL.revokeObjectURL(blob);if(image.width!==64||![32,64].includes(image.height)){state.textContent=text('Wymagany skin PNG 64×64 lub 64×32.','PNG skin must be 64×64 or 64×32.');return;}const ctx=canvas.getContext('2d');canvas.width=256;canvas.height=256;ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,256,256);ctx.drawImage(image,0,0,64,image.height,0,0,256,image.height*4);canvas.hidden=false;stage.querySelector('.rc32-skin-placeholder')?.setAttribute('hidden','');state.textContent=text('Podgląd lokalny: ','Local preview: ')+file.name;};image.onerror=()=>{URL.revokeObjectURL(blob);state.textContent=text('Nie można odczytać pliku PNG.','Could not read PNG file.');};image.src=blob;});}
const hud=document.getElementById('hudPreview');
if(hud){let order;const original=[...hud.children];try{order=JSON.parse(localStorage.getItem('minevora_site_hud_order')||'[]');}catch(_){order=[]}if(Array.isArray(order)){order.forEach(id=>{const child=original.find(e=>e.dataset.hud===id);if(child)hud.append(child);});}let dragging=null;
 for(const child of hud.children){child.draggable=true;child.addEventListener('dragstart',e=>{dragging=child;child.classList.add('dragging');e.dataTransfer.effectAllowed='move'});child.addEventListener('dragend',()=>child.classList.remove('dragging'));child.addEventListener('dragover',e=>{e.preventDefault();});child.addEventListener('drop',e=>{e.preventDefault();if(!dragging||dragging===child)return;const arr=[...hud.children];if(arr.indexOf(dragging)<arr.indexOf(child))child.after(dragging);else child.before(dragging);save();});}
 function save(){try{localStorage.setItem('minevora_site_hud_order',JSON.stringify([...hud.children].map(c=>c.dataset.hud)))}catch(_){}}
 document.getElementById('hudReset')?.addEventListener('click',()=>{original.forEach(c=>hud.append(c));save()});}
for(const form of document.querySelectorAll('[data-rc32-search-target]'))form.addEventListener('input',()=>{const target=document.querySelector(form.dataset.rc32SearchTarget);if(!target)return;const query=form.value.trim().toLowerCase();for(const row of target.querySelectorAll('[data-search]'))row.hidden=!!query&&!row.dataset.search.includes(query)});
})();
