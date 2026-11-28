/* MINEVORA RC32: the published original forest banner is a static website asset.
 * The HTML is already correct without JavaScript; this only upgrades older cached markup.
 * The original app icon remains unchanged. No missing logo fetches or stale UI26 captions.
 */
(()=>{"use strict";
const script=document.currentScript;
const base=new URL("assets/",script.src);
const banner=new URL("minevora-banner-rc32-original.svg",base);
function sync(){
 for(const img of document.querySelectorAll("img[data-medieval-banner]")){
  if(!img.getAttribute("src")?.includes("minevora-banner-rc32-original.svg"))
   img.src=banner.href;
  img.alt="MINEVORA RC32 — Medieval Forest";
 }
 // Never display an archive warning next to a current banner.
 for(const caption of document.querySelectorAll("[data-medieval-caption]"))
  caption.remove();
}
if(document.readyState==="loading")
 document.addEventListener("DOMContentLoaded",sync,{once:true});
else sync();
})();
