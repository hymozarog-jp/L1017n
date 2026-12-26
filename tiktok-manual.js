(function(){
"use strict";
const uidPattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const presets=[100,500,1000];
const validQuantity=q=>Number.isInteger(Number(q))&&Number(q)>=100&&Number(q)<=100000;
const quote=q=>Math.floor((Number(q)*1953+50)/100)/100;
const client=()=>typeof supabaseClient==="undefined"?null:supabaseClient;
const money=n=>Number(n).toFixed(2)+" د.ل";
const notify=(msg,tone="warning")=>window.L1017nToast?.show(msg,tone);
function whatsappUrl(id,quantity){
 if(!uidPattern.test(String(id))||!validQuantity(quantity)) return null;
 const support=document.querySelector('a.support-whatsapp[href^="https://wa.me/"]');
 if(!support)return null;
 const url=new URL(support.href);
 if(url.protocol!=="https:"||url.hostname!=="wa.me"||!/^\/\d{10,15}$/.test(url.pathname))return null;
 url.searchParams.set("text","السلام عليكم، دفعت لطلب عملات تيك توك عبر L1017n.\nرقم الطلب: "+id+"\nالكمية: "+Number(quantity)+" عملة\nأرغب في الاستلام بدون مشاركة كلمة المرور أو رمز التحقق.");
 return url.href;
}
let busy=false,opening=false;
function storageKey(user,amount){return "l1017n.tiktok-manual."+user+"."+amount;}
function requestKey(user,amount){
 const key=storageKey(user,amount);
 let id=null;
 try {id=sessionStorage.getItem(key);}catch{}
 if(!uidPattern.test(String(id))){id=crypto.randomUUID();try{sessionStorage.setItem(key,id);}catch{}}
 return id;
}
function clearKey(user,amount){try{sessionStorage.removeItem(storageKey(user,amount));}catch{}}
function openPage(){
 if(opening||busy||document.getElementById("tiktokManualDialog"))return;
 opening=true;
 const dialog=document.createElement("dialog");
 dialog.id="tiktokManualDialog";
 dialog.dir="rtl";
 dialog.setAttribute("aria-labelledby","tiktokManualTitle");
 dialog.innerHTML='<div class="tm-shell"><header class="tm-page-header"><span>L1017N • TIKTOK</span><button type="button" class="tm-close" aria-label="رجوع">رجوع ‹</button></header><div class="tm-head"><img src="tiktok-reference-cover.svg" alt="" width="95" height="108"><div><h2 id="tiktokManualTitle">تيك توك</h2><p>شحن عملات تيك توك • تسليم يدوي</p></div></div><h3 class="tm-heading">عملات تيك توك</h3><p class="tm-catalog-status" role="status">جاري تحميل الباقات…</p><div class="tm-packs"></div><button class="tm-custom" type="button" hidden><span><strong>اختار العدد اللي تبيه</strong><small>من 100 إلى 100,000 عملة</small></span><span aria-hidden="true">‹</span></button><div class="tm-sheet-overlay" hidden><section class="tm-sheet" role="dialog" aria-label="إتمام شراء العملات"><div class="tm-grip"></div><header class="tm-sheet-header"><h3>إتمام الطلب</h3><button class="tm-sheet-close" type="button" aria-label="إغلاق الطلب">×</button></header><div class="tm-summary"><img src="tiktok-coins-art.svg?v=1" alt=""><div><strong class="tm-selected">100 عملة</strong><small>محفظة ليبيانا</small></div></div><div class="tm-notice">الدفع من محفظة ليبيانا فقط. بعد الدفع، تواصل مع المتجر لإتمام الاستلام. لا ترسل كلمة مرور أو رمز تحقق.</div><p class="tm-status" role="status"></p><form class="tm-form" hidden><label class="tm-quantity-label">عدد العملات <input class="tm-quantity" type="number" min="100" max="100000" step="1" inputmode="numeric" value="100" required></label><p class="tm-limits">الحد الأدنى 100 • الحد الأقصى 100,000 عملة</p><p class="tm-total"></p><label class="tm-consent"><input type="checkbox" required> عمري 18 سنة أو أكثر، وأوافق على الخصم من رصيد ليبيانا والتسليم اليدوي دون مشاركة بيانات الدخول.</label><button class="tm-pay" type="submit" disabled>شراء الآن</button></form><div class="tm-result" hidden></div></section></div></div>';
 const close=dialog.querySelector(".tm-close"), form=dialog.querySelector("form"), status=dialog.querySelector(".tm-status"), result=dialog.querySelector(".tm-result"), list=dialog.querySelector(".tm-packs"), quantity=dialog.querySelector(".tm-quantity"), total=dialog.querySelector(".tm-total"), consent=dialog.querySelector(".tm-consent input"), pay=dialog.querySelector(".tm-pay");
 const catalogStatus=dialog.querySelector(".tm-catalog-status"), sheet=dialog.querySelector(".tm-sheet-overlay"), sheetClose=dialog.querySelector(".tm-sheet-close"), custom=dialog.querySelector(".tm-custom"), selectedLabel=dialog.querySelector(".tm-selected");
 let offers=[], selected=null;
 function openSheet(offer){
  if(busy||!offer)return;
  result.hidden=true;result.replaceChildren();status.textContent="";form.hidden=false;
  choose(offer);sheet.hidden=false;list.inert=true;custom.inert=true;close.inert=true;sheetClose.focus();
 }
 function closeSheet(){if(busy)return;if(!result.hidden){dialog.close();return;}sheet.hidden=true;list.inert=false;custom.inert=false;close.inert=false;consent.checked=false;pay.disabled=true;custom.focus();}
 sheetClose.onclick=closeSheet;
 sheet.addEventListener("click",e=>{if(e.target===sheet)closeSheet()});
 custom.onclick=()=>openSheet(selected||offers[0]);
 close.onclick=()=>{if(!busy)dialog.close()};
 dialog.addEventListener("cancel",e=>{if(busy||!sheet.hidden){e.preventDefault();if(!busy)closeSheet()}});
 dialog.addEventListener("close",()=>{dialog.remove();opening=false},{once:true});
 document.body.append(dialog);dialog.showModal();
 function choose(offer,fromInput=false){
  if(busy)return;selected=offer;
  if(!fromInput)quantity.value=String(offer.amount);
  consent.checked=false;
  list.querySelectorAll("button").forEach(b=>{b.setAttribute("aria-pressed",String(Number(b.dataset.amount)===offer.amount));});
  selectedLabel.textContent=offer.amount.toLocaleString("en-US")+" عملة";
  total.textContent="الإجمالي: "+money(offer.price)+" ليبيانا";
  pay.disabled=!consent.checked;pay.textContent="شراء بـ "+money(offer.price);
 }
 quantity.oninput=()=>{if(busy)return;const q=Number(quantity.value);
 if(!validQuantity(q)){selected=null;selectedLabel.textContent="اختر عدد العملات";consent.checked=false;pay.disabled=true;total.textContent="أدخل عددًا صحيحًا من 100 إلى 100,000 عملة.";pay.textContent="شراء الآن";list.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed","false"));return;}
 choose({amount:q,price:quote(q)},true);
}; consent.onchange=()=>{pay.disabled=!selected||!consent.checked||busy};
 (async()=>{try{
   const api=client();if(!api)throw Error("store_unavailable");
   const {data,error}=await api.rpc("tiktok_manual_catalog");if(error)throw error;
   offers=(Array.isArray(data?.offers)?data.offers:[]).map(o=>({amount:Number(o.amount),price:Number(o.price)})).filter(o=>presets.includes(o.amount)&&Number.isFinite(o.price)&&o.price>0);
   if(!data?.enabled||!offers.length||Number(data.min_amount)!==100||Number(data.max_amount)!==100000||Number(data.unit_price)!==0.1953){catalogStatus.textContent="الشراء غير متاح حاليًا.";return;}
   catalogStatus.textContent="";
   offers.forEach(offer=>{
     const b=document.createElement("button");b.type="button";b.dataset.amount=offer.amount;
     b.innerHTML='<span class="tm-art"><img src="tiktok-coins-art.svg?v=1" alt=""></span><strong></strong><span class="tm-price"></span><span class="tm-buy-label">شراء الآن</span>';
     b.querySelector("strong").textContent=offer.amount+" عملة";b.querySelector(".tm-price").textContent=money(offer.price);
     b.onclick=()=>openSheet(offer);list.append(b);
   });
   custom.hidden=false;
 }catch{catalogStatus.textContent="تعذّر تحميل الباقات. جرّب مرة أخرى.";}finally{opening=false;}})();
 form.addEventListener("submit", async e=>{
  e.preventDefault();if(busy||!selected||!consent.checked||!validQuantity(quantity.value)||Number(quantity.value)!==selected.amount)return;
  busy=true;pay.disabled=true;close.disabled=true;sheetClose.disabled=true;custom.disabled=true;
  list.querySelectorAll("button").forEach(b=>b.disabled=true);consent.disabled=true;quantity.disabled=true;
  const offer={...selected};let user=null, request=null;
  status.textContent="جاري التحقق من حسابك…";
  try{
   if(typeof window.ensurePurchasePhone!=="function"||!await window.ensurePurchasePhone(dialog,()=>dialog.close()))return;
   const api=client();const session=await api.auth.getUser();user=session?.data?.user?.id;
   if(!user||session.error)throw Error("not_authenticated");
   request=requestKey(user,offer.amount);
   status.textContent="جاري تأكيد الدفع…";
   const {data:order,error}=await api.rpc("tiktok_manual_checkout",{p_request_id:request,p_amount:offer.amount,p_expected_price:offer.price,p_consent:true});
   if(error)throw error;
   if(!uidPattern.test(String(order?.id))||Number(order.amount)!==offer.amount||Number(order.total_amount)!==offer.price)throw Error("unknown_purchase_result");
   clearKey(user,offer.amount);
   if(["rejected","refunded"].includes(order.status)){status.textContent="الطلب مرفوض أو تم استرجاعه. راجع طلباتي.";form.hidden=true;return;}
   form.hidden=true;result.hidden=false;
   status.textContent=order.status==="completed"?"هذا الطلب مكتمل.":"تم الدفع من ليبيانا. احتفظ برقم طلبك.";
   const ref=document.createElement("p");ref.textContent="رقم الطلب: "+order.id;ref.dir="ltr";result.append(ref);
   const url=whatsappUrl(order.id,order.amount);
   if(url&&order.status!=="completed"){
     const link=document.createElement("a");link.href=url;link.className="tm-whatsapp";link.rel="noopener noreferrer";link.textContent="إكمال الطلب عبر واتساب";result.append(link);
   }
   if(typeof renderWallet==="function")void Promise.resolve(renderWallet()).catch(()=>{});
   if(typeof renderOrders==="function")void Promise.resolve(renderOrders()).catch(()=>{});
   // The receipt and link stay available if the app jump is blocked; WhatsApp never auto-sends a message.
   if(url&&order.status!=="completed")window.location.assign(url);
 }catch(error){
   const reason=String(error?.message||"");
   if(/insufficient_balance/.test(reason)){clearKey(user,offer.amount);status.textContent="رصيد ليبيانا غير كافٍ.";}
   else if(/select_libyana_wallet/.test(reason)){clearKey(user,offer.amount);status.textContent="اختر محفظة ليبيانا الأساسية أولاً.";}
   else if(/phone_required/.test(reason)){clearKey(user,offer.amount);status.textContent="سجّل رقم ليبيانا في حسابك أولاً.";}
   else if(/service_inactive|price_changed/.test(reason)){clearKey(user,offer.amount);status.textContent="تغيّر التوفر أو السعر. أغلق النافذة وأعد فتحها.";form.hidden=true;}
   else if(/too_many_pending/.test(reason)){status.textContent="لديك طلبات معلّقة. راجع طلباتي.";}
   else status.textContent="تعذر تأكيد العملية. راجع طلباتي أو أعد المحاولة بنفس الباقة دون تكرار الدفع.";
 }finally{
  busy=false;close.disabled=false;sheetClose.disabled=false;custom.disabled=false;consent.disabled=false;quantity.disabled=false;
  list.querySelectorAll("button").forEach(b=>b.disabled=false);
  pay.disabled=!selected||!consent.checked;
 }
 });
}
window.L1017nTikTokManual={openPage,whatsappUrl};
})();
