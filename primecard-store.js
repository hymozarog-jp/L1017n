(function(){
'use strict';
const client=()=>typeof supabaseClient!=='undefined'?supabaseClient:null;
const byId=id=>document.getElementById(id);
const el=(tag,cls,text)=>{let x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;};
const labels={'roblox-codes':'أكواد روبلوكس','telegram-stars':'نجوم تيليجرام','telegram-premium':'تيليجرام Premium','subscriptions':'اشتراكات رقمية','playstation-codes':'بطاقات بلايستيشن'};
const pic={'roblox-codes':'◇','telegram-stars':'★','telegram-premium':'✦','subscriptions':'▶'};
const psRegions={us:['أمريكا','USD'],sa:['السعودية','SAR'],ae:['الإمارات','AED'],bh:['البحرين','USD'],fr:['فرنسا','EUR'],kw:['الكويت','USD'],lb:['لبنان','USD'],om:['عُمان','USD'],qa:['قطر','USD'],tr:['تركيا','TRY'],gb:['المملكة المتحدة','GBP'],ca:['كندا','CAD'],in:['الهند','INR'],pl:['بولندا','PLN']};
const psDescription=p=>{const k=String(p.sku).split('-')[1],r=psRegions[k];return r?p.amount+' '+(p.sku.includes('-usd-')?'USD':r[1])+' · '+r[0]:'بطاقة بلايستيشن';};
const amount=p=>p.category==='playstation-codes'?psDescription(p):p.category==='roblox-codes'?p.amount+' Robux':p.category==='telegram-stars'?p.amount+' نجمة':p.amount+' شهر';
const money=n=>Number(n).toFixed(3)+' د.ل';
function starArtwork(container){const im=el('img');im.src='telegram-stars-art.svg?v=20261224';im.alt='نجوم تيليجرام';im.decoding='async';im.style.cssText='display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit;';container.replaceChildren(im);return container;}
let current=[],mounted=false,dialog=null,pending=false,refreshing=false,receiptTimer=0,telegramPage=null,telegramCategory='telegram-stars';
async function rpc(name,args){const c=client();if(!c)throw Error('not_ready');const r=await c.rpc(name,args||{});if(r.error)throw r.error;return r.data;}
const errorText=e=>({supplier_sales_paused:'الخدمة غير متاحة حالياً.',supplier_balance_unavailable:'الباقة غير متاحة حالياً، لم يُخصم من رصيدك.',price_changed:'السعر تغيّر. حدّث الصفحة وأعد المحاولة.',quote_expired:'حدّث الباقات ثم أعد الاختيار.',wallet_not_supported:'هذه الباقة متاحة من محفظة ليبيانا فقط.',wallet_unavailable_or_insufficient:'تأكد من رصيد محفظة ليبيانا والرقم المحفوظ.',order_already_pending:'عندك طلب من نفس الباقة قيد التنفيذ.',idempotency_conflict:'يوجد طلب سابق يحتاج مراجعة.'})[e?.message]||'لم نتأكد من الطلب. راجع طلباتك قبل المحاولة من جديد.';
function close(){if(pending)return;dialog?.remove();dialog=null;}
function closeTelegramPage(){if(pending)return;close();telegramPage?.remove();telegramPage=null;document.body.classList.remove('pc-telegram-open');}
const canOrder=p=>p.sales_enabled===true||p.wait_for_funds===true;
function telegramCheckout(p){
 if(pending)return;close();
 dialog=el('div','pc-overlay pc-telegram-overlay');dialog.setAttribute('dir','rtl');
 const card=el('div','pc-dialog pc-telegram-sheet');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label','شراء باقة تيليجرام');
 const grip=el('div','pc-sheet-grip');grip.setAttribute('aria-hidden','true');
 const top=el('div','pc-sheet-head');const back=el('button','pc-close','إغلاق');back.type='button';back.onclick=close;top.append(el('h2','',labels[p.category]),back);
 const pack=el('div','pc-telegram-pack');const ico=el('span','',p.category==='telegram-stars'?'★':'✦');if(p.category==='telegram-stars')starArtwork(ico);const info=el('div','');info.append(el('strong','',amount(p)),el('p','pc-note','من محفظة ليبيانا'));pack.append(ico,info,el('strong','pc-price',money(p.price_libyana)));
 const lab=el('label','','اسم مستخدم تيليجرام');const input=el('input','pc-input');input.placeholder='@username';input.autocapitalize='none';input.autocomplete='off';input.spellcheck=false;input.dir='ltr';input.inputMode='text';lab.append(input);
 const consent=el('label','pc-consent');const check=el('input');check.type='checkbox';consent.append(check,el('span','','أوافق على إرسال اسم المستخدم للمورّد للتحقق والتسليم. لا نطلب كلمة المرور.'));
 const verify=el('button','pc-verify','تحقق من الحساب');verify.type='button';
 const msg=el('p','pc-status','');msg.setAttribute('aria-live','polite');
 const result=el('div','pc-verified-result');result.hidden=true;
 const waiting=p.wait_for_funds===true&&p.sales_enabled!==true;
 const waitInfo=el('p','pc-note',waiting?'هذه الباقة متاحة للطلب، لكن التنفيذ ينتظر تعبئة رصيد المورد. إذا لم يبدأ التنفيذ خلال 30 دقيقة يرجع المبلغ لمحفظتك تلقائياً.':'');waitInfo.hidden=!waiting;
 const waitConsent=el('label','pc-consent');const waitCheck=el('input');waitCheck.type='checkbox';waitConsent.append(waitCheck,el('span','','أوافق على خصم السعر الآن وانتظار التنفيذ حتى 30 دقيقة.'));waitConsent.hidden=!waiting;
 const buy=el('button','pc-buy',waiting?'تأكيد الطلب المدفوع':p.sales_enabled===true?'تأكيد الشراء':'غير متوفر حالياً');buy.type='button';buy.disabled=true;
 let verified='',expires=0,checking=false,seq=0,timer=0;
 const canonical=()=>input.value.trim().replace(/^@/,'').toLowerCase();
 const reset=()=>{verified='';expires=0;result.hidden=true;result.replaceChildren();buy.disabled=true;clearTimeout(timer);};
 input.addEventListener('input',()=>{seq++;reset();msg.textContent='';});
 check.addEventListener('change',()=>{if(!check.checked){seq++;reset();}});
 waitCheck.addEventListener('change',()=>{buy.disabled=!canOrder(p)||!verified||Date.now()>=expires||(waiting&&!waitCheck.checked);});
 verify.onclick=async()=>{
  const name=canonical();if(checking)return;
  if(!/^[a-z0-9_]{5,32}$/.test(name)){msg.textContent='اكتب اسم مستخدم صحيح من 5 إلى 32 حرفاً أو رقماً.';return;}
  if(!check.checked){msg.textContent='وافق على إرسال اسم المستخدم للتحقق.';return;}
  const c=client();if(!c){msg.textContent='جاري تجهيز المتجر.';return;}
  const sess=await c.auth.getSession();if(!sess?.data?.session?.user){msg.textContent='سجّل دخولك في المتجر أولاً، ثم تحقق من الحساب.';return;}
  reset();checking=true;verify.disabled=true;verify.textContent='جاري التحقق…';msg.textContent='';const id=++seq;
  try{
   const response=await c.functions.invoke('l1017n-primecard-telegram-verify',{body:{category:p.category,username:name,consent:true}});
   if(id!==seq||canonical()!==name||!check.checked||!card.isConnected)return;
   if(response.error){let status=response.error?.context?.status;msg.textContent=status===429?'كثرة المحاولات. جرّب بعد دقيقة.':'تعذر التحقق الآن. حاول مرة أخرى.';return;}
   if(response.data?.valid!==true){msg.textContent='لم يتم العثور على الحساب. تأكد من اليوزر.';return;}
   if(response.data.username!==name){msg.textContent='تعذر مطابقة الحساب.';return;}
   const validity=Math.min(300,Number(response.data.expires_in)||300);
   verified=name;expires=Date.now()+validity*1000;
   const avatar=el('img','pc-verified-avatar');avatar.src=response.data.avatar_url||'telegram-reference-cover.svg';avatar.alt=response.data.avatar_url?'صورة الحساب العامة':'رمز تيليجرام';avatar.referrerPolicy='no-referrer';avatar.addEventListener('error',()=>{avatar.src='telegram-reference-cover.svg';avatar.alt='رمز تيليجرام';},{once:true});
   const account=el('div','pc-verified-info');account.append(el('strong','','✓ تم التحقق من الحساب'),el('span','',response.data.display_name||('@'+name)),el('small','','@'+name));result.append(avatar,account);result.hidden=false;
   buy.disabled=!canOrder(p)||(waiting&&!waitCheck.checked);
   timer=setTimeout(()=>{reset();msg.textContent='انتهت صلاحية التحقق، تحقق مرة ثانية.';},validity*1000);
  }catch{if(id===seq)msg.textContent='تعذر التحقق الآن. حاول مرة أخرى.';}
  finally{checking=false;verify.disabled=false;verify.textContent='تحقق من الحساب';}
 };
 buy.onclick=async()=>{
  if(pending||!canOrder(p)||!check.checked||(waiting&&!waitCheck.checked)||verified!==canonical()||Date.now()>=expires)return;
  const c=client(),sess=await c.auth.getSession(),uid=sess?.data?.session?.user?.id;if(!uid)return;
  const keyName='primecard-pending:'+uid+':'+p.sku;let key;
  try{key=localStorage.getItem(keyName);if(!key){key=crypto.randomUUID();localStorage.setItem(keyName,key);}}catch{msg.textContent='لا يمكن تأكيد الطلب بأمان على هذا الجهاز.';return;}
  pending=true;buy.disabled=true;verify.disabled=true;input.disabled=true;check.disabled=true;waitCheck.disabled=true;msg.textContent='جاري تأكيد طلبك…';
  try{const data=await rpc(waiting?'primecard_checkout_wait':'primecard_checkout',{p_sku:p.sku,p_client:key,p_price:p.price_libyana,p_recipient:verified,p_consent:true,...(waiting?{p_wait_consent:waitCheck.checked}:{})});if(!data?.order_id)throw Error('unconfirmed');localStorage.removeItem(keyName);msg.textContent=data.waiting_funds===true?'تم استلام طلبك المدفوع. بانتظار تجهيز الرصيد؛ تابع طلباتي.':'تم استلام طلبك المدفوع. تابع التسليم في طلباتي.';buy.textContent='تم الاستلام';await receipts();}
  catch(e){msg.textContent=e?.message==='telegram_verification_required'?'انتهت صلاحية التحقق. تحقق من الحساب مجدداً.':errorText(e);buy.textContent='راجع طلباتك';}
  finally{pending=false;}
 };
 card.append(grip,top,pack,lab,consent,verify,msg,result);if(waiting)card.append(waitInfo,waitConsent);card.append(buy);
 dialog.addEventListener('click',e=>{if(e.target===dialog&&!checking)close();});dialog.append(card);document.body.append(dialog);
 // Keep the iPhone keyboard closed until the user chooses the input.
 back.focus({preventScroll:true});
}
function drawTelegramPage(){
 if(!telegramPage)return;telegramPage.replaceChildren();
 const header=el('header','pc-telegram-header');const back=el('button','pc-close','رجوع');back.type='button';back.onclick=closeTelegramPage;header.append(el('span','','L1017N • TELEGRAM'),back);
 const hero=el('div','pc-telegram-hero');const image=el('img');image.src='telegram-reference-cover.svg';image.alt='Telegram';const heroText=el('div');heroText.append(el('h1','','تيليجرام'),el('p','pc-note','نجوم واشتراكات Premium'));hero.append(image,heroText);
 const tabs=el('div','pc-telegram-tabs'),grid=el('div','pc-telegram-grid');
 for(const k of ['telegram-stars','telegram-premium']){const btn=el('button','',labels[k]);btn.type='button';btn.dataset.cat=k;btn.setAttribute('aria-pressed',String(k===telegramCategory));btn.onclick=()=>{telegramCategory=k;drawTelegramPage();};tabs.append(btn);}
 const products=current.filter(p=>p.category===telegramCategory);
 if(!products.length)grid.append(el('p','pc-note','جاري تجهيز الباقات…'));
 else for(const p of products){const box=el('article','pc-telegram-product');const icon=el('div','pc-telegram-product-art',telegramCategory==='telegram-stars'?'★':'✦');if(telegramCategory==='telegram-stars')starArtwork(icon);const textBody=el('div');textBody.append(el('strong','',amount(p)),el('span','pc-price',money(p.price_libyana)));const btn=el('button','pc-buy',p.sales_enabled===true?'شراء الآن':p.wait_for_funds===true?'اطلب الآن':'عرض الباقة');btn.type='button';btn.onclick=()=>telegramCheckout(p);box.append(icon,textBody,btn);grid.append(box);}
 telegramPage.append(header,hero,tabs,el('h2','pc-heading',labels[telegramCategory]),grid);
 if(products.length&&!products.some(p=>p.sales_enabled===true))telegramPage.append(el('p','pc-note pc-telegram-preview-note',products.some(p=>p.wait_for_funds===true)?'يمكنك الطلب الآن؛ التنفيذ عند تجهيز الرصيد.':'الشراء غير متوفر حالياً؛ يمكنك التحقق من حسابك.'));
}
window.openPrimeCardCodeCheckout=async function(sku){
 let p;try{const list=await rpc('primecard_catalog');p=Array.isArray(list)?list.find(p=>p.category==='roblox-codes'&&p.sku===sku):null;}catch{}
 if(!p||!canOrder(p)){showDialogMessage('الشراء غير متاح حاليًا. لم يُخصم أي رصيد.');return;}
 return checkout(p);
};
window.openPrimeCardPlayStationCheckout=async function(sku){
 let p;try{const list=await rpc('primecard_catalog');p=Array.isArray(list)?list.find(p=>p.category==='playstation-codes'&&p.sku===sku):null;}catch{}
 if(!p||!canOrder(p)){showDialogMessage('الشراء غير متاح حاليًا. لم يُخصم أي رصيد.');return;}
 return checkout(p);
};
window.openPrimeCardTelegramPage=function(){
 if(telegramPage){drawTelegramPage();return;}
 telegramCategory='telegram-stars';telegramPage=el('section','pc-telegram-page');telegramPage.id='pcTelegramPage';telegramPage.dir='rtl';telegramPage.setAttribute('role','dialog');telegramPage.setAttribute('aria-modal','true');telegramPage.setAttribute('aria-label','باقات تيليجرام');document.body.append(telegramPage);document.body.classList.add('pc-telegram-open');drawTelegramPage();refresh().then(()=>{if(telegramPage)drawTelegramPage();});
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&telegramPage&&!pending){if(dialog)close();else closeTelegramPage();}});
async function checkout(p){
 if(p.delivery_type==='telegram'){telegramCheckout(p);return;}
 const waiting=['playstation-codes','roblox-codes'].includes(p.category)&&p.wait_for_funds===true&&p.sales_enabled!==true;
 if(pending||(!p.sales_enabled&&!waiting))return;const c=client();if(!c)return;
 const sess=await c.auth.getSession();const uid=sess?.data?.session?.user?.id;
 if(!uid){const f=byId('authModal')||document.querySelector('[data-view="account"]');if(f?.click)f.click();showDialogMessage('سجّل دخولك ثم ارجع لاختيار الباقة.');return;}
 close();dialog=el('div','pc-overlay');dialog.setAttribute('dir','rtl');const card=el('div','pc-dialog');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');
 const back=el('button','pc-close','رجوع');back.type='button';back.onclick=close;card.append(back,el('h2','',labels[p.category]),el('p','pc-amount',amount(p)),el('strong','pc-price',money(p.price_libyana)),el('p','pc-note',p.category==='playstation-codes'?'الدفع من محفظة ليبيانا فقط. يجب مطابقة دولة البطاقة مع دولة حسابك.':'الدفع من محفظة ليبيانا. لا نطلب كلمة مرور أو رمز تحقق.'));
 let input=null;
 if(p.delivery_type==='telegram'){const l=el('label','','اسم مستخدم تيليجرام');input=el('input','pc-input');input.placeholder='@username';input.autocapitalize='none';input.autocomplete='off';input.dir='ltr';l.append(input);card.append(l);}
 const consent=el('label','pc-consent');const check=el('input');check.type='checkbox';consent.append(check,el('span','',p.delivery_type==='telegram'?'أوافق على إرسال اسم مستخدم تيليجرام الذي كتبته إلى المورّد لتنفيذ الطلب.':p.category==='playstation-codes'?'أؤكد مطابقة دولة حساب PlayStation للبطاقة، وأوافق على استلام الكود في طلباتي.':'أوافق على شراء الكود الرقمي واستلامه في طلباتي.'));card.append(consent);
 const waitCheck=el('input');waitCheck.type='checkbox';
 if(waiting){card.append(el('p','pc-note','سيُخصم السعر الآن بعد موافقتك، ويبدأ التنفيذ عند تجهيز رصيد المورد. إذا لم يبدأ خلال 30 دقيقة يرجع المبلغ لمحفظتك تلقائياً.'));const wc=el('label','pc-consent');wc.append(waitCheck,el('span','','أوافق على خصم السعر وانتظار التنفيذ حتى 30 دقيقة.'));card.append(wc);}
 const msg=el('p','pc-status','');msg.setAttribute('aria-live','polite');const btn=el('button','pc-buy',waiting?'تأكيد الطلب المدفوع':'تأكيد الشراء');btn.type='button';btn.disabled=true;
 const updateButton=()=>btn.disabled=pending||!check.checked||(waiting&&!waitCheck.checked);check.onchange=updateButton;waitCheck.onchange=updateButton;
 btn.onclick=async()=>{if(pending||!check.checked||(waiting&&!waitCheck.checked))return;
 const recipient=input?.value.trim()||'';if(input&&!/^@?[A-Za-z0-9_]{5,32}$/.test(recipient)){msg.textContent='اكتب اسم مستخدم تيليجرام صحيح.';return;}
 const keyName='primecard-pending:'+uid+':'+p.sku;let key;
 try{key=localStorage.getItem(keyName);if(!key){key=crypto.randomUUID();localStorage.setItem(keyName,key);}}catch{msg.textContent='لا يمكن تأكيد الطلب بأمان على هذا الجهاز.';return;}
 pending=true;btn.disabled=true;msg.textContent='جاري تأكيد طلبك…';
 try{const data=await rpc(waiting?'primecard_checkout_wait':'primecard_checkout',{p_sku:p.sku,p_client:key,p_price:p.price_libyana,p_recipient:recipient||null,p_consent:true,...(waiting?{p_wait_consent:true}:{})});
 if(!data?.order_id)throw Error('unconfirmed');
 // Keep client key until the server confirms the exact checkout. After confirmation no repeat click.
 localStorage.removeItem(keyName);msg.textContent=data.waiting_funds===true?'تم استلام طلبك المدفوع بانتظار تجهيز الرصيد. تابع الحالة في طلباتي.':'تم استلام طلبك المدفوع. تابع التسليم من طلباتي.';btn.textContent='تم الاستلام';btn.disabled=true;back.textContent='إغلاق';await receipts();
 }catch(e){msg.textContent=errorText(e);btn.textContent='راجع طلباتك';btn.disabled=true;}finally{pending=false;}
 };card.append(msg,btn);dialog.append(card);document.body.append(dialog);back.focus();
}
function showDialogMessage(t){close();dialog=el('div','pc-overlay');const card=el('div','pc-dialog');card.setAttribute('role','dialog');const b=el('button','pc-close','رجوع');b.onclick=close;card.append(b,el('p','',t));dialog.append(card);document.body.append(dialog);}
function mount(){const store=byId('storeView'),orders=byId('ordersView');if(!store||!orders)return false;

 if(!byId('pc-receipts')){const section=el('section','pc-section');section.id='pc-receipts';section.hidden=true;orders.append(section);}
 return true;
}
async function receipts(){
 const root=byId('pc-receipts'),c=client();if(!root||!c)return;
 try{const sess=await c.auth.getSession();if(!sess?.data?.session?.user){root.hidden=true;root.replaceChildren();return;}
 const owner=sess.data.session.user.id;const items=await rpc('primecard_my_receipts');const nowSession=await c.auth.getSession();if(nowSession?.data?.session?.user?.id!==owner){root.hidden=true;root.replaceChildren();return;}if(!Array.isArray(items))return;
 root.replaceChildren();root.hidden=!items.length;if(!items.length)return;
 root.append(el('h2','pc-heading','طلبات المنتجات الرقمية'));
 for(const p of items){const box=el('article','pc-receipt');const status=({queued:'قيد الانتظار',submitting:'قيد التنفيذ',processing:'قيد التنفيذ',uncertain:'قيد التحقق',completed:'تم التنفيذ',refunded:'تم إرجاع الرصيد'})[p.state]||'قيد التحقق';const psMatch=String(p.sku).match(/^playstation-([a-z]{2})(-usd)?-(\d+)$/);const title=psMatch&&psRegions[psMatch[1]]?'بلايستيشن · '+psRegions[psMatch[1]][0]+' · '+psMatch[3]+' '+(psMatch[2]?'USD':psRegions[psMatch[1]][1]):p.sku;box.append(el('strong','',title),el('span','pc-status',status));
 if(p.state==='completed'&&Array.isArray(p.codes)){for(const code of p.codes){if(typeof code!=='string')continue;const row=el('div','pc-code'),field=el('code','',code),b=el('button','pc-close','نسخ');b.onclick=async()=>{try{await navigator.clipboard.writeText(code);b.textContent='تم النسخ';}catch{b.textContent='حدد الكود للنسخ';}};row.append(field,b);box.append(row);}}
 root.append(box);}
 }catch{root.hidden=true;root.replaceChildren();}
}
async function refresh(){if(refreshing||!client()||!mount())return;refreshing=true;try{const data=await rpc('primecard_catalog');if(Array.isArray(data)){current=data.filter(p=>labels[p.category]&&Number(p.price_libyana)>0&&typeof p.sku==='string');}}catch{}finally{refreshing=false;}}
function init(){if(mounted)return;if(!client()||!mount()){setTimeout(init,1000);return;}mounted=true;refresh();receipts();client().auth.onAuthStateChange(()=>{let r=byId('pc-receipts');if(r){r.hidden=true;r.replaceChildren();}setTimeout(receipts,0);});document.addEventListener('click',e=>{if(e.target.closest('[data-view="orders"]'))setTimeout(receipts,300);});setInterval(()=>{if(!document.hidden){refresh();if(byId('ordersView')&&!byId('ordersView').classList.contains('hidden'))receipts();}},60000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
