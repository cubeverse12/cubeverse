/* MINEVORA RC32 HF30 website: bilingual Minecraft Java server address checker.
   No fabricated official server IP, client account data, launcher installation or live game integration.
   Server status is queried only after a deliberate visitor action. */
(()=>{
  "use strict";
  const $=(selector)=>document.querySelector(selector);
  const form=$("#mv30-server-check-form");
  if(!form)return;
  const input=$("#mv30-server-address");
  const submit=$("#mv30-server-check-button");
  const result=$("#mv30-server-check-result");
  const resultTitle=$("#mv30-result-title");
  const resultMeta=$("#mv30-result-meta");
  const resultImage=$("#mv30-result-icon");
  const note=$("#mv30-server-status-note");
  const copy=$("#mv30-copy-server");
  const translations={
    pl:{
      empty:"Wpisz publiczny adres serwera Java, np. adres.example.",
      invalid:"Wpisz poprawną publiczną domenę lub adres IP serwera Minecraft Java (opcjonalnie :port).",
      loading:"Sprawdzanie serwera…",
      offline:"Serwer nie odpowiada lub jest offline według zewnętrznego API.",
      online:"Serwer odpowiada",
      error:"Nie udało się pobrać statusu. Zewnętrzne API może być chwilowo niedostępne.",
      players:"Gracze",
      version:"Wersja",
      copy:"Skopiuj adres",
      copied:"Skopiowano",
      blocked:"Nie sprawdzamy adresów lokalnych i prywatnych."
    },
    en:{
      empty:"Enter a public Java server address, for example example.server.",
      invalid:"Enter a valid public Minecraft Java server hostname or IP (optional :port).",
      loading:"Checking server…",
      offline:"Server did not respond or is offline according to the external API.",
      online:"Server responded",
      error:"Unable to fetch status. The external API may be unavailable.",
      players:"Players",
      version:"Version",
      copy:"Copy address",
      copied:"Copied",
      blocked:"Local or private network addresses are not checked."
    }
  };
  const language=()=>document.documentElement.lang.toLowerCase().startsWith("en")?"en":"pl";
  const tr=(key)=>translations[language()][key];
  const refreshLanguage=()=>{
    for(const el of document.querySelectorAll("[data-mv30-pl][data-mv30-en]")){
      el.textContent=el.dataset[language()==="en"?"mv30En":"mv30Pl"];
    }
    if(copy&&!copy.dataset.copied)copy.textContent=tr("copy");
    if(input)input.placeholder=language()==="en"?"e.g. play.example.net":"np. play.example.net";
  };
  const validPublicServer=(value)=>{
    if(!/^[a-z0-9][a-z0-9.-]{1,251}(?::[0-9]{1,5})?$/i.test(value))return false;
    const [host,port]=value.toLowerCase().split(":");
    if(port&&(Number(port)<1||Number(port)>65535))return false;
    if(["localhost","0.0.0.0"].includes(host)||/\.(local|lan|localhost|internal|home)$/.test(host))return false;
    if(/^[0-9.]+$/.test(host)){
      const octets=host.split(".").map(Number);
      if(octets.length!==4||octets.some(n=>n<0||n>255||!Number.isInteger(n)))return false;
      if(octets[0]===0||octets[0]===10||octets[0]===127||octets[0]>=224||
        (octets[0]===169&&octets[1]===254)||
        (octets[0]===172&&octets[1]>=16&&octets[1]<=31)||
        (octets[0]===192&&octets[1]===168)||
        (octets[0]===100&&octets[1]>=64&&octets[1]<=127))return false;
    }else if(!host.includes(".")||host.startsWith(".")||host.endsWith("."))return false;
    return true;
  };
  const present=(heading,details,icon)=>{
    result.hidden=false;
    resultTitle.textContent=heading;
    resultMeta.textContent=details;
    resultImage.hidden=true;
    resultImage.removeAttribute("src");
    if(typeof icon==="string"&&icon.length<90000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(icon)){
      resultImage.src=icon;
      resultImage.hidden=false;
    }
  };
  let lastAddress="";
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const address=input.value.trim();
    lastAddress="";
    copy.disabled=true;
    result.hidden=true;
    if(!validPublicServer(address)){present(tr("invalid"),tr("blocked"));return;}
    submit.disabled=true;
    note.textContent=tr("loading");
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),10000);
    try{
      const response=await fetch("https://api.mcsrvstat.us/3/"+encodeURIComponent(address),{
        method:"GET",mode:"cors",signal:controller.signal,headers:{"Accept":"application/json"}
      });
      if(!response.ok)throw new Error("API returned "+response.status);
      const data=await response.json();
      if(!data||typeof data!=="object"||typeof data.online!=="boolean")throw new Error("Invalid status response");
      if(data.online){
        const count=Number.isInteger(data.players?.online)?data.players.online:"—";
        const max=Number.isInteger(data.players?.max)?data.players.max:"—";
        const version=typeof data.version==="string"?data.version.slice(0,75):"—";
        const desc=tr("players")+": "+count+"/"+max+" · "+tr("version")+": "+version;
        present(tr("online")+" · "+address,desc,data.icon);
      }else present(address,tr("offline"));
      lastAddress=address;
      copy.disabled=false;
      note.textContent=language()==="en"?"Status data comes from a third-party API and may be delayed.":"Odczyt pochodzi z zewnętrznego API i może być opóźniony.";
    }catch(_){
      present(tr("error"),address);
      note.textContent=language()==="en"?"No live result confirmed.":"Nie potwierdzono aktualnego statusu.";
    }finally{
      clearTimeout(timeout);
      submit.disabled=false;
    }
  });
  if(copy)copy.addEventListener("click",async()=>{
    if(!lastAddress||!navigator.clipboard?.writeText)return;
    try{
      await navigator.clipboard.writeText(lastAddress);
      copy.textContent=tr("copied");
      copy.dataset.copied="yes";
      setTimeout(()=>{delete copy.dataset.copied;copy.textContent=tr("copy")},1600);
    }catch(_){copy.textContent=tr("copy")}
  });
  const select=$("[data-minevora-language]");
  select?.addEventListener("change",()=>setTimeout(refreshLanguage,0));
  document.addEventListener("minevora:languagechange",refreshLanguage);
  new MutationObserver(refreshLanguage).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  refreshLanguage();
})();
