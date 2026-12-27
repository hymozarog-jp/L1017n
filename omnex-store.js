/* OMNEX Roblox storefront. Supplier credentials and financial settlement stay on the server. */
(function(){
'use strict';
const api=()=>typeof supabaseClient!=='undefined'?supabaseClient:null;
let dialog=null,quote=null,currentProduct=null,currentOrder=null,requestKey=null,owner='',liveUser='',generation=0,buying=false,polling=false,watching=false,lastPending=new Set();
const $=s=>dialog?.querySelector(s),make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const cash=v=>Number.isFinite(Number(v))&&Number(v)>0?Number(v).toFixed(2)+' د.ل':'السعر غير متاح';
const errors={unauthorized:'سجّل دخولك أولًا.',insufficient_balance:'رصيد محفظتك غير كافٍ.',phone_required_before_purchase:'أضف رقم هاتفك من حسابي أولًا.',supplier_out_of_stock:'هذه الباقة غير متوفرة حاليًا.',product_not_available:'هذه الباقة غير متاحة حاليًا.',supplier_sales_paused:'الشراء متوقف مؤقتًا. حاول لاحقًا.',supplier_price_unavailable:'تعذر التحقق من سعر الباقة الآن. حاول بعد قليل.',supplier_wallet_changed:'الباقة غير متاحة للدفع حاليًا.',supplier_price_requires_review:'سعر الباقة قيد التحديث. حاول لاحقًا.',quote_expired:'انتهت صلاحية السعر. حدّث السعر وأكّد من جديد.',missing_product_field:'أكمل بيانات الباقة المطلوبة.',invalid_product_fields:'راجع بيانات المستفيد.',unsupported_product_fields:'هذه الباقة تحتاج مراجعة قبل عرضها للبيع.',supplier_order_already_pending:'عندك طلب لهذه الباقة قيد التنفيذ. تابعه من طلباتي.',too_many_pending_orders:'تابع طلباتك الحالية قبل إنشاء طلب آخر.',quote_rate_limit:'انتظر قليلًا ثم حاول مجددًا.'};
async function invoke(body){const db=api();if(!db)throw Error('supplier_unavailable');const {data,error}=await db.functions.invoke('l1017n-omnex',{body});if(error){let code;try{code=(await error.context?.json())?.error}catch{}throw Error(code||'supplier_unavailable')}if(data?.error)throw Error(data.error);return data}
function pendingKey(user,product){return 'l1017n:omnex:pending:'+user+':'+product}
function clearPending(){try{localStorage.removeItem(pendingKey(owner,currentProduct?.id))}catch{}}
function refreshStore(){if(typeof renderWallet==='function')void Promise.resolve(renderWallet()).catch(()=>{});if(typeof renderOrders==='function'&&!document.querySelector('#ordersView')?.classList.contains('hidden'))void Promise.resolve(renderOrders()).catch(()=>{});window.dispatchEvent(new Event('l1017n:orders-updated'))}
function watchAuth(){const db=api();if(!db||watching)return;watching=true;db.auth.onAuthStateChange((_event,session)=>{const uid=session?.user?.id||'';if(liveUser&&uid!==liveUser){generation++;dialog?.close();quote=null;currentOrder=null;owner='';lastPending.clear()}liveUser=uid})}
function close(){if(buying)return;generation++;dialog?.close()}
function status(content) {
  const area = $('.ox-status');
  if (!area) return;
  if (content) area.replaceChildren(content);
  else area.replaceChildren();
}
function isSupplierError(code) {
  return code === 'product_not_available' || (code !== 'supplier_order_already_pending' && code.startsWith('supplier_'));
}
function supplierNotice(title, note) {
  const card = make('div', 'ox-supplier-notice');
  const icon = make('span', 'ox-supplier-notice-icon');
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m10.3 4.4-7.5 13A2 2 0 0 0 4.5 20h15a2 2 0 0 0 1.7-2.6l-7.5-13a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/></svg>';
  const copy = make('div', 'ox-supplier-notice-copy');
  copy.append(make('strong', '', title), make('p', '', note));
  card.append(icon, copy);
  return card;
}
window.renderOmnexRefundNotice = () => supplierNotice(
  'تعذّر تنفيذ الطلب عند المورد',
  'رجع مبلغ الطلب إلى محفظتك. لم يتم إصدار كود لهذه الباقة.'
);
function showOrder(order){
 if(!dialog?.open||owner!==liveUser)return;
 currentOrder=order;$('.ox-form').hidden=true;$('.ox-progress').hidden=false;$('.ox-progress').replaceChildren();
 const area=$('.ox-progress'),final=order.state==='completed'||order.state==='refunded';
 if(order.state==='refunded')area.append(window.renderOmnexRefundNotice());
 else area.append(make('h3','',order.state==='completed'?'تم القبول — المنتج جاهز ✓':order.state==='processing'?'تم القبول · بانتظار تسليم الكود':'قيد الانتظار'));
 area.append(make('p','',order.product_name));area.append(make('small','ox-order-id','#'+String(order.order_id).slice(0,8).toUpperCase()));
 const msg=order.state==='completed'?'منتجك جاهز. يمكنك الرجوع له من طلباتي.':order.state==='review'?'الطلب قيد المراجعة لدى المورد. لا تعاود الشراء؛ المبلغ محفوظ على نفس الطلب.':'ننتظر تنفيذ المورد، ونتابع حالته تلقائيًا حتى لو أغلقت الصفحة.';
 if(order.state!=='refunded')area.append(make('p','',msg));
 if(order.state==='completed'&&Array.isArray(order.codes))for(const code of order.codes){const value=make('pre','ox-code',String(code)),copy=make('button','ox-soft','نسخ الكود');copy.type='button';copy.onclick=async()=>{try{await navigator.clipboard.writeText(String(code));window.L1017nToast?.show("تم نسخ الكود","success")}catch{window.L1017nToast?.show("تعذّر النسخ. اضغط مطولًا على الكود لنسخه.","error")}};area.append(value,copy)}
 const orders=make('button','ox-primary','فتح طلباتي');orders.type='button';orders.onclick=()=>{close();if(typeof switchView==='function')switchView('orders')};area.append(orders);status('');
 if(final){clearPending();refreshStore()}
}
async function quoteProduct(product,seq){
 $('.ox-form').hidden=true;$('.ox-progress').hidden=true;$('.ox-refresh').hidden=true;status('جاري التحقق من الباقة والسعر…');
 try{const data=await invoke({action:'quote',id:product.id});if(seq!==generation||!dialog.open||owner!==liveUser)return;quote=data;
 $('.ox-name').textContent=data.name;$('.ox-region').textContent=data.region||currentProduct?.category_name||(currentProduct?.game==='pubg'?'ببجي موبايل':'روبلوكس');$('.ox-price').textContent=cash(data.price);
 $('.ox-fields').replaceChildren();for(const field of data.fields||[]){const label=make('label','ox-field',field.label);label.htmlFor='ox-'+field.key;let input;if(field.type==='select'){input=make('select');const blank=make('option','','اختر');blank.value='';input.append(blank);for(const op of field.options){const o=make('option','',op.label);o.value=op.value;input.append(o)}}else{input=make('input');input.type='text';input.inputMode=field.type==='number'?'numeric':'text';input.maxLength=200;input.autocomplete='off'}input.id=label.htmlFor;input.name=field.key;input.required=field.required;label.append(input);$('.ox-fields').append(label)}
 $('.ox-terms').checked=false;$('.ox-submit').disabled=false;$('.ox-submit').textContent='تأكيد الشراء · '+cash(data.price);$('.ox-form').hidden=false;status('');
 }catch(err){
   if(seq!==generation)return;
   const message=errors[err.message]||'تعذّر التحقق من السعر والتوفر حاليًا. جرّب مرة ثانية.';
   status(isSupplierError(err.message)?supplierNotice('تعذّر تحميل الباقة',message):message);
   const refresh=$('.ox-refresh');
   refresh.textContent='إعادة المحاولة';
   refresh.hidden=false;
 }
}
function mount(){if(dialog)return;dialog=make('dialog','ox-checkout');dialog.id='omnexCheckout';dialog.dir='rtl';dialog.setAttribute('aria-labelledby','oxTitle');dialog.innerHTML='<header class="ox-dialog-head"><h2 id="oxTitle">تأكيد الباقة</h2><button type="button" class="ox-close" aria-label="العودة إلى الباقات">رجوع</button></header><div class="ox-summary"><img src="game-covers/robux-100-tokens.svg" alt="" aria-hidden="true"><div><strong class="ox-name"></strong><small class="ox-region"></small></div><b class="ox-price"></b></div><form class="ox-form" hidden><div class="ox-fields"></div><p class="ox-delivery-note">تابع تنفيذ الطلب واستلام منتجك من «طلباتي».</p><label class="ox-accept"><input type="checkbox" class="ox-terms" required><span>راجعت الباقة والمنطقة وبيانات المستفيد وأوافق على <a href="https://omnex.ly/terms.html" target="_blank" rel="noopener noreferrer">شروط المنتجات الرقمية</a>.</span></label><button type="submit" class="ox-primary ox-submit">تأكيد الشراء</button></form><div class="ox-progress" hidden></div><div class="ox-status" role="status" aria-live="polite"></div><button type="button" class="ox-soft ox-refresh" hidden>تحديث السعر</button><button type="button" class="ox-soft ox-phone" hidden>إضافة رقم الهاتف</button>';document.body.append(dialog);
 $('.ox-close').onclick=close;dialog.addEventListener('cancel',e=>{if(buying)e.preventDefault();else generation++});
 $('.ox-refresh').onclick=()=>quoteProduct(currentProduct,++generation);
 $('.ox-phone').onclick=()=>{close();window.openPhoneVerificationPage?.()};
 $('.ox-form').onsubmit=async event=>{
 event.preventDefault();if(buying||!quote||currentOrder||!$('.ox-terms').checked)return;
 const fields={};for(const input of $('.ox-fields').querySelectorAll('input,select'))if(input.value.trim())fields[input.name]=input.value.trim();
 const body={action:'purchase',id:currentProduct.id,quote_id:quote.quote_id,client_key:requestKey,accepted_terms:true,fields};
 try{localStorage.setItem(pendingKey(owner,currentProduct.id),JSON.stringify({client_key:requestKey,product:currentProduct.id}))}catch{}
 buying=true;$('.ox-submit').disabled=true;status('جاري تسجيل طلبك بأمان…');const seq=generation;
 try{
   const result=await invoke(body);
   if(seq!==generation||owner!==liveUser)return;
   showOrder(result);
   refreshStore();
   void api().functions.invoke('l1017n-purchase-notify',{body:{order_id:result.order_id}}).catch(()=>{});
   // Open this very order in the normal "طلباتي" popup straight after payment.
   // The backend owns the actual state and reveals codes only after fulfillment.
   if(result.order_id&&typeof switchView==='function'){
     window.L1017nJustPlacedOrderId=String(result.order_id);
     dialog.close();
     generation++;
     switchView('orders');
   }
 }
 catch(err){if(seq!==generation)return;
 if(err.message==='quote_expired'){status(errors.quote_expired);$('.ox-form').hidden=true;$('.ox-refresh').textContent='تحديث السعر';$('.ox-refresh').hidden=false}
 else{status(errors[err.message]||'لم نتأكد من نتيجة الاتصال. تابع طلباتي أو حاول المتابعة؛ ما نعيدش الخصم لنفس المحاولة.');$('.ox-submit').disabled=false;$('.ox-submit').textContent='متابعة الطلب';if(err.message==='phone_required_before_purchase')$('.ox-phone').hidden=false;
 try{const resumed=await invoke({action:'resume',client_key:requestKey});if(resumed?.order_id&&seq===generation)showOrder(resumed)}catch{}
 if(seq===generation&&!currentOrder){
   if(err.message==='insufficient_balance')window.showInsufficientBalance?.(close);
   else if(isSupplierError(err.message)){
     const unavailable=err.message!=='supplier_unavailable';
     const notice=supplierNotice(
       unavailable?'تعذّر إكمال الشراء':'تعذّر التأكد من حالة الطلب',
       unavailable?(errors[err.message]||'جرّب مرة ثانية بعد قليل.'):'تابع حالة الطلب قبل إعادة شراء نفس الباقة.'
     );
     if(!unavailable&&typeof switchView==='function'){
       const orders=make('button','ox-soft ox-supplier-orders','فتح طلباتي');
       orders.type='button';
       orders.onclick=()=>{close();switchView('orders')};
       notice.querySelector('.ox-supplier-notice-copy').append(orders);
     }
     status(notice);
   }
 }
 }
 }finally{buying=false}
 };
}
let openingProduct = false;
async function openProduct(product) {
  const db = api();
  if (!db || openingProduct || dialog?.open) return;
  openingProduct = true;
  let savedKey;
  let seq;
  try {
    watchAuth();
    const {data, error} = await db.auth.getUser();
    if (error || !data?.user) {
      if (typeof toast === 'function') toast('سجّل دخولك أولًا لشراء الباقة');
      if (typeof switchView === 'function') switchView('account');
      return;
    }

    liveUser = data.user.id;
    owner = liveUser;
    mount();
    seq = ++generation;
    quote = null;
    currentOrder = null;
    currentProduct = product;
    buying = false;

    try {
      savedKey = JSON.parse(localStorage.getItem(pendingKey(owner, product.id)) || 'null')?.client_key;
    } catch {}
    requestKey = savedKey || crypto.randomUUID();

    $('.ox-name').textContent = product.name;
    $('.ox-region').textContent = product.region || '';
    $('.ox-price').textContent = cash(product.price);
    const artwork = {
      roblox: ROBLOX_CODE_ART,
      pubg: 'game-covers/pubg-battlefront.webp',
      psn: 'game-covers/packages/psn.webp'
    };
    $('.ox-summary img').src = artwork[product.game] || window.L1017nCompleteCatalog?.imageFor(product) || 'game-covers/l1017n-loading-logo-20261119.jpeg';
    $('.ox-form').hidden = true;
    $('.ox-progress').hidden = true;
    $('.ox-phone').hidden = true;
    $('.ox-refresh').hidden = true;
    dialog.scrollTop = 0;
    status('جاري تحميل الباقة…');
    dialog.showModal();
  } finally {
    openingProduct = false;
  }

  if (savedKey) {
    try {
      const previous = await invoke({action: 'resume', client_key: savedKey});
      if (seq !== generation) return;
      if (previous?.order_id) {
        showOrder(previous);
        return;
      }
    } catch {}
  }
  if (seq === generation) await quoteProduct(product, seq);
}
// Existing Omnex US codes remain separate. Prime Card global codes use their own region and checkout.
// No supplier catalog records are deleted or modified.
const regionLabels = new Map([
 ['أمريكي', 'روبلوكس أمريكا'],
 ['primecard-global', 'روبلوكس عالمي'],
]);

const ROBLOX_CODE_ART = 'game-covers/packages/roblox-code-card-20261118.webp';

function regionArtwork(label) {
 const art = make('span', 'ox-cover ox-code-cover');
 const image = make('img', 'ox-code-art');
 image.src = ROBLOX_CODE_ART;
 image.alt = '';
 image.width = 768;
 image.height = 768;
 image.loading = 'lazy';
 image.decoding = 'async';
 art.append(image, make('span', 'ox-code-region', label.replace(/^روبلوكس /, '')));
 return art;
}

function productCard(product, regionLabel) {
 const card = make('button', 'ox-product');
 if(!product.primecard)card.dataset.favId = String(product.id || product.name || "");
 card.type = 'button';
 card.disabled = !product.available;
 const waiting=product.primecard?.wait_for_funds===true&&product.primecard?.sales_enabled!==true;
 const availability = product.available ? (waiting?'اطلب الآن':'شراء الآن') : product.primecard ? 'قريباً' : 'الكمية نفدت';
 const shownPrice=product.primecard ? Number(product.price).toFixed(3)+' د.ل' : cash(product.price);
 card.setAttribute('aria-label', [product.name, regionLabel, shownPrice, availability].join('، '));
 const art = regionArtwork(regionLabel);
 if (!product.available) art.append(make('span', 'ox-sold-out', availability));
 const info = make('span', 'ox-product-info');
 // Preview-only Prime Card codes are visible but remain truly disabled for checkout.
 const isPreview=!!product.primecard&&!product.available;
 if(isPreview)card.classList.add('pc-global-code-preview');
 const stock=make('small','ll-stock-state',product.available?(waiting?'بانتظار التنفيذ':'متوفر'):isPreview?'معاينة':'غير متوفر');
 stock.dataset.available=isPreview?'preview':String(product.available);
 const meta=make('span','ll-pack-meta');
 meta.append(make('b','ox-product-price',shownPrice),stock);
 info.append(make('strong','',product.name),meta,make('span','ox-buy',availability));
 card.append(art, info);
 card.onclick = () => { if(product.primecard){if(product.available&&typeof window.openPrimeCardCodeCheckout==='function')window.openPrimeCardCodeCheckout(product.primecard.sku);return;}openProduct({...product,game:'roblox'}); };
 return card;
}

window.openOmnexProductCheckout = openProduct;

window.openRobloxCodesPage = async function(root) {
 if (!root || root.id !== 'robloxGamePage' || !root.isConnected) return;
 const old = root.querySelector('.rgp-grid,.rgp-method-page');
 if (!old) return;
 const page = make('section', 'rgp-method-page ox-catalog');
 old.replaceWith(page);
 root.classList.add('rgp-inner-page');
 root.classList.remove('rgp-category-hub');
 root.querySelector('.rgp-hub-subtitle')?.remove();
 window.setRobloxInnerHeader?.(root, 'باقات وأكواد Roblox', 'codes');
 root.scrollTop = 0;
 page.innerHTML = `
  <header class="ox-catalog-head ox-code-header">
   <img src="${ROBLOX_CODE_ART}" alt="" width="72" height="72" decoding="async">
   <div><h2 tabindex="-1">أكواد روبلوكس</h2><p>اختار المنطقة، ثم اختار الباقة.</p></div>
  </header>
  <p class="ox-catalog-status" role="status">جاري تحميل الأقسام…</p>
  <div class="ox-region-grid" aria-label="أقسام روبلوكس حسب المنطقة" hidden></div>
  <div class="ox-region-products" hidden>
   <div class="ox-filters" hidden aria-hidden="true">
    <input type="hidden" class="ox-search" value="">
    <input type="checkbox" class="ox-instock" hidden>
   </div>
   <div class="ox-catalog-grid"></div>
   <button class="ox-more ox-soft" type="button" hidden>عرض المزيد</button>
  </div>`;
 const heading = page.querySelector('h2');
 const hint = page.querySelector('.ox-code-header p');
 const status = page.querySelector('.ox-catalog-status');
 const menu = page.querySelector('.ox-region-grid');
 const products = page.querySelector('.ox-region-products');
 const grid = page.querySelector('.ox-catalog-grid');
 const count = make('small','ll-stock-count ll-list-count');
 grid.before(count);
 const search = page.querySelector('.ox-search');
 const inStock = page.querySelector('.ox-instock');
 const more = page.querySelector('.ox-more');
 const back = root.querySelector('[data-rgp-back]');
 const previousBackLabel = back.getAttribute('aria-label');
 let activeRegion, activeButton, regionScroll, limit = 12;

 function drawProducts() {
  const query = search.value.trim().toLowerCase();
  const matches = activeRegion.items.filter(product =>
   (!inStock.checked || product.available) && product.name.toLowerCase().includes(query)
  );
  count.textContent = activeRegion.key==='primecard-global'&&!matches.some(product=>product.available) ? matches.length+' باقة • قريباً' : matches.filter(product=>product.available).length+(activeRegion.key==='primecard-global'&&matches.some(product=>product.primecard?.wait_for_funds&&!product.primecard?.sales_enabled)?' باقة قابلة للطلب':' باقة متوفرة');
  grid.replaceChildren(...matches.slice(0, limit).map(product => productCard(product, activeRegion.label)));
  status.textContent = matches.length ? (activeRegion.key==='primecard-global'?(matches.some(product=>product.primecard?.wait_for_funds&&!product.primecard?.sales_enabled)?'الطلب متاح الآن؛ التنفيذ عند تجهيز الرصيد أو استرداد تلقائي خلال 30 دقيقة إذا لم يبدأ.':!matches.some(product=>product.available)?'الباقات للمعاينة حالياً؛ الشراء غير مفعّل.':''):'') : 'لا توجد باقات تطابق اختيارك.';
  more.hidden = matches.length <= limit;
 }

 function openRegion(region, button) {
  activeRegion = region;
  activeButton = button;
  regionScroll = root.scrollTop;
  back.setAttribute('aria-label', 'العودة إلى مناطق أكواد روبلوكس');
  heading.textContent = region.label;
  hint.textContent = 'اختار الباقة المناسبة لك.';
  menu.hidden = true;
  products.hidden = false;
  search.value = '';
  inStock.checked = false;
  limit = 12;
  drawProducts();
  root.scrollTop = 0;
  heading.focus({preventScroll: true});
 }

 back.onclick = event => {
  if (!activeRegion || !page.isConnected) return;
  event.stopPropagation();
  activeRegion = null;
  back.setAttribute('aria-label', previousBackLabel);
  heading.textContent = 'أكواد روبلوكس';
  hint.textContent = 'اختار المنطقة، ثم اختار الباقة.';
  products.hidden = true;
  grid.replaceChildren();
  status.textContent = '';
  menu.hidden = false;
  root.scrollTop = regionScroll;
  activeButton.focus({preventScroll: true});
 };
 search.oninput = inStock.onchange = () => { limit = 12; drawProducts(); };
 more.onclick = () => { limit += 12; drawProducts(); };

 async function refreshCatalog(){
 try {
  const [legacy,prime] = await Promise.allSettled([api().rpc('get_public_omnex_roblox_catalog'),api().rpc('primecard_catalog')]);
  if (!page.isConnected) return;
  const old=legacy.status==='fulfilled'&&!legacy.value.error?legacy.value.data:null;
  const newCatalog=prime.status==='fulfilled'&&!prime.value.error&&Array.isArray(prime.value.data)?prime.value.data:[];
  const groups = new Map();
  for (const product of old?.enabled ? (old.products||[]) : []) {
   const key = product.region?.trim() || '';
   if (key !== 'أمريكي') continue; // Hide global and other non-US Roblox codes.
   if (/\bUSD\b/i.test(product.name)) continue;
   const label = regionLabels.get(key);
   if (!label) continue;
   if (!groups.has(key)) groups.set(key, {key, label, items: []});
   groups.get(key).items.push(product);
  }
  const globalItems=newCatalog.filter(p=>p.category==='roblox-codes'&&p.delivery_type==='codes'&&typeof p.sku==='string'&&/^roblox-code-\d+$/.test(p.sku)&&Number(p.price_libyana)>0&&Number(p.amount)>0).map(p=>({name:Number(p.amount)+' Robux',price:Number(p.price_libyana),available:p.sales_enabled===true||p.wait_for_funds===true,primecard:p}));
  if(globalItems.length)groups.set('primecard-global',{key:'primecard-global',label:regionLabels.get('primecard-global'),items:globalItems});
  menu.replaceChildren();
  for (const key of regionLabels.keys()) {
   const region = groups.get(key);
   if (!region) continue;
   const count = region.items.filter(product => product.available).length;
   const button = make('button', 'ox-region-card');
   button.type = 'button';
   const info = make('span', 'ox-region-info');
   info.append(make('strong', '', region.label), make('small', 'll-stock-count', region.key==='primecard-global'&&count===0?region.items.length+' باقة • قريباً':count+(region.key==='primecard-global'&&region.items.some(product=>product.primecard?.wait_for_funds&&!product.primecard?.sales_enabled)?' باقة قابلة للطلب':' باقة متوفرة')));
   const arrow = make('span', 'ox-region-arrow');
   arrow.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg>';
   arrow.setAttribute('aria-hidden', 'true');
   const footer = make('span', 'ox-region-footer');
   footer.append(info, arrow);
   button.append(regionArtwork(region.label), footer);
   button.onclick = () => openRegion(region, button);
   menu.append(button);
   if(activeRegion?.key===key)activeButton=button;
  }
  if(activeRegion){
   const refreshed=groups.get(activeRegion.key);
   activeRegion=refreshed||{...activeRegion,items:[]};
   drawProducts();
  } else {
   menu.hidden = !groups.size;
   status.textContent = groups.size ? '' : 'لا توجد باقات روبلوكس حاليًا.';
  }
 } catch {
  if (page.isConnected) {
   for (const button of page.querySelectorAll('.ox-product,.ox-region-card')) button.disabled = true;
   status.textContent = 'تعذر تحديث التوفر. جاري إعادة المحاولة.';
  }
 }
 }
 const catalogTimer=setInterval(()=>{
  if(!page.isConnected){clearInterval(catalogTimer);return;}
  if(!document.hidden)void refreshCatalog();
 },60000);
 await refreshCatalog();
};
async function poll(){
 if(polling||document.visibilityState==='hidden'||!api())return;polling=true;watchAuth();
 try{const {data:auth}=await api().auth.getUser();if(!auth?.user)return;const uid=auth.user.id;liveUser=uid;const {data,error}=await api().rpc('get_my_omnex_orders');if(error)return;const jobs=Array.isArray(data)?data:[];const ids=new Set(jobs.map(j=>j.order_id));if([...lastPending].some(id=>!ids.has(id))){refreshStore();window.dispatchEvent(new Event('l1017n:omnex-order-settled'));}lastPending=ids;
 const targets=new Set(jobs.slice(0,3).map(j=>j.order_id));if(dialog?.open&&owner===uid&&currentOrder?.order_id&&!['completed','refunded'].includes(currentOrder.state))targets.add(currentOrder.order_id);
 for(const id of targets){try{const order=await invoke({action:'order',order_id:id});if(liveUser!==uid)return;if(dialog?.open&&owner===uid&&currentOrder?.order_id===id)showOrder(order)}catch{}}
 }finally{polling=false}
}
setInterval(()=>void poll(),15000);setTimeout(()=>void poll(),5000);document.addEventListener('visibilitychange',()=>void poll());window.addEventListener('l1017n:orders-updated',()=>{if(!polling)void poll()});
})();
