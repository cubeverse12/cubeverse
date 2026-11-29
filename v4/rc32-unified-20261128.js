/* MINEVORA RC32 shared navigation and icon fidelity.
   Exact icon geometry is from RC32 launcher asset package; no third-party icon font. */
(()=>{"use strict";
const script=document.currentScript;
const root=new URL("./",script.src);
const sprite=new URL("../rc32/assets/rc32-hf29-source-icons.svg",root);
const discordIcon=new URL("assets/rc32-discord-official.svg",root);
const href=s=>new URL(s,root).href;
const NS="http://www.w3.org/2000/svg";
const icons={
 home:"home",features:"addons",servers:"servers",pvp:"pvp",skin:"skin",
 host:"host",download:"download",guide:"info",shop:"shop",packs:"packs",
 settings:"settings",addon:"addons",mod:"addons",modpack:"packs",
 datapack:"packs",shader:"settings",resourcepack:"packs",swords:"pvp"
};
function svg(name){
 const s=document.createElementNS(NS,"svg");
 s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");s.classList.add("rc32-inline-icon");
 const use=document.createElementNS(NS,"use");
 use.setAttribute("href",sprite.href+"#"+(icons[name]||name));
 s.append(use);return s;
}
function updateIcon(node,name){
 if(!node||!name)return;
 const previous=node.querySelector("svg");
 // The HTML already uses the shared launcher sprite; do not re-render icons on load.
 if(previous?.querySelector("use"))return;
 if(previous)previous.replaceWith(svg(name));
 else node.prepend(svg(name));
}
function activePage(){
 let path=location.pathname.toLowerCase();
 if(path.includes("/serwery/"))return"servers";
 if(path.includes("/poradnik/"))return"guide";
 if(path.includes("/pobierz/"))return"download";
 if(path.includes("/host/"))return"host";
 return"home";
}
function language(){return document.documentElement.lang.toLowerCase().startsWith("en")?"en":"pl";}
const menu=[
 {id:"home",pl:"Start",en:"Home",to:""},
 {id:"features",pl:"Dodatki",en:"Add-ons",to:"#kategorie-dodatkow"},
 {id:"packs",pl:"Paczki",en:"Packs",to:"poradnik/#modpacki"},
 {id:"servers",pl:"Serwery",en:"Servers",to:"serwery/"}
];
const extra=[
 {id:"download",pl:"Pobierz",en:"Download",to:"pobierz/"},
 {id:"guide",pl:"Poradnik",en:"Guide",to:"poradnik/"},
 {id:"host",pl:"HOST",en:"HOST",to:"host/"}
];
function menuLink(item){
 const a=document.createElement("a");a.href=href(item.to);a.dataset.rc32Pl=item.pl;a.dataset.rc32En=item.en;
 a.dataset.rc32Link=item.id;a.append(svg(item.id));const span=document.createElement("span");
 span.textContent=item[language()];a.append(span);
 if(item.id===activePage()){a.classList.add("rc32-current");a.setAttribute("aria-current","page");}
 return a;
}
function makeBar(old){
 if(!old)return;
 // Keep the server-rendered RC32 toolbar: avoid a visible style/layout change on load.
 if(old.classList.contains("rc32-toolbar"))return;
 const nav=document.createElement("nav");nav.className="rc32-toolbar";nav.setAttribute("aria-label",language()==="pl"?"Główna nawigacja launchera":"Launcher-style main navigation");
 for(const item of menu)nav.append(menuLink(item));
 const dc=document.createElement("a");dc.className="rc32-top-dc";dc.href="https://discord.gg/M2fZVJBCqh";dc.target="_blank";dc.rel="noopener noreferrer";dc.title="Discord MINEVORA";dc.setAttribute("aria-label","Discord MINEVORA");
 const img=document.createElement("img");img.src=discordIcon.href;img.alt="";dc.append(img);nav.append(dc);
 const more=document.createElement("details");more.className="rc32-more";
 const summary=document.createElement("summary");summary.textContent=language()==="pl"?"Więcej":"More";summary.dataset.rc32Pl="Więcej";summary.dataset.rc32En="More";
 more.append(summary);
 const list=document.createElement("div");list.className="rc32-more-menu";
 for(const item of extra)list.append(menuLink(item));more.append(list);nav.append(more);
 old.replaceWith(nav);
 document.addEventListener("click",e=>{if(more.open&&!more.contains(e.target))more.open=false});
}
function makeMobileCatalogNav(){
 const bar=document.querySelector(".shell .topbar");
 if(!bar || bar.querySelector(".rc32-mobile-nav"))return;
 const details=document.createElement("details");details.className="rc32-mobile-nav";
 const summary=document.createElement("summary");summary.dataset.rc32Pl="Menu";summary.dataset.rc32En="Menu";summary.textContent="Menu";
 const content=document.createElement("div");content.className="rc32-mobile-links";
 for(const item of [...menu,...extra])content.append(menuLink(item));
 const dc=document.createElement("a");dc.href="https://discord.gg/M2fZVJBCqh";dc.target="_blank";dc.rel="noopener noreferrer";
 dc.dataset.rc32Pl="Discord";dc.dataset.rc32En="Discord";dc.append(svg("user"),document.createElement("span"));dc.querySelector("span").textContent="Discord";content.append(dc);
 details.append(summary,content);
 const picker=bar.querySelector(".language");
 if(picker)bar.insertBefore(details,picker);else bar.append(details);
 details.addEventListener("click",event=>{if(event.target.closest("a"))details.open=false});
 document.addEventListener("click",event=>{if(details.open&&!details.contains(event.target))details.open=false});
}
function railIcons(){
 const rail=document.querySelector(".mv-rail")||document.querySelector(".shell>.rail");
 if(!rail)return;
 if(rail.classList.contains("mv-rail")){
  for(const a of rail.querySelectorAll("a[data-rail]")){
   const id=a.dataset.rail;
   updateIcon(a,icons[id]||id);
   if(id==="servers")a.href=href("serwery/");
   if(id==="features")a.href=href("#kategorie-dodatkow");
   if(id==="home")a.href=href("");
   if(id==="skin")a.href=href("#skin-studio");
   if(id==="pvp")a.href=href("#pvp-hud");
   if(id===activePage()){a.setAttribute("aria-current","page");}
   else if(id!=="home"||activePage()!=="home")a.removeAttribute("aria-current");
  }
  const dc=rail.querySelector(".mv-rail-bottom");
  if(dc&&!dc.querySelector('img[src*="rc32-discord-official.svg"]')){dc.replaceChildren();let im=document.createElement("img");im.src=discordIcon.href;im.alt="";im.className="rc32-rail-discord";dc.append(im);}
 }else{
  const anchors=[...rail.querySelectorAll("a")];
  for(const a of anchors){
   const label=(a.getAttribute("aria-label")||"").toLowerCase();
   const id=label.includes("start")?"home":label.includes("serwery")?"servers":label.includes("dodatki")?"features":label.includes("skin")?"skin":null;
   if(id)updateIcon(a,id);
  }
  const dc=rail.querySelector(".rail-discord");
  if(dc&&!dc.querySelector('img[src*="rc32-discord-official.svg"]')){dc.replaceChildren();const im=document.createElement("img");im.src=discordIcon.href;im.alt="";dc.append(im);}
 }
}
function tileIcons(){
 for(const tile of document.querySelectorAll(".mv26-tile,.mv-addon")){
  const alias=(tile.dataset.mvAlias||"")+" "+tile.textContent;
  const lower=alias.toLowerCase();
  let id=null;
  if(lower.includes("serwery")||lower.includes("servers"))id="servers";
  else if(lower.includes("skin"))id="skin";
  else if(lower.includes("pvp"))id="pvp";
  else if(lower.includes("host"))id="host";
  else if(lower.includes("sklep"))id="shop";
  else if(lower.includes("paczk")||lower.includes("packs")||lower.includes("modpack")||lower.includes("datapack")||lower.includes("resourcepack"))id="packs";
  else if(lower.includes("dodatki")||lower.includes("mody")||lower.includes("mods"))id="addons";
  else if(lower.includes("ustawienia"))id="settings";
  else if(lower.includes("graj"))id="play";
  else if(lower.includes("aktualno"))id="info";
  if(id)updateIcon(tile,id);
 }
}
function brand(){
 const topbar=document.querySelector(".topbar");
 if(!topbar)return;
 const old=topbar.querySelector("a.brand");
 if(!old)return;
 if(old.querySelector(".rc32-brand-block"))return;
 const image=old.querySelector("img");
 const wrapper=document.createElement("span");wrapper.className="rc32-brand-block";
 const small=document.createElement("small");small.textContent="MINEVORA / MINECRAFT JAVA";
 const large=document.createElement("strong");large.textContent=({
  home:["Start","Home"],servers:["Serwery","Servers"],host:["HOST","HOST"],
  guide:["Poradnik","Guide"],download:["Pobieranie","Downloads"]
 })[activePage()]?.[language()==="en"?1:0]||"MINEVORA";
 large.dataset.rc32PageLabel="yes";
 wrapper.append(small,large);old.replaceChildren();
 if(image){image.className="rc32-brand-logo";old.append(image);}
 old.append(wrapper);
}
function translate(){
 const l=language();for(const e of document.querySelectorAll("[data-rc32-pl][data-rc32-en]")){
  if(e.matches("summary"))e.textContent=e.dataset[l==="pl"?"rc32Pl":"rc32En"];
  else{const span=e.querySelector("span");if(span)span.textContent=e.dataset[l==="pl"?"rc32Pl":"rc32En"];}
 }
 const page=document.querySelector("[data-rc32-page-label]");
 if(page){const labels={home:{pl:"Start",en:"Home"},servers:{pl:"Serwery",en:"Servers"},guide:{pl:"Poradnik",en:"Guide"},host:{pl:"HOST",en:"HOST"},download:{pl:"Pobieranie",en:"Downloads"}};page.textContent=labels[activePage()][l];}
}
function run(){
 railIcons();tileIcons();brand();
 makeBar(document.querySelector(".desktop-nav")||document.querySelector(".shell .topbar nav"));
 makeMobileCatalogNav();
 // Keep the existing mobile navigation and its independent menu actions.
 for(const a of document.querySelectorAll(".mobile-items a")){
  const t=(a.textContent||"").trim().toLowerCase();
  if(t==="serwery"||t==="servers")a.href=href("serwery/");
 }
 document.addEventListener("minevora:languagechange",()=>setTimeout(translate,0));
 const lang=document.querySelector("#lang");
 lang?.addEventListener("change",()=>setTimeout(translate,0));
 translate();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run,{once:true});
else run();
})();