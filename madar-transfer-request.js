(()=>{"use strict";
const form=document.getElementById("madarDirectTransferForm"),phone=document.getElementById("mtpPhone"),amount=document.getElementById("mtpAmount"),total=document.getElementById("mtpTotal"),button=document.getElementById("mtpSubmit"),result=document.getElementById("mtpResult"),dialog=document.getElementById("madarTransferPreview");
if(!form||!phone||!amount||!total||!button||!result||!dialog)return;
let busy=false,done=false;
const numbers=v=>String(v).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0));
const cleaned=v=>numbers(v).replace(/[\s-]/g,"");
function status(text,error=false){result.textContent=text;result.hidden=false;result.dataset.error=String(error)}
function refresh(){const n=Number(amount.value),valid=Number.isInteger(n)&&n>=1&&n<=100;total.textContent=(valid?n:0)+" د.ل";if(!busy&&!done)button.textContent=valid?"خصم "+n+" د.ل وإرسال الطلب":"إرسال طلب التحويل"}
amount.addEventListener("input",refresh);
const checkButton=document.getElementById("mtpPhoneCheck"),checkResult=document.getElementById("mtpPhoneCheckResult");
const phoneValid=v=>/^09[13]\d{7}$/.test(v);
function resetCheck(){if(checkButton){checkButton.textContent="تحقق";delete checkButton.dataset.valid}if(checkResult){checkResult.hidden=true;checkResult.textContent=""}delete phone.dataset.valid;phone.removeAttribute("aria-invalid")}
function showCheck(){const valid=phoneValid(cleaned(phone.value));if(checkButton){checkButton.dataset.valid=String(valid);checkButton.textContent=valid?"صحيح ✓":"تحقق"}if(checkResult){checkResult.hidden=false;checkResult.dataset.valid=String(valid);checkResult.textContent=valid?"✓ صيغة رقم المدار صحيحة.":"رقم غير صحيح: أدخل 10 أرقام تبدأ بـ 091 أو 093."}phone.dataset.valid=String(valid);phone.setAttribute("aria-invalid",String(!valid));return valid}
checkButton?.addEventListener("click",showCheck);
phone.addEventListener("input",()=>{phone.value=cleaned(phone.value).slice(0,10);resetCheck()});
dialog.addEventListener("close",()=>{if(done){done=false;phone.value="";amount.value="";resetCheck();result.hidden=true;button.disabled=false;refresh()}});
let memoryKey="";
const getKey=uid=>{try{return sessionStorage.getItem("l1017.madar.pending."+uid)||memoryKey}catch{return memoryKey}};
const setKey=(uid,id)=>{memoryKey=id;try{if(id)sessionStorage.setItem("l1017.madar.pending."+uid,id);else sessionStorage.removeItem("l1017.madar.pending."+uid)}catch{}};
const errors={not_authenticated:"سجّل دخولك أولاً في المتجر.",invalid_request:"تأكد من رقم المدار ومن القيمة (1 إلى 100 د.ل).",select_libyana_wallet:"اجعل محفظة ليبيانا أساسية من قسم المحفظة أولاً.",checkout_wallet_mismatch:"اختر محفظة ليبيانا من المحفظة أولاً.",phone_required_before_purchase:"احفظ رقم حسابك في الموقع أولاً.",insufficient_balance:"رصيد ليبيانا غير كافٍ. اشحن محفظتك ثم أعد المحاولة.",notification_unavailable:"إشعارات الإدارة غير متاحة حالياً. لم يتم خصم الرصيد.",service_unavailable:"الخدمة غير متاحة حالياً. لم يتم خصم الرصيد.",service_inactive:"الخدمة غير متاحة حالياً.",too_many_pending_requests:"لديك طلبات تحويل تنتظر التنفيذ. تابعها أولاً من طلباتي.",notification_failed_refunded:"تعذر إرسال إشعار الإدارة، وأُعيد المبلغ لمحفظة ليبيانا.",order_closed_refunded:"هذا الطلب أغلق واستُرجع المبلغ. يمكنك إنشاء طلب جديد.",request_conflict:"راجع طلباتي للتأكد من الطلب السابق قبل إرسال طلب جديد."};
button.addEventListener("click",async e=>{
 e.preventDefault();e.stopPropagation();if(busy||done)return;
 const target=cleaned(phone.value),value=Number(amount.value);
 if(!showCheck()||!Number.isInteger(value)||value<1||value>100){status(errors.invalid_request,true);return}
 const c=typeof supabaseClient!=="undefined"?supabaseClient:null;if(!c){status("جاري تجهيز المتجر، حاول بعد قليل.",true);return}
 busy=true;button.disabled=true;button.textContent="جاري إرسال الطلب…";result.hidden=true;
 let uid="",key="";
 try{
  const session=await c.auth.getSession();uid=session?.data?.session?.user?.id||"";
  if(!uid){status(errors.not_authenticated,true);return}
  key=getKey(uid)||crypto.randomUUID();setKey(uid,key);
  const response=await c.functions.invoke("l1017n-madar-transfer-request",{body:{phone:target,amount:value,request_id:key,consent:true}});
  let data=response.data;if(response.error&&response.error.context&&typeof response.error.context.json==="function"){try{data=await response.error.context.json()}catch{}}
  if(data?.ok&&data?.order_id){
   done=true;setKey(uid,"");phone.value="";resetCheck();
   status(data.notice==="sent"?"تم خصم "+value+" د.ل وإرسال طلبك للإدارة. تابعه من طلباتي.":"تم تسجيل طلبك المدفوع، وإشعار الإدارة بانتظار التأكيد. تابعه من طلباتي ولا ترسل طلبًا مكررًا.");
   button.textContent="تم تسجيل الطلب ✓";
   try{if(typeof renderCustomerHeaderWallet==="function")await renderCustomerHeaderWallet(session.data.session.user)}catch{}
   try{if(typeof renderOrders==="function")await renderOrders()}catch{}
   return;
  }
  const code=data?.error;
  if(errors[code]){
   setKey(uid,"");status(errors[code],true);
  }else{status("تعذر تأكيد النتيجة. راجع طلباتي أو أعد المحاولة بنفس الرقم والقيمة حتى لا يتكرر الخصم.",true)}
 }catch{status("تعذر تأكيد النتيجة. راجع طلباتي أو أعد المحاولة بنفس الرقم والقيمة حتى لا يتكرر الخصم.",true)}
 finally{busy=false;if(!done){button.disabled=false;refresh()}}
});
form.addEventListener("keydown", e=>{if(e.key==="Enter"&&(e.target===phone||e.target===amount)){e.preventDefault();button.click()}});
refresh();
})();
