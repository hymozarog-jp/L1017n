/* Contact phone registration for account and wallet. */
(function(){
"use strict";
let panel=null,opened=0,focusBefore=null,primaryPhone="",noticeTimer,selectedCarrier="libyana",accountPhones=[],phonesLoaded=false,phoneSaving=false;
const $=q=>panel?.querySelector(q);
function normalize(v){let s=String(v||"").replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/\D/g,"");if(s.startsWith("00218"))s=s.slice(5);else if(s.startsWith("218"))s=s.slice(3);if(s.startsWith("0"))s=s.slice(1);return /^9[1-4][0-9]{7}$/.test(s)?s:""}
function carrierOf(value){const phone=normalize(value);return /^9[24]/.test(phone)?"libyana":/^9[13]/.test(phone)?"madar":""}
function syncCarrier(){
 const form=$(".pv-registration");if(!form)return;
 const label=selectedCarrier==="libyana"?"ليبيانا":"المدار";
 form.querySelector("label[for=pvRegisterNumber]").textContent="إضافة رقم "+label;
 form.querySelector("input").placeholder=selectedCarrier==="libyana"?"092 أو 094":"091 أو 093";
 const full=accountPhones.filter(item=>carrierOf(item.phone)===selectedCarrier).length>=3;
 form.querySelector("input").disabled=form.querySelector("button[type=submit]").disabled=!phonesLoaded||phoneSaving||full;
 for(const b of form.querySelectorAll("[data-pv-carrier]")){b.setAttribute("aria-pressed",String(b.dataset.pvCarrier===selectedCarrier));b.disabled=phoneSaving;}
 const limit=form.querySelector(".pv-limit-info");if(limit)limit.textContent=full?"وصلت إلى 3 أرقام لهذه الشركة. اختر الشركة الثانية أو احذف رقمًا.":"يمكنك حفظ حتى 3 أرقام لكل شركة.";

}
function status(message,error=false,kind="info"){
 const notice=$(".pv-status");
 if(!notice)return;
 clearTimeout(noticeTimer);
 notice.dataset.error=String(error);
 notice.dataset.kind=error?"error":kind;
 notice.querySelector(".pv-notice-icon").textContent=error?"!":kind==="success"?"✓":"•";
 notice.querySelector(".pv-notice-text").textContent=message;
 notice.hidden=!message;
 if(message&&(kind==="success"||kind==="cancel"))noticeTimer=setTimeout(()=>status(""),3500);
}
function client(){return typeof supabaseClient==="undefined"?null:supabaseClient}
async function loadRegistration(seq,newlySaved=""){
 const form=$(".pv-registration");
 const input=form.querySelector("input");
 const submit=form.querySelector("button[type=submit]");
 input.value="";input.disabled=submit.disabled=true;
 primaryPhone="";accountPhones=[];phonesLoaded=false;for(const list of panel.querySelectorAll(".pv-saved-phones"))list.replaceChildren();
 status("جاري تحميل الرقم…");
 try {
  const c=client();if(!c)throw Error("الصفحة غير جاهزة. حاول تحديثها.");
  const {data:{session}}=await c.auth.getSession();
  if(seq!==opened)return;
  if(!session)throw Error("سجّل دخولك من «حسابي» أولًا.");
  const {data,error}=await c.from("wallet_accounts").select("libyana_phone").eq("user_id",session.user.id).maybeSingle();
  if(seq!==opened)return;
  if(error)throw Error("تعذر تحميل الرقم. حاول مرة ثانية.");
  primaryPhone=normalize(data?.libyana_phone);
  syncCarrier();
  const saved=await c.rpc("get_my_saved_sender_phones");
  if(seq!==opened)return;
  if(saved.error)throw Error("تعذر تحميل الأرقام المحفوظة.");
  const phones=Array.isArray(saved.data)?saved.data:[];accountPhones=phones;
  for(const item of phones){
   const carrier=carrierOf(item.phone);if(!carrier)continue;
   const list=panel.querySelector('[data-pv-phone-list="'+carrier+'"]');
   const row=document.createElement("li");row.dataset.carrier=carrier;
   const number=document.createElement("bdi");number.dir="ltr";number.textContent=item.phone;
   const remove=document.createElement("button");remove.type="button";
   remove.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16m-10 4v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';remove.setAttribute("aria-label","إزالة الرقم "+item.phone);remove.title="إزالة الرقم";
   remove.addEventListener("click",()=>confirmDelete(item.phone,remove));
   const details=document.createElement("div");details.className="pv-number-details";
   const label=document.createElement("span");label.className="pv-number-label";
   label.textContent=item.primary?"الرقم الأساسي":"رقم إضافي";
   if(item.primary)row.classList.add("pv-primary-number");
   remove.className="pv-remove";
   const numberLine=document.createElement("div");numberLine.className="pv-number-line";
   const badge=document.createElement("span");
   badge.className="pv-saved-badge"+(normalize(item.phone)===newlySaved?" pv-just-saved":"");
   badge.setAttribute("title","رقم محفوظ");
   const tick=document.createElement("span");tick.className="pv-saved-tick";tick.textContent="✓";tick.setAttribute("aria-hidden","true");
   const savedText=document.createElement("span");savedText.textContent="محفوظ";
   badge.append(tick,savedText);numberLine.append(number,badge);
   details.append(label,numberLine);
   row.append(details,remove);
   list.appendChild(row);
  }
  for(const carrier of ["libyana","madar"]){
   const list=panel.querySelector('[data-pv-phone-list="'+carrier+'"]');
   const count=phones.filter(item=>carrierOf(item.phone)===carrier).length;
   panel.querySelector('[data-pv-phone-count="'+carrier+'"]').textContent=count+" / 3";
   if(!count){const empty=document.createElement("li");empty.className="pv-empty-phone";empty.textContent="لا توجد أرقام محفوظة";list.appendChild(empty);}
  }
  phonesLoaded=true;syncCarrier();status("");
 }catch(e){if(seq===opened)status(e.message,true)}
}
async function registerPhone(event){
 event.preventDefault();
 const form=event.currentTarget,input=form.querySelector("input"),submit=form.querySelector("button[type=submit]");
 if(submit.disabled)return;
 const phone=normalize(input.value);
 if(!phone||carrierOf(phone)!==selectedCarrier){status(selectedCarrier==="libyana"?"أدخل رقم ليبيانا يبدأ بـ092 أو 094.":"أدخل رقم مدار يبدأ بـ091 أو 093.",true);input.focus();return}
 const seq=opened;
 phoneSaving=true;syncCarrier();
 status("جاري حفظ الرقم…");
 try {
  const rpc=primaryPhone?"save_my_additional_contact_phone":"save_my_libyana_phone";
  const {data,error}=await client().rpc(rpc,{p_phone:phone});
  if(seq!==opened)return;
  if(error?.code==="23505")throw Error("هذا الرقم مستخدم في الموقع. أدخل رقمًا ثانيًا.");
  if(error?.message?.includes("contact_phone_limit"))throw Error("وصلت إلى 3 أرقام لهذه الشركة.");
  if(error||data!==phone)throw Error("تعذر حفظ الرقم. حاول مرة ثانية.");
  await loadRegistration(seq,phone);
  if(seq!==opened)return;
  if(!$(".pv-status").dataset.error || $(".pv-status").dataset.error==="false")status("تمت إضافة الرقم بنجاح.",false,"success");
  window.dispatchEvent(new Event("l1017n:account-phones-updated"));
  if(typeof renderAccount==="function")void Promise.resolve(renderAccount()).catch(()=>{});
 }catch(e){if(seq===opened)status(e.message,true)}
 finally{phoneSaving=false;if(seq===opened)syncCarrier();}
}

function confirmDelete(phone,button){
 const dialog=$(".pv-delete-dialog");
 if(dialog.open)return;
 const seq=opened;
 dialog.querySelector("bdi").textContent=phone;
 dialog.returnValue="";
 dialog.addEventListener("close",()=>{
  if(seq!==opened||!button.isConnected)return;
  if(dialog.returnValue==="delete")void deletePhone(phone,button);
  else status("تم إلغاء حذف الرقم.",false,"cancel");
 },{once:true});
 dialog.showModal();
}
async function deletePhone(phone,button){
 const seq=opened;button.disabled=true;
 status("جاري حذف الرقم…");
 try {
  const {data,error}=await client().rpc("delete_my_saved_contact_phone",{p_phone:phone});
  if(seq!==opened)return;
  if(error?.message?.includes("contact_phone_pending_topup"))throw Error("فيه طلب شحن قيد المتابعة من هذا الرقم. حاول بعد انتهاء الطلب.");
  if(error||data!==true)throw Error("تعذر حذف الرقم. حاول مرة ثانية.");
  await loadRegistration(seq);
  if(seq!==opened)return;
  if($(".pv-status").dataset.error==="false")status("تم حذف الرقم بنجاح.",false,"success");
  window.dispatchEvent(new Event("l1017n:account-phones-updated"));
  if(typeof renderAccount==="function")void Promise.resolve(renderAccount()).catch(()=>{});
 }catch(e){if(seq===opened){button.disabled=false;status(e.message,true)}}
}
function close(){
 if(!panel?.classList.contains("visible"))return;
 opened++;
 status("");
 const dialog=$(".pv-delete-dialog");
 if(dialog.open)dialog.close("cancel");
 panel.hidden=true;panel.classList.remove("visible");
 document.body.classList.remove("phone-wizard-open");
 focusBefore?.focus?.({preventScroll:true});
}
function create(){
 if(panel)return;
 panel=document.createElement("section");
 panel.id="phoneVerifyWizard";panel.hidden=true;panel.dir="rtl";
 panel.setAttribute("role","dialog");
 panel.setAttribute("aria-modal","true");
 panel.setAttribute("aria-labelledby","phoneWizardHeading");
 panel.innerHTML='<div class="pv-shell"><header class="pv-header"><button type="button" class="pv-back" aria-label="رجوع"><span aria-hidden="true">→</span></button><span>حساب L1017n</span></header><div class="pv-body"><h1 class="pv-heading" id="phoneWizardHeading">أرقام الهاتف</h1><section class="pv-carrier-section pv-libyana"><h2>أرقام ليبيانا <span data-pv-phone-count="libyana"></span></h2><ul class="pv-saved-phones" data-pv-phone-list="libyana" aria-label="أرقام ليبيانا المحفوظة"></ul></section><section class="pv-carrier-section pv-madar"><h2>أرقام المدار <span data-pv-phone-count="madar"></span></h2><ul class="pv-saved-phones" data-pv-phone-list="madar" aria-label="أرقام المدار المحفوظة"></ul></section><form class="pv-registration"><div class="pv-carrier-choice" role="group" aria-label="اختر شركة الاتصال"><button type="button" data-pv-carrier="libyana" aria-pressed="true">ليبيانا</button><button type="button" data-pv-carrier="madar" aria-pressed="false">المدار</button></div><label for="pvRegisterNumber">إضافة رقم الهاتف</label><div class="pv-inline-phone-add"><div class="pv-input-row"><input id="pvRegisterNumber" type="tel" autocomplete="tel-national" inputmode="tel" dir="ltr" placeholder="09xxxxxxxx" maxlength="15" required></div><button type="submit" class="pv-action">✓ حفظ</button></div><p class="pv-limit-info" role="status">يمكنك حفظ حتى 3 أرقام لكل شركة.</p></form><div class="pv-status" role="status" aria-live="polite" aria-atomic="true" hidden><span class="pv-notice-icon" aria-hidden="true"></span><span class="pv-notice-text"></span></div></div></div>';
 panel.insertAdjacentHTML("beforeend",`
  <dialog class="pv-delete-dialog" aria-labelledby="pvDeleteHeading" aria-describedby="pvDeleteNumber">
   <div class="pv-delete-icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
     <path d="M4 7h16m-10 4v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/>
    </svg>
   </div>
   <h2 id="pvDeleteHeading">هل أنت متأكد من حذف الرقم؟</h2>
   <p id="pvDeleteNumber"><bdi dir="ltr"></bdi></p>
   <form method="dialog" class="pv-delete-actions">
    <button type="submit" value="cancel" autofocus>إلغاء</button>
    <button type="submit" value="delete" class="pv-delete-confirm">حذف الرقم</button>
   </form>
  </dialog>`);
 document.body.appendChild(panel);
 $(".pv-registration").addEventListener("submit",registerPhone);
 for(const b of panel.querySelectorAll("[data-pv-carrier]"))b.addEventListener("click",()=>{if(phoneSaving)return;selectedCarrier=b.dataset.pvCarrier;syncCarrier();});
 $(".pv-back").addEventListener("click",close);
 panel.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$(".pv-delete-dialog").open)close()});
}
function open(carrier){
 focusBefore=document.activeElement;create();phonesLoaded=false;if(carrier==="libyana"||carrier==="madar")selectedCarrier=carrier;syncCarrier();
 const seq=++opened;panel.hidden=false;panel.classList.add("visible");
 document.body.classList.add("phone-wizard-open");
 $(".pv-back").focus({preventScroll:true});void loadRegistration(seq);
}
window.openPhoneRegistrationPage=open;
window.openPhoneVerificationPage=open;
window.openAccountPhonesPage=open;
window.openPhoneChangePage=open;
window.closePhoneVerificationPage=close;
window.closePhoneChangePage=close;
})();