/* MINEVORA community servers — static, approved catalogue shared with the launcher.
   Public submissions are GitHub Issues, not unmoderated writes. */
(()=>{"use strict";
const CATEGORIES=["SkyBlock","BedWars","Survival","SMP","SkyWars","OneBlock","Lifesteal","BoxPvP","Duels","Parkour","Creative","Prison","RPG","Minigry","Inne"];
const REPO="https://github.com/cubeverse12/cubeverse";
const DATA="https://raw.githubusercontent.com/cubeverse12/cubeverse/main/v4/data/servers.json";
const $=s=>document.querySelector(s);
const i18n={
 pl:{all:"Wszystkie",load:"Wczytywanie listy serwerów…",empty:"Nie ma jeszcze zatwierdzonych serwerów. Możesz zgłosić pierwszy!",none:"Brak wyników. Spróbuj innego wyszukiwania lub kategorii.",error:"Nie udało się pobrać katalogu. Odśwież stronę.",copy:"Kopiuj IP",copied:"Skopiowano!",share:"Udostępnij",shared:"Link skopiowany",check:"Sprawdź status",checking:"Sprawdzanie…",offline:"Offline lub brak odpowiedzi",online:"Online",players:"Gracze",featured:"Wyróżniony",promo:"Poproś o wyróżnienie",version:"Wersje",github:"Otwórz GitHub, aby zakończyć zgłoszenie.",invalid:"Podaj publiczny adres Minecraft Java — bez http:// i adresów lokalnych.",checkFail:"Nie udało się sprawdzić statusu.",waiting:"Otwieranie zgłoszenia na GitHub…"},
 en:{all:"All",load:"Loading servers…",empty:"No approved servers yet. Be the first to submit one!",none:"No matches. Try a different search or category.",error:"Could not load the catalogue. Refresh the page.",copy:"Copy IP",copied:"Copied!",share:"Share",shared:"Link copied",check:"Check status",checking:"Checking…",offline:"Offline or no response",online:"Online",players:"Players",featured:"Featured",promo:"Request feature",version:"Versions",github:"Open GitHub to complete your submission.",invalid:"Enter a public Minecraft Java hostname — no http:// or private addresses.",checkFail:"Could not check server status.",waiting:"Opening a GitHub issue…"}
};
let lang="pl", data=[], active="all", loaded=false;
const t=k=>i18n[lang][k];
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function publicAddress(value){
 if(!/^[a-z0-9][a-z0-9.-]{1,251}(?::[0-9]{1,5})?$/i.test(value))return false;
 const [h,p]=value.toLowerCase().split(":");
 if(p&&(Number(p)<1||Number(p)>65535))return false;
 if(["localhost","0.0.0.0"].includes(h)||/\.(local|internal|lan|home|localhost)$/.test(h))return false;
 if(/^[0-9.]+$/.test(h)){
  const o=h.split(".").map(Number);
  return o.length===4&&o.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&o[0]>0&&o[0]<224&&o[0]!==10&&o[0]!==127&&!(o[0]===169&&o[1]===254)&&!(o[0]===172&&o[1]>=16&&o[1]<=31)&&!(o[0]===192&&o[1]===168)&&!(o[0]===100&&o[1]>=64&&o[1]<=127);
 }
 return h.includes(".")&&!h.includes("..")&&!h.startsWith(".")&&!h.endsWith(".");
}
function translate(){
 document.documentElement.lang=lang;
 for(const node of document.querySelectorAll("[data-pl][data-en]"))node.textContent=node.dataset[lang];
 $("#lang").value=lang;
 $("#search").placeholder=lang==="pl"?"Nazwa, adres, tryb…":"Name, address, mode…";
 for(const select of ["#category","#submit-category"]){
  const node=$(select);
  for(const opt of node.options)if(opt.dataset.pl)opt.textContent=opt.dataset[lang];
 }
 for(const item of $("#chips").children) item.textContent=item.dataset.value==="all"?t("all"):item.dataset.value;
 render();
}
function makeCategories(){
 const selector=$("#category"), submit=$("#submit-category"), chips=$("#chips");
 for(const category of CATEGORIES){
  for(const dest of [selector,submit]){
   const o=document.createElement("option");o.value=category;o.textContent=category;dest.append(o);
  }
 }
 for(const value of ["all","SkyBlock","BedWars","Survival","SMP","SkyWars","BoxPvP","Minigry"]){
  const b=el("button","chip",value);b.type="button";b.dataset.value=value;
  b.addEventListener("click",()=>{active=value;selector.value=value;render();});
  chips.append(b);
 }
}
function normal(v){return String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();}
function serverRecord(s){
 return s&&typeof s==="object"&&typeof s.name==="string"&&s.name.length<=55&&typeof s.address==="string"&&publicAddress(s.address)&&CATEGORIES.includes(s.category)&&String(s.description||"").length<=400;
}
function render(){
 if(!loaded)return;
 const list=$("#cards");list.replaceChildren();
 const q=normal($("#search").value.trim()),sort=$("#sort").value;
 const matches=data.filter(s=>(active==="all"||s.category===active)&&normal([s.name,s.address,s.category,s.description,s.version].join(" ")).includes(q));
 matches.sort((a,b)=>sort==="name"?a.name.localeCompare(b.name):sort==="new"?String(b.created_at||"").localeCompare(String(a.created_at||"")):Number(!!b.featured)-Number(!!a.featured)||a.name.localeCompare(b.name));
 $("#count").textContent=String(data.length);
 $("#list-status").textContent=matches.length?"":data.length?t("none"):t("empty");
 for(const chip of $("#chips").children){let yes=chip.dataset.value===active;chip.classList.toggle("active",yes);chip.setAttribute("aria-pressed",String(yes));}
 for(const s of matches)list.append(card(s));
}
function card(s){
 const card=el("article","server-card");card.id="server-"+s.id;
 const head=el("div","card-head");
 const emblem=el("div","server-logo",(s.name||"?").slice(0,1).toUpperCase());emblem.setAttribute("aria-hidden","true");head.append(emblem);
 const title=el("div","card-name");title.append(el("h3",null,s.name));
 const row=el("div","card-tags");row.append(el("span","tag",s.category));
 if(s.featured)row.append(el("span","tag featured",t("featured")));
 title.append(row);head.append(title);card.append(head);
 card.append(el("p","server-desc",s.description||""));
 const details=el("div","details");
 details.append(el("span","address",s.address));
 if(s.version)details.append(el("span","version",t("version")+": "+s.version));
 card.append(details);
 const status=el("div","server-status","");status.setAttribute("role","status");card.append(status);
 const buttons=el("div","card-buttons");
 function button(label,fn,style){const b=el("button","small-btn "+(style||""),label);b.type="button";b.addEventListener("click",fn);buttons.append(b);return b;}
 button(t("copy"),async()=>{try{await navigator.clipboard.writeText(s.address);status.textContent=t("copied");}catch(_){window.prompt(t("copy"),s.address)}});
 button(t("share"),async()=>{const url=location.origin+location.pathname+"?server="+encodeURIComponent(s.id);try{await navigator.clipboard.writeText(url);status.textContent=t("shared");}catch(_){window.prompt(t("share"),url)}});
 const check=button(t("check"),async()=>{
  check.disabled=true;status.textContent=t("checking");
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),9000);
  try{const r=await fetch("https://api.mcsrvstat.us/3/"+encodeURIComponent(s.address),{signal:ac.signal});if(!r.ok)throw Error("status");
   const d=await r.json();
   status.textContent=d.online?t("online")+" · "+t("players")+": "+(Number.isInteger(d.players?.online)?d.players.online:"—")+"/"+(Number.isInteger(d.players?.max)?d.players.max:"—"):t("offline");
   if(d.online&&typeof d.icon==="string"&&/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(d.icon)&&d.icon.length<90000){
    emblem.replaceChildren();const img=el("img");img.alt="";img.src=d.icon;emblem.append(img);
   }
  }catch(_){status.textContent=t("checkFail")}finally{clearTimeout(timer);check.disabled=false;}
 },"outline");
 button(t("promo"),()=>openIssue("[PROMOCJA SERWERA] "+s.name,issueBody({name:s.name,address:s.address,category:s.category,version:s.version||"",description:"Proszę o rozpatrzenie wyróżnienia mojego serwera na MINEVORA. Wpis: "+s.id,website:""})),"outline");
 card.append(buttons);return card;
}
function issueBody(s){const clean=x=>String(x||"").replace(/[\r\n]+/g," ").trim();return [
 "### Nazwa",clean(s.name),"","### Adres",clean(s.address),"","### Kategoria",clean(s.category),"",
 "### Wersja",clean(s.version),"","### Opis",clean(s.description),"","### Strona",clean(s.website),"",
 "### Potwierdzenie","Mam prawo zgłosić ten serwer. Wiem, że publikacja wymaga moderacji."
 ].join("\n");}
