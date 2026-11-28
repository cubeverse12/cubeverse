/* MINEVORA RC32 — standalone, offline-friendly, local-only Minecraft 3D skin studio.
   No external libraries, no remote skin upload, no Microsoft profile changes.
   3D view uses projected textured cuboids, not a flattened atlas preview. */
(()=>{'use strict';
const root=document.querySelector('[data-skin3d]');if(!root)return;
const $=id=>root.querySelector('#'+id);
const ui={canvas:$('mv3d-canvas'),gallery:$('mv3d-gallery'),upload:$('mv3d-upload'),name:$('mv3d-name'),status:$('mv3d-status'),delete:$('mv3d-delete'),restore:$('mv3d-restore'),zoom:$('mv3d-zoom'),model:$('mv3d-model'),reset:$('mv3d-reset'),left:$('mv3d-left'),right:$('mv3d-right'),count:$('mv3d-count')};
const tr=(pl,en)=>document.documentElement.lang==='en'?en:pl;
const DB_NAME='minevora-rc32-skin-library',STORES=['skins','trash'];
let db=null,items=[],selection=null,texture=null,renderQueued=false,yaw=-0.44,pitch=0.12,zoom=1,loadEpoch=0,drag=null;
const ctx=ui.canvas.getContext('2d',{alpha:false});
const say=(pl,en=pl)=>{ui.status.textContent=tr(pl,en)};
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('IndexedDB request failed'));});
const txDone=t=>new Promise((resolve,reject)=>{t.oncomplete=resolve;t.onerror=()=>reject(t.error||Error('Database transaction failed'));t.onabort=()=>reject(t.error||Error('Database transaction aborted'));});
async function openDB(){return new Promise((resolve,reject)=>{if(!('indexedDB' in window)){reject(Error('No IndexedDB'));return;}const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>{const d=r.result;for(const name of STORES)if(!d.objectStoreNames.contains(name))d.createObjectStore(name,{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('Cannot open database'));r.onblocked=()=>reject(Error('Database blocked in another tab'));});}
async function all(store){const t=db.transaction(store,'readonly');return req(t.objectStore(store).getAll());}
async function put(store,data){const t=db.transaction(store,'readwrite');t.objectStore(store).put(data);await txDone(t);}
async function deleteFrom(store,id){const t=db.transaction(store,'readwrite');t.objectStore(store).delete(id);await txDone(t);}
function updateButtons(){ui.delete.disabled=!selection;ui.restore.disabled=!db;ui.name.textContent=selection?.name||tr('Podgląd domyślny','Default preview');ui.count.textContent=tr(`${items.length} zapisanych skinów`,`${items.length} saved skins`);}
function generatedSkin(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,64,64);const tile=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
// Local preview-only demonstrator, never added to a user's saved library.
for(const [x,y,w,h,color] of [[8,0,8,8,'#603b27'],[16,0,8,8,'#68442e'],[8,8,8,8,'#ca9869'],[0,8,8,8,'#bd8152'],[16,8,8,8,'#be885c'],[24,8,8,8,'#9a694b'],[20,16,8,4,'#386994'],[20,20,8,12,'#3678aa'],[32,20,8,12,'#27577e'],[16,20,4,12,'#3678aa'],[28,20,4,12,'#27577e'],[44,16,4,4,'#be8659'],[44,20,4,12,'#ca9465'],[52,20,4,12,'#c68e60'],[36,48,4,4,'#ba8256'],[36,52,4,12,'#bd8355'],[44,52,4,12,'#ba8256'],[4,16,4,4,'#26344c'],[4,20,4,12,'#313e59'],[12,20,4,12,'#283750'],[20,48,4,4,'#283650'],[20,52,4,12,'#313e59'],[28,52,4,12,'#29364d']])tile(x,y,w,h,color);
for(let y=8;y<12;y++)tile(8,y,8,1,'#553725');tile(10,12,2,1,'#f4f9f5');tile(14,12,2,1,'#f4f9f5');tile(11,12,1,1,'#3e8bca');tile(15,12,1,1,'#3e8bca');return c;}
function normalize(image){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.clearRect(0,0,64,64);g.drawImage(image,0,0,image.width,image.height,0,0,64,image.height===32?32:64);
if(image.height===32){for(const [sx,sy,w,h,dx,dy] of [[40,16,16,16,32,48],[0,16,16,16,16,48]]){g.save();g.translate(dx+w,dy);g.scale(-1,1);g.drawImage(c,sx,sy,w,h,0,0,w,h);g.restore();}}return c;}
function pngFile(file){return new Promise((resolve,reject)=>{if(!file||file.size>4_000_000||file.size<32||!file.name.toLowerCase().endsWith('.png')){reject(Error('Invalid PNG size or extension'));return;}const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);if(![[64,64],[64,32],[128,128]].some(([w,h])=>img.width===w&&img.height===h)){reject(Error('Unsupported dimensions'));return;}resolve(normalize(img));};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Image decode failed'));};img.src=url;});}
const mapping={
 head:{front:[8,8,8,8],back:[24,8,8,8],right:[0,8,8,8],left:[16,8,8,8],top:[8,0,8,8],bottom:[16,0,8,8]},
 hat:{front:[40,8,8,8],back:[56,8,8,8],right:[32,8,8,8],left:[48,8,8,8],top:[40,0,8,8],bottom:[48,0,8,8]},
 body:{front:[20,20,8,12],back:[32,20,8,12],right:[16,20,4,12],left:[28,20,4,12],top:[20,16,8,4],bottom:[28,16,8,4]},
 jacket:{front:[20,36,8,12],back:[32,36,8,12],right:[16,36,4,12],left:[28,36,4,12],top:[20,32,8,4],bottom:[28,32,8,4]},
 rightArm:{front:[44,20,4,12],back:[52,20,4,12],right:[40,20,4,12],left:[48,20,4,12],top:[44,16,4,4],bottom:[48,16,4,4]},
 rightSleeve:{front:[44,36,4,12],back:[52,36,4,12],right:[40,36,4,12],left:[48,36,4,12],top:[44,32,4,4],bottom:[48,32,4,4]},
 leftArm:{front:[36,52,4,12],back:[44,52,4,12],right:[32,52,4,12],left:[40,52,4,12],top:[36,48,4,4],bottom:[40,48,4,4]},
 leftSleeve:{front:[52,52,4,12],back:[60,52,4,12],right:[48,52,4,12],left:[56,52,4,12],top:[52,48,4,4],bottom:[56,48,4,4]},
 rightLeg:{front:[4,20,4,12],back:[12,20,4,12],right:[0,20,4,12],left:[8,20,4,12],top:[4,16,4,4],bottom:[8,16,4,4]},
 rightPants:{front:[4,36,4,12],back:[12,36,4,12],right:[0,36,4,12],left:[8,36,4,12],top:[4,32,4,4],bottom:[8,32,4,4]},
 leftLeg:{front:[20,52,4,12],back:[28,52,4,12],right:[16,52,4,12],left:[24,52,4,12],top:[20,48,4,4],bottom:[24,48,4,4]},
 leftPants:{front:[4,52,4,12],back:[12,52,4,12],right:[0,52,4,12],left:[8,52,4,12],top:[4,48,4,4],bottom:[8,48,4,4]}
};
const faces={front:(a,b)=>[[-a,b,1],[a,b,1],[a,-b,1],[-a,-b,1]],back:(a,b)=>[[a,b,-1],[-a,b,-1],[-a,-b,-1],[a,-b,-1]],right:(a,b)=>[[a,b,1],[a,b,-1],[a,-b,-1],[a,-b,1]],left:(a,b)=>[[-a,b,-1],[-a,b,1],[-a,-b,1],[-a,-b,-1]],top:(a,b)=>[[-a,b,-1],[a,b,-1],[a,b,1],[-a,b,1]],bottom:(a,b)=>[[-a,-b,1],[a,-b,1],[a,-b,-1],[-a,-b,-1]]};
// Map each texel using an affine transform on each triangle of the projected face.
function triangle(c,img,points,uv){const a=points[0],b=points[1],d=points[2],ta=uv[0],tb=uv[1],td=uv[2];const det=(tb[0]-ta[0])*(td[1]-ta[1])-(td[0]-ta[0])*(tb[1]-ta[1]);if(Math.abs(det)<1e-8)return;
const t00=((b.x-a.x)*(td[1]-ta[1])-(d.x-a.x)*(tb[1]-ta[1]))/det;
const t01=((d.x-a.x)*(tb[0]-ta[0])-(b.x-a.x)*(td[0]-ta[0]))/det;
const t10=((b.y-a.y)*(td[1]-ta[1])-(d.y-a.y)*(tb[1]-ta[1]))/det;
const t11=((d.y-a.y)*(tb[0]-ta[0])-(b.y-a.y)*(td[0]-ta[0]))/det;
const t02=a.x-t00*ta[0]-t01*ta[1],t12=a.y-t10*ta[0]-t11*ta[1];
c.save();c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.closePath();c.clip();c.transform(t00,t10,t01,t11,t02,t12);c.drawImage(img,0,0);c.restore();}
function faceDrawing(c,img,pts,u){const [x,y,w,h]=u; // UV quad, split to two triangles
const uv=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
triangle(c,img,[pts[0],pts[1],pts[2]],[uv[0],uv[1],uv[2]]);
triangle(c,img,[pts[0],pts[2],pts[3]],[uv[0],uv[2],uv[3]]);}
function render(){renderQueued=false;const rect=ui.canvas.getBoundingClientRect();const w=Math.max(260,Math.round(rect.width)),h=Math.max(310,Math.round(rect.height)),dpr=Math.min(2,window.devicePixelRatio||1);if(ui.canvas.width!==Math.round(w*dpr)||ui.canvas.height!==Math.round(h*dpr)){ui.canvas.width=Math.round(w*dpr);ui.canvas.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#121f18';ctx.fillRect(0,0,w,h);
ctx.strokeStyle='#314c38';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(w*.13,h*.9);ctx.lineTo(w*.87,h*.9);ctx.stroke();
const src=texture||generatedSkin();ctx.imageSmoothingEnabled=false;
const scale=Math.min((w*.69)/19,(h*.79)/37)*zoom;
const model=ui.model.value;const armWidth=model==='alex'?3:4;const parts=[
 ['head',0,28,0,8,8,8,0],['body',0,18,0,8,12,4,0],['rightArm',-(4+armWidth/2),18,0,armWidth,12,4,0],['leftArm',4+armWidth/2,18,0,armWidth,12,4,0],['rightLeg',-2,6,0,4,12,4,0],['leftLeg',2,6,0,4,12,4,0],
 ['hat',0,28,0,8.7,8.7,8.7,1],['jacket',0,18,0,8.45,12.45,4.45,1],['rightSleeve',-(4+armWidth/2),18,0,armWidth+.3,12.3,4.3,1],['leftSleeve',4+armWidth/2,18,0,armWidth+.3,12.3,4.3,1],['rightPants',-2,6,0,4.25,12.25,4.25,1],['leftPants',2,6,0,4.25,12.25,4.25,1]];
const cos=Math.cos(yaw),sin=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
function project(p){const [x,y,z]=p,xr=x*cos+z*sin,zr=z*cos-x*sin;return {x:w/2+xr*scale,y:h*.91-(y*cp-zr*sp)*scale,d:zr*cp+y*sp};}
const queue=[];
for(const [type,cx,cy,cz,bw,bh,bd,outer] of parts){const slimBase={rightArm:[44,16],rightSleeve:[44,32],leftArm:[36,48],leftSleeve:[52,48]};
 const xy=ui.model.value==='alex'?slimBase[type]:null;
 const tex=xy?((x,y)=>({top:[x,y,3,4],bottom:[x+3,y,3,4],right:[x-4,y+4,4,12],front:[x,y+4,3,12],left:[x+3,y+4,4,12],back:[x+7,y+4,3,12]}))(...xy):mapping[type],a=bw/2,b=bh/2;
for(const [side,func] of Object.entries(faces)){const uv=tex[side];if(!uv)continue;
const vertex=func(a,b).map(([x,y,z])=>project([x+cx,y+cy,z*bd/2+cz]));
// Face normal test in camera space. Draw only front-facing surfaces.
const A=vertex[0],B=vertex[1],C=vertex[2],cross=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);if(cross<0.01)continue;
// Skip fully transparent outer textures. For textured skin layers, drawImage preserves alpha.
queue.push({depth:vertex.reduce((acc,p)=>acc+p.d,0)/4,vertex,uv,outer});
}}
queue.sort((a,b)=>a.depth-b.depth||a.outer-b.outer);
for(const face of queue)faceDrawing(ctx,src,face.vertex,face.uv);
}
function invalidate(){if(!renderQueued){renderQueued=true;requestAnimationFrame(render);}}
function chosenSkin(){return items.find(x=>x.id===selection?.id)||null;}
async function select(item){selection=item;updateButtons();renderGallery();const ticket=++loadEpoch;if(!item){texture=null;invalidate();return;}try{const normalized=await pngFile(item.blob);if(ticket!==loadEpoch)return;texture=normalized;try{localStorage.setItem('minevora_site_selected_skin',item.id)}catch(_){ }say(tr('Załadowano model 3D: ','Loaded 3D skin: ')+item.name);invalidate();}catch(e){if(ticket!==loadEpoch)return;texture=null;invalidate();say(tr('Nie udało się odczytać PNG: ','Could not read PNG: ')+e.message)}}
function renderGallery(){ui.gallery.replaceChildren();for(const item of items){const b=document.createElement('button');b.type='button';b.className='mv3d-item'+(selection?.id===item.id?' active':'');const v=document.createElement('span');v.className='mv3d-thumb';v.textContent='◻';const t=document.createElement('span');t.textContent=item.name;b.append(v,t);b.title=item.name;b.setAttribute('aria-pressed',String(selection?.id===item.id));b.addEventListener('click',()=>select(item));ui.gallery.append(b);}if(items.length===0){const empty=document.createElement('p');empty.className='rc32-muted';empty.textContent=tr('Biblioteka jest pusta. Wgraj skin PNG, aby go zapisać.','Library is empty. Import a PNG skin to save it.');ui.gallery.append(empty);}}
async function refresh(selectId){items=(await all('skins')).sort((a,b)=>b.created-a.created);let saved=null;try{saved=localStorage.getItem('minevora_site_selected_skin')}catch(_){ }await select(items.find(i=>i.id===(selectId||saved))||items[0]||null);}
ui.upload.addEventListener('change',async()=>{const file=ui.upload.files?.[0];if(!file)return;ui.upload.value='';try{if(!db)throw Error('Browser storage unavailable');if(items.length>=100)throw Error('Skin library limit: 100');const img=await pngFile(file); // validate full image before persistence
const id=crypto.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2),name=file.name.replace(/[\\/\r\n<>]/g,'').slice(0,100);await put('skins',{id,name,blob:file,created:Date.now()});await refresh(id);texture=img;invalidate();say(tr('Zapisano skin lokalnie: ','Saved skin locally: ')+name);
}catch(e){say(tr('Nie można wgrać skina: ','Could not import skin: ')+e.message)}});
ui.delete.addEventListener('click',async()=>{if(!db||!selection)return;const item=chosenSkin();if(!item)return;if(!confirm(tr('Usunąć skin „'+item.name+'” z biblioteki przeglądarki? Będzie można go przywrócić z kosza. Konto Minecraft pozostanie bez zmian.','Remove “'+item.name+'” from browser library? You can restore it from Trash. Minecraft account will not change.')))return;
try{const t=db.transaction(['skins','trash'],'readwrite');t.objectStore('trash').put({...item,removed:Date.now()});t.objectStore('skins').delete(item.id);await txDone(t);try{localStorage.removeItem('minevora_site_selected_skin')}catch(_){ }await refresh();ui.restore.disabled=(await all('trash')).length===0;say(tr('Skin przeniesiony do kosza: ','Skin moved to Trash: ')+item.name);}catch(e){say(tr('Nie udało się usunąć skina: ','Could not delete skin: ')+e.message)}});
ui.restore.addEventListener('click',async()=>{if(!db)return;try{const archive=(await all('trash')).sort((a,b)=>b.removed-a.removed);if(!archive.length){say(tr('Kosz skinów jest pusty.','Skin Trash is empty.'));return;}const item=archive[0];if(!confirm(tr('Przywrócić skina „'+item.name+'” z kosza?','Restore “'+item.name+'” from Trash?')))return;const t=db.transaction(['skins','trash'],'readwrite');t.objectStore('skins').put(item);t.objectStore('trash').delete(item.id);await txDone(t);await refresh(item.id);ui.restore.disabled=(await all('trash')).length===0;say(tr('Przywrócono skin: ','Restored skin: ')+item.name);}catch(e){say(tr('Błąd przywracania: ','Restore failed: ')+e.message)}});
function rotate(delta){yaw+=delta;invalidate();}
ui.left.addEventListener('click',()=>rotate(-0.28));ui.right.addEventListener('click',()=>rotate(0.28));ui.reset.addEventListener('click',()=>{yaw=-0.44;pitch=0.12;zoom=1;ui.zoom.value=100;invalidate();});ui.zoom.addEventListener('input',()=>{zoom=Number(ui.zoom.value)/100;invalidate();});ui.model.addEventListener('change',invalidate);
ui.canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};ui.canvas.setPointerCapture(e.pointerId);});ui.canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag={x:e.clientX,y:e.clientY};yaw+=dx*.011;pitch=Math.max(-.7,Math.min(.7,pitch+dy*.007));invalidate();});ui.canvas.addEventListener('pointerup',()=>{drag=null;});ui.canvas.addEventListener('pointercancel',()=>{drag=null;});ui.canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.75,Math.min(1.5,zoom+(e.deltaY<0?.05:-.05)));ui.zoom.value=String(Math.round(zoom*100));invalidate();},{passive:false});
new ResizeObserver(invalidate).observe(ui.canvas);
(async()=>{texture=generatedSkin();invalidate();try{db=await openDB();await refresh();ui.restore.disabled=(await all('trash')).length===0;say(items.length?tr('Obracaj postać myszką. Wybierz skin z biblioteki.','Drag to rotate. Select a skin from the library.'):tr('Obracaj postać myszką. Wgraj swój pierwszy PNG, aby zapisać go w bibliotece.','Drag to rotate. Import your first PNG to save it to the library.'));}catch(e){say(tr('Nie można otworzyć biblioteki przeglądarki. Tryb prywatny może blokować zapis.','Browser library unavailable. Private browsing may block storage.'));ui.delete.disabled=true;ui.restore.disabled=true;}})();
})();