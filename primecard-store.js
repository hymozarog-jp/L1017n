(function(){
'use strict';
const client=()=>typeof supabaseClient!=='undefined'?supabaseClient:null;
const byId=id=>document.getElementById(id);
const el=(tag,cls,text)=>{let x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;};
const labels={'roblox-codes':'أكواد روبلوكس','telegram-stars':'نجوم تيليجرام','telegram-premium':'تيليجرام Premium','subscriptions':'اشتراكات رقمية'};
const pic={'roblox-codes':'◇','telegram-stars':'★','telegram-premium':'✦','subscriptions':'▶'};
const amount=p=>p.category==='roblox-codes'?p.amount+' Robux':p.category==='telegram-stars'?p.amount+' نجمة':p.amount+' شهر';
const money=n=>Number(n).toFixed(3)+' د.ل';
let current=[],mounted=false,dialog=null,pending=false,refreshing=false,receiptTimer=0;
async function rpc(name,args){const c=client();if(!c)throw Error('not_ready');const r=await c.rpc(name,args||{});if(r.error)throw r.error;return r.data;}
const errorText=e=>({supplier_sales_paused:'الخدمة غير متاحة حالياً.',price_changed:'السعر تغيّر. حدّث الصفحة وأعد المحاولة.',quote_expired:'حدّث الباقات ثم أعد الاختيار.',wallet_not_supported:'هذه الباقة متاحة من محفظة ليبيانا فقط.',wallet_unavailable_or_insufficient:'تأكد من رصيد محفظة ليبيانا والرقم المحفوظ.',order_already_pending:'عندك طلب من نفس الباقة قيد التنفيذ.',idempotency_conflict:'يوجد طلب سابق يحتاج مراجعة.'})[e?.message]||'لم نتأكد من الطلب. راجع طلباتك قبل المحاولة من جديد.';
function close(){if(pending)return;dialog?.remove();dialog=null;}
async function checkout(p){
 if(pending||p.sales_enabled!==true)return;const c=client();if(!c)return;
 const sess=await c.auth.getSession();const uid=sess?.data?.session?.user?.id;
 if(!uid){const f=byId('authModal')||document.querySelector('[data-view="account"]');if(f?.click)f.click();showDialogMessage('سجّل دخولك ثم ارجع لاختيار الباقة.');return;}
 close();dialog=el('div','pc-overlay');dialog.setAttribute('dir','rtl');const card=el('div','pc-dialog');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');
 const back=el('button','pc-close','رجوع');back.type='button';back.onclick=close;card.append(back,el('h2','',labels[p.category]),el('p','pc-amount',amount(p)),el('strong','pc-price',money(p.price_libyana)),el('p','pc-note','الدفع من محفظة ليبيانا. لا نطلب كلمة مرور أو رمز تحقق.'));
 let input=null;
 if(p.delivery_type==='telegram'){const l=el('label','','اسم مستخدم تيليجرام');input=el('input','pc-input');input.placeholder='@username';input.autocapitalize='none';input.autocomplete='off';input.dir='ltr';l.append(input);card.append(l);}
 const consent=el('label','pc-consent');const check=el('input');check.type='checkbox';consent.append(check,el('span','',p.delivery_type==='telegram'?'أوافق على إرسال اسم مستخدم تيليجرام الذي كتبته إلى المورّد لتنفيذ الطلب.':'أوافق على شراء الكود الرقمي واستلامه في طلباتي.'));card.append(consent);
 const msg=el('p','pc-status','');msg.setAttribute('aria-live','polite');const btn=el('button','pc-buy','تأكيد الشراء');btn.type='button';btn.disabled=true;
 check.onchange=()=>btn.disabled=!check.checked;
 btn.onclick=async()=>{if(pending||!check.checked)return;
 const recipient=input?.value.trim()||'';if(input&&!/^@?[A-Za-z0-9_]{5,32}$/.test(recipient)){msg.textContent='اكتب اسم مستخدم تيليجرام صحيح.';return;}
 const keyName='primecard-pending:'+uid+':'+p.sku;let key;
 try{key=localStorage.getItem(keyName);if(!key){key=crypto.randomUUID();localStorage.setItem(keyName,key);}}catch{msg.textContent='لا يمكن تأكيد الطلب بأمان على هذا الجهاز.';return;}
 pending=true;btn.disabled=true;msg.textContent='جاري تأكيد طلبك…';
 try{const data=await rpc('primecard_checkout',{p_sku:p.sku,p_client:key,p_price:p.price_libyana,p_recipient:recipient||null,p_consent:true});
 if(!data?.order_id)throw Error('unconfirmed');
 // Keep client key until the server confirms the exact checkout. After confirmation no repeat click.
 localStorage.removeItem(keyName);msg.textContent='تم استلام طلبك المدفوع. تابع التسليم من طلباتي.';btn.textContent='تم الاستلام';btn.disabled=true;back.textContent='إغلاق';await receipts();
 }catch(e){msg.textContent=errorText(e);btn.textContent='راجع طلباتك';btn.disabled=true;}finally{pending=false;}
 };card.append(msg,btn);dialog.append(card);document.body.append(dialog);back.focus();
}
function showDialogMessage(t){close();dialog=el('div','pc-overlay');const card=el('div','pc-dialog');card.setAttribute('role','dialog');const b=el('button','pc-close','رجوع');b.onclick=close;card.append(b,el('p','',t));dialog.append(card);document.body.append(dialog);}
function mount(){const store=byId('storeView'),orders=byId('ordersView');if(!store||!orders)return false;
 if(!byId('pc-store')){const section=el('section','pc-section');section.id='pc-store';section.hidden=true;const recent=byId('storeRecentPurchases');if(recent&&recent.parentNode===store)store.insertBefore(section,recent);else store.append(section);}
 if(!byId('pc-receipts')){const section=el('section','pc-section');section.id='pc-receipts';section.hidden=true;orders.append(section);}
 return true;
}
function draw(){const root=byId('pc-store');if(!root)return;root.replaceChildren();if(!current.length){root.hidden=true;return;}root.hidden=false;root.append(el('h2','pc-heading','منتجات رقمية فورية'),el('p','pc-note',current.some(p=>p.sales_enabled===true)?'باقات جديدة • دفع ليبيانا • تسليم من داخل الموقع':'معاينة الباقات الجديدة • الشراء غير مفعّل بعد'));
 const tabs=el('div','pc-tabs'),grid=el('div','pc-grid');
 const show=cat=>{tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===cat)));grid.replaceChildren();for(const p of current.filter(v=>v.category===cat)){const card=el('article','pc-card');const icon=el('div','pc-cover',pic[p.category]);const h=el('strong','',amount(p));const price=el('span','pc-price',money(p.price_libyana));const b=el('button','pc-buy',p.sales_enabled===true?'شراء الآن':'قريباً');b.disabled=p.sales_enabled!==true;b.onclick=()=>checkout(p);card.append(icon,h,price,b);grid.append(card);}};
 for(const cat of Object.keys(labels).filter(k=>current.some(p=>p.category===k))){let b=el('button','',labels[cat]);b.type='button';b.dataset.cat=cat;b.onclick=()=>show(cat);tabs.append(b);}
 root.append(tabs,grid);show(tabs.firstChild.dataset.cat);
}
async function receipts(){
 const root=byId('pc-receipts'),c=client();if(!root||!c)return;
 try{const sess=await c.auth.getSession();if(!sess?.data?.session?.user){root.hidden=true;root.replaceChildren();return;}
 const owner=sess.data.session.user.id;const items=await rpc('primecard_my_receipts');const nowSession=await c.auth.getSession();if(nowSession?.data?.session?.user?.id!==owner){root.hidden=true;root.replaceChildren();return;}if(!Array.isArray(items))return;
 root.replaceChildren();root.hidden=!items.length;if(!items.length)return;
 root.append(el('h2','pc-heading','طلبات المنتجات الرقمية'));
 for(const p of items){const box=el('article','pc-receipt');const status=({queued:'قيد الانتظار',submitting:'قيد التنفيذ',processing:'قيد التنفيذ',uncertain:'قيد التحقق',completed:'تم التنفيذ',refunded:'تم إرجاع الرصيد'})[p.state]||'قيد التحقق';box.append(el('strong','',p.sku),el('span','pc-status',status));
 if(p.state==='completed'&&Array.isArray(p.codes)){for(const code of p.codes){if(typeof code!=='string')continue;const row=el('div','pc-code'),field=el('code','',code),b=el('button','pc-close','نسخ');b.onclick=async()=>{try{await navigator.clipboard.writeText(code);b.textContent='تم النسخ';}catch{b.textContent='حدد الكود للنسخ';}};row.append(field,b);box.append(row);}}
 root.append(box);}
 }catch{root.hidden=true;root.replaceChildren();}
}
async function refresh(){if(refreshing||!client()||!mount())return;refreshing=true;try{const data=await rpc('primecard_catalog');if(Array.isArray(data)){current=data.filter(p=>labels[p.category]&&Number(p.price_libyana)>0&&typeof p.sku==='string');draw();}}catch{}finally{refreshing=false;}}
function init(){if(mounted)return;if(!client()||!mount()){setTimeout(init,1000);return;}mounted=true;refresh();receipts();client().auth.onAuthStateChange(()=>{let r=byId('pc-receipts');if(r){r.hidden=true;r.replaceChildren();}setTimeout(receipts,0);});document.addEventListener('click',e=>{if(e.target.closest('[data-view="orders"]'))setTimeout(receipts,300);});setInterval(()=>{if(!document.hidden){refresh();if(byId('ordersView')&&!byId('ordersView').classList.contains('hidden'))receipts();}},60000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
