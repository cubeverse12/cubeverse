/* MINEVORA RC32: public Java server directory — website-only public listing; no desktop launcher integration.
   Community submissions stay on the moderated JSON feed; the public API is read-only.
   No fake servers or fabricated real-time status. */
(()=>{"use strict";
const API="https://minecraft-java-servers.com/api/v1/servers";
const $=sel=>document.querySelector(sel);
const list=$("#rc32-public-list"),status=$("#rc32-public-state"),more=$("#rc32-public-more");
if(!list||!status||!more)return;
const search=$("#rc32-public-search"),category=$("#rc32-public-category"),language=$("#rc32-public-language"),total=$("#rc32-public-total");
const sname={pl:{loading:"Pobieranie serwerów…",error:"Publiczny katalog jest teraz niedostępny. Zgłoszenia społeczności MINEVORA znajdziesz poniżej.",empty:"Brak serwerów dla wybranych filtrów.",noMatch:"Brak wyników w pobranych serwerach. Możesz wybrać inną kategorię lub wczytać więcej.",shown:"Załadowane serwery",from:"z",servers:"serwerów",check:"Sprawdź",checking:"Sprawdzanie statusu…",copy:"Kopiuj IP",copied:"Adres skopiowany",votes:"Głosuj",source:"Wg katalogu",online:"Online (wg katalogu)",offline:"Offline (wg katalogu)",unknown:"Status nieznany",players:"Gracze",versions:"Wersja",noAddress:"Nie podano publicznego adresu",reload:"Ponów",all:"Wszystkie tryby"},
en:{loading:"Fetching servers…",error:"The public directory is currently unavailable. See MINEVORA community submissions below.",empty:"No servers found for these filters.",noMatch:"No results in loaded servers. Change the category or load more.",shown:"Loaded servers",from:"of",servers:"servers",check:"Check",checking:"Checking status…",copy:"Copy IP",copied:"Address copied",votes:"Vote",source:"From directory",online:"Online (directory)",offline:"Offline (directory)",unknown:"Status unknown",players:"Players",versions:"Version",noAddress:"No public address",reload:"Retry",all:"All modes"}};
const lang=()=>document.documentElement.lang.toLowerCase().startsWith("en")?"en":"pl";
const tr=k=>sname[lang()][k];
let page=0, maxPage=1, count=0, loaded=[], seen=new Set(),busy=false,generation=0,activeAbort=null;
const textEl=(tag,value,className)=>{const x=document.createElement(tag);x.textContent=value;if(className)x.className=className;return x;};
function icon(id){
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");svg.classList.add("rc32-public-icon");
 const use=document.createElementNS("http://www.w3.org/2000/svg","use");use.setAttribute("href","../assets/rc32-hf29-source-icons.svg#"+id);svg.append(use);return svg;
}
function validHost(raw){
 const a=String(raw||"").trim().toLowerCase();
 if(!/^[a-z0-9][a-z0-9.-]{1,251}(?::[0-9]{1,5})?$/.test(a))return"";
 const [h,p]=a.split(":");
 if(p&&(+p<1||+p>65535))return"";
 if(!h.includes(".")||h.includes("..")||h.startsWith(".")||h.endsWith(".")||/\.(local|lan|home|internal|localhost)$/.test(h))return"";
 if(/^[\d.]+$/.test(h)){
  const x=h.split(".").map(Number);
  if(x.length!==4||x.some(y=>!Number.isInteger(y)||y<0||y>255))return"";
  if(x[0]===0||x[0]===10||x[0]===127||x[0]>=224||(x[0]===169&&x[1]===254)||(x[0]===172&&x[1]>=16&&x[1]<=31)||(x[0]===192&&x[1]===168)||(x[0]===100&&x[1]>=64&&x[1]<=127))return"";
 }
 return a;
}
function normalize(raw){
 if(!raw||typeof raw!=="object")return null;
 let ip=String(raw.ip||raw.address||raw.host||"").trim();
 if(ip&&!ip.includes(":")&&Number.isInteger(raw.port)&&raw.port!==25565&&raw.port>0&&raw.port<=65535)ip+=":"+raw.port;
 ip=validHost(ip);
 if(!ip||seen.has(ip))return null;
 seen.add(ip);
 const tags=(Array.isArray(raw.types)?raw.types:Array.isArray(raw.tags)?raw.tags:[]).filter(x=>typeof x==="string").map(x=>x.slice(0,24)).slice(0,5);
 const name=typeof raw.name==="string"&&raw.name.trim()?raw.name.trim().slice(0,80):ip;
 const desc=typeof raw.description==="string"?raw.description.replace(/\s+/g," ").slice(0,230):"";
 const players=Number.isInteger(raw.players_online)?raw.players_online:Number.isInteger(raw.players?.online)?raw.players.online:null;
 const max=Number.isInteger(raw.players_max)?raw.players_max:Number.isInteger(raw.players?.max)?raw.players.max:null;
 const st=String(raw.status||"").toLowerCase();
 let vote="";
 try{if(typeof raw.vote_url==="string"){const u=new URL(raw.vote_url);if(u.protocol==="https:"&&["minecraft-java-servers.com","www.minecraft-java-servers.com"].includes(u.hostname))vote=u.href;}}catch(_){}
 return {name,ip,tags,desc,players,max,version:String(raw.version||"").slice(0,42),status:st,vote};
}
function renderRow(s){
 const r=textEl("article","","rc32-public-row");
 const emblem=textEl("div",s.name.slice(0,1).toUpperCase(),"rc32-public-emblem");emblem.setAttribute("aria-hidden","true");
 const data=textEl("div","","rc32-public-desc");
 data.append(textEl("h3",s.name));
 const detail=textEl("p",s.desc||s.ip);data.append(detail);
 const tags=textEl("div","","rc32-public-tags");
 for(const tag of s.tags)tags.append(textEl("span",tag));
 data.append(tags);
 const metrics=textEl("div","","rc32-public-metrics");
 metrics.append(textEl("strong",s.players===null?"—":String(s.players)+(s.max!==null?"/"+s.max:"")));
 metrics.append(textEl("span",tr("players")+" · "+(s.status==="online"?tr("online"):s.status==="offline"?tr("offline"):tr("unknown"))));
 if(s.version)metrics.append(textEl("small",tr("versions")+": "+s.version));
 const controls=textEl("div","","rc32-public-controls");
 const stat=textEl("span","","rc32-public-row-state");stat.setAttribute("role","status");
 const c=textEl("button",tr("copy"),"rc32-public-action");c.type="button";c.prepend(icon("copy"));
 c.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(s.ip);stat.textContent=tr("copied");}catch(_){window.prompt(tr("copy"),s.ip)}});
 controls.append(c);
 const check=textEl("button",tr("check"),"rc32-public-action");check.type="button";check.prepend(icon("servers"));
 check.addEventListener("click",async()=>{
  check.disabled=true;stat.textContent=tr("checking");
  const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),9000);
  try{
   const response=await fetch("https://api.mcsrvstat.us/3/"+encodeURIComponent(s.ip),{signal:ac.signal});
   if(!response.ok)throw Error("status");
   const d=await response.json();
   stat.textContent=d.online?tr("online")+" · "+tr("players")+": "+(Number.isInteger(d.players?.online)?d.players.online:"—"):tr("offline");
   if(d.online&&typeof d.icon==="string"&&d.icon.length<90000&&/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(d.icon)){
     const im=document.createElement("img");im.alt="";im.src=d.icon;emblem.replaceChildren(im);
   }
  }catch(_){stat.textContent=tr("unknown")}finally{clearTimeout(timeout);check.disabled=false;}
 });
 controls.append(check);
 if(s.vote){const a=textEl("a",tr("votes"),"rc32-public-action rc32-vote");a.href=s.vote;a.target="_blank";a.rel="noopener noreferrer";a.prepend(icon("star"));controls.append(a);}
 r.append(emblem,data,metrics,controls,stat);return r;
}
function update(){
 list.replaceChildren();
 const query=search.value.toLocaleLowerCase(lang());
 let visible=0;
 for(const item of loaded){
  const hay=[item.name,item.ip,item.tags.join(" "),item.desc,item.version].join(" ").toLocaleLowerCase(lang());
  if(query&&!hay.includes(query))continue;
  list.append(renderRow(item));visible++;
 }
 if(!busy)status.textContent=visible?tr("shown")+": "+visible+(count?" "+tr("from")+" "+count:""):loaded.length?tr("noMatch"):tr("empty");
 more.hidden=busy||page>=maxPage;
 total.textContent=count?new Intl.NumberFormat(lang()==="pl"?"pl-PL":"en-US").format(count)+" "+tr("servers"):tr("source");
}
async function fetchPage(reset=false){
 if(busy&&activeAbort)activeAbort.abort();
 generation++;
 const token=generation;
 if(reset){page=0;maxPage=1;count=0;loaded=[];seen.clear();list.replaceChildren();}
 busy=true;more.hidden=true;status.textContent=tr("loading");
 const ac=new AbortController();activeAbort=ac;const timer=setTimeout(()=>ac.abort(),12000);
 try{
  const params=new URLSearchParams({page:String(page+1),per_page:"50"});
  if(category.value)params.set("type",category.value);
  if(language.value)params.set("language",language.value);
  const response=await fetch(API+"?"+params.toString(),{signal:ac.signal,headers:{"Accept":"application/json"}});
  if(!response.ok)throw Error("HTTP "+response.status);
  const result=await response.json();
  if(!result||!Array.isArray(result.data))throw Error("schema");
  if(token!==generation)return;
  const meta=result.meta||{};
  count=Number.isInteger(meta.total)&&meta.total>=0?meta.total:count;
  maxPage=Number.isInteger(meta.total_pages)&&meta.total_pages>0?meta.total_pages:(result.data.length===50?page+2:page+1);
  page+=1;
  for(const raw of result.data){const item=normalize(raw);if(item)loaded.push(item);}
 }catch(err){
  if(token!==generation)return;
  status.textContent=tr("error")+(err.message?.includes("429")?" (HTTP 429)":"");
  more.hidden=false;more.textContent=tr("reload");
  more.disabled=false;
  busy=false;clearTimeout(timer);return;
 }finally{
  clearTimeout(timer);
  if(token===generation){busy=false;activeAbort=null;}
 }
 more.textContent=lang()==="pl"?"＋ Pokaż więcej serwerów":"＋ Load more servers";
 update();
}
search.addEventListener("input",update);
category.addEventListener("change",()=>fetchPage(true));
language.addEventListener("change",()=>fetchPage(true));
more.addEventListener("click",()=>fetchPage(false));
document.querySelector("#lang")?.addEventListener("change",()=>setTimeout(update,0));
fetchPage(true);
})();