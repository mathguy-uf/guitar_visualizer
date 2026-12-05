/* Shared notation preference for Geometry of Music. Presentation only: no musical state is stored. */
(function(root){
"use strict";
function mod(n){return ((n%12)+12)%12;}
function notePc(label){const m=/^([A-G])([♯♭#b]*)$/.exec(label);if(!m)return null;return mod(({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[m[1]]+[...m[2]].reduce((a,c)=>a+("♯#".includes(c)?1:-1),0));}
function pitch(mode,label,pc){return mode==="math"?String(mod(pc)):mode==="combined"?label+" ("+mod(pc)+")":label;}
function setLabel(pcs){return "{"+[...new Set(pcs.map(mod))].sort((a,b)=>a-b).join(", ")+"}";}
function harmony(mode,label,pcs){return mode==="math"?setLabel(pcs):mode==="combined"?label+" · "+setLabel(pcs):label;}
const storageKey="guitar.geometry.notation.v1", modes=["music","math","combined"];
let mode="music", controls=[], change=null;
function read(){try{const value=root.localStorage.getItem(storageKey);return modes.includes(value)?value:"music";}catch(_){return mode;}}
mode=read();
function wording(music,math,combined){return mode==="music"?music:mode==="math"?math:combined;}
function refresh(){controls.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.notation===mode)));root.document.querySelectorAll("[data-word-music][data-word-math][data-word-combined]").forEach(el=>{el.textContent=wording(el.dataset.wordMusic,el.dataset.wordMath,el.dataset.wordCombined);});if(change)change(mode);}
function set(next){if(!modes.includes(next)||next===mode)return;mode=next;try{root.localStorage.setItem(storageKey,mode);}catch(_){}refresh();}
function sync(){const next=read();if(next!==mode){mode=next;refresh();}}
function mount(id,callback){
 const el=root.document.getElementById(id);if(!el)return;
 change=callback;el.innerHTML='<div class="notation-inner"><div class="notation-heading"><a class="notation-brand" href="geometry-of-music.html">Geometry of Music</a><span class="notation-label" data-word-music="Note names" data-word-math="ℤ₁₂" data-word-combined="C = 0 · mod 12">Note names</span></div><div class="notation-options" role="group" aria-label="Musical and mathematical notation" aria-describedby="notationHelp"><button type="button" data-notation="music">Musician</button><button type="button" data-notation="math">Mathematician</button><button type="button" data-notation="combined">Combined</button></div><p id="notationHelp" class="notation-help">Switch notation without leaving this page or changing your selected music.</p></div>';
 controls=Array.from(el.querySelectorAll("[data-notation]"));controls.forEach(b=>b.addEventListener("click",()=>set(b.dataset.notation)));refresh();
 root.addEventListener("storage",e=>{if(e.key===storageKey||e.key===null)sync();});root.addEventListener("pageshow",sync);
}
function relabelNotes(el){if(!el)return;el.querySelectorAll("text").forEach(t=>{const original=t.getAttribute("data-music-note")||t.textContent.trim();const pc=notePc(original);if(pc===null)return;t.setAttribute("data-music-note",original);t.textContent=pitch(mode,original,pc);if(mode==="combined"){if(!t.hasAttribute("data-original-size"))t.setAttribute("data-original-size",t.getAttribute("font-size")||"16");t.setAttribute("font-size",Math.max(9,Number(t.getAttribute("data-original-size"))*.72));}else if(t.hasAttribute("data-original-size"))t.setAttribute("font-size",t.getAttribute("data-original-size"));});}
root.GeometryNotation={get mode(){return mode;},pitch:(label,pc)=>pitch(mode,label,pc),harmony:(label,pcs)=>harmony(mode,label,pcs),setLabel,notePc,mount,relabelNotes,wording};
})(window);