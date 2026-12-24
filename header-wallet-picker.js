(()=>{"use strict";
const box=document.getElementById("l1017HeaderWalletPicker"),libyana=document.getElementById("hwpLibyana"),madar=document.getElementById("hwpMadar"),note=document.getElementById("hwpNote");
if(!box||!libyana||!madar||!note)return;
let seq=0,lastAnchor=null;
function position(anchor){
 const r=anchor.getBoundingClientRect(),w=Math.min(300,innerWidth-20);
 const left=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2));
 box.style.setProperty("--picker-left",left+"px");box.style.setProperty("--picker-top",Math.max(10,Math.min(innerHeight-220,r.bottom+8))+"px")
}
function visibleText(el,n){el.textContent=Number.isFinite(Number(n))?Number(n).toFixed(3):"—"}
function clean(){libyana.textContent="—";madar.textContent="—";note.textContent="اختر محفظة لعرض تفاصيلها."}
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
  visibleText(libyana,response.data?.balance??0);visibleText(madar,response.data?.madar_balance??0);
  note.textContent="اختر محفظة لعرض تفاصيلها.";
 }catch{if(epoch===seq&&box.open)note.textContent="تعذر عرض الرصيد. حاول مرة أخرى."}
}
function openPicker(anchor){if(box.open)return;lastAnchor=anchor;position(anchor);box.showModal();anchor.setAttribute("aria-expanded","true");void balances()}
function closePicker(){if(box.open)box.close()}
box.addEventListener("close",()=>{++seq;clean();lastAnchor?.setAttribute("aria-expanded","false");lastAnchor=null});
box.querySelector(".hwp-close").addEventListener("click",closePicker);
box.addEventListener("click",e=>{if(e.target!==box)return;const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePicker()});
function anchorFor(el){return el.closest?.("#customerWalletChip .gb-wallet-balance-content,#l1017FloatingBalance")}
document.addEventListener("click",e=>{
 const anchor=anchorFor(e.target);if(!anchor)return;e.preventDefault();e.stopPropagation();openPicker(anchor);
},true);
document.addEventListener("keydown",e=>{const a=anchorFor(e.target);if(a&&["Enter"," "].includes(e.key)){e.preventDefault();openPicker(a)}});
box.querySelectorAll(".hwp-row").forEach(btn=>btn.addEventListener("click",()=>{
 const carrier=btn.dataset.wallet;closePicker();
 if(typeof switchView!=="function")return;
 const nav=document.querySelector('[data-ll-nav="wallet"]');if(nav)nav.click();else switchView("wallet","auto");
 requestAnimationFrame(()=>document.querySelector('#walletView .wallet-card-picker [aria-controls="wallet-card-'+carrier+'"]')?.click());
}));
window.addEventListener("resize",()=>{if(box.open&&lastAnchor)position(lastAnchor)});
window.addEventListener("storage",e=>{if(box.open&&e.key?.includes("auth-token"))void balances()});
})();