function openIssue(title,body){
 const url=REPO+"/issues/new?title="+encodeURIComponent(title)+"&body="+encodeURIComponent(body);
 window.open(url,"_blank","noopener,noreferrer");
}
async function load(){
 $("#list-status").textContent=t("load");
 try{
  let resp;
  try{resp=await fetch(DATA+"?v="+Date.now(),{cache:"no-store"});if(!resp.ok)throw Error("raw");}
  catch(_){resp=await fetch("../data/servers.json",{cache:"no-store"});if(!resp.ok)throw Error("pages");}
  const json=await resp.json();
  if(!json||!Array.isArray(json.items))throw Error("schema");
  data=json.items.filter(serverRecord).map(s=>({
   id:String(s.id||"").replace(/[^a-zA-Z0-9-]/g,"").slice(0,64)||s.address.replace(/\W/g,"-"),
   name:s.name,address:s.address,category:s.category,description:s.description,
   version:String(s.version||"").slice(0,60),created_at:String(s.created_at||""),
   featured:s.featured===true
  }));
  loaded=true;render();
  const focus=new URLSearchParams(location.search).get("server");
  if(focus){const target=document.getElementById("server-"+focus);target?.scrollIntoView({block:"center"});}
 }catch(err){$("#list-status").textContent=t("error");}
}
try{lang=localStorage.getItem("minevora_site_language")==="en"?"en":"pl"}catch(_){}
makeCategories();
$("#lang").addEventListener("change",e=>{lang=e.target.value==="en"?"en":"pl";try{localStorage.setItem("minevora_site_language",lang)}catch(_){}translate();});
$("#search").addEventListener("input",render);
$("#category").addEventListener("change",e=>{active=e.target.value;render();});
$("#sort").addEventListener("change",render);
$("#submit-form").addEventListener("submit",e=>{
 e.preventDefault();const f=e.currentTarget;
 const val=key=>String(f.elements.namedItem(key)?.value||"").trim();
 const s={name:val("name"),address:val("address").toLowerCase(),category:val("category"),version:val("version"),description:val("description"),website:val("website")};
 const out=$("#form-status");
 if(!publicAddress(s.address)){out.textContent=t("invalid");f.elements.namedItem("address")?.focus();return;}
 if(!CATEGORIES.includes(s.category)||s.name.length<3||s.description.length<20||!f.elements.namedItem("owner")?.checked){out.textContent=lang==="pl"?"Sprawdź wymagane pola.":"Check the required fields.";return;}
 out.textContent=t("github");openIssue("[ZGŁOSZENIE SERWERA] "+s.name,issueBody(s));
});
translate();load();
})();