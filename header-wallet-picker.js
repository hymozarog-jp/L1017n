(()=>{"use strict";
const box=document.getElementById("l1017HeaderWalletPicker"),libyana=document.getElementById("hwpLibyana"),madar=document.getElementById("hwpMadar"),note=document.getElementById("hwpNote");
if(!box||!libyana||!madar||!note)return;
const touchMode=()=>document.documentElement.removeAttribute("data-hwp-keyboard");
document.addEventListener("pointerdown",touchMode,true);
document.addEventListener("touchstart",touchMode,{capture:true,passive:true});
document.addEventListener("keydown",e=>{if(e.key==="Tab"||e.key==="Enter"||e.key===" ")document.documentElement.setAttribute("data-hwp-keyboard","true")},true);
let seq=0,lastAnchor=null,pickerUser=null,picking=false;
function position(anchor){
 const r=anchor.getBoundingClientRect(),w=Math.min(300,innerWidth-20);
 const left=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2));
 box.style.setProperty("--picker-left",left+"px");box.style.setProperty("--picker-top",Math.max(10,Math.min(innerHeight-220,r.bottom+8))+"px")
}
function visibleText(el,n){el.textContent=Number.isFinite(Number(n))?Number(n).toFixed(3):"—"}
function updateSelection(){
 const selected=window.L1017nPrimaryWallets?.getSelected?.()||"libyana";
 for(const row of box.querySelectorAll('.hwp-row[data-wallet="libyana"],.hwp-row[data-wallet="madar"]')){
 const active=row.dataset.wallet===selected;row.setAttribute("aria-pressed",String(active));row.querySelector(".hwp-label small").textContent=active?"الأساسية الآن":"اختيار كأساسية"}
}
function clean(){pickerUser=null;libyana.textContent="—";madar.textContent="—";note.textContent="اختر المحفظة الأساسية للشراء.";updateSelection()}
async function balances(){
 const epoch=++seq;clean();note.textContent="جاري التحقق من الأرصدة…";
 try{
  const c=typeof supabaseClient!=="undefined"?supabaseClient:null;
  if(!c){if(epoch===seq)note.textContent="جاري تهيئة المتجر، حاول بعد قليل.";return}
  const user=typeof currentUser==="function"?await currentUser():(await c.auth.getUser()).data?.user;
  if(epoch!==seq||!box.open)return;
  if(!user){note.textContent="سجّل دخولك لعرض رصيد محفظتك.";return}
  const response=await c.from("wallet_accounts").select("balance,madar_balance").eq("user_id",user.id).maybeSingle();
  const verified=await c.auth.getSession();
  if(epoch!==seq||!box.open||verified.data?.session?.user?.id!==user.id)return;
  if(response.error){note.textContent="تعذر عرض الرصيد. افتح المحفظة للمحاولة مرة أخرى.";return}
  pickerUser=user.id;visibleText(libyana,response.data?.balance??0);visibleText(madar,response.data?.madar_balance??0);
  updateSelection();note.textContent="اختر المحفظة الأساسية للشراء.";
 }catch{if(epoch===seq&&box.open)note.textContent="تعذر عرض الرصيد. حاول مرة أخرى."}
}
function openPicker(anchor){if(box.open)return;lastAnchor=anchor;position(anchor);box.showModal();anchor.setAttribute("aria-expanded","true");void balances()}
function closePicker(){if(box.open)box.close()}
box.addEventListener("close",()=>{++seq;clean();lastAnchor?.setAttribute("aria-expanded","false");if(document.documentElement.getAttribute("data-hwp-keyboard")!=="true")lastAnchor?.blur?.();lastAnchor=null});
box.querySelector(".hwp-close").addEventListener("click",closePicker);
box.addEventListener("click",e=>{if(e.target!==box)return;const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePicker()});
function anchorFor(el){return el.closest?.("#customerWalletChip .gb-wallet-balance-content,#l1017FloatingBalance")}
document.addEventListener("click",e=>{
 const anchor=anchorFor(e.target);if(!anchor)return;e.preventDefault();e.stopPropagation();openPicker(anchor);
},true);
document.addEventListener("keydown",e=>{const a=anchorFor(e.target);if(a&&["Enter"," "].includes(e.key)){e.preventDefault();openPicker(a)}});
box.querySelectorAll(".hwp-row").forEach(btn=>btn.addEventListener("click",async()=>{
 const carrier=btn.dataset.wallet;
 if(picking)return;
 if(carrier==="bank"){note.textContent="رصيد المصرف قيد التجهيز حالياً.";return}
 if(!pickerUser){note.textContent="سجّل دخولك أولاً لاختيار المحفظة الأساسية.";return}
 const manager=window.L1017nPrimaryWallets;
 if(!manager||typeof manager.setPrimary!=="function"){note.textContent="جاري تهيئة المتجر، حاول بعد قليل.";return}
 if(manager.getSelected?.()===carrier){closePicker();return}
 picking=true;box.querySelectorAll(".hwp-row").forEach(row=>row.disabled=true);
 note.textContent="جاري تبديل المحفظة الأساسية…";
 try{
  const ok=await manager.setPrimary(carrier,{silent:true,stayHome:true});
  if(ok&&manager.getSelected?.()===carrier){
   updateSelection();closePicker();
   const name=carrier==="madar"?"المدار":"ليبيانا";
   const message="تم تبديل المحفظة الأساسية إلى "+name;
   const detail="مشترياتك القادمة تُخصم من رصيد "+name+".";
   if(typeof window.L1017nToast?.show==="function")window.L1017nToast.show(message,"success",{detail});
   else if(typeof toast==="function")toast(message,"success");
  }
  else if(box.open)note.textContent="تعذر تبديل المحفظة. حاول مرة أخرى.";
 }catch{if(box.open)note.textContent="تعذر تبديل المحفظة. حاول مرة أخرى."}
 finally{picking=false;box.querySelectorAll(".hwp-row").forEach(row=>row.disabled=false)}
}));
window.addEventListener("resize",()=>{if(box.open&&lastAnchor)position(lastAnchor)});
window.addEventListener("storage",e=>{if(box.open&&e.key?.includes("auth-token"))void balances()});
})();
