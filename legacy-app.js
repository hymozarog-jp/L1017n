const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const SUPABASE_URL='https://cmtxsjlehjworqypbxjz.supabase.co';
const SUPABASE_KEY='sb_publishable_NrahtO5qp8p4OgjODMbxdQ_XqbUWSAk';
const RECOVERY_LINK=new URLSearchParams(window.location.hash.slice(1)).get('type')==='recovery'||new URLSearchParams(window.location.search).get('type')==='recovery';
const OAUTH_RETURN=!RECOVERY_LINK&&new URLSearchParams(window.location.search).has('code');
const OAUTH_ERROR=new URLSearchParams(window.location.search).get('error');
// Browser sessions persist across visits on the same browser until sign-out or
// storage expiry. Keep the default storage key to preserve existing customers.
const supabaseClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{
 auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
});
const statusText={pending:'قيد المراجعة',approved:'تمت الموافقة',rejected:'مرفوض'};
const orderStatusText={paid_pending_fulfillment:'مدفوع — بانتظار القبول',approved:'تم القبول',processing:'تم القبول',fulfilling:'تم القبول',completed:'تم التنفيذ',rejected:'مرفوض — تم إرجاع الرصيد',refunded:'تم إرجاع الرصيد'};
function orderStatusClass(status){return status==='completed'?'approved':(['rejected','refunded'].includes(status)?'rejected':'pending')}
let toastTimer,products=[],robuxAvailable=0,robuxUnlimited=false,robuxStockLoaded=false,showTopupCode=false;
let robuxStockPoller=null;
let adminRobuxStockWatcher=null;
function toast(msg,tone,options){if(window.L1017nToast){window.L1017nToast.show(msg,tone,options);return}const t=$('#toast');t.textContent=options?.detail?msg+" "+options.detail:msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3200)}
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const uiIcon=name=>'<svg class="l1017-icon" aria-hidden="true" focusable="false"><use href="#l1017-icon-'+name+'"></use></svg>';
const PRODUCT_IMAGE_PREFIX=SUPABASE_URL+'/storage/v1/object/public/l1017n-product-images/products/';
function safeProductImageUrl(value){
 const image=String(value||'').trim();
 const relative=image.startsWith(PRODUCT_IMAGE_PREFIX)?image.slice(PRODUCT_IMAGE_PREFIX.length):'';
 return /^[a-zA-Z0-9_/-]+\.(?:png|jpe?g|webp)$/i.test(relative)?image:'';
}
window.L1017nSafeProductImageUrl=safeProductImageUrl;

// Coalesce simultaneous server-validated user lookups on page load. This cache
// lasts only while a request is in flight; it never replaces authorization or RLS.
let currentUserInFlight=null;
async function currentUser(){
 if(currentUserInFlight)return currentUserInFlight;
 const pending=supabaseClient.auth.getUser().then(({data,error})=>{
   if(error)return null;
   return data?.user||null;
 });
 currentUserInFlight=pending;
 try{return await pending}
 finally{if(currentUserInFlight===pending)currentUserInFlight=null}
}
let catalogState='loading';
let robuxStockUnavailable=false;
let catalogLoadVersion=0;
// Per-account server-provided merchant quotes; never modify public product records.
let socialRobuxPrices=new Map(),socialRobuxOwner=null,socialRobuxVersion=0,socialRobuxPending=null;
function resetSocialRobuxPrices(owner=null){
 if(socialRobuxOwner!==owner){socialRobuxOwner=owner;socialRobuxPrices=new Map();socialRobuxVersion++;socialRobuxPending=null;}
}
async function refreshSocialRobuxPrices(){
 if(socialRobuxPending)return socialRobuxPending;
 const version=++socialRobuxVersion;
 const pending=(async()=>{
   try{
     const user=await currentUser();
     if(version!==socialRobuxVersion)return false;
     if(!user||user.is_anonymous){socialRobuxOwner=null;socialRobuxPrices=new Map();return true;}
     socialRobuxOwner=user.id;
     const {data,error}=await supabaseClient.rpc('my_social_robux_prices');
     if(version!==socialRobuxVersion||socialRobuxOwner!==user.id)return false;
     if(error)throw error;
     const next=new Map();
     if(data?.eligible===true&&Array.isArray(data.prices))for(const row of data.prices){
       if(row?.id&&Number(row.libyana)>0&&Number(row.almadar)>0)next.set(String(row.id),{libyana:Number(row.libyana),almadar:Number(row.almadar)});
     }
     socialRobuxPrices=next;
     return true;
   }catch(_){if(version===socialRobuxVersion)socialRobuxPrices=new Map();return false;}
 })();
 socialRobuxPending=pending;
 try{return await pending;}finally{if(socialRobuxPending===pending)socialRobuxPending=null;}
}
function socialRobuxQuotedPack(pack,wallet){
 const quote=socialRobuxPrices.get(String(pack.id));
 const normal=wallet==='almadar'?madarRobuxPackagePrice(pack):Number(pack.price);
 const value=quote?.[wallet==='almadar'?'almadar':'libyana'];
 // Do not use a merchant price for promos, custom quantities, or any non-Robux product.
 const discounted=pack.game==='roblox'&&pack.product_key==='robux-'+Number(pack.amount)&&Number.isFinite(value)&&value>0&&value<normal;
 return {...pack,price:discounted?value:normal,isMadar:wallet==='almadar',...(discounted?{socialMerchantPrice:true,socialRegularPrice:normal}:{})};
}
function syncSocialRobuxTiles(){
 const modal=document.querySelector('#robuxModal:not(.hidden)');
 if(!modal||document.getElementById('robuxPurchaseScreen'))return;
 const wallet=modal.dataset.checkoutWallet;
 const packs=robuxPackagesForWallet(wallet);
 modal.querySelectorAll('.robux-package[data-robux]').forEach(tile=>{
   const pack=packs.find(p=>String(p.id)===tile.dataset.robux);if(!pack)return;
   const node=tile.querySelector('.robux-pack-price');if(node)node.innerHTML=Number(pack.price).toFixed(2)+' د.ل'+robuxCardDiscount(pack,wallet);
   tile.setAttribute('aria-label',Number(pack.amount)+' روبوكس بسعر '+Number(pack.price).toFixed(2)+' دينار');
 });
}
window.addEventListener('l1017n:social-prices-refresh',()=>{void refreshSocialRobuxPrices().then(syncSocialRobuxTiles)});

function syncStoreMaintenance(){
 const home=document.querySelector('#storeView');
 const modal=document.querySelector('#robuxModal');
 function place(host,anchor,state){
  if(!host||!anchor)return;
  host.dataset.catalogStatus=state;
  let notice=host.querySelector('[data-catalog-maintenance]');
  if(state!=='maintenance'){notice?.remove();return}
  if(notice)return;
  notice=document.createElement('section');
  notice.dataset.catalogMaintenance='';
  notice.innerHTML='<div role="status"><strong>المتجر في صيانة مؤقتة</strong><p>تعذّر تحميل الباقات توا. جرّب من جديد بعد شوي.</p></div><button type="button">إعادة المحاولة</button>';
  notice.querySelector('button').onclick=()=>window.location.reload();
  anchor.before(notice);
 }
 const homeStatus=catalogState==='maintenance'?'maintenance':'ready';
 place(home,home?.querySelector('#llLanding')||home?.querySelector('#productGrid'),homeStatus);
 const stockStatus=(catalogState==='maintenance'||robuxStockUnavailable)?'maintenance':
  (catalogState==='loading'||!robuxStockLoaded)?'loading':'ready';
 place(modal,modal?.querySelector('.package-grid'),stockStatus);
}
async function loadProducts(){
 const version=++catalogLoadVersion;
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),8000);
 try{
  const [productResult,inventoryResult]=await Promise.all([
   supabaseClient.from('products').select('*').eq('active',true).order('sort_order').abortSignal(controller.signal),
   supabaseClient.from('store_inventory').select('robux_available,robux_unlimited').eq('id',true).maybeSingle().abortSignal(controller.signal)
  ]);
  if(version!==catalogLoadVersion)return;
  if(productResult.error||!Array.isArray(productResult.data))throw new Error('catalog_unavailable');
  products=productResult.data;
  void refreshSocialRobuxPrices().then(syncSocialRobuxTiles);
  catalogState='ready';
  robuxStockUnavailable=!!inventoryResult.error||!inventoryResult.data;
  if(!robuxStockUnavailable){
   robuxAvailable=Math.max(0,Math.trunc(Number(inventoryResult.data.robux_available)||0));
   robuxUnlimited=inventoryResult.data.robux_unlimited===true;
   robuxStockLoaded=true;
  }
 }catch(_){
  if(version!==catalogLoadVersion)return;
  catalogState='maintenance';
  syncStoreMaintenance();
  return;
 }finally{clearTimeout(timer)}
 renderProducts();
 const modal=document.querySelector('#robuxModal:not(.hidden)');
 const grid=modal?.querySelector('.package-grid');
 if(grid&&!grid.querySelector('.robux-package')&&robuxPackagesForWallet(modal.dataset.checkoutWallet).length){
  const back=modal.querySelector('[data-close-packages]');
  openRobuxPackages();
  if(back)modal.querySelector('[data-close-packages]')?.replaceWith(back);
 }
 syncStoreMaintenance();
}
function renderProducts(){
 const g=$('#productGrid');if(!g)return;
 const games=[
  {name:'روبلوكس',category:'روبلوكس',image:'game-covers/roblox-mark.svg?v=logo-square1',key:'roblox',count:products.filter(p=>/^(roblox|mm2|steal-a-brainrot)$/i.test(String(p.game||'').trim())).length},
  {name:'ببجي موبايل',category:'ببجي',image:'game-covers/pubg-battlefront.webp',key:'pubg',count:products.filter(p=>String(p.game||'').trim().toLowerCase()==='pubg').length},
  {name:'بلايستيشن',category:'بلايستيشن',image:'game-covers/psn-user-card.webp?v=supplied-original-20261114',key:'psn',count:0}
 ];
 g.innerHTML='<div class="game-tiles">'+games.map(x=>'<article class="game-tile" data-game-group="'+escapeHtml(x.category)+'"><button type="button" class="game-tile-btn" data-game-open="'+escapeHtml(x.key)+'" aria-label="'+escapeHtml(x.name)+'"><div class="game-tile-art game-art-'+escapeHtml(x.key)+'"><span class="game-tile-brand">'+({roblox:'ROBLOX',pubg:'PUBG MOBILE',freefire:'FREE FIRE',fortnite:'FORTNITE',psn:'PLAYSTATION'}[x.key]||escapeHtml(x.name.toUpperCase()))+'</span>'+(x.image?'<img loading="eager" decoding="async" referrerpolicy="no-referrer" src="'+x.image+'" alt="" onerror="this.remove()">':'')+'</div><div class="game-tile-yellow"></div><div class="game-tile-info"><strong>'+escapeHtml(x.name)+'</strong><small>'+(x.key==='roblox'?'شحن روبوكس · MM2 · ماب السرقة':x.key==='psn'?'بطاقات شحن حسابات PSN':(x.count?x.count+' باقة':'قريبًا'))+'</small></div></button></article>').join('')+'</div>';
 g.querySelectorAll('[data-game-open]').forEach(btn=>btn.addEventListener('click',()=>{
  const key=btn.dataset.gameOpen;
  if(key==='roblox'){if(typeof window.openRobloxGameMenu==='function')window.openRobloxGameMenu();else if(typeof window.openRobuxPackages==='function')window.openRobuxPackages();return;}
  if(key==='pubg'){
    if(typeof window.renderPremiumPubg==='function')window.renderPremiumPubg();
    else if(typeof openPubgCategories==='function')openPubgCategories();
    else toast('قسم ببجي غير جاهز مؤقتًا. حدّث الصفحة.');
    return;
  }
  if(key==='psn'){if(typeof window.openPsnStore==='function')window.openPsnStore();else toast('قسم بلايستيشن قيد التحديث.');return;}
  if(key==='mm2'){if(typeof window.openMm2StoreCategory==='function')window.openMm2StoreCategory();else toast('قسم MM2 غير جاهز حاليًا.');return;}
  if(key==='steal-a-brainrot'){if(typeof window.openBrainrotStoreCategory==='function')window.openBrainrotStoreCategory();else toast('قسم ماب السرقة غير جاهز حاليًا.');return;}
 }));
 // The landing splash may now close: the real game catalog is rendered.
 // This is display-only and does not affect authentication or checkout.
 if(!window.L1017nStorefrontReady){
  window.L1017nStorefrontReady=true;
  window.dispatchEvent(new Event('l1017n:storefront-ready'));
 }
}
/* Non-Roblox digital items use the atomic wallet-to-code delivery checkout. */
function showGameProductPreview(key){
 // Always route PUBG to its dedicated catalog: 60 UC is a manual player-ID
 // top-up and must never be sent through the automatic voucher checkout.
 if(String(key||'').trim().toLowerCase()==='pubg'&&typeof window.renderPremiumPubg==='function'){
   window.renderPremiumPubg();
   return;
 }
 // Never present an MM2 item as a standalone digital game or instant code.
 if(/mm2|murder[\s_-]*mystery/i.test(String(key||''))){
   if(typeof window.openRobloxGameMenu==='function')window.openRobloxGameMenu();
   return;
 }
 const box=$('#storePurchaseBox');if(!box)return;
 const items=products.filter(p=>String(p.game||'').trim().toLowerCase()===key);
 const label=({fortnite:'فورت نايت',freefire:'فري فاير',pubg:'ببجي موبايل'}[key]||key.replace(/[-_]/g,' '));
 box.innerHTML='<section class="panel digital-game-preview" style="margin-top:20px;padding:20px;border-radius:20px"><div class="digital-game-cover"><img src="'+(key==='fortnite'?'https://images.launchbox-app.com/5aca9e55-9c6d-421e-b6f9-8910b82c11fc.jpg':key==='freefire'?'https://images.launchbox-app.com/1a210ab9-e0f5-46f0-967b-ec5703e7e28c.jpg':'')+'" alt="" loading="eager" decoding="async" onerror="this.style.visibility=\'hidden\'"></div><h3>'+escapeHtml(label)+'</h3>'+(items.length?items.map(p=>{const img=safeProductImageUrl(p.image_url);return '<div class="l1017n-digital-product-line"><span class="l1017n-digital-product-image">'+(img?'<img loading="lazy" decoding="async" src="'+escapeHtml(img)+'" alt="'+escapeHtml(p.name)+'">':'')+'</span><div class="l1017n-digital-product-meta"><strong>'+escapeHtml(p.name)+'</strong><span>'+Number(p.price||0).toFixed(2)+' د.ل</span></div><button type="button" class="btn btn-primary" data-instant-buy="'+escapeHtml(p.id)+'">شراء واستلام الكود</button></div>'}).join(''):'<p>مافيش باقات متوفرة حالياً.</p>')+'<p class="form-note" style="margin-top:16px">الشراء الفوري متاح للباقات اللي عندها أكواد بالمخزون فقط. ما يتم خصم أي مبلغ لو الكود مش متوفر.</p><button type="button" class="btn btn-soft" id="closeGamePreview">إغلاق</button></section>';
 box.querySelector('#closeGamePreview').onclick=()=>{box.innerHTML=''};
 box.querySelectorAll('[data-instant-buy]').forEach(btn=>btn.onclick=()=>{
  const product=items.find(p=>String(p.id)===btn.dataset.instantBuy);
  if(product&&window.openInstantCodeCheckout)window.openInstantCodeCheckout(product.id,product.name,product.price);
 });
 box.scrollIntoView({behavior:'auto',block:'start'});
}
function applyWalletTransactionFilter(){
 const selected=$('[data-wallet-filter].active')?.dataset.walletFilter||'all';
 $$('#topupHistory .wallet-transaction').forEach(row=>{
  row.hidden=selected!=='all'&&row.dataset.walletStatus!==selected;
 });
}
// Historical approvals may record the administrator's Telegram action.
 // Keep that audit note in the database, but do not expose it as a required
 // customer checkout step: new matching top-ups run in automatic mode.
function visibleCustomerTopupNote(note){
 const value=String(note||'').trim();
 return value==='موافقة صاحب المتجر في تيليجرام بعد التحقق من وصول التحويل'?'':value;
}
function walletTransactionRows(list){
 if(!list?.length)return '<div class="wallet-transactions-empty">ما عندكش طلبات شحن لحد الآن.</div>';
 const symbol='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17V6m0 0L7.5 10.5M12 6l4.5 4.5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>';
 const chevron='<svg class="wallet-tx-chevron" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
 return list.map(x=>{
  const state=['approved','rejected'].includes(x.status)?x.status:'pending';
  const statusDetail=state==='approved'?'تم اعتماد الشحن وإضافة الرصيد':state==='rejected'?'مرفوض':'بانتظار التحقق من وصول التحويل';
  const statusShort=state==='approved'?'مكتمل':state==='rejected'?'مرفوض':'معلّق';
  const step=state==='approved'?'done':state==='rejected'?'stopped':'current';
  const carrier=String(x.transfer_reference||'').startsWith('card-batch:')?'بالكروت':x.method==='libyana'?'ليبيانا':'المدار';
  const provider=x.method==='libyana'?'libyana':'madar';
  const value=Number(x.amount),amount=Number.isFinite(value)?value.toFixed(2):'—';
  const date=new Date(x.created_at),shownDate=Number.isNaN(date.getTime())?'غير متوفر':date.toLocaleString('ar-LY',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  const tracking=escapeHtml(String(x.id||'').slice(0,8).toUpperCase());
  const reference=x.transfer_reference?escapeHtml(String(x.transfer_reference)):'غير متوفر';
  const customerNote=visibleCustomerTopupNote(x.admin_note);
   const note=customerNote?'<p class="wallet-tx-admin-note">ملاحظة: '+escapeHtml(customerNote)+'</p>':'';
  return '<details class="wallet-transaction" data-wallet-status="'+state+'">'
   +'<summary class="wallet-transaction-line" aria-label="شحن '+carrier+'، '+amount+' دينار، '+statusShort+'، عرض التفاصيل">'
    +'<span class="wallet-tx-icon wallet-tx-'+provider+'">'+symbol+'</span>'
    +'<b class="wallet-tx-name">شحن '+carrier+'</b>'
    +'<strong class="wallet-tx-amount" dir="ltr">'+amount+' <small>د.ل</small></strong>'
    +'<span class="wallet-tx-badge '+state+'">'+statusShort+'</span>'
    +chevron
   +'</summary>'
   +'<div class="wallet-transaction-detail">'
    +'<div class="wallet-tx-detail-row"><span>رقم المتابعة</span><b dir="ltr">#'+tracking+'</b></div>'
    +'<div class="wallet-tx-detail-row"><span>التاريخ</span><b>'+escapeHtml(shownDate)+'</b></div>'
    +'<div class="wallet-tx-detail-row"><span>رقم العملية</span><b dir="auto">'+reference+'</b></div>'
    +'<div class="wallet-tx-process"><span class="complete">تم إنشاء الطلب</span><i></i><span class="'+step+'">'+statusDetail+'</span></div>'
    +note
   +'</div>'
  +'</details>';
 }).join('');
}
function initWalletShowcase(){const btn=$('#walletActionTopup');if(!btn||btn.dataset.ready)return;btn.dataset.ready='1';btn.onclick=()=>{const form=$('#topupForm'),gate=$('#libyanaTopupGate');(form&&form.style.display!=='none'?form:gate||form)?.scrollIntoView({behavior:'smooth',block:'start'})};$('#walletActionTransfer').onclick=()=>window.L1017nWalletLuxe?.openSend?.();$('#walletActionSend').onclick=()=>{if(window.L1017nWalletLuxe?.openSend)window.L1017nWalletLuxe.openSend();else toast('خدمة إرسال الرصيد غير مفعّلة حالياً')};$$('[data-wallet-filter]').forEach(b=>b.addEventListener('click',()=>{$$('[data-wallet-filter]').forEach(x=>x.classList.toggle('active',x===b));applyWalletTransactionFilter()}))}
async function refreshHomeShowcase(){try{const user=await currentUser();const name=$('#homeGreetingName');if(name)name.textContent=user?storeAccountDisplayName(user,'بك'):'بك';let balance=0;if(user){const {data}=await supabaseClient.from('wallet_accounts').select('balance').eq('user_id',user.id).maybeSingle();balance=Number(data?.balance||0)}if($('#homeBalanceValue'))$('#homeBalanceValue').textContent=balance.toFixed(3);if($('#homeMainBalance'))$('#homeMainBalance').textContent=balance.toFixed(3)+' د.ل'}catch(e){console.warn('Home wallet summary unavailable',e)}}
$('#homeNoticeBtn')?.addEventListener('click',()=>toast('لا توجد إشعارات جديدة'));
let topupModalProvider='libyana';
function openTopupModal(){const m=$('#topupModal');if(!m)return;topupModalProvider='libyana';document.querySelectorAll('[data-modal-provider]').forEach(b=>b.classList.toggle('selected',b.dataset.modalProvider==='libyana'));m.classList.remove('hidden');document.body.classList.add('topup-modal-open');$('#topupModalClose')?.focus()}
function closeTopupModal(){const m=$('#topupModal');m?.classList.add('hidden');document.body.classList.remove('topup-modal-open')}
$('#topupModalClose')?.addEventListener('click',closeTopupModal);
$('#topupModal')?.addEventListener('click',e=>{if(e.target.id==='topupModal')closeTopupModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeTopupModal()});
document.querySelectorAll('[data-modal-provider]').forEach(b=>b.addEventListener('click',()=>{topupModalProvider=b.dataset.modalProvider;document.querySelectorAll('[data-modal-provider]').forEach(x=>x.classList.toggle('selected',x===b))}));
$('#topupModalContinue')?.addEventListener('click',async()=>{closeTopupModal();const user=await currentUser();if(!user){switchView('account');toast('سجّل دخولك أولاً لشحن المحفظة');return}switchView('wallet');const radio=$('input[name="provider"][value="'+topupModalProvider+'"]');if(radio){radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}))}setTimeout(()=>{if(topupModalProvider==='libyana'&&typeof window.openDedicatedTopup==='function'){window.openDedicatedTopup();return}const gate=$('#libyanaTopupGate');const form=$('#topupForm');const target=gate&&gate.style.display!=='none'?gate:form;target?.scrollIntoView({behavior:'smooth',block:'start'})},300)});
function switchView(view,scrollBehavior='smooth'){if(view!=='wallet')window.L1017nWalletLuxe?.closeSend();document.body.classList.toggle('auth-screen',view==='account'&&!$('#authForm')?.classList.contains('hidden'));const map={home:['#storeView'],store:['#storeView'],offers:['#storeView'],referrals:['#referralsView'],wallet:['#walletView'],orders:['#ordersView'],account:['#accountView'],leaderboard:['#leaderboardView'],subscriptions:['#subscriptionsView']};const sections=['#homeView','#storeView','#referralsView','.wallet-promo','.steps-section','#walletView','#ordersView','#accountView','#leaderboardView','#subscriptionsView','#adminView'];sections.forEach(s=>{const n=$(s);if(n)n.classList.add('hidden')});(map[view]||map.home).forEach(s=>{const n=$(s);if(n)n.classList.remove('hidden')});$$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===(view==='offers'?'home':view)));if(view==='home'||view==='store'||view==='offers'){refreshHomeShowcase();}if(view==='wallet'){renderWallet();window.L1017nWalletLuxe?.activate();}if(view==='orders')renderOrders();if(view==='account')void renderAccount();if(view==='leaderboard'){(window.loadLeaderboard||loadLeaderboard)();if(window.renderLeaderboardProfile)window.renderLeaderboardProfile();}window.scrollTo({top:0,behavior:scrollBehavior});}
function selectedProvider(){const value=$('input[name="provider"]:checked')?.value||'libyana';return value==='madar'?'almadar':value}
function instructions(){if(typeof window.refreshAutoTopup==='function')window.refreshAutoTopup()}
async function renderWallet(){initWalletShowcase();if(typeof window.refreshAutoTopup==='function')window.refreshAutoTopup();const user=await currentUser();const topupForm=$('#topupForm');if(topupForm){let gate=$('#libyanaTopupGate');if(!gate){gate=document.createElement('div');gate.id='libyanaTopupGate';gate.className='panel';gate.style.cssText='padding:20px;text-align:center;border-radius:16px;margin-bottom:14px';topupForm.parentNode.insertBefore(gate,topupForm)}let allowed=false;if(user){const r=await supabaseClient.from('wallet_accounts').select('libyana_phone').eq('user_id',user.id).maybeSingle();allowed=!r.error&&!!r.data?.libyana_phone}topupForm.style.display=allowed?'':'none';gate.style.display=allowed?'none':'';gate.innerHTML='<h3>'+uiIcon('smartphone')+' يجب تسجيل رقم الهاتف أولاً</h3><p>قبل استخدام المحفظة، سجّل رقم هاتفك على حسابك. الرقم لا يمكن تسجيله في حساب ثانٍ.</p><button type="button" class="btn btn-primary" id="goLibyanaSettings">إدخال رقم الهاتف ←</button>';gate.querySelector('button').onclick=()=>switchView('account')} if(!user){$('#balanceAmount').textContent='0.00';if($('#walletShowcaseBalance')){if(window.L1017nWalletLuxe?.resetBalance)window.L1017nWalletLuxe.resetBalance($('#walletShowcaseBalance'));else $('#walletShowcaseBalance').textContent='0.000';}if($('#madarWalletBalance')){if(window.L1017nWalletLuxe?.resetBalance)window.L1017nWalletLuxe.resetBalance($('#madarWalletBalance'));else $('#madarWalletBalance').textContent='0.000';}if($('#primaryWalletBalance'))$('#primaryWalletBalance').textContent='0.000 د.ل';$('#walletUserState').innerHTML='<i></i> غير مسجل';$('#topupHistory').innerHTML='<div class="muted">سجّل دخولك أولاً باش تقدر تشحن المحفظة.</div>';return}const {data:wallet}=await supabaseClient.from('wallet_accounts').select('balance,madar_balance,primary_balance').eq('user_id',user.id).maybeSingle();if($('#madarWalletBalance')){const val=Number(wallet?.madar_balance||0);if(window.L1017nWalletLuxe?.animateBalance)window.L1017nWalletLuxe.animateBalance($('#madarWalletBalance'),val);else $('#madarWalletBalance').textContent=val.toFixed(3);}if($('#primaryWalletBalance'))$('#primaryWalletBalance').textContent=Number(wallet?.primary_balance||0).toFixed(3)+' د.ل';$('#balanceAmount').textContent=Number(wallet?.balance||0).toFixed(2);if($('#walletShowcaseBalance')){const val=Number(wallet?.balance||0);if(window.L1017nWalletLuxe?.animateBalance)window.L1017nWalletLuxe.animateBalance($('#walletShowcaseBalance'),val);else $('#walletShowcaseBalance').textContent=val.toFixed(3);}$('#walletUserState').innerHTML='<i></i> '+escapeHtml(user.email);const {data:list,error}=await supabaseClient.from('topup_requests').select('id,user_id,amount,method,transfer_reference,status,created_at,admin_note').eq('user_id',user.id).order('created_at',{ascending:false}).limit(20);if(error){$('#topupHistory').innerHTML='<div class="muted">تعذر تحميل طلبات الشحن. حاول تحديث الصفحة.</div>';return}$('#topupHistory').innerHTML=walletTransactionRows(list);applyWalletTransactionFilter();instructions()}
async function renderOrders(){
 const root=$('#ordersList');if(!root)return;
 const search=$('#ordersSearch');
 const previouslyShownId=root.querySelector('.orders-view-dialog[open]')?.closest('.orders-modern-card')?.dataset.orderId||null;
 const priorFilter=root.querySelector('[data-order-filter].active')?.dataset.orderFilter||'all';
 const user=await currentUser();
 if(!user){
   if(search){search.disabled=true;search.value='';search.oninput=null;}
   root.innerHTML='<div class="orders-empty">سجّل دخولك أولاً لمتابعة طلباتك.<br><button type="button" class="btn btn-primary" data-view="account">تسجيل الدخول</button></div>';
   return;
 }
 const [pr,tr,verifiedTopups,omnexReceipts]=await Promise.all([
  supabaseClient.from('purchase_orders').select('id,product_id,product_name,amount,total_amount,roblox_username,status,created_at,admin_note').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50),
  supabaseClient.from('topup_requests').select('id,amount,method,transfer_reference,status,created_at,admin_note').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50),
  // A dial-code tap only creates an internal payment intent. Require a linked
  // carrier receipt or approved top-up before listing it as a customer order.
  supabaseClient.rpc('get_my_visible_ussd_topup_ids'),
  supabaseClient.rpc('get_my_omnex_order_receipts')
 ]);
 if(pr.error||tr.error||verifiedTopups.error){root.innerHTML='<p class="orders-empty">تعذر التحقق من الطلبات وحالة التحويل. حاول مرة ثانية.</p>';return}
 let receivedCodes=[];
 if(typeof window.getMyInstantCodes==='function'){
  try{receivedCodes=await window.getMyInstantCodes()}catch(_){receivedCodes=[]}
 }
 const codeMap=new Map(receivedCodes.map(x=>[String(x.order_id),String(x.code)]));
 // Only records owned by the signed-in customer. Delivered codes never go to local storage.
 if(omnexReceipts.error)console.warn('[orders/omnex-receipts]',omnexReceipts.error);
 const omnexByOrder=new Map(
  (Array.isArray(omnexReceipts.data)?omnexReceipts.data:[])
   .filter(x=>x&&x.order_id)
   .map(x=>[String(x.order_id),x])
 );
 // Identify item category by the actual linked product, not only item name.
 // This matters for characters named "قرما" or "لاسيكرت".
 const handover=window.L1017nManualHandover;
 const productIds=[...new Set((pr.data||[]).map(x=>x.product_id).filter(Boolean))];
 const categories=new Map();
 if(productIds.length){
   try{
     const {data:linked,error:lookupError}=await supabaseClient.from('products')
       .select('id,game,product_key,image_url,amount').in('id',productIds);
     if(!lookupError)(linked||[]).forEach(p=>categories.set(String(p.id),p));
   }catch(err){console.warn('[orders/handover] Product lookup failed',err)}
 }

 // Customer orders include only actual USSD transfers, not prepared/abandoned dial codes.
 // Keep other top-up methods unchanged and keep unverified intents in the backend
 // for SMS matching, admin review and the wallet's own in-progress verifier.
 const verifiedUssdIds=new Set((verifiedTopups.data||[]).map(x=>String(x.request_id)));
 const visibleTopups=(tr.data||[]).filter(x=>
   !String(x.transfer_reference||'').startsWith('ussd-intent:')||
   verifiedUssdIds.has(String(x.id)));
 const orders=[...(pr.data||[]).map(x=>({...x,kind:'purchase'})),...visibleTopups.map(x=>({...x,kind:'topup'}))].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
 const group=x=>['rejected','refunded'].includes(x.status)?'refunded':x.status==='completed'||(x.kind==='topup'&&x.status==='approved')?'completed':'pending';
 const status=x=>{
   const supplier=x.kind==='purchase'?omnexByOrder.get(String(x.id)):null;
   if(supplier){
     if(group(x)==='refunded')return 'تم إرجاع الرصيد';
     if(supplier.state==='completed'&&x.status==='completed')
       return Array.isArray(supplier.codes)&&supplier.codes.length?'تم القبول · الكود جاهز':'تم التنفيذ';
     if(supplier.state==='processing'&&['processing','approved','fulfilling'].includes(x.status))return 'تم القبول';
     return supplier.state==='review'?'قيد المراجعة':'قيد الانتظار';
   }
   return group(x)==='refunded'?(x.status==='rejected'?'مرفوض':'مسترجع')
     :group(x)==='completed'?'تم التنفيذ'
     :['approved','processing','in_processing','fulfilling','in_progress'].includes(x.status)?'تم القبول':'تم الاستلام';
 };
 const icon=x=>x.kind==='topup'?'＋':/roblox|robux|روبلوكس|روبوكس/i.test(x.product_name||'')?uiIcon('coins'):/pubg|ببجي|fortnite|فورت/i.test(x.product_name||'')?uiIcon('gamepad'):uiIcon('package');
 // Show static matching artwork; financial states, totals and transactions are unchanged.
 const orderArt=(x,product)=>{
   if(x.kind==='topup')return x.method==='libyana'?{style:'orders-icon-libyana'}:null;
   const name=String(x.product_name||'');
   const key=String(product?.product_key||'').toLowerCase();
   if(x.roblox_username==='TIKTOK_MANUAL'||key.startsWith('tiktok-manual-'))return {src:'tiktok-reference-cover.svg',style:'orders-icon-product'};
   if(key==='netflix-monthly'||x.roblox_username==='NETFLIX_MANUAL'||/netflix|نتفلكس|نتفليكس/i.test(name))
     return {src:'netflix-monthly.webp',style:'orders-icon-product'};
   if(key==='cloudflare-pro-monthly'||x.roblox_username==='CLOUDFLARE_MANUAL'||/cloudflare|كلاودفلير/i.test(name))
     return {src:'cloudflare-pro-monthly.webp',style:'orders-icon-product'};
   const image=safeProductImageUrl(product?.image_url);
   if(image)return {src:image,style:'orders-icon-product'};
   const pack=key.match(/^robux-(25|50|100)$/);
   if(pack)return {src:'game-covers/packages/robux-'+pack[1]+'.webp',style:'orders-icon-robux'};
   if(/^robux(?:-|$)/.test(key)||/robux|روبوكس/i.test(name))
     return {src:'game-covers/mobile/order-robux-premium.webp',style:'orders-icon-robux'};
   if(/mm2|murder mystery 2/i.test([key,product?.game,name].join(' ')))
     return {src:'game-covers/mobile/mm2-game-icon.webp',style:'orders-icon-product'};
   if(/brainrot|ماب السرقة/i.test([key,product?.game,name].join(' ')))
     return {src:'game-covers/mobile/steal-a-brainrot-original.webp',style:'orders-icon-product'};
   if(/pubg|ببجي/i.test([key,product?.game,name].join(' ')))
     return {src:'game-covers/mobile/pubg-battlefront.webp',style:'orders-icon-product'};
   if(/roblox|روبلوكس/i.test([key,product?.game,name].join(' ')))
     return {src:'game-covers/roblox-mark.svg',style:'orders-icon-product'};
   return null;
 };
 const label=x=>x.kind==='topup'?(String(x.transfer_reference||'').startsWith('card-batch:')?'شحن بالكروت':'شحن '+(x.method==='libyana'?'ليبيانا':'المدار الجديد')):(x.product_name||'طلب شراء');
 const date=x=>new Date(x.created_at).toLocaleDateString('en-GB',{timeZone:'Africa/Tripoli'});
 const orderTime=x=>new Date(x.created_at).toLocaleTimeString('ar-LY',{timeZone:'Africa/Tripoli',hour:'2-digit',minute:'2-digit'});
 const stageFor=x=>{
   if(x.kind==='topup')return x.status==='approved'?2:0;
   if(x.status==='completed')return 2;
   if(['approved','processing','in_processing','fulfilling','in_progress'].includes(x.status))return 1;
   return 0;
 };
 // This is only a display of the completed order's original recipient, not the saved profile username.
 const deliveredRobuxRecipient=x=>{
   if(x.kind!=='purchase'||x.status!=='completed')return '';
   const product=categories.get(String(x.product_id));
   const game=String(product?.game||'').trim().toLowerCase();
   const key=String(product?.product_key||'').trim();
   const name=String(x.product_name||'').trim();
   if(game&&game!=='roblox')return '';
   if(!/^robux(?:-|$)/i.test(key)&&!/^(?:[0-9٠-٩]+\s*(?:robux|روبوكس)|(?:robux|روبوكس)\s*[0-9٠-٩]+)$/i.test(name))return '';
   const recipient=String(x.roblox_username||'').trim();
   return /^[A-Za-z0-9_]{3,20}$/.test(recipient)&&!['DIGITAL_CODE','NETFLIX_MANUAL','CLOUDFLARE_MANUAL'].includes(recipient.toUpperCase())?recipient:'';
 };
 const robuxDeliveryMarkup=recipient=>'تم التسليم إلى <bdi dir="ltr">@'+escapeHtml(recipient)+'</bdi>';
 const tabs='<div class="orders-filter-tabs" role="group" aria-label="تصفية الطلبات"><button class="active" type="button" data-order-filter="all">الكل</button><button type="button" data-order-filter="pending">قيد التنفيذ</button><button type="button" data-order-filter="completed">مكتمل</button><button type="button" data-order-filter="refunded">مسترجع / مرفوض</button></div>';
 const manualOrders=new Map();
 const cards=orders.map(x=>{
   const g=group(x),title=escapeHtml(label(x)),
     amount=Number(x.kind==='topup'?x.amount:x.total_amount||0).toFixed(3),
     details=escapeHtml(x.kind==='topup'?'شحن محفظة':(x.roblox_username==='DIGITAL_CODE'?'كود رقمي تم تسليمه':(x.roblox_username==='TIKTOK_MANUAL'?'تسليم يدوي عبر واتساب':x.roblox_username==='NETFLIX_MANUAL'?'اشتراك نتفلكس':x.roblox_username==='CLOUDFLARE_MANUAL'?'اشتراك Cloudflare Pro':x.roblox_username?'@'+x.roblox_username:'طلب شراء'))),
     note=(x.kind==='topup'?visibleCustomerTopupNote(x.admin_note):String(x.admin_note||''))?'<p class="orders-card-note">'+escapeHtml(x.kind==='topup'?visibleCustomerTopupNote(x.admin_note):x.admin_note)+'</p>':'';
   const product=categories.get(String(x.product_id))||null;
   const deliveredTo=deliveredRobuxRecipient(x);
   const manual=!!(x.kind==='purchase'&&g==='pending'&&x.roblox_username!=='DIGITAL_CODE'&&handover
     && (product?handover.isManualProduct(product.game,product.product_key)
       :/MM2|Murder Mystery 2|steal a brainrot|ماب السرقة/i.test(x.product_name||'')));
   if(manual)manualOrders.set(String(x.id),{
     id:x.id,product_name:x.product_name,total_amount:x.total_amount,
     roblox_username:x.roblox_username,game:product?.game||(/steal a brainrot|ماب السرقة/i.test(x.product_name||'')?'steal-a-brainrot':'mm2'),
     product_key:product?.product_key||''
   });
   const contact=manual?'<div class="orders-manual-handover"><p>لتستلم الغرض داخل الماب، لازم تكلم المتجر عبر واتساب أو تيليجرام وتذكر رقم الطلب.</p><button type="button" data-order-contact="'+escapeHtml(x.id)+'">تواصل لاستلام الغرض</button></div>':'';
   // Motion is presentation-only; the server's real status remains authoritative.
   const visualState=['approved','completed'].includes(x.status)?'success'
     :['rejected','refunded'].includes(x.status)?'rejected'
     :['processing','fulfilling','in_processing','in_progress'].includes(x.status)?'working':'waiting';
   const stateIcon=visualState==='success'
     ?'<svg class="orders-animated-check" viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="11" class="orders-check-circle"/><path class="orders-check-path" d="m8 14 4 4 8-9"/></svg>'
     :visualState==='rejected'
     ?'<svg class="orders-animated-x" viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="11"/><path d="m10 10 8 8m0-8-8 8"/></svg>'
     :visualState==='working'
     ?'<svg class="orders-animated-gear" viewBox="0 0 28 28" fill="none" aria-hidden="true"><rect x="6" y="7" width="16" height="15" rx="3"/><path d="M6 12h16M10 7l4 5 4-5"/></svg>'
     :'<svg class="orders-animated-wait" viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="10"/><path d="M14 8v6l4 3"/></svg>';
   const stateEmblem='<span class="orders-state-emblem orders-state-'+visualState+'" aria-hidden="true">'+stateIcon+'</span>';
   const parcelChip=x.kind==='purchase'
     ?'<span class="orders-parcel-chip" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M3 7 12 2l9 5v10l-9 5-9-5V7Z"/><path d="m3 7 9 5 9-5m-9 5v10M8 4.5l9 5"/></svg></span>'
     :'';
   const art=orderArt(x,product);
   const libyanaDrawing='<svg class="orders-topup-illustration" viewBox="0 0 56 56" role="img" aria-label="شحن ليبيانا" xmlns="http://www.w3.org/2000/svg">'
     +'<circle cx="28" cy="28" r="23" fill="#914bc2" opacity=".15"/>'
     +'<rect x="17" y="7.5" width="22" height="41" rx="5.5" fill="#282040" stroke="#d5b4ff" stroke-width="2"/>'
     +'<path d="M24 13h8" stroke="#b4a1d7" stroke-width="2" stroke-linecap="round"/>'
     +'<path d="M23 24h10M28 19v10" stroke="#ffd771" stroke-width="3.2" stroke-linecap="round"/>'
     +'<path d="M25 41h6" stroke="#ac95c9" stroke-width="2" stroke-linecap="round"/>'
     +'<circle cx="39" cy="39" r="10" fill="#b862e5" stroke="#20122d" stroke-width="2"/>'
     +'<path d="m35 39 3 3 5-6" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
     +'</svg>';
   const orderImage=x.kind==='topup'&&x.method==='libyana'?libyanaDrawing
     :icon(x)+(art?.src?'<img class="orders-product-art" src="'+escapeHtml(art.src)+'" alt="" loading="lazy" decoding="async" width="56" height="56" onerror="this.remove()">':'');
   return '<article class="orders-modern-card" data-order-id="'+escapeHtml(x.id)+'" data-order-status="'+g+'" data-visual-state="'+visualState+'" data-order-phase="'+(x.status==='approved'?'approved':g==='completed'?'delivered':g==='refunded'?'closed':'waiting')+'"><div class="orders-game-icon '+(x.kind==='topup'?'orders-icon-topup ':'')+(art?art.style:'')+'">'+orderImage+(art?.src?'':parcelChip)+'</div><div class="orders-card-main"><div class="orders-card-title">'+title+'</div><div class="orders-card-meta">'+date(x)+' · '+escapeHtml(orderTime(x))+(deliveredTo?'':' · '+details)+'</div>'+(deliveredTo?'<div class="orders-card-meta orders-card-delivery" style="white-space:normal;overflow-wrap:anywhere">'+robuxDeliveryMarkup(deliveredTo)+'</div>':'')+'<div class="orders-card-id">#'+escapeHtml(x.id.slice(0,8).toUpperCase())+'</div>'+note+(codeMap.has(x.id)?'<button type="button" class="btn btn-soft" data-order-code="'+escapeHtml(x.id)+'">'+uiIcon('key')+' عرض الكود</button>':'')+'</div><div class="orders-card-side"><strong>'+amount+' <small>د.ل</small></strong><span class="orders-status orders-status-'+g+'">'+stateEmblem+'<span class="orders-status-label">'+escapeHtml(status(x))+'</span></span></div>'+contact+'</article>';
 }).join('');
 // Close any visible native dialog before regenerating the list on status refresh.
 root.querySelectorAll('.orders-view-dialog[open]').forEach(dialog=>dialog.close());
 root.innerHTML=tabs+'<div class="orders-modern-list">'+(cards||'<p class="orders-empty">ما عندكش طلبات حتى الآن.</p>')+'</div><p class="orders-empty orders-filter-empty" hidden>ما فيش طلبات في هذا التصنيف.</p>';

 // Premium orders dashboard; all metrics are derived from the signed-in user's existing order records.
 const primeCounts={all:orders.length,pending:0,completed:0,refunded:0};
 orders.forEach(order=>{primeCounts[group(order)]++});
 root.querySelectorAll('[data-order-filter]').forEach(button=>{
   const count=document.createElement('span');count.className='orders-tab-count';
   count.textContent=String(primeCounts[button.dataset.orderFilter]||0);button.appendChild(count);
 });
 [...root.querySelectorAll('.orders-modern-card')].forEach((card,index)=>{
   const order=orders[index],state=group(order),progress=stageFor(order);
   const topup=order.kind==='topup';
   const deliveredTo=deliveredRobuxRecipient(order);
   const headline=state==='refunded'?(order.status==='rejected'?'مرفوض':'مسترجع')
     :progress===2?(deliveredTo?'تم التسليم':'تم التنفيذ'):progress===1?'تم القبول'
     :omnexByOrder.has(String(order.id))?'قيد الانتظار':'تم الاستلام';
   let caption=order.status==='approved'
     ?(topup?'تم قبول طلب شحن المحفظة وإضافة الرصيد.':'تم قبول طلب الشراء، ولم يتم التسليم بعد.')
     :state==='completed'
     ?(topup?'تم اعتماد شحن المحفظة.':'تم تنفيذ طلبك بنجاح.')
     :state==='refunded'
       ?(topup?'تم رفض طلب الشحن دون إضافة رصيد للمحفظة.':'تم رفض الشراء وإرجاع قيمة الطلب إلى محفظة المتجر.')
     :order.status==='processing'?'طلب الشراء قيد المعالجة، ولم يتم التسليم بعد.'
     :order.status==='fulfilling'?'الطلب قيد التنفيذ، وسيتم تحديث حالته عند تأكيد التسليم.'
     :topup?'طلب شحن المحفظة مسجل وقيد التحقق من التحويل.'
       :'طلبك في قائمة الانتظار وسيبدأ التنفيذ بعد مراجعته.';
   const supplierReceipt=order.kind==='purchase'?omnexByOrder.get(String(order.id)):null;
   if(supplierReceipt){
     if(supplierReceipt.state==='completed'&&order.status==='completed')
       caption=Array.isArray(supplierReceipt.codes)&&supplierReceipt.codes.length
         ?'تم قبول طلبك وتسليم الكود. تقدر تشوفه وتنسخه من هنا مباشرة.'
         :'المورد أكد إتمام الطلب. تابع تفاصيل التسليم.';
     else if(supplierReceipt.state==='processing')
       caption='تم قبول الطلب لدى المورد، وجارٍ تجهيز كود الشحن. يظهر هنا أول ما يتم التسليم.';
     else if(supplierReceipt.state==='review')
       caption='طلبك قيد المراجعة لدى المورد. لا تعاود الشراء؛ تابع نفس الطلب.';
     else if(supplierReceipt.state==='refunded')
       caption='تعذر تنفيذ الطلب وتم إرجاع المبلغ إلى محفظتك.';
     else caption='طلبك قيد الانتظار لدى المورد. نعرض لك الكود فور تأكيد تسليمه.';
   }
   // Source statuses only: intermediate phases are not silently assumed to happen.
   const stageNames=['تم الاستلام','تم القبول',deliveredTo?'تم التسليم':'تم التنفيذ'];
   const stageCount=stageNames.length;
   const stageMarkup='<div class="orders-track-steps" data-stage-count="'+stageCount+'" aria-label="مراحل الطلب" style="--track-progress:'+(progress*50)+'%">'
     +stageNames.map((name,i)=>'<span class="orders-track-step '+(i<=progress?'is-on ':'')+(i===progress?'is-current':'')+'">'
       +'<span class="orders-track-node" aria-hidden="true">'+(i<=progress?'✓':'•')+'</span>'
       +'<span class="orders-track-label">'+name+'</span></span>').join('')+'</div>';
   const hourglass='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12M6 21h12M7 3v4l5 5-5 5v4m10-18v4l-5 5 5 5v4"/></svg>';
   const check='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>';
   const clock='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
   const decline='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/></svg>';
   const refresh='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 5.4M20 4v7h-7"/></svg>';
   const complaintText='مرحباً، أريد تقديم شكوى بشأن طلبي في متجر L1017n.'
     +'\nرقم الطلب: '+order.id
     +'\nالمنتج: '+label(order)
     +'\nتفاصيل الشكوى: ';
   // Same WhatsApp contact already configured for post-purchase handover.
   const whatsapp='https://wa.me/218925620538?text='+encodeURIComponent(complaintText);
   const tracker='<div class="orders-track-panel" data-visual-state="'+(order.status==='approved'||state==='completed'?'success':state==='refunded'?'rejected':['processing','fulfilling'].includes(order.status)?'working':'waiting')+'" data-progress-state="'+(order.status==='approved'?'approved':state)+'">'
     +'<div class="orders-track-head"><span class="orders-track-symbol">'
     +(order.status==='approved'||state==='completed'?check:state==='refunded'?(order.status==='rejected'?decline:clock):hourglass)
     +'</span><div class="orders-track-heading"><span class="orders-track-eyebrow">حالة الطلب</span>'
     +'<strong class="orders-track-title">'+escapeHtml(headline)+'</strong></div></div>'
     +'<p class="orders-track-note">'+(deliveredTo?robuxDeliveryMarkup(deliveredTo):escapeHtml(caption))+'</p>'
     +stageMarkup
     +'<button type="button" class="orders-track-refresh" data-order-refresh="'+escapeHtml(String(order.id))+'">'
     +refresh+' تحديث الحالة</button></div>';
   const metadata='<div class="orders-track-meta">'
     +'<div><span>تاريخ الطلب</span><strong dir="ltr">'+escapeHtml(date(order))+'</strong></div>'
     +'<div><span>وقت الطلب (ليبيا)</span><strong>'+escapeHtml(orderTime(order))+'</strong></div>'
     +'<div><span>رقم الطلب</span><strong dir="ltr">#'+escapeHtml(String(order.id).slice(0,8).toUpperCase())+'</strong></div>'
     +'<div><span>المبلغ</span><strong dir="ltr">'+Number(topup?order.amount:order.total_amount||0).toFixed(3)+' د.ل</strong></div>'
     +'</div>';
   const handoverService=order.roblox_username==='NETFLIX_MANUAL'
     ?{checkout:window.L1017nNetflixCheckout,name:'نتفلكس',image:'netflix-monthly.webp'}
     :order.roblox_username==='CLOUDFLARE_MANUAL'
       ?{checkout:window.L1017nCloudflareCheckout,name:'Cloudflare Pro',image:'cloudflare-pro-monthly.webp'}:null;
   const tiktokHandover=!topup&&state==='pending'&&order.roblox_username==='TIKTOK_MANUAL'?window.L1017nTikTokManual?.whatsappUrl(order.id,order.amount):null;
   const tiktokPanel=tiktokHandover?'<section class="orders-netflix-delivery" aria-label="استلام عملات تيك توك"><div class="orders-netflix-delivery-head"><img src="tiktok-reference-cover.svg" alt="" width="48" height="48"><div><strong>استلام عملات تيك توك</strong><p>تواصل عبر واتساب برقم الطلب والكمية فقط. لا ترسل كلمة المرور أو رمز التحقق.</p></div></div><a href="'+escapeHtml(tiktokHandover)+'" target="_blank" rel="noopener noreferrer">إكمال الطلب عبر واتساب</a></section>':'';
   const subscriptionHandover=!topup&&state==='pending'?handoverService?.checkout?.whatsappUrl(order.id):null;
   const subscriptionPanel=subscriptionHandover?'<section class="orders-netflix-delivery" aria-label="استلام الاشتراك">'
     +'<div class="orders-netflix-delivery-head">'
     +(handoverService.image?'<img src="'+handoverService.image+'" alt="" width="48" height="48">':'')
     +'<div><strong>استلام اشتراك '+handoverService.name+'</strong><p>أرسل رقم الطلب للمتجر عبر واتساب لاستلام اشتراكك.</p></div></div>'
     +'<a href="'+escapeHtml(subscriptionHandover)+'" target="_blank" rel="noopener noreferrer">استلام عبر واتساب</a></section>':'';
   const details=document.createElement('details');details.className='orders-extra-details';
   details.open=true;
   details.innerHTML='<summary>حالة الطلب والتفاصيل</summary><div class="orders-detail-body">'
     +(tiktokPanel||subscriptionPanel||tracker)+metadata
     +(topup&&order.transfer_reference?'<div class="orders-detail-ref"><span>مرجع التحويل</span><b>'
       +escapeHtml(order.transfer_reference)+'</b></div>':'')
     +(subscriptionPanel?'':'<a class="orders-complaint" href="'+whatsapp+'" target="_blank" rel="noopener noreferrer">تقديم شكوى عبر واتساب</a>')
     +'<div class="orders-detail-actions"></div></div>';
   if(supplierReceipt){
     card.dataset.omnexState=String(supplierReceipt.state||'pending');
     const delivered=order.status==='completed'&&supplierReceipt.state==='completed';
     const codes=delivered&&Array.isArray(supplierReceipt.codes)
       ?supplierReceipt.codes.filter(value=>typeof value==='string'&&value.trim()&&value.length<=4000).slice(0,12)
       :[];
     const receipt=document.createElement('section');
     receipt.className='orders-omnex-delivery '+(codes.length?'is-delivered':'is-waiting');
     receipt.setAttribute('aria-label','استلام كود الشحن');
     const receiptHead=document.createElement('div');
     receiptHead.className='orders-omnex-delivery-head';
     const title=document.createElement('strong');
     title.textContent=codes.length?'تم القبول — الكود جاهز':'كود الشحن';
     const state=document.createElement('span');
     state.className='orders-omnex-delivery-state';
     state.textContent=codes.length?'تم التسليم':supplierReceipt.state==='refunded'?'مسترجع':supplierReceipt.state==='processing'?'تم القبول · جاري التسليم':supplierReceipt.state==='review'?'قيد المراجعة':'قيد الانتظار';
     receiptHead.append(title,state);
     receipt.append(receiptHead);
     if(supplierReceipt.state==='refunded'&&order.status==='refunded'&&window.renderOmnexRefundNotice){
       receipt.classList.add('is-supplier-refunded');
       receipt.setAttribute('aria-label','تعذّر تنفيذ طلب المورد');
       receipt.replaceChildren(window.renderOmnexRefundNotice());
     }else if(codes.length){
       for(const code of codes){
         const line=document.createElement('div');
         line.className='orders-omnex-code-row';
         const number=document.createElement('pre');
         number.className='orders-omnex-code-value';
         number.dir='ltr';
         number.textContent=code;
         const copyCode=document.createElement('button');
         copyCode.type='button';
         copyCode.className='orders-omnex-code-copy';
         copyCode.textContent='نسخ الكود';
         copyCode.addEventListener('click',async()=>{
           try{
             if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
             await navigator.clipboard.writeText(code);
             toast('تم نسخ الكود','success');
           }catch(_){toast('تعذّر النسخ. اضغط مطولًا على الكود لنسخه.','error');}
         });
         line.append(number,copyCode);
         receipt.append(line);
       }
     }else{
       const note=document.createElement('p');
       note.className='orders-omnex-delivery-note';
       note.textContent=supplierReceipt.state==='refunded'
         ?'تم إرجاع المبلغ إلى المحفظة، ولم يتم إصدار كود.'
         :supplierReceipt.state==='review'
           ?'المورد يراجع الطلب؛ لا تشتري نفس الباقة مرة ثانية.'
           :supplierReceipt.state==='processing'
             ?'المورد قبل الطلب. الكود يظهر هنا تلقائيًا فور التنفيذ.'
             :'طلبك قيد الانتظار. سنعرض الكود هنا بعد تأكيد المورد، بدون الحاجة لشراء جديد.';
       receipt.append(note);
     }
     details.querySelector('.orders-track-panel')?.insertAdjacentElement('afterend',receipt);
   }
   const actions=details.querySelector('.orders-detail-actions');
   const id=card.querySelector('.orders-card-id');if(id)actions.appendChild(id.cloneNode(true));
   const copy=document.createElement('button');copy.type='button';copy.className='orders-copy-id';
   copy.dataset.orderCopy=String(order.id);copy.textContent='نسخ رقم الطلب';actions.appendChild(copy);
   const note=card.querySelector('.orders-card-note');if(note)actions.appendChild(note);
   const codeButton=card.querySelector('[data-order-code]');
   if(codeButton){codeButton.textContent='عرض الكود الرقمي';actions.appendChild(codeButton)}
   const contact=card.querySelector('.orders-manual-handover');
   if(contact)details.querySelector('.orders-detail-body').appendChild(contact);
   const mini=document.createElement('div');mini.className='orders-mini-progress';
   mini.setAttribute('aria-hidden','true');
   mini.dataset.stageCount=String(stageCount);
   mini.innerHTML=Array.from({length:stageCount},(_,i)=>'<span class="'+(i<=progress?'is-on':'')+'"></span>').join('');
   // A native modal displays the chosen order immediately in the viewport.
   // Keep the existing details node (and all real order actions) inside the
   // same card so the existing buttons, order status colors, and events work.
   const modal=document.createElement('dialog');
   modal.className='orders-view-dialog';
   modal.dir='rtl';
   modal.setAttribute('aria-label','تفاصيل الطلب: '+label(order));
   const heading=document.createElement('div');heading.className='orders-modal-head';
   heading.innerHTML='<div class="orders-modal-heading"><small>تفاصيل الطلب</small>'
     +'<strong>'+escapeHtml(label(order))+'</strong></div>'
     +'<button type="button" class="orders-modal-close" aria-label="إغلاق تفاصيل الطلب" title="إغلاق">×</button>';
   const thumbnail=card.querySelector('.orders-product-art');
   if(thumbnail){
     const preview=thumbnail.cloneNode(false);
     heading.prepend(preview);
   }
   modal.append(heading,details);
   card.append(mini,modal);
   const orderedProduct=categories.get(String(order.product_id));
   const orderUsername=String(order.roblox_username||'').trim();
   if(order.kind==='purchase'&&order.status==='completed'&&
      String(orderedProduct?.game||'').toLowerCase()==='roblox'&&
      Number(order.amount)>0&&Number(order.amount)===Number(orderedProduct.amount)&&
      /^[A-Za-z0-9_]{3,20}$/.test(orderUsername)){
     const repeat=document.createElement('button');
     repeat.type='button';
     repeat.className='btn btn-primary full-width';
     repeat.textContent='اشحن نفس الباقة';
     const status=document.createElement('p');
     status.className='form-note';
     status.setAttribute('role','status');
     repeat.addEventListener('click',async()=>{
       if(repeat.disabled)return;
       repeat.disabled=true;
       status.textContent='جاري التحقق من السعر والتوفر…';
       const stillOpen=()=>repeat.isConnected&&modal.open&&!document.getElementById('ordersView')?.classList.contains('hidden');
       try{
         const refresh=loadProducts();
         const expectedVersion=catalogLoadVersion;
         await refresh;
         if(!stillOpen())return;
         if(catalogLoadVersion!==expectedVersion||catalogState!=='ready'||!robuxStockLoaded||robuxStockUnavailable){
           status.textContent='تعذّر التحقق من السعر والتوفر. جرّب مرة ثانية.';
           return;
         }
         const activeUser=await currentUser();
         if(!stillOpen())return;
         if(activeUser?.id!==user.id){
           status.textContent='سجّل الدخول بحسابك لفتح نفس الباقة.';
           return;
         }
         if(catalogLoadVersion!==expectedVersion||catalogState!=='ready'||robuxStockUnavailable){
           status.textContent='تعذّر التحقق من السعر والتوفر. جرّب مرة ثانية.';
           return;
         }
         const wallet=document.body.dataset.checkoutWallet;
         const pack=robuxPackagesForWallet(wallet).find(candidate=>String(candidate.id)===String(order.product_id));
         if(!pack||Number(pack.amount)!==Number(order.amount)||!(Number(pack.price)>0)||!canBuyRobuxPackage(pack)){
           status.textContent='نفس الباقة غير متوفرة حاليًا في المحفظة المختارة.';
           return;
         }
         if(typeof window.L1017nOpenRobuxOrderRepeat!=='function'){
           status.textContent='تعذّر فتح الشراء. حدّث الصفحة وجرّب مرة ثانية.';
           return;
         }
         openRobuxPackages();
         const picker=document.getElementById('robuxModal');
         const tile=[...(picker?.querySelectorAll('.robux-package[data-robux]')||[])]
           .find(candidate=>candidate.dataset.robux===String(pack.id)&&!candidate.disabled);
         if(!tile){
           closeRobuxPackages();
           status.textContent='تعذّر فتح نفس الباقة. جرّب مرة ثانية.';
           return;
         }
         closeOrder();
         if(!await window.L1017nOpenRobuxOrderRepeat(tile,orderUsername)){
           closeRobuxPackages();
           if(card.isConnected){openOrder();status.textContent='تعذّر فتح نفس الباقة. جرّب مرة ثانية.';}
         }
       }catch(_){
         if(stillOpen())status.textContent='تعذّر التحقق من الباقة. جرّب مرة ثانية.';
       }finally{
         repeat.disabled=false;
         if(status.textContent==='جاري التحقق من السعر والتوفر…')status.textContent='';
       }
     });
     actions.append(repeat,status);
   }
   const openOrder=()=>{
     if(modal.open)return;
     try{
       modal.showModal();
       card.classList.add('orders-card-expanded');
       card.setAttribute('aria-expanded','true');
       modal.querySelector('.orders-modal-close')?.focus({preventScroll:true});
     }catch(e){console.warn('[orders/modal]',e)}
   };
   const closeOrder=()=>{if(modal.open)modal.close()};
   // The digital-code and manual-handover actions open their own overlays.
   // Release the native top-layer dialog before those existing actions run.
   modal.addEventListener('click',e=>{
     if(e.target.closest('[data-order-code], [data-order-contact]'))closeOrder();
   },true);
   modal.querySelector('.orders-modal-close').addEventListener('click',closeOrder);
   modal.addEventListener('click',e=>{
     if(e.target===modal)closeOrder();
   });
   modal.addEventListener('close',()=>{
     card.classList.remove('orders-card-expanded');
     card.setAttribute('aria-expanded','false');
     if(card.isConnected&&document.getElementById('ordersView')?.contains(card)){
       card.focus({preventScroll:true});
     }
   });
   card.tabIndex=0;
   card.setAttribute('aria-label','فتح تفاصيل الطلب: '+label(order));
   card.setAttribute('aria-expanded','false');
   card.addEventListener('click',e=>{
     if(e.target.closest('.orders-view-dialog, button, a, input, select, textarea, [role="button"]'))return;
     openOrder();
   });
   card.addEventListener('keydown',e=>{
     if(e.target!==card||(e.key!=='Enter'&&e.key!==' '))return;
     e.preventDefault();
     openOrder();
   });
 });
 root.dataset.ordersRendered='1';
 if(!orders.length){
   const list=root.querySelector('.orders-modern-list');
   if(list)list.innerHTML='<div class="orders-empty-state"><span class="orders-empty-mark" aria-hidden="true">'
     +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 19V4l2 1.5L11 4l2 1.5L15 4l2 1.5L19 4v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2h11v2a2 2 0 0 0 2 2M10 9h6m-6 4h6"/></svg></span>'
     +'<h3>لا توجد طلبات بعد</h3><p>شحن محفظتك ومشترياتك وأكوادها تظهر هنا.</p></div>';
 }
 root.querySelectorAll('[data-order-refresh]').forEach(btn=>btn.addEventListener('click',()=>{
   btn.disabled=true;
   void renderOrders().catch(e=>{console.warn('[orders/status refresh]',e);if(btn.isConnected)btn.disabled=false;});
 }));
 root.querySelector('[data-orders-shop]')?.addEventListener('click',()=>switchView('store'));
 root.querySelectorAll('[data-order-copy]').forEach(button=>button.addEventListener('click',async()=>{
   const id=button.dataset.orderCopy;
   try{
     if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
     await navigator.clipboard.writeText(id);
     toast('تم نسخ رقم الطلب','success',{detail:'تقدر تلصقه في رسالة للدعم.'});
   }catch(_){toast('تعذّر نسخ رقم الطلب.','error');}
 }));

 root.querySelectorAll('[data-order-contact]').forEach(btn=>btn.addEventListener('click',()=>{
   const order=manualOrders.get(btn.dataset.orderContact);
   if(order&&handover)handover.open(order);
 }));
 root.querySelectorAll('[data-order-code]').forEach(btn=>btn.addEventListener('click',()=>{
  const code=codeMap.get(btn.dataset.orderCode);
  if(code&&typeof window.showInstantCode==='function')window.showInstantCode('الكود الخاص بطلبك',code);
 }));

 let selectedFilter=window.L1017nJustPlacedOrderId?'all':priorFilter;
 const filterButtons=[...root.querySelectorAll('[data-order-filter]')];
 const orderCards=[...root.querySelectorAll('.orders-modern-card')];
 const normalizeSearch=value=>String(value||'').normalize('NFKC').trim().toLowerCase();
 function applyOrderFilters(){
   const query=normalizeSearch(search?.value);
   filterButtons.forEach(button=>{
     const selected=button.dataset.orderFilter===selectedFilter;
     button.classList.toggle('active',selected);
     button.setAttribute('aria-pressed',String(selected));
   });
   let visible=0;
   orderCards.forEach((card,index)=>{
     const matchesStatus=selectedFilter==='all'||card.dataset.orderStatus===selectedFilter;
     const matchesQuery=!query||normalizeSearch(card.dataset.orderId).includes(query)||
       normalizeSearch(label(orders[index])).includes(query);
     card.hidden=!(matchesStatus&&matchesQuery);
     if(!card.hidden)visible++;
   });
   const empty=root.querySelector('.orders-filter-empty');
   empty.hidden=visible>0||orders.length===0;
   empty.textContent=query?'ما فيش طلبات مطابقة للبحث.':'ما فيش طلبات في هذا التصنيف.';
 }
 filterButtons.forEach(button=>button.addEventListener('click',()=>{
   selectedFilter=button.dataset.orderFilter;
   applyOrderFilters();
 }));
 if(search){
   search.disabled=false;
   if(window.L1017nJustPlacedOrderId)search.value='';
   search.oninput=applyOrderFilters;
 }
 applyOrderFilters();
 // After a purchase, open the new order's popup immediately.
 // During refresh, reopen the same popup without scrolling the page.
 const justPlacedId=window.L1017nJustPlacedOrderId;
 const openId=justPlacedId||previouslyShownId;
 if(openId){
   const orderCard=[...root.querySelectorAll('.orders-modern-card')]
     .find(card=>card.dataset.orderId===String(openId)&&!card.hidden);
   const modal=orderCard?.querySelector('.orders-view-dialog');
   if(modal&&typeof modal.showModal==='function'){
     modal.showModal();
     orderCard.classList.add('orders-card-expanded');
     orderCard.setAttribute('aria-expanded','true');
     modal.querySelector('.orders-modal-close')?.focus({preventScroll:true});
     if(justPlacedId)delete window.L1017nJustPlacedOrderId;
   }
 }
 window.dispatchEvent(new Event('l1017n:orders-updated'));
}

const robuxPackageArt=new Map([25,50,100].map(amount=>[amount,'game-covers/packages/robux-'+amount+'.webp']));
const robuxDayOfferKey='robux-promo-100-day-20261212';
function isLiveRobuxDayOffer(pack){
 return pack.product_key===robuxDayOfferKey&&Number(pack.amount)===100&&Number(pack.price)===14
  &&Date.now()<Date.parse(pack.created_at)+86400000;
}
function robuxPackagesForWallet(wallet){
 const packs=products.filter(p=>p.active!==false&&String(p.game||'').toLowerCase()==='roblox'&&(!String(p.product_key||'').startsWith('robux-promo-')||(wallet!=='almadar'&&isLiveRobuxDayOffer(p)))).sort((a,b)=>Number(a.amount)-Number(b.amount)||Number(b.product_key===robuxDayOfferKey)-Number(a.product_key===robuxDayOfferKey));
 if(wallet!=='almadar')return packs.map(pack=>socialRobuxQuotedPack(pack,'libyana'));
 return packs.filter(pack=>pack.product_key==='robux-'+Number(pack.amount)&&Number(pack.price)>0)
  .map(pack=>socialRobuxQuotedPack(pack,'almadar'));
}
const MADAR_PRICE_BASELINES = new Map([[10,180,185,216],[20,315,325,378],[30,450,465,540],[40,585,605,702],[50,720,750,864],[70,1035,1050,1242],[80,1080,1155,1296],[90,1260,1280,1512],[100,1350,1400,1800],[200,2700,2800,3240],[300,4050,4200,4860],[400,5400,5600,6480],[500,6705,7000,8046],[600,8055,8400,9666],[700,9450,9800,11340],[800,10755,11200,12906],[900,12105,12600,14526],[1000,13000,13800,15600],[1500,19350,20550,23220],[2000,26000,27200,31200],[2500,32400,33750,38880],[3000,38700,40200,46440],[3500,45000,46550,54000],[4000,51300,52800,61560],[4500,57600,58950,69120]].map(([qty, oldSale, newSale, madar])=>[qty,{oldSale,newSale,madar}]));
function madarRobuxPackagePrice(pack){
 const amount=Number(pack.amount), price=Number(pack.price), cents=Math.round(price*100);
 const baseline=MADAR_PRICE_BASELINES.get(amount);
 if(baseline){
  if(amount===100||cents===baseline.oldSale||cents===baseline.newSale)return baseline.madar/100;
  return Math.round(baseline.madar*cents/baseline.newSale)/100;
 }
 const priorCents=amount===100?2000:amount===1000&&price===135?19867:Math.round(cents*4/3);
 return Math.round(priorCents*9/10)/100;
}
function robuxCardDiscount(pack, wallet){
 if(pack.socialMerchantPrice)return '<span class="robux-price-off"><del><bdi>'+Number(pack.socialRegularPrice).toFixed(2)+'</bdi> د.ل</del><span>سعر تاجر · خصم 5%</span></span>';

 if(wallet!=='almadar'&&isLiveRobuxDayOffer(pack)){
  return '<span class="robux-price-off"><del>15.00 د.ل</del><span>عرض اليوم · مرة لكل حساب</span></span>';
 }
 const current=Number(pack.price), previous=149;
 if(wallet==='almadar'||pack.isMadar||pack.product_key!=='robux-1000'||current!==135)return '';
 const percent=((previous-current)*100/previous).toFixed(1);
 return '<span class="robux-price-off"><del><bdi>'+previous.toFixed(2)+'</bdi> د.ل</del><span>خصم '+percent+'٪</span></span>';
}
let madarRobuxRetry=null;
function canBuyRobuxPackage(pack){
 return robuxUnlimited||robuxAvailable>=Number(pack.amount||0);
}
function countAvailableRobuxPackages(packages){
 return packages.filter(canBuyRobuxPackage).length;
}
function robuxInventoryLabel(packages){
 if(!robuxStockLoaded)return 'جاري التحقق من المخزون…';
 const stock=robuxUnlimited?'مخزون غير محدود':robuxAvailable.toLocaleString('en-US')+' روبوكس في المخزون';
 return countAvailableRobuxPackages(packages)+' باقة متوفرة · '+stock;
}
function openRobuxPackages(){void refreshSocialRobuxPrices().then(syncSocialRobuxTiles);document.getElementById('robuxPurchaseScreen')?.remove();const wallet=document.body.dataset.checkoutWallet;const robux=robuxPackagesForWallet(wallet);let modal=$('#robuxModal');if(!modal){modal=document.createElement('div');modal.id='robuxModal';modal.className='package-modal robux-full-page hidden';document.body.appendChild(modal)}modal.dataset.checkoutWallet=wallet==='almadar'?'almadar':'libyana';modal.classList.remove('robux-checkout-mode');modal.innerHTML='<div class="package-box robux-store-box"><button class="package-close" data-close-packages aria-label="رجوع">➜</button><div class="robux-reference-hero"><div class="robux-reference-logo"><img src="game-covers/roblox-mark.svg?v=logo-square1" alt="Roblox"></div><h1>Roblox</h1><span class="robux-reference-tag">◆ شحن روبوكس</span></div><div class="robux-reference-features">'
+'<span class="rqc-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4.5 6.5v5.3c0 4.6 3.2 7.6 7.5 9.2 4.3-1.6 7.5-4.6 7.5-9.2V6.5L12 3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg><small>طلب موثّق</small></span>'
+'<span class="rqc-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/></svg><small>محفظة آمنة</small></span>'
+'<span class="rqc-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="2.5" y="12" width="4" height="7" rx="2"/><rect x="17.5" y="12" width="4" height="7" rx="2"/><path d="M19 19c0 1.4-2 2-5 2h-2"/></svg><small>دعم للطلبات</small></span></div><h2 class="robux-reference-section">باقات شحن الروبوكس</h2><small class="ll-stock-count ll-list-count" data-robux-count role="status">'+robuxInventoryLabel(robux)+'</small><p class="robux-packages-help">اختار باقتك وراجع حسابك والسعر قبل تأكيد الطلب.</p><div class="package-grid">'+robux.map(p=>(()=>{const available=canBuyRobuxPackage(p);const promo=String(p.product_key||'').startsWith('robux-promo-');const giftMatch=String(p.name||'').match(/\+\s*(\d{1,5})\s*هدية/);const gift=giftMatch?Number(giftMatch[1]):0;return '<button type="button" class="robux-package" data-robux="'+p.id+'" '+(available?'':'disabled aria-disabled="true"')+' aria-label="'+Number(p.amount)+' روبوكس بسعر '+Number(p.price).toFixed(2)+' دينار"><div class="robux-pack-visual"><svg viewBox="0 0 503 503" width="503" height="503" style="display:block;width:100%;height:auto;background:#16112a" aria-hidden="true" focusable="false"><image href="robux-package-cover.svg?v=20261227" width="503" height="503"/><text class="robux-pack-art-amount" x="251.5" y="428" text-anchor="middle" direction="ltr" font-family="Arial,sans-serif" font-size="91" font-weight="900" fill="#fff6e6" stroke="#3b225f" stroke-width="4" paint-order="stroke fill">'+Number(p.amount)+'</text></svg><b class="robux-pack-count">'+Number(p.amount)+'</b></div><span class="robux-plus" aria-hidden="true">＋</span><div class="robux-pack-copy"><strong>'+Number(p.amount)+' روبوكس</strong><small class="robux-pack-price">'+Number(p.price).toFixed(2)+' د.ل'+robuxCardDiscount(p,wallet)+'</small><small class="ll-stock-state" data-available="'+available+'">'+(available?'متوفر':'غير متوفر')+'</small><small class="stock-label">'+(available?'شراء الآن':'غير متوفر')+'</small></div></button>'})()).join('')+'</div><div id="purchaseBox"></div></div>';modal.classList.remove('robux-single-offer');modal.classList.remove('robux-custom-only');modal.classList.add('robux-fixed-packs');modal.classList.remove('hidden');const walletButton=modal.querySelector('[data-open-wallet]');if(walletButton)walletButton.onclick=()=>{closeRobuxPackages();switchView('wallet')};
// Refresh available Robux while customers view the amount picker. The backend
// reserves stock atomically on paid order creation; completed orders never
// deduct a second time. Rejected/refunded orders restore the reservation.
function refreshRobuxStockView(modal){
 if(!modal||!modal.isConnected||modal.classList.contains('hidden'))return;
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),7000);
 function stockFailed(){
  if(!modal.isConnected||modal.classList.contains('hidden'))return;
  robuxStockUnavailable=true;
  syncStoreMaintenance();
 }
 supabaseClient.from('store_inventory').select('robux_available,robux_unlimited').eq('id',true).maybeSingle().abortSignal(controller.signal)
  .then(({data,error})=>{
    if(!modal.isConnected||modal.classList.contains('hidden'))return;
    if(error||!data){stockFailed();return;}
    robuxStockUnavailable=false;
    const available=Math.max(0,Math.trunc(Number(data.robux_available)||0));
    const unlimited=data.robux_unlimited===true;
    const changed=!robuxStockLoaded||available!==robuxAvailable||unlimited!==robuxUnlimited;
    robuxAvailable=available;
    robuxUnlimited=unlimited;
    robuxStockLoaded=true;
    syncStoreMaintenance();
    const packages=robuxPackagesForWallet(modal.dataset.checkoutWallet);
    const count=modal.querySelector('[data-robux-count]');
    if(count)count.textContent=robuxInventoryLabel(packages);
    if(changed){
      modal.dispatchEvent(new Event('robux-inventory-updated'));
      modal.querySelectorAll('.robux-package[data-robux]').forEach(tile=>{
        const product=packages.find(p=>String(p.id)===tile.dataset.robux);if(!product)return;
        const enabled=canBuyRobuxPackage(product);
        tile.disabled=!enabled;tile.setAttribute('aria-disabled',String(!enabled));
        const label=tile.querySelector('.stock-label');if(label)label.textContent=enabled?'شراء الآن':'غير متوفر';
        const stock=tile.querySelector('.ll-stock-state');
        if(stock){stock.dataset.available=String(enabled);stock.textContent=enabled?'متوفر':'غير متوفر';}
      });
      const card=document.querySelector('#productGrid [data-game-open="roblox"] .game-tile-info small');
      if(card)card.textContent=unlimited?'شحن حسب الكمية':available>0?'متوفر '+available.toLocaleString('en-US')+' روبوكس':'غير متوفر';
    }
  }).catch(stockFailed).finally(()=>clearTimeout(timer));
}
syncStoreMaintenance();
requestAnimationFrame(()=>refreshRobuxStockView(modal));
if(robuxStockPoller)clearInterval(robuxStockPoller);
robuxStockPoller=setInterval(()=>refreshRobuxStockView(modal),8000);
}
function closeRobuxPackages(){
 if(robuxStockPoller){clearInterval(robuxStockPoller);robuxStockPoller=null;}
 document.getElementById('robuxPurchaseScreen')?.remove();
 const m=$('#robuxModal');
 if(m){m.classList.add('hidden');m.classList.remove('robux-checkout-mode')}
}
function closeRobuxCheckoutForSignIn(){
 const screen=$('#robuxPurchaseScreen'), box=screen?.querySelector('#purchaseBox');
 const home=$('#robuxModal .robux-store-box');
 if(box&&home){home.appendChild(box);box.style.display='none';}
 closeRobuxPackages();
 $('#robloxGamePage')?.remove();
}
let rememberedRobuxSessionId;
function safeRememberedRobuxAvatar(value){
 try{
  const url=new URL(String(value||''));
  if(url.protocol!=='https:'||url.username||url.password||url.port)return '';
  return /^(?:[a-z0-9-]+\.)*rbxcdn\.com$/i.test(url.hostname)?url.href:'';
 }catch(_){return '';}
}
function mountRememberedRobuxAccount(input,verifySaved){
 const row=input.closest('.roblox-verify-row');
 if(!row)return;
 const affordance=document.createElement('button');
 affordance.type='button';
 affordance.className='robux-last-account';
 affordance.hidden=true;
 const usernameLabel=document.createElement('bdi');
 usernameLabel.className='robux-last-name';
 const portrait=document.createElement('span');
 portrait.className='robux-last-avatar';
 portrait.setAttribute('aria-hidden','true');
 affordance.append(usernameLabel,portrait);
 row.after(affordance);
 let lastName='', savedLookup;
 affordance.addEventListener('click',()=>{
  if(!lastName||input.disabled||input.readOnly)return;
  input.value=lastName;
  input.dispatchEvent(new Event('input',{bubbles:true}));
  void verifySaved(savedLookup);
 });
 // Reuse only this signed-in customer's paid order history; no extra storage or password.
 void (async()=>{
  try{
   const user=await currentUser();
   if(!user||!input.isConnected)return;
   if(rememberedRobuxSessionId!==undefined&&rememberedRobuxSessionId!==user.id)return;
   const {data,error}=await supabaseClient.from('purchase_orders')
    .select('roblox_username')
    .eq('user_id',user.id)
    .eq('supplier_managed',false)
    .in('status',['paid_pending_fulfillment','approved','processing','fulfilling','completed'])
    .or('product_name.ilike.*robux*,product_name.ilike.*روبوكس*')
    .not('roblox_username','is',null)
    .order('created_at',{ascending:false}).order('id',{ascending:false}).limit(8);
   if(error||!input.isConnected||(rememberedRobuxSessionId!==undefined&&rememberedRobuxSessionId!==user.id))return;
   lastName=(data||[]).map(order=>String(order.roblox_username||'').trim())
    .find(name=>/^[A-Za-z0-9_]{3,20}$/.test(name)&&name.toUpperCase()!=='DIGITAL_CODE')||'';
   if(!lastName||!affordance.isConnected)return;
   usernameLabel.textContent=lastName;
   portrait.textContent=lastName[0].toUpperCase();
   affordance.setAttribute('aria-label','استخدم آخر حساب: '+lastName);
   affordance.hidden=false;
   // Show the clickable username immediately; the public thumbnail arrives separately.
   savedLookup=supabaseClient.functions.invoke('roblox-user-lookup',{body:{username:lastName}});
   const {data:account,error:lookupError}=await savedLookup;
   if(lookupError||!account?.found||String(account.name||'').toLowerCase()!==lastName.toLowerCase()||
     !affordance.isConnected||(rememberedRobuxSessionId!==undefined&&rememberedRobuxSessionId!==user.id))return;
   const avatar=safeRememberedRobuxAvatar(account.avatar);
   if(!avatar)return;
   const image=document.createElement('img');
   image.alt='';
   image.width=24;
   image.height=24;
   image.referrerPolicy='no-referrer';
   image.addEventListener('load',()=>{
    if(affordance.isConnected)portrait.replaceChildren(image);
   },{once:true});
   image.src=avatar;
  }catch(_){ /* A saved name is optional; the normal checkout stays available. */ }
 })();
}
async function selectPackage(id){const wallet=document.getElementById('robuxModal')?.dataset.checkoutWallet;const custom=wallet==='almadar'?null:/^custom:([0-9]{1,6})$/.exec(String(id));const customTile=custom&&document.querySelector('#robuxModal .robux-custom-package.selected');const customPrice=Number(customTile?.dataset.customPrice);const p=custom&&customTile?.dataset.robux===String(id)&&Number.isFinite(customPrice)&&customPrice>0?{id:String(id),name:custom[1]+' Robux',amount:Number(custom[1]),price:customPrice,isCustomQuantity:true}:robuxPackagesForWallet(wallet).find(x=>String(x.id)===String(id));if(!p){toast('تعذر تحديد كمية الروبوكس. حدث الصفحة وحاول مرة ثانية.');return false;}/* Show checkout form for selected catalog item; server validates live stock at purchase. */const box=document.querySelector('#robuxModal #purchaseBox');box.innerHTML='<form id="purchaseForm" class="topup-form"><h3>'+escapeHtml(p.name)+' — '+Number(p.price).toFixed(2)+' د.ل</h3>'+'<label for="robloxUsername">اسم المستخدم في Roblox</label><div class="roblox-verify-row"><input id="robloxUsername" type="text" minlength="3" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="مثال: Player123" required><button id="verifyRobloxBtn" class="btn btn-soft" type="button">تحقق</button></div><div id="robloxVerifyResult" class="roblox-verify-result" aria-live="polite"></div><button id="submitRobloxPurchase" class="btn btn-primary full-width" type="submit" disabled>تأكد من الحساب أولاً</button><p class="form-note">تحقق من صورة الحساب واسم المستخدم قبل الشراء. لا نطلب كلمة مرور Roblox أو رمز الدخول.</p><p class="form-note">المبلغ والكمية المطلوبة يُحجزان عند تأكيد الشراء. بعد التسليم يكتمل الطلب، ولو انرفض يرجع الرصيد والروبوكس للمخزون.</p></form>';let verifiedUsername='';let verifiedUserId='';const input=box.querySelector('#robloxUsername'),verifyBtn=box.querySelector('#verifyRobloxBtn'),result=box.querySelector('#robloxVerifyResult'),submit=box.querySelector('#submitRobloxPurchase');let verifyRevision=0;
input.addEventListener('input',()=>{
 verifyRevision++;
 verifiedUsername='';verifiedUserId='';
 verifyBtn.disabled=false;verifyBtn.textContent='تحقق';
 submit.disabled=true;submit.textContent='تأكد من الحساب أولاً';
 result.className='roblox-verify-result';result.replaceChildren();
});
async function verifyRobuxAccount(savedLookup){
 if(input.readOnly||input.disabled)return;
 const username=input.value.trim();
 const revision=++verifyRevision;
 const isCurrent=()=>input.isConnected&&verifyRevision===revision&&input.value.trim()===username;
 verifiedUsername='';verifiedUserId='';
 submit.disabled=true;
 if(!/^[A-Za-z0-9_]{3,20}$/.test(username)){
  result.textContent='اكتب اسم مستخدم Roblox صحيح (3 إلى 20 حرفاً أو رقماً أو _).';
  result.className='roblox-verify-result error';
  return;
 }
 verifyBtn.disabled=true;verifyBtn.textContent='جاري التحقق…';
 result.className='roblox-verify-result';result.textContent='جاري البحث عن الحساب في Roblox…';
 try{
  const {data:lookup,error:lookupError}=await (savedLookup||supabaseClient.functions.invoke('roblox-user-lookup',{body:{username}}));
  if(!isCurrent())return;
  if(lookupError)throw new Error('تعذر الاتصال بخدمة التحقق. حاول مرة ثانية.');
  if(lookup?.error)throw new Error(lookup.error==='roblox_lookup_unavailable'?'خدمة Roblox لا تستجيب حالياً. جرّب بعد شوية.':'تعذر التحقق من الحساب حالياً.');
  if(!lookup?.found||!lookup.id||String(lookup.name||'').toLowerCase()!==username.toLowerCase()){
   result.textContent='ما لقيناش حساب بهذا الاسم. راجع اسم المستخدم وحاول من جديد.';
   result.className='roblox-verify-result error';
   return;
  }
  const account={id:lookup.id,name:lookup.name,displayName:lookup.displayName};
  const avatar=safeRememberedRobuxAvatar(lookup.avatar);
  verifiedUsername=account.name;verifiedUserId=String(account.id);
  result.innerHTML='<div class="roblox-profile-card">'+(avatar?'<img src="'+escapeHtml(avatar)+'" alt="صورة حساب Roblox" class="roblox-avatar">':'<div class="roblox-avatar-placeholder">R</div>')
   +'<div class="roblox-profile-info"><strong>'+escapeHtml(account.displayName||account.name)+'</strong><span>@'+escapeHtml(account.name)+'</span><small>'+uiIcon('check')+' تم العثور على الحساب</small></div></div><p class="form-note">تأكد أن هذه صورة واسم حسابك قبل المتابعة.</p>';
  result.className='roblox-verify-result success';
  submit.disabled=false;submit.textContent='تأكيد الشراء من المحفظة';
 }catch(err){
  if(!isCurrent())return;
  result.textContent=savedLookup?'ما قدرناش نأكد الحساب المحفوظ توا. اضغط «تحقق» وحاول من جديد.':err.message||'تعذر التحقق حالياً. حاول مرة ثانية.';
  result.className='roblox-verify-result error';
 }finally{
  if(isCurrent()){
   verifyBtn.disabled=Boolean(input.readOnly);
   verifyBtn.textContent=verifiedUsername&&savedLookup?'تم التحقق':'تحقق';
  }
 }
}
verifyBtn.addEventListener('click',()=>void verifyRobuxAccount());
mountRememberedRobuxAccount(input,verifyRobuxAccount);
let resumedRobuxCheckout=false;
async function checkResumedRobuxQuote(){
 if(p.isCustomQuantity)return true; // The existing custom RPC already compares the confirmed total.
 const {data,error}=await supabaseClient.from('products').select('id,active,game,price,product_key,amount,created_at').eq('id',p.id).maybeSingle();
 if(error)throw new Error('تعذّر التحقق من سعر الطلب توا. حاول مرة ثانية.');
 if(data?.active!==true||data.game!=='roblox'||Number(data.amount)!==Number(p.amount)||
    (String(data.product_key||'').startsWith('robux-promo-')&&!isLiveRobuxDayOffer(data)))return false;
 await refreshSocialRobuxPrices();
 return Number(socialRobuxQuotedPack(data,p.isMadar?'almadar':'libyana').price)===Number(p.price);
}
async function getRobuxFundingStatus(ownerId){
 const user=await currentUser();
 if(user?.id!==ownerId)return null;
 const column=p.isMadar?'madar_balance':'balance';
 const {data,error}=await supabaseClient.from('wallet_accounts').select(column).eq('user_id',ownerId).maybeSingle();
 if(error)throw new Error('wallet_balance_unavailable');
 const available=data?Number(data[column]):0;
 if(!Number.isFinite(available)||available<0)throw new Error('wallet_balance_unavailable');
 return Math.max(0,Math.ceil((Number(p.price)-available)*1000-1e-7)/1000);
}
box.querySelector('#purchaseForm').addEventListener('submit',async e=>{e.preventDefault();if(!verifiedUsername||!verifiedUserId||input.value.trim().toLowerCase()!==verifiedUsername.toLowerCase()){toast('تحقق من حساب Roblox أولاً');result.textContent='تحقق من حساب Roblox أولاً.';result.className='roblox-verify-result error';return}let handledBySheet=false,checkoutOwnerId=null;submit.disabled=true;submit.textContent='جاري إنشاء الطلب…';result.textContent='تم الضغط على تأكيد الشراء. جاري فحص تسجيل الدخول…';result.className='roblox-verify-result';try{const user=await currentUser();if(!user){window.redirectPurchaseSignIn(closeRobuxCheckoutForSignIn);return}if(typeof window.ensurePurchasePhone!=='function'){result.textContent='تعذر تحميل التحقق من رقم الهاتف. حدّث الصفحة وحاول مرة ثانية.';result.className='roblox-verify-result error';return}if(!await window.ensurePurchasePhone(document.body,closeRobuxCheckoutForSignIn)){result.textContent='أضف رقم هاتفك في حسابك قبل تأكيد الشراء.';result.className='roblox-verify-result error';return}checkoutOwnerId=user.id;
if(resumedRobuxCheckout&&!(await checkResumedRobuxQuote())){
 result.textContent='السعر أو توفر الباقة تغيّر. اقفل الطلب وافتح الباقة من جديد لمراجعة السعر الحالي.';
 result.className='roblox-verify-result error';return;
}
result.textContent='تم التأكد من رقم الهاتف. جاري إرسال طلب الشراء…';let request;
if(p.isMadar){
 const key=user.id+':'+p.id+':'+p.price+':'+verifiedUsername;
 if(madarRobuxRetry?.key!==key)madarRobuxRetry={key,id:crypto.randomUUID()};
 request=supabaseClient.rpc('purchase_madar_robux',{p_request_id:madarRobuxRetry.id,p_roblox_username:verifiedUsername,p_product_id:p.id,p_expected_price:p.price});
}else{
 request=p.isCustomQuantity?supabaseClient.rpc('create_custom_robux_order',{p_amount:p.amount,p_roblox_username:verifiedUsername,p_expected_total:p.price}):supabaseClient.rpc('create_priced_robux_order',{p_product_id:p.id,p_roblox_username:verifiedUsername,p_expected_price:p.price});
}
const timeout=new Promise((_,reject)=>setTimeout(()=>reject(new Error('انتهت مهلة الاتصال بقاعدة البيانات. حدّث الصفحة وحاول مرة ثانية.')),15000));const {data:purchaseOrder,error}=await Promise.race([request,timeout]);if(error)throw error;const orderId=p.isMadar?purchaseOrder:purchaseOrder?.id;if(p.isMadar&&orderId)madarRobuxRetry=null;if(orderId)void supabaseClient.functions.invoke('l1017n-purchase-notify',{body:{order_id:orderId}}).then(({error:notifyError})=>{if(notifyError)console.warn('[purchase] Telegram notification pending')}).catch(()=>console.warn('[purchase] Telegram notification unavailable'));result.textContent='تم إنشاء الطلب بنجاح.';
const checkout=box.closest('#robuxPurchaseScreen');
handledBySheet=checkout?.dispatchEvent(new CustomEvent('l1017n:robux-order-created',{cancelable:true,detail:{orderId}}))===false;
if(!handledBySheet)closeRobuxPackages();
await loadProducts();await renderWallet();
if(handledBySheet)return;
if(orderId)window.L1017nJustPlacedOrderId=String(orderId);switchView('orders');toast('تم إنشاء طلب '+p.name+' وخصم المبلغ من المحفظة.')}catch(err){console.error('create_purchase_order failed:',err);if(handledBySheet)return;const message=String(err?.message||err?.details||err?.hint||'خطأ غير معروف');
function checkoutErrorMessage(message){
  if(/day_robux_offer_used/.test(message))return 'استخدمت العرض قبل. تقدر تختار الباقة العادية بـ15 د.ل.';
  if(/day_robux_offer_ended/.test(message))return 'انتهى العرض. ارجع للباقات وشوف السعر الحالي.';
  if(!box.closest('.l1017-robux-sheet'))return 'فشل إنشاء الطلب: '+message;
  if(/انتهت مهلة الاتصال|fetch|network/i.test(message))return 'ما قدرناش نتأكد من نتيجة الطلب. راجع «طلباتي» قبل المحاولة من جديد.';
  return 'تعذّر إنشاء الطلب. حاول مرة ثانية.';
}if(/insufficient_(madar_)?balance/i.test(message)){
 const sheet=box.closest('#robuxPurchaseScreen.l1017-robux-sheet');
 if(typeof window.showInsufficientBalance==='function'){
  window.showInsufficientBalance(undefined,p.isMadar?'almadar':'libyana',sheet&&checkoutOwnerId?{
   sheet,
   readRemaining:()=>getRobuxFundingStatus(checkoutOwnerId),
   onReturning:()=>{resumedRobuxCheckout=true;},
   onResume:remaining=>{
    if(['submitting','success'].includes(sheet.dataset.state))return;
    result.className='roblox-verify-result error';
    result.textContent=remaining===0?'الرصيد يكفي الآن. راجع طلبك واضغط «اشترِ الآن» لو تبي تكمل.':
     remaining>0?'باقي '+remaining.toFixed(3)+' د.ل في محفظة '+(p.isMadar?'المدار':'ليبيانا')+'؛ تقدر ترجع للشحن.':
     'ما قدرناش نتأكد من الرصيد الآن. تأكد من إضافة الشحنة قبل ما تكمل.';
    const note=sheet.querySelector('.robux-sheet-status');
    if(note)note.textContent=result.textContent;
   }
  }:null);
 }
}result.textContent=/checkout_wallet_mismatch/i.test(message)?'تغيّرت المحفظة الأساسية. ارجع للباقات واختر من جديد.':/insufficient_madar_balance/i.test(message)?'رصيد المدار ما يكفيش. اشحن محفظة المدار وحاول من جديد.':/robux_price_changed/i.test(message)?'سعر الروبوكس تغيّر. حدّث الباقات وراجع السعر قبل ما تشتري.':/invalid_robux_quantity/i.test(message)?'الكمية غير صحيحة. ارجع وحدد عدد روبوكس صحيح.':/insufficient_balance/i.test(message)?'رصيدك ما يكفيش للكمية المختارة، يرجى تعبئة المحفظة.':/robux_out_of_stock/i.test(message)?'غير متوفر: نفدت كمية الروبوكس لهذه الباقة.':/phone_verification_required_before_purchase/i.test(message)?'لازم تضيف رقم هاتفك من «حسابي» أولًا.':/phone_required_before_purchase/i.test(message)?'لازم تضيف رقم هاتفك لحسابك قبل الشراء.':/not_authenticated|JWT/i.test(message)?'انتهت جلسة الدخول. سجّل دخولك من جديد.':(checkoutErrorMessage(message));result.className='roblox-verify-result error';toast(result.textContent)}finally{submit.disabled=false;submit.textContent='تأكيد الشراء من المحفظة'}})}

function openPasswordRecovery(){
  let modal=$('#passwordRecoveryModal');
  if(!modal){
    modal=document.createElement('div');
    modal.id='passwordRecoveryModal';
    modal.className='package-modal';
    modal.innerHTML='<div class="package-box"><span class="eyebrow">ACCOUNT SECURITY</span><h2>تغيير كلمة المرور</h2><p class="package-subtitle">اكتب كلمة المرور الجديدة لحسابك.</p><form id="passwordRecoveryForm" class="topup-form"><label for="recoveryPassword">كلمة المرور الجديدة</label><input id="recoveryPassword" type="password" minlength="6" autocomplete="new-password" required placeholder="6 أحرف على الأقل"><label for="recoveryPasswordConfirm">تأكيد كلمة المرور</label><input id="recoveryPasswordConfirm" type="password" minlength="6" autocomplete="new-password" required placeholder="أعد كتابة كلمة المرور"><p id="passwordRecoveryStatus" class="form-note" role="status" aria-live="polite"></p><button id="saveRecoveryPassword" class="btn btn-primary full-width" type="submit">حفظ كلمة المرور</button></form></div>';
    document.body.appendChild(modal);
    $('#passwordRecoveryForm').addEventListener('submit',async e=>{
      e.preventDefault();
      if($('#saveRecoveryPassword').disabled)return;
      const password=$('#recoveryPassword').value;
      const confirm=$('#recoveryPasswordConfirm').value;
      const status=$('#passwordRecoveryStatus');
      const submit=$('#saveRecoveryPassword');
      if(password.length<6){status.textContent='كلمة المرور لازم تكون 6 أحرف على الأقل.';return}
      if(password!==confirm){status.textContent='كلمتا المرور مش متطابقتين.';return}
      submit.disabled=true;submit.textContent='جاري الحفظ…';status.textContent='جاري تحديث كلمة المرور…';
      try{
        const {error}=await supabaseClient.auth.updateUser({password});
        if(error)throw error;
        status.textContent='تم تغيير كلمة المرور بنجاح. تقدر تسجّل الدخول الآن.';
        $('#authPassword').value='';
        setTimeout(()=>{modal.classList.add('hidden');switchView('account');toast('تم تغيير كلمة المرور بنجاح')},1200);
      }catch(err){status.textContent='تعذر تغيير كلمة المرور: '+(err.message||'حاول مرة ثانية.')}
      finally{submit.disabled=false;submit.textContent='حفظ كلمة المرور'}
    });
  }
  modal.classList.remove('hidden');
}
supabaseClient.auth.onAuthStateChange((event)=>{
  if(event==='PASSWORD_RECOVERY') openPasswordRecovery();
});
if(RECOVERY_LINK){
  supabaseClient.auth.getSession().then(({data,error})=>{
    if(error){toast('تعذر فتح رابط الاستعادة. اطلب رابطاً جديداً.');return}
    if(data?.session)openPasswordRecovery();
    else toast('رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً من «نسيت كلمة المرور».');
  });
}


let customerHeaderWalletSeq=0;
let customerHeaderWalletQuery=null;
let headerBalanceFitBound=false;
let headerBalanceFitQueued=false;
let headerBalanceFitObserver=null;
// Resize only the displayed text; never change the balance from Supabase.
function fitCustomerHeaderBalance(){
 const amount=document.getElementById('customerHeaderBalance');
 const content=amount?.parentElement;
 if(!amount||!content||!content.clientWidth)return;
 const compact=window.matchMedia?.('(max-width:430px)').matches===true;
 const narrow=window.matchMedia?.('(max-width:350px)').matches===true;
 let size=narrow?18:compact?21:23;
 const available=Math.max(20,content.clientWidth-4);
 // scrollWidth is at least the full element width, even for a short balance.
 // Measure the rendered TEXT itself so "5.000" stays large instead of
 // shrinking to the minimum on every visit.
 const range=document.createRange();
 range.selectNodeContents(amount);
 const textWidth=()=>range.getBoundingClientRect().width;
 amount.style.setProperty('--l1017-header-balance-scale','1');
 amount.style.setProperty('--l1017-header-balance-font-size',size+'px');
 while(size>16&&textWidth()>available){
  size-=.5;
  amount.style.setProperty('--l1017-header-balance-font-size',size+'px');
 }
 const width=textWidth();
 if(width>available){
  // Exceptionally large balances remain legible without ellipsis.
  amount.style.setProperty('--l1017-header-balance-scale',String(Math.min(1,available/width)));
 }
 range.detach?.();
}
function queueCustomerHeaderBalanceFit(){
 if(headerBalanceFitQueued)return;
 headerBalanceFitQueued=true;
 requestAnimationFrame(()=>{
  headerBalanceFitQueued=false;
  fitCustomerHeaderBalance();
 });
}
function bindCustomerHeaderBalanceFit(){
 if(headerBalanceFitBound)return;
 headerBalanceFitBound=true;
 window.addEventListener('resize',queueCustomerHeaderBalanceFit,{passive:true});
 const content=document.querySelector('#customerWalletChip .gb-wallet-balance-content');
 if(content&&typeof ResizeObserver==='function'){
  headerBalanceFitObserver=new ResizeObserver(queueCustomerHeaderBalanceFit);
  headerBalanceFitObserver.observe(content);
 }
 if(document.fonts?.ready)document.fonts.ready.then(queueCustomerHeaderBalanceFit).catch(()=>{});
}
async function renderCustomerHeaderWallet(user){
 const chip=$('#customerWalletChip'),amount=$('#customerHeaderBalance');
 if(!chip||!amount)return;
 const sequence=++customerHeaderWalletSeq;
 const carrier=user&&window.L1017nPrimaryWallets?.getSelectedFor?.(user.id)==='madar'?'madar':'libyana';
 const isMadar=carrier==='madar';
 // Display only the selected carrier's logo and its own authenticated balance.
 // This is a presentation preference; changing it never moves money.
 const logo=chip.querySelector('#gbLibyanaHeaderLogo');
 const fallback=chip.querySelector('.gb-libyana-fallback');
 const label=chip.querySelector('.customer-wallet-label');
 const topup=chip.querySelector('#customerTopupShortcut');
 const walletLogo=document.querySelector(isMadar?'#walletView .madar-brand-mark img':'#walletView .libyana-brand-mark img');
 const source=walletLogo?.getAttribute('src')||'';
 chip.dataset.walletCarrier=carrier;
 chip.setAttribute('aria-label','محفظة '+(isMadar?'المدار':'ليبيانا')+' ورصيدها');
 if(label)label.textContent=isMadar?'رصيد المدار':'رصيد ليبيانا';
 if(fallback)fallback.textContent=isMadar?'مد':'Li';
 if(logo){
   if(!logo.dataset.brandFallbackBound){
     logo.dataset.brandFallbackBound='1';
     logo.addEventListener('error',()=>{logo.removeAttribute('src')});
   }
   if(source && logo.getAttribute('src')!==source)logo.setAttribute('src',source);
   if(!source)logo.removeAttribute('src');
   logo.alt='شعار '+(isMadar?'المدار':'ليبيانا');
 }
 if(topup){
   const actionLabel=!user?'تسجيل الدخول لشحن المحفظة':isMadar?'شحن محفظة المدار':'شحن محفظة ليبيانا';
   topup.setAttribute('aria-label',actionLabel);
   topup.title=actionLabel;
 }
 if(!user){
   // Show a zero Libyana wallet to visitors; the plus shortcut routes them to sign in.
   chip.classList.remove('hidden');
   customerHeaderWalletQuery=null;
   amount.dataset.balanceIdentity='guest:libyana';
   amount.textContent='0';
   amount.style.removeProperty('--l1017-header-balance-scale');
   amount.style.removeProperty('--l1017-header-balance-font-size');
   amount.setAttribute('aria-label','رصيد ليبيانا صفر دينار ليبي');
   bindCustomerHeaderBalanceFit();
   return;
 }
 chip.classList.remove('hidden');
 bindCustomerHeaderBalanceFit();
 if(amount.dataset.balanceIdentity!==user.id+':'+carrier)amount.textContent='…';
 // The auth event and the detailed account renderer can request this balance
 // together; share their in-flight query instead of fetching it twice.
 const queryKey=user.id+':'+carrier;
 let pending=customerHeaderWalletQuery?.key===queryKey?customerHeaderWalletQuery.promise:null;
 if(!pending){
   pending=Promise.resolve(supabaseClient.from('wallet_accounts')
     .select('balance,madar_balance').eq('user_id',user.id).maybeSingle());
   customerHeaderWalletQuery={key:queryKey,promise:pending};
 }
 let result;
 try{result=await pending}
 finally{
   if(customerHeaderWalletQuery?.promise===pending)customerHeaderWalletQuery=null;
 }
 if(sequence!==customerHeaderWalletSeq)return;
 const {data,error}=result;
 const shownBalance=Number(isMadar?data?.madar_balance||0:data?.balance||0).toFixed(3);
  const balanceIdentity=user.id+':'+carrier;
  if(!error&&!isMadar&&window.L1017nCreditDrop?.deferBalance(amount,Number(shownBalance),balanceIdentity))return;
  amount.dataset.balanceIdentity=balanceIdentity;
  amount.textContent=error?'—':shownBalance;
  amount.setAttribute('aria-label',error?'تعذر عرض رصيد المحفظة':shownBalance+' دينار ليبي');
  queueCustomerHeaderBalanceFit();
}
let storeLegacyProfileName=null,storeLegacyNameRequest=null,requiredAccountNameCheck=0;
function normalizeStoreAccountName(value){
 const name=typeof value==='string'?value.trim().replace(/\s+/g,' '):'';
 return /\p{L}/u.test(name)&&!name.includes('@')&&!/^(?:مستخدم|متسوق(?:\s+المركز\s+\d+|[0-9a-f]{12,14})?)$/iu.test(name)?name:'';
}
function storeSavedAccountName(user,{allowHandle=true}={}){
 const meta=user.user_metadata||{};
 const google=user.identities?.find(identity=>identity.provider==='google')?.identity_data||{};
 const savedNickname=storeLegacyProfileName?.userId===user.id?storeLegacyProfileName.nickname:'';
 return [meta.full_name,meta.name,google.full_name,google.name,meta.display_name,meta.nickname,allowHandle?meta.username:null,meta.given_name,google.given_name,savedNickname]
  .map(normalizeStoreAccountName).find(Boolean)||'';
}
function storeAccountDisplayName(user,fallback='مستخدم'){
 return storeSavedAccountName(user)||fallback;
}
async function loadStoreLegacyProfileName(user){
 if(storeLegacyProfileName?.userId===user.id)return storeLegacyProfileName.nickname;
 if(storeLegacyNameRequest?.userId===user.id)return storeLegacyNameRequest.promise;
 const pending={userId:user.id};
 pending.promise=(async()=>{
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),5000);
  try{
   const {data,error}=await supabaseClient.from('leaderboard_profiles').select('nickname').eq('user_id',user.id).abortSignal(controller.signal).maybeSingle();
   const nickname=normalizeStoreAccountName(data?.nickname);
   if(!error&&storeLegacyNameRequest===pending)storeLegacyProfileName={userId:user.id,nickname};
   return nickname;
  }catch(_){return '';}
  finally{
   clearTimeout(timeout);
   if(storeLegacyNameRequest===pending)storeLegacyNameRequest=null;
  }
 })();
 storeLegacyNameRequest=pending;
 return pending.promise;
}
function checkRequiredAccountName(user){
 const check=++requiredAccountNameCheck;
 if(!user||storeSavedAccountName(user,{allowHandle:false})||$('#requiredAccountName')?.dataset.userId===user.id){
  syncRequiredAccountName(user);
  return;
 }
 setTimeout(async()=>{
  if(check!==requiredAccountNameCheck)return;
  await loadStoreLegacyProfileName(user);
  if(check===requiredAccountNameCheck)showAccountIdentityAfterNameLookup(user);
 },0);
}
function showAccountIdentityAfterNameLookup(user){
 syncRequiredAccountName(user);
 if(!storeSavedAccountName(user))return;
 renderGoogleHeaderAvatar(user);
 const name=$('#accountModernName'),greeting=$('#homeGreetingName');
 if(name)name.textContent=storeSavedAccountName(user);
 if(greeting)greeting.textContent=storeSavedAccountName(user);
}
function storeAccountInitial(name){
 return (name.match(/\p{L}/u)?.[0]||'م').toUpperCase();
}
// Trust only Google avatar hosts or the signed-in user's own uploaded Supabase image.
function approvedProfilePhoto(user){
 if(!user)return '';
 const meta=user.user_metadata||{},raw=String(meta.avatar_url||meta.picture||'');
 try{
  const url=new URL(raw),host=url.hostname.toLowerCase();
  if(url.protocol!=='https:')return '';
  if(host==='googleusercontent.com'||host.endsWith('.googleusercontent.com')||
     host==='ggpht.com'||host.endsWith('.ggpht.com'))return url.href;
  const base=SUPABASE_URL+'/storage/v1/object/public/gamebox-avatars/'+encodeURIComponent(user.id)+'/';
  if(url.href.startsWith(base)&&url.pathname.startsWith(new URL(base).pathname))return url.href;
 }catch(e){}
 return '';
}
function renderGoogleHeaderAvatar(user){
 const btn=$('#googleProfileButton'),img=$('#googleProfileImage'),fallback=$('#googleProfileFallback');
 const bell=$('#headerNotificationBell');
 const welcome=$('#googleWelcome'),welcomeName=$('#googleWelcomeName');
 if(bell)bell.classList.toggle('hidden',!user);
 if(!btn||!img||!fallback)return;
 if(!user){
   if(welcome)welcome.classList.add('hidden');
   if(welcomeName)welcomeName.textContent='';
   btn.classList.add('hidden','no-image');img.removeAttribute('src');return;
 }
 const name=storeAccountDisplayName(user);
 fallback.textContent=storeAccountInitial(name);
 if(welcomeName)welcomeName.textContent=name;
 if(welcome)welcome.classList.remove('hidden');
 const photo=approvedProfilePhoto(user);
 img.onload=()=>btn.classList.remove('no-image');
 img.onerror=()=>btn.classList.add('no-image');
 if(photo){
  if(img.getAttribute('src')!==photo){btn.classList.add('no-image');img.src=photo}
  if(img.complete&&img.naturalWidth>0)btn.classList.remove('no-image');
 }else{img.removeAttribute('src');btn.classList.add('no-image')}
 btn.setAttribute('aria-label','فتح حساب '+name);btn.title='حساب '+name;
 btn.classList.remove('hidden');
}
// Display the registered phone as the account identifier; keep internal UUIDs.
let accountDisplayPhoneUserId='';
let accountDisplayPhone='';
function showRegisteredAccountNumber(userId,rawPhone){
 const owner=String(userId||'');
 if(!owner||document.getElementById('accountModern')?.dataset.userId!==owner)return;
 const phone=normalizeStorePhoneInput(rawPhone);
 accountDisplayPhoneUserId=owner;
 accountDisplayPhone=phone?'0'+phone:'';
 const label=document.getElementById('accountModernId');
 if(label)label.textContent=accountDisplayPhone||'—';
}
function paintGoldAccountIdentity(user,name){
 const avatar=document.getElementById('accountModernAvatar');
 if(!avatar||!user)return;
 const googleBadge=document.getElementById('accountGoogleBadge');
 const isGoogle=user.app_metadata?.provider==='google'||user.identities?.some(i=>i.provider==='google');
 if(googleBadge)googleBadge.hidden=!isGoogle;
 const owner=String(user.id||'');
 const modernCard=document.getElementById('accountModern');
 if(modernCard)modernCard.dataset.userId=owner;
 if(accountDisplayPhoneUserId!==owner){
   accountDisplayPhoneUserId=owner;
   accountDisplayPhone='';
 }
 const shortId=document.getElementById('accountModernId');
 if(shortId)shortId.textContent=accountDisplayPhone||'—';
 const initial=storeAccountInitial(name);
 const photo=approvedProfilePhoto(user);
 avatar.textContent=initial;
 if(photo){
  const img=document.createElement('img');img.alt='صورة الحساب الشخصية';
  img.referrerPolicy='no-referrer';img.loading='lazy';
  img.onerror=()=>{if(avatar.contains(img))avatar.textContent=initial};
  avatar.replaceChildren(img);img.src=photo;
 }
}
// Signed-in account balance + non-refunded purchase spending; never expose other users' data.
let accountBalanceSummarySeq=0;
async function refreshAccountBalanceSummary(user){
 const id=++accountBalanceSummarySeq;
 const balanceEl=document.getElementById('accountCurrentBalance');
 const spentEl=document.getElementById('accountSpentBalance');
 if(!balanceEl||!spentEl)return;
 balanceEl.textContent='—';spentEl.textContent='—';
 if(!user)return;
 const isFresh=()=>id===accountBalanceSummarySeq;
 const displayAmount=(element,value)=>{
   if(!isFresh())return;
   const amount=Number(value);
   element.textContent=Number.isFinite(amount)?Math.max(0,amount).toFixed(3):'—';
 };
 const walletTask=(async()=>{
   try{
     const {data,error}=await supabaseClient.from('wallet_accounts')
       .select('balance').eq('user_id',user.id).maybeSingle();
     if(error)throw error;
     displayAmount(balanceEl,data?.balance??0);
   }catch(error){
     if(isFresh())balanceEl.textContent='—';
     console.warn('[account/summary] Unable to load wallet balance',error);
   }
 })();
 const spendTask=(async()=>{
   try{
     const perPage=500;
     let total=0;
     for(let start=0;start<100000;start+=perPage){
       if(!isFresh())return;
       // Chargeable purchases only, excluding refunded/rejected orders and top-ups.
       const {data,error}=await supabaseClient.from('purchase_orders')
         .select('total_amount')
         .eq('user_id',user.id)
         .in('status',['paid_pending_fulfillment','completed'])
         .order('created_at',{ascending:true})
         .range(start,start+perPage-1);
       if(error)throw error;
       const rows=data||[];
       rows.forEach(row=>{total+=Math.max(0,Number(row.total_amount)||0)});
       if(rows.length<perPage){displayAmount(spentEl,total);return}
     }
     // Do not show an incomplete lifetime total if an unusually large account exceeds the read limit.
     if(isFresh())spentEl.textContent='—';
   }catch(error){
     if(isFresh())spentEl.textContent='—';
     console.warn('[account/summary] Unable to load paid purchases',error);
   }
 })();
 await Promise.all([walletTask,spendTask]);
}
async function renderAccountCore(){const user=await currentUser();void refreshAccountBalanceSummary(user);renderGoogleHeaderAvatar(user);const modernCard=document.getElementById('accountModern');if(modernCard){modernCard.classList.toggle('hidden',!user);if(user){const name=storeAccountDisplayName(user);document.getElementById('accountModernName').textContent=name;document.getElementById('accountModernEmail').textContent=user.email||'';paintGoldAccountIdentity(user,name);document.getElementById('accountMemberSince').textContent=user.created_at?new Date(user.created_at).toLocaleDateString('ar-LY',{month:'2-digit',year:'numeric'}):'—';}}document.body.classList.toggle('auth-screen',!user&&!$('#accountView')?.classList.contains('hidden'));renderCustomerHeaderWallet(user);let profile=$('#signedInProfile');if(!profile){profile=document.createElement('div');profile.id='signedInProfile';profile.style.cssText='display:flex;align-items:center;gap:14px;text-align:right;padding:14px;margin:12px 0;border:1px solid var(--border-color,#ddd);border-radius:16px';const title=$('#accountTitle');title.parentNode.insertBefore(profile,title.nextSibling)}const accountBtn=$('#accountBtn');if(user){const meta=user.user_metadata||{};const previousDisplayName=storeAccountDisplayName(user);
if(!storeSavedAccountName(user))await loadStoreLegacyProfileName(user);
if(modernCard&&(modernCard.classList.contains('hidden')||modernCard.dataset.userId!==user.id))return;
const displayName=storeAccountDisplayName(user);
if(displayName!==previousDisplayName){
 renderGoogleHeaderAvatar(user);
 const greeting=$('#homeGreetingName');
 if(greeting)greeting.textContent=displayName;
}
if(accountBtn)accountBtn.textContent=displayName;const avatar=meta.avatar_url||meta.picture||'';profile.classList.remove('hidden');profile.innerHTML=(avatar?'<img src="'+escapeHtml(avatar)+'" alt="الصورة الشخصية" referrerpolicy="no-referrer" style="width:64px;height:64px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.style.display=&quot;none&quot;">':'<div style="width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:var(--surface-2,#eee);font-size:24px;flex-shrink:0">'+escapeHtml(storeAccountInitial(displayName))+'</div>')+'<div style="min-width:0"><strong style="display:block;font-size:1.05rem">'+escapeHtml(displayName)+'</strong><span style="display:block;overflow-wrap:anywhere;opacity:.8">'+escapeHtml(user.email||'')+'</span><small style="opacity:.7">تم تسجيل الدخول بنجاح</small></div>';$('#accountTitle').textContent='أهلاً بيك في L1017n';$('#accountText').textContent='حسابك وطلباتك محفوظة مع تسجيل دخولك. أهلاً بعودتك.';$('#authForm').classList.add('hidden');$('#googleSignInBtn')?.classList.add('hidden');$('#logoutBtn').classList.remove('hidden')}else{if(accountBtn)accountBtn.textContent='حسابي ↗';profile.classList.add('hidden');profile.innerHTML='';$('#accountTitle').textContent='أهلاً بيك في L1017n';$('#accountText').textContent='إذا دخلت قبل، اختار نفس حساب Google أو بريدك السابق، وبترجع إلى حسابك وطلباتك.';$('#authForm').classList.remove('hidden');$('#googleSignInBtn')?.classList.remove('hidden');$('#logoutBtn').classList.add('hidden')}// Phone is a unique account identifier, not proof of SIM ownership.
let phoneGate=$('#accountPhoneGate');
if(!phoneGate){phoneGate=document.createElement('div');phoneGate.id='accountPhoneGate';phoneGate.className='panel';phoneGate.style.cssText='padding:16px;margin:14px 0';profile.parentNode.insertBefore(phoneGate,profile.nextSibling)}
if(user){
 let {data:phoneRow,error:phoneError}=await supabaseClient.from('wallet_accounts').select('libyana_phone').eq('user_id',user.id).maybeSingle();
 let registered=phoneRow?.libyana_phone||'';
 // Display only this signed-in user's RLS-protected registered phone.
 showRegisteredAccountNumber(user.id,phoneError?'':registered);
 if(registered){
   phoneGate.innerHTML='<strong class="profile-phone-label">رقم الهاتف المسجّل</strong><div class="profile-phone-inline"><span dir="ltr" class="profile-phone-number">0'+escapeHtml(registered)+'</span><button type="button" class="profile-phone-change" data-change-account-phone aria-label="إدارة أرقام التحويل الموثّقة"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4z"/></svg><span>أرقامي</span></button></div><p class="form-note">اربط حتى 3 أرقام موثّقة بنفس المحفظة.</p>';
   phoneGate.querySelector('[data-change-account-phone]')?.addEventListener('click',()=>{
     if(typeof window.openPhoneChangePage==='function')window.openPhoneChangePage();
     else toast('خدمة تغيير رقم الهاتف غير متاحة. حدّث الصفحة.');
   });
 }else{
   phoneGate.innerHTML='<h3>إضافة رقم الهاتف</h3><p>اكتب رقم ليبيانا أو المدار الخاص بك، بعدها بنرسل لك رمز SMS للتوثيق.</p><form id="accountPhoneForm"><label for="accountPhoneInput">رقم الهاتف</label><input id="accountPhoneInput" type="tel" dir="ltr" inputmode="tel" placeholder="09xxxxxxxx" autocomplete="tel-national" required><button class="btn btn-primary" type="submit">حفظ الرقم</button></form><p id="accountPhoneError" role="status"></p>';
   const form=phoneGate.querySelector('#accountPhoneForm');
   form.onsubmit=async ev=>{ev.preventDefault();const value=normalizeStorePhoneInput(phoneGate.querySelector('#accountPhoneInput').value);const errorBox=phoneGate.querySelector('#accountPhoneError');if(!value){errorBox.textContent='اكتب رقمًا ليبيًا صحيحًا: 09xxxxxxxx';return}const {error}=await supabaseClient.rpc('save_my_libyana_phone',{p_phone:value});if(error){errorBox.textContent='تعذر الحفظ. قد يكون الرقم مربوطًا بحساب آخر.';return}toast('تم حفظ رقم الهاتف لحسابك فقط');await renderAccount();await renderWallet()};
 }
 if(phoneError)phoneGate.innerHTML='<p>تعذر التحقق من رقم الهاتف. حاول تحديث الصفحة.</p>';
}else{phoneGate.innerHTML='';phoneGate.classList.add('hidden')}
if(user)phoneGate.classList.remove('hidden');
const modern=$('#accountModern');if(modern){modern.classList.toggle('hidden',!user);if(user){const display=storeAccountDisplayName(user);$('#accountModernName').textContent=display;$('#accountModernEmail').textContent=user.email||'';paintGoldAccountIdentity(user,display);$('#accountMemberSince').textContent=user.created_at?new Date(user.created_at).toLocaleDateString('ar-LY',{month:'2-digit',year:'numeric'}):'—';}}if(typeof window.renderLeaderboardProfile==='function'){
  try{await window.renderLeaderboardProfile()}catch(err){console.warn('[account/leaderboard] Optional rank widget failed:',err)}
 }
 if(typeof window.renderResalaOtp==='function'){
  try{await window.renderResalaOtp(user)}catch(err){console.warn('[account/phone] Optional SMS widget failed:',err)}
 }
 if(typeof window.L1017nCardTopupAdmin?.sync==='function'){
   void Promise.resolve(window.L1017nCardTopupAdmin.sync(user)).catch(()=>{});
 }
}
let accountRenderInProgress=null;
async function renderAccount(){
 if(accountRenderInProgress)return accountRenderInProgress;
 const task=Promise.resolve().then(renderAccountCore).catch(function(error){
   // A broken optional component must never leave Account unusable.
   console.error('[account/render] Failed to render account:',error?.stack||error);
   const title=document.getElementById('accountTitle');
   if(title)title.textContent='حسابي';
   const status=document.getElementById('authStatus');
   if(status)status.textContent='تعذر تحميل بعض معلومات الحساب. جرّب تحديث الصفحة.';
 });
 accountRenderInProgress=task;
 try{return await task}finally{if(accountRenderInProgress===task)accountRenderInProgress=null}
}

$$('[name="provider"]').forEach(n=>n.addEventListener('change',()=>{showTopupCode=false;instructions()}));$('#topupAmount').addEventListener('input',()=>{showTopupCode=false;instructions()});
// Automatic Libyana credits come from verified SMS receipts; no manual top-up submission.
$('#googleSignInBtn')?.addEventListener('click',async()=>{
 const btn=$('#googleSignInBtn'),label=btn.querySelector('.auth-google-label');
 btn.disabled=true;
 if(label)label.textContent='جاري فتح Google…';
 try{
   const {error}=await supabaseClient.auth.signInWithOAuth({
     provider:'google',
     options:{
       redirectTo:(()=>{
         const url=new URL('./',window.location.href);
         let referral=new URL(window.location.href).searchParams.get('ref');
         if(!referral)try{referral=sessionStorage.getItem('l1017n-invited-by-code-v1')}catch(_){}
        if(!referral)try{
          const saved=JSON.parse(localStorage.getItem('l1017n-invite-link-with-expiry-v2')||'null');
          if(saved&&Date.now()-Number(saved.time)<604800000&&Date.now()>=Number(saved.time))referral=saved.code;
        }catch(_){}
         referral=String(referral||'').toUpperCase();
         if(/^L1[0-9A-F]{12}$/.test(referral))url.searchParams.set('ref',referral);
         return url.href;
       })(),
       queryParams:{prompt:'select_account'}
     }
   });
   if(error)throw error;
 }catch(error){
   toast('تعذر فتح تسجيل Google. تأكد من تفعيل Google في Supabase أو افتح الموقع من Chrome: '+(error.message||''));
   btn.disabled=false;
   if(label)label.textContent='المتابعة باستخدام Google';
 }
});
function normalizeStorePhoneInput(value){let digits=String(value||'').replace(/[^0-9]/g,'');if(/^002189[0-9]{8}$/.test(digits))digits=digits.slice(5);else if(/^2189[0-9]{8}$/.test(digits))digits=digits.slice(3);else if(/^09[0-9]{8}$/.test(digits))digits=digits.slice(1);return /^9[0-9]{8}$/.test(digits)?digits:null}
let authMode='login';
function setEmailSignupFields(){
 const signup=authMode==='signup';
 const group=$('#authPublicProfileSignup');
 if(group){
   group.classList.toggle('hidden',!signup);
   const name=$('#authPublicName');
   if(name)name.disabled=!signup;
 }
 const reset=$('#forgotPassword');
 if(reset)reset.hidden=signup;
 const status=$('#authStatus');
 if(status)status.textContent='';
}
$('#authModeLogin')?.addEventListener('click',()=>{authMode='login';$('#authModeLogin').classList.add('active');$('#authModeSignup').classList.remove('active');$('#authSubmit').textContent='تسجيل الدخول';$('#authPassword').autocomplete='current-password';setEmailSignupFields();});
$('#authModeSignup')?.addEventListener('click',()=>{authMode='signup';$('#authModeSignup').classList.add('active');$('#authModeLogin').classList.remove('active');$('#authSubmit').textContent='إنشاء حساب';$('#authPassword').autocomplete='new-password';setEmailSignupFields();});
setEmailSignupFields();
$('#authAlternate')?.addEventListener('click',()=>$('#authMode'+(authMode==='signup'?'Login':'Signup'))?.click());
function openRecoveryCodeDialog(){
 let dialog=$('#passwordRecoveryCodeDialog');
 if(!dialog){
   dialog=document.createElement('dialog');
   dialog.id='passwordRecoveryCodeDialog';
   dialog.dir='rtl';
   dialog.setAttribute('aria-labelledby','passwordRecoveryCodeTitle');
   dialog.innerHTML=`
     <form id="recoveryEmailForm" class="topup-form">
       <h2 id="passwordRecoveryCodeTitle">استعادة كلمة المرور</h2>
       <label for="recoveryEmail">البريد الإلكتروني</label>
       <input id="recoveryEmail" type="email" dir="ltr" autocomplete="email" required>
       <button class="btn btn-primary full-width" type="submit">أرسل رمز التحقق</button>
     </form>
     <form id="recoveryCodeForm" class="topup-form" hidden>
       <label for="recoveryEmailCode">الرمز اللي وصلك بالإيميل</label>
       <input id="recoveryEmailCode" type="text" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="12" required>
       <button class="btn btn-primary full-width" type="submit">تحقّق من الرمز</button>
     </form>
     <p id="recoveryCodeStatus" class="form-note" role="status"></p>
     <button type="button" class="text-button" data-recovery-close>إغلاق</button>`;
   document.body.appendChild(dialog);
   const sendForm=dialog.querySelector('#recoveryEmailForm');
   const verifyForm=dialog.querySelector('#recoveryCodeForm');
   const email=dialog.querySelector('#recoveryEmail');
   const code=dialog.querySelector('#recoveryEmailCode');
   const status=dialog.querySelector('#recoveryCodeStatus');
   const send=sendForm.querySelector('button');
   const verify=verifyForm.querySelector('button');
   const close=dialog.querySelector('[data-recovery-close]');
   let requestedEmail='';
   let busy=false;

   function setBusy(value){
     busy=value;
     email.readOnly=value;
     code.readOnly=value;
     send.disabled=value;
     verify.disabled=value;
     close.disabled=value;
   }

   function clearCode(){
     requestedEmail='';
     code.value='';
     verifyForm.hidden=true;
     send.textContent='أرسل رمز التحقق';
     status.textContent='';
   }

   close.addEventListener('click',()=>dialog.close());
   dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
   dialog.addEventListener('close',clearCode);
   email.addEventListener('input',clearCode);

   sendForm.addEventListener('submit',async event=>{
     event.preventDefault();
     if(busy)return;
     const address=email.value.trim();
     setBusy(true);
     status.textContent='جارٍ إرسال رسالة الاستعادة…';
     try{
       const {error}=await supabaseClient.auth.resetPasswordForEmail(address,{
         redirectTo:new URL('./',window.location.href).href
       });
       if(error)throw error;
       requestedEmail=address;
       code.value='';
       verifyForm.hidden=false;
       send.textContent='أعد إرسال الرمز';
       status.textContent='راجع بريدك، بما فيه الرسائل المزعجة. لو وصلتك رسالة فيها رابط استعادة، تقدر تفتحه أيضًا.';
       code.focus();
     }catch(error){
       status.textContent=error?.status===429?'استنَ دقيقة قبل طلب رمز جديد.':'تعذر إرسال رسالة الاستعادة. حاول بعد شوية.';
     }finally{setBusy(false);}
   });

   verifyForm.addEventListener('submit',async event=>{
     event.preventDefault();
     if(busy||!requestedEmail||email.value.trim()!==requestedEmail)return;
     const token=code.value.trim().replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)-(d<='٩'?0x660:0x6f0)));
     if(!/^\d{6,10}$/.test(token)){
       status.textContent='اكتب الأرقام اللي وصلتك في رسالة الاستعادة.';
       code.focus();
       return;
     }
     setBusy(true);
     status.textContent='جارٍ التحقق من الرمز…';
     try{
       const {data,error}=await supabaseClient.auth.verifyOtp({email:requestedEmail,token,type:'recovery'});
       if(error)throw error;
       if(!data?.session)throw Error('Missing recovery session');
       dialog.close();
       openPasswordRecovery();
       $('#recoveryPassword')?.focus();
     }catch(error){
       status.textContent=error?.code==='otp_expired'?'الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزًا جديدًا.':
         error?.status===429?'محاولات كثيرة. حاول بعد شوية.':'تعذر التحقق من الرمز. راجعه وحاول مرة ثانية.';
     }finally{setBusy(false);}
   });
 }
 if(dialog.open)return;
 dialog.querySelector('#recoveryEmail').value=$('#authEmail').value.trim();
 dialog.showModal();
}
$('#forgotPassword')?.addEventListener('click',openRecoveryCodeDialog);
$('#authForm').addEventListener('submit',async e=>{
 e.preventDefault();
 const status=$('#authStatus'),say=msg=>{if(status)status.textContent=msg;toast(msg)};
 const submit=$('#authSubmit');
 if(submit.disabled)return;
 const signingUp=authMode==='signup';
 const email=$('#authEmail').value.trim(),password=$('#authPassword').value;
 if(!email){say('اكتب بريدك الإلكتروني أولاً.');$('#authEmail').focus();return}
 if(signingUp&&password.length<6){say('كلمة المرور لازم تكون 6 أحرف على الأقل.');$('#authPassword').focus();return}
 submit.disabled=true;
 submit.textContent=signingUp?'جارٍ إنشاء الحساب…':'جارٍ تسجيل الدخول…';
 if(status)status.textContent='';
 try{
   if(signingUp){
     const profileName=normalizeStoreAccountName($('#authPublicName')?.value);
     if(profileName.length<2||profileName.length>40)throw Error('اكتب اسمًا للمتجر من حرفين إلى 40 حرفًا.');
     const sharePublic=$('#authPublicIdentity')?.checked===true;
     const {data,error}=await supabaseClient.auth.signUp({
       email,password,options:{
        data:{full_name:profileName,share_public_profile:sharePublic},
        emailRedirectTo:(()=>{
          const url=new URL('./',window.location.href);
          let referral=new URL(window.location.href).searchParams.get('ref');
          if(!referral)try{referral=sessionStorage.getItem('l1017n-invited-by-code-v1')}catch(_){}
        if(!referral)try{
          const saved=JSON.parse(localStorage.getItem('l1017n-invite-link-with-expiry-v2')||'null');
          if(saved&&Date.now()-Number(saved.time)<604800000&&Date.now()>=Number(saved.time))referral=saved.code;
        }catch(_){}
          referral=String(referral||'').toUpperCase();
          if(/^L1[0-9A-F]{12}$/.test(referral))url.searchParams.set('ref',referral);
          return url.href;
        })()
      }
     });
     if(error)throw error;
     if(data.session){
       say('تم إنشاء الحساب وتسجيل الدخول.');
       await renderAccount();await renderWallet();
     }else say('راجع بريدك لتأكيد الحساب إذا وصلك رابط. لو عندك حساب، سجّل دخولك.');
   }else{
     const {error}=await supabaseClient.auth.signInWithPassword({email,password});
     if(error)throw error;
     say('تم تسجيل الدخول.');
     await renderAccount();await renderWallet();await renderOrders();
   }
 }catch(error){
   const m=String(error?.message||'');
   if(error?.code==='user_already_exists'||/already registered/i.test(m))
     say('هذا البريد مسجل. جرّب تسجيل الدخول أو استعادة كلمة المرور.');
   else if(/invalid login credentials/i.test(m))
     say('البريد أو كلمة المرور غير صحيحة. لو نسيت كلمة المرور استعمل رابط الاستعادة.');
   else if(/Database error saving new user/i.test(m))
     say('تعذر إنشاء الحساب الآن. حاول مرة ثانية.');
   else if(error?.code==='email_not_confirmed')
     say('أكد بريدك من الرابط اللي وصلك، وبعدها سجّل الدخول.');
   else say(m?'تعذر تنفيذ العملية: '+m:'تعذر الاتصال، حاول مرة ثانية.');
 }finally{submit.disabled=false;submit.textContent=authMode==='signup'?'إنشاء حساب':'تسجيل الدخول'}
});

$('#logoutBtn').addEventListener('click',async()=>{await supabaseClient.auth.signOut();await renderAccount();await renderWallet();await renderCustomerHeaderWallet(null);await renderLeaderboardProfile();toast('تم تسجيل الخروج')});
document.addEventListener('click',async e=>{if(e.target.closest('[data-show-topup-code]')){showTopupCode=true;instructions();return}const copyBtn=e.target.closest('[data-copy-ussd]');if(copyBtn){const code=copyBtn.dataset.copyUssd;try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(code);toast('تم نسخ كود ليبيانا','success',{detail:'الصقه في لوحة الاتصال واختر شريحة ليبيانا.'})}else{window.prompt('انسخ كود التحويل وافتح تطبيق الهاتف:',code)}}catch(err){window.prompt('انسخ كود التحويل وافتح تطبيق الهاتف:',code)}return}if(e.target.closest('.home-charge')||e.target.closest('#walletActionTopup')){e.preventDefault();openTopupModal();return}const nav=e.target.closest('[data-view]');if(nav){e.preventDefault();switchView(nav.dataset.view);return}const amt=e.target.closest('[data-amount]');if(amt){$('#topupAmount').value=amt.dataset.amount;instructions();return}const gameCategory=e.target.closest('[data-game-category]');if(gameCategory){toast('قسم فورت نايت قريباً.');return}const product=e.target.closest('[data-product]');if(product){openRobuxPackages();return}if(e.target.closest('[data-close-packages]')){closeRobuxPackages();return}const pkg=e.target.closest('[data-robux]');if(pkg){const modal=document.getElementById('robuxModal');if(modal){modal.querySelectorAll('.robux-package').forEach(b=>{b.classList.toggle('selected',b===pkg);const mark=b.querySelector('.robux-plus');if(mark)mark.innerHTML=b===pkg?uiIcon('check'):'＋'});const box=modal.querySelector('#purchaseBox');box.style.display='none';let bar=modal.querySelector('.robux-checkout-bar');if(!bar){bar=document.createElement('div');bar.className='robux-checkout-bar';bar.innerHTML='<div class="robux-checkout-info"><small class="robux-checkout-name"></small><strong class="robux-checkout-price"></strong></div><button type="button" class="robux-checkout-next">متابعة <span>←</span></button>';modal.appendChild(bar);bar.querySelector('button').addEventListener('click',async(ev)=>{ev.preventDefault();ev.stopPropagation();const selected=modal.querySelector('.robux-package.selected');if(!selected)return;const box=modal.querySelector('#purchaseBox');if(!box)return;if(typeof window.ensurePurchasePhone!=='function'){toast('تعذّر تحميل التحقق من الحساب. حدّث الصفحة.','error');return}const next=bar.querySelector('button');if(next.disabled)return;next.disabled=true;try{if(!await window.ensurePurchasePhone(document.body,closeRobuxCheckoutForSignIn))return}finally{next.disabled=false}if(!modal.isConnected||modal.classList.contains('hidden'))return;box.style.display='block';bar.classList.remove('visible');await selectPackage(selected.dataset.robux);if(box.querySelector('#purchaseForm')){let screen=document.getElementById('robuxPurchaseScreen');if(screen)screen.remove();screen=document.createElement('section');screen.id='robuxPurchaseScreen';screen.setAttribute('dir','rtl');screen.innerHTML='<button type="button" class="robux-purchase-back" aria-label="رجوع">→ رجوع للباقات</button><h2>إكمال طلب روبلوكس</h2>';screen.appendChild(box);document.body.appendChild(screen);screen.querySelector('.robux-purchase-back').onclick=()=>{const home=modal.querySelector('.robux-store-box');if(home)home.appendChild(box);box.style.display='none';screen.remove();bar.classList.add('visible')};screen.querySelector('#robloxUsername')?.focus({preventScroll:true})}else{toast('تعذر فتح تفاصيل الطلب. حاول تحديث الصفحة.')}})}bar.querySelector('.robux-checkout-name').textContent=pkg.querySelector('strong')?.textContent||'';bar.querySelector('.robux-checkout-price').textContent=pkg.querySelector('small:not(.stock-label)')?.textContent||'';bar.classList.add('visible');const oldArrow=modal.querySelector('.robux-scroll-arrow');if(oldArrow)oldArrow.remove()}return}});
// Local session metadata is used for immediate presentation only. All protected
// reads, payments and mutations still run with server-authenticated Supabase RLS.
function syncRequiredAccountName(user){
 const recoveryOpen=$('#passwordRecoveryModal:not(.hidden)')||$('#passwordRecoveryCodeDialog[open]');
 const needsName=Boolean(user&&!RECOVERY_LINK&&!recoveryOpen&&!storeSavedAccountName(user,{allowHandle:false}));
 let dialog=$('#requiredAccountName');
 if(dialog&&(!needsName||dialog.dataset.userId!==user.id)){
  if(dialog.open)dialog.close();
  dialog.remove();
  dialog=null;
 }
 if(!needsName||dialog)return;
 dialog=document.createElement('dialog');
 dialog.id='requiredAccountName';
 dialog.dir='rtl';
 dialog.dataset.userId=user.id;
 dialog.setAttribute('aria-labelledby','requiredAccountNameTitle');
 dialog.innerHTML='<form>'
  +'<span class="account-name-initial" aria-hidden="true">م</span>'
  +'<h2 id="requiredAccountNameTitle">أضف اسم عرض لحسابك</h2>'
  +'<label for="requiredAccountNameInput">اسمك في المتجر</label>'
  +'<input id="requiredAccountNameInput" name="name" autocomplete="nickname" dir="auto" required minlength="2" maxlength="60" placeholder="مثلاً محمد" autofocus>'
  +'<p class="form-note">اختار اسم تبي تستخدمه في المتجر. حفظ الاسم ما يغيّرش إعدادات خصوصية التصنيف.</p>'
  +'<p role="status" aria-live="polite"></p>'
  +'<button type="submit" class="btn btn-primary">حفظ ومتابعة</button>'
  +'<button type="button" class="btn btn-soft" data-name-sign-out>تسجيل الخروج</button></form>';
 const form=dialog.querySelector('form');
 const input=form.querySelector('#requiredAccountNameInput');
 const preview=form.querySelector('.account-name-initial');
 const status=form.querySelector('[role="status"]');
 const save=form.querySelector('[type="submit"]');
 const logout=form.querySelector('[data-name-sign-out]');
 const setBusy=busy=>{save.disabled=logout.disabled=input.disabled=busy;};
 dialog.addEventListener('cancel',event=>event.preventDefault());
 input.addEventListener('input',()=>{preview.textContent=storeAccountInitial(input.value);status.textContent='';});
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const name=normalizeStoreAccountName(input.value);
  if(name.length<2||name.length>60){
   status.textContent='اكتب اسمًا من حرفين إلى 60 حرفًا.';
   input.focus();
   return;
  }
  setBusy(true);
  status.textContent='جاري حفظ الاسم…';
  try{
   const {data,error}=await supabaseClient.auth.updateUser({data:{full_name:name}});
   if(error||data?.user?.id!==user.id||normalizeStoreAccountName(data.user.user_metadata?.full_name)!==name)throw new Error('name_save_failed');
   if(dialog.isConnected)showKnownSessionQuickly(data.user);
  }catch(_){
   if(dialog.isConnected)status.textContent='تعذّر حفظ الاسم. حاول مرة ثانية.';
  }finally{setBusy(false);}
 });
 logout.addEventListener('click',async()=>{
  setBusy(true);
  status.textContent='جاري تسجيل الخروج…';
  try{
   const {error}=await supabaseClient.auth.signOut({scope:'local'});
   if(error)throw error;
  }catch(_){if(dialog.isConnected)status.textContent='تعذّر تسجيل الخروج. حاول مرة ثانية.';}
  finally{setBusy(false);}
 });
 document.body.appendChild(dialog);
 dialog.showModal();
}
function showKnownSessionQuickly(user){
 if(storeLegacyProfileName?.userId!==user?.id)storeLegacyProfileName=null;
 if(storeLegacyNameRequest?.userId!==user?.id)storeLegacyNameRequest=null;
 checkRequiredAccountName(user);
 window.L1017nNotifications?.syncUser(user||null);
 renderGoogleHeaderAvatar(user);
 const modern=$('#accountModern');
 if(modern){
  modern.classList.toggle('hidden',!user);
  if(user){
   const display=storeAccountDisplayName(user);
   const name=$('#accountModernName'),email=$('#accountModernEmail');
   if(name)name.textContent=display;
   if(email)email.textContent=user.email||'';
   paintGoldAccountIdentity(user,display);
  }
 }
 const greeting=$('#homeGreetingName');
 if(greeting)greeting.textContent=user?
  storeAccountDisplayName(user,'بك'):'بك';
 if(!RECOVERY_LINK){
  $('#authForm')?.classList.toggle('hidden',!!user);
  $('#googleSignInBtn')?.classList.toggle('hidden',!!user);
  $('#logoutBtn')?.classList.toggle('hidden',!user);
 }
}
supabaseClient.auth.onAuthStateChange((event,session)=>{
 if(event==='SIGNED_IN'||event==='INITIAL_SESSION'||event==='SIGNED_OUT'||event==='USER_UPDATED'){
   // Immediately paint account identity from the current session rather than
   // waiting for several network requests to finish.
   if(event!=='INITIAL_SESSION')currentUserInFlight=null;
   const nextRobuxSessionId=session?.user?.id||null;
   resetSocialRobuxPrices(nextRobuxSessionId);
   setTimeout(()=>{void refreshSocialRobuxPrices().then(syncSocialRobuxTiles)},0);
   if(rememberedRobuxSessionId!==undefined&&rememberedRobuxSessionId!==nextRobuxSessionId){
     const openPlayerField=document.querySelector('#purchaseForm #robloxUsername');
     if(openPlayerField){
       openPlayerField.value='';
       openPlayerField.dispatchEvent(new Event('input',{bubbles:true}));
       openPlayerField.form?.querySelector('.robux-last-account')?.remove();
       closeRobuxCheckoutForSignIn();
     }
   }
   rememberedRobuxSessionId=nextRobuxSessionId;
   showKnownSessionQuickly(session?.user||null);
   void renderCustomerHeaderWallet(session?.user||null)
     .catch(err=>console.warn('[auth/header-wallet]',err));
 }
 if(event==='SIGNED_IN'||event==='INITIAL_SESSION'||event==='SIGNED_OUT'){
   setTimeout(()=>{
     void renderAccount();
     void Promise.resolve().then(renderWallet).catch(err=>console.warn('[auth/wallet]',err));
     void Promise.resolve().then(renderOrders).catch(err=>console.warn('[auth/orders]',err));
   },0);
 }
 // TOKEN_REFRESHED does not change the visible account or wallet data.
});
// Keep the customer's order statuses synchronized with Telegram admin decisions.
// The "all" filter intentionally includes rejected orders; only their status changes.
let orderStatusRefreshBusy=false;
async function refreshVisibleOrderStatuses(){
 const page=$('#ordersView'),root=$('#ordersList');
 if(document.visibilityState==='hidden'||!page||page.classList.contains('hidden')||
    !root||orderStatusRefreshBusy)return;
 orderStatusRefreshBusy=true;
 try{
   const open=root.querySelector('.orders-view-dialog[open]');
   if(open){
     // Preserve the order dialog; redraw only if its supplier state actually changes.
     const card=open.closest('.orders-modern-card');
     const prior=card?.dataset.omnexState;
     if(!prior||['completed','refunded'].includes(prior))return;
     const {data,error}=await supabaseClient.rpc('get_my_omnex_order_receipts');
     if(error)return;
     const current=(Array.isArray(data)?data:[]).find(x=>String(x.order_id)===card.dataset.orderId);
     if(current&&current.state!==prior)await renderOrders();
     return;
   }
   await renderOrders();
 }catch(err){console.warn('[orders/live-status]',err)}
 finally{orderStatusRefreshBusy=false}
}
window.addEventListener('focus',()=>{void refreshVisibleOrderStatuses()});
window.addEventListener('pageshow',()=>{void refreshVisibleOrderStatuses()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void refreshVisibleOrderStatuses()});
setInterval(()=>{void refreshVisibleOrderStatuses()},15000);
// Poll waiting supplier deliveries frequently; other order types keep the regular cadence.
setInterval(()=>{
 const root=$('#ordersList');
 if(root?.querySelector('.orders-modern-card[data-omnex-state]:not([data-omnex-state="completed"]):not([data-omnex-state="refunded"])'))
   void refreshVisibleOrderStatuses();
},5000);
window.addEventListener('l1017n:omnex-order-settled',()=>{void refreshVisibleOrderStatuses()});
$('#accountBtn').addEventListener('click',()=>switchView('account'));
$('#customerTopupShortcut')?.addEventListener('click',async()=>{
 const user=await currentUser();
 if(!user){
   $('#authModeLogin')?.click();
   switchView('account');
   return;
 }
 if($('#customerWalletChip')?.dataset.walletCarrier==='madar')return;
 if(typeof window.openDedicatedTopup==='function'){
   window.openDedicatedTopup();
   return;
 }
 openTopupModal();
});
$('#year').textContent=new Date().getFullYear();instructions();loadProducts();renderAccount().then(()=>{
 if(OAUTH_RETURN||OAUTH_ERROR){
   switchView('account');
   if(OAUTH_ERROR){
     const oauthParams=new URLSearchParams(window.location.search);
     const desc=oauthParams.get('error_description')||'';
     const msg=/invalid_client|client secret|unable to exchange external code/i.test(desc)
       ? 'تعذر الدخول بحساب Google بسبب إعدادات الربط في المتجر. يجب على الإدارة تصحيح Google Client Secret في Supabase.'
       : 'تعذر إكمال الدخول باستخدام Google. تواصل مع إدارة المتجر للتحقق من إعدادات تسجيل Google.';
     const status=$('#authStatus');if(status)status.textContent=msg;
     toast(msg);
     try{window.history.replaceState({},'',window.location.pathname)}catch(e){}
   }
 }
}).catch(err=>console.warn('Account setup unavailable',err));refreshHomeShowcase();/* Keep storefront open on initial visit except OAuth returns. */

async function loadLeaderboard(){
  const list=$('#leaderboardList');
  if(!list)return;
  list.innerHTML='<p class="muted">جاري تحميل الترتيب…</p>';
  try{
    const {data,error}=await supabaseClient.rpc('get_store_leaderboard_with_google');
    if(error)throw error;
    const ranked=Array.isArray(data)?data:[];
    if(!ranked.length){list.innerHTML='<p class="muted">ما فيش مشاركين في التصنيف حتى الآن.</p>';return}
    list.innerHTML='<div class="leaderboard-rows">'+ranked.map((p,i)=>{
      const rank=Number(p.rank)||i+1;
      const display=String(p.display_name||'').trim()||'متسوق المركز '+rank;
      const money=Number(p.points||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
      return '<div class="leaderboard-row"><span class="leaderboard-rank">'+rank+'</span><span class="leaderboard-nickname">'+escapeHtml(display)+'</span><strong class="leaderboard-points">'+money+' د.ل</strong></div>';
    }).join('')+'</div>';
  }catch(error){
    list.innerHTML='<p class="muted">تعذر تحميل الترتيب حالياً. حاول تحديث الصفحة بعد قليل.</p>';
  }
}

async function renderLeaderboardProfile(){
  // This global function is the boot-time fallback until google-leaderboard.js
  // replaces window.renderLeaderboardProfile. Calling the fallback through
  // window would recurse indefinitely and overflow the browser call stack.
  const actual=window.renderLeaderboardProfile;
  if(typeof actual==='function'&&actual!==renderLeaderboardProfile){
    return actual();
  }
  return undefined;
}
$('#refreshLeaderboard')?.addEventListener('click',loadLeaderboard);
loadLeaderboard();


/* Secure store admin dashboard */
function adminNotePrompt(){return window.prompt('ملاحظة للإدارة (اختياري):','')||''}
async function openAdminDashboard(){
  const user=await currentUser();
  if(!user){toast('سجّل دخولك أولاً');switchView('account');return}
  const {data:admin,error}=await supabaseClient.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
  if(error||!admin){toast('هذا الحساب لا يملك صلاحية الإدارة');return}
  ['#homeView','#storeView','.wallet-promo','.steps-section','#walletView','#ordersView','#accountView','#leaderboardView','#subscriptionsView'].forEach(s=>{const n=$(s);if(n)n.classList.add('hidden')});
  $('#adminView').classList.remove('hidden');
  $$('[data-view]').forEach(b=>b.classList.remove('active'));
  await loadAdminDashboard();
  window.scrollTo({top:0,behavior:'smooth'});
}
async function refreshAdminAccess(){
  const btn=$('#openAdminDashboard');
  const reportsLink=$('#accountReportsAdminLink');
  if(!btn&&!reportsLink)return;
  let allowed=false;
  try{
    const user=await currentUser();
    if(user){
      const {data,error}=await supabaseClient.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
      allowed=!error&&!!data;
    }
  }catch(error){allowed=false}
  if(btn){btn.classList.toggle('hidden',!allowed);btn.setAttribute('aria-hidden',allowed?'false':'true');}
  if(reportsLink){
    reportsLink.hidden=!allowed;
    reportsLink.classList.toggle('hidden',!allowed);
    reportsLink.setAttribute('aria-hidden',allowed?'false':'true');
  }
}
function compactAdminTopup(x,name){
 const id=escapeHtml(String(x.id));
 const pending=x.status==='pending';
 return '<article class="history-item admin-request compact-topup"><div class="compact-topup-identity"><b>'+escapeHtml(name||'اسم الحساب غير متاح')+'</b><span dir="ltr">'+escapeHtml(x.phone||'الرقم غير متاح')+'</span></div>'+
 '<details class="compact-topup-details"><summary>التفاصيل</summary><div class="compact-topup-info"><b>'+Number(x.amount||0).toFixed(2)+' د.ل</b><span>'+escapeHtml(statusText[x.status]||x.status)+'</span></div>'+
 (x.method==='almadar'?'<p>المدار · طابق الرقم والمبلغ مع رسالة التحويل الواردة، وتأكد إنك ما اعتمدتهاش قبل.</p>':'')+
 (pending?'<div class="admin-request-actions"><button class="btn btn-primary" data-topup-action="approved" data-id="'+id+'">موافقة</button><button class="btn btn-soft" data-topup-action="rejected" data-id="'+id+'">رفض</button></div>':'')+'</details></article>';
}
const adminCodeDate = new Intl.DateTimeFormat('ar-LY', {
  dateStyle:'medium', timeStyle:'short', timeZone:'Africa/Tripoli'
});
const adminCodeStates = {
  queued:'بانتظار الإرسال', sending:'جارٍ الإرسال', processing:'قيد التنفيذ',
  review:'قيد المراجعة', unknown:'جارٍ التحقق من المورد', completed:'تم التسليم',
  refunded:'تم إرجاع الرصيد', cancelled:'أُلغي وأُرجع الرصيد', rejected:'مرفوض'
};

function compactAdminCode(order){
  const id=escapeHtml(order.order_id);
  const state=order.delivery_state;
  const status=Object.hasOwn(adminCodeStates,state)?adminCodeStates[state]:'بانتظار التنفيذ';
  const color=state==='completed'?'approved':['refunded','cancelled','rejected'].includes(state)?'rejected':'pending';
  const createdAt=Date.parse(order.created_at);
  const date=Number.isFinite(createdAt)?adminCodeDate.format(createdAt):'';
  const accept=order.can_accept?'<button type="button" class="btn btn-primary" data-code-action="accept" data-id="'+id+'">قبول</button>':'';
  const cancel=order.can_cancel?'<button type="button" class="btn btn-soft" data-code-action="cancel" data-id="'+id+'">إلغاء وإرجاع الرصيد</button>':'';
  const pendingCheck=state==='review'&&!order.can_cancel&&!order.can_accept?
    '<p class="muted">بانتظار تأكيد حالة الطلب من المورّد قبل الإلغاء.</p>':'';
  return '<article class="history-item admin-request compact-topup">'+
    '<div class="compact-topup-identity"><b>'+escapeHtml(order.product_name||'طلب كود')+'</b><bdi>'+
    Number(order.total_amount||0).toFixed(2)+' د.ل</bdi></div>'+
    '<div class="compact-topup-info"><span class="status '+color+'">'+status+'</span><span>'+
    escapeHtml(order.customer_name||'زبون')+'</span><small>'+escapeHtml(date)+'</small>'+
    '<bdi>#'+escapeHtml(String(order.order_id).slice(0,8).toUpperCase())+'</bdi></div>'+
    pendingCheck+(accept||cancel?'<div class="admin-request-actions">'+accept+cancel+'</div>':'')+'</article>';
}

let adminCodeLoadVersion=0,adminCodeLastMarkup='',adminCodeActiveActions=0;
async function loadAdminCodeDeliveries(){
  const list=$('#adminCodeDeliveries');
  const version=++adminCodeLoadVersion;
  const {data,error}=await supabaseClient.rpc('admin_list_code_deliveries');
  if(version!==adminCodeLoadVersion)return;
  const markup=error?'<p class="muted">تعذّر تحميل طلبات الأكواد. جرّب تحديث السجل.</p>':
    data?.length?data.map(compactAdminCode).join(''):'<p class="muted">لا توجد طلبات أكواد.</p>';
  if(markup!==adminCodeLastMarkup){
    list.innerHTML=markup;
    adminCodeLastMarkup=markup;
  }
}

async function reviewAdminCodeDelivery(button){
  const decision=button.dataset.codeAction;
  if(decision==='cancel'&&!window.confirm('إلغاء طلب الكود وإرجاع المبلغ إلى محفظة الزبون؟'))return;
  const actions=Array.from(button.closest('.admin-request-actions').querySelectorAll('button'));
  actions.forEach(control=>{control.disabled=true});
  adminCodeActiveActions++;
  adminCodeLoadVersion++;
  try{
    const {error}=await supabaseClient.rpc('admin_review_code_delivery',{
      p_order_id:button.dataset.id,p_decision:decision
    });
    if(error){
      toast(error.message==='code_delivery_state_changed'?'حالة الطلب تغيّرت. راجع الحالة بعد التحديث.':'تعذّر تحديث طلب الكود.');
    }else{
      toast(decision==='accept'?'تمت جدولة التنفيذ التلقائي.':'تم إلغاء الطلب وإرجاع المبلغ.');
    }
    await loadAdminCodeDeliveries();
  }finally{
    adminCodeActiveActions--;
    actions.forEach(control=>{control.disabled=false});
  }
}
function compactAdminPurchase(x,name){
 const id=escapeHtml(String(x.id));
 const actionable=x.roblox_username!=='DIGITAL_CODE'&&['paid_pending_fulfillment','approved','processing','fulfilling'].includes(x.status);
 const state=x.status==='completed'?'approved':['rejected','refunded'].includes(x.status)?'rejected':'pending';
 const username=String(x.roblox_username||'').replace(/^@/,'');
 return '<article class="history-item admin-request compact-topup compact-purchase"><div class="compact-topup-identity"><b>'+escapeHtml(name||'اسم الحساب غير متاح')+'</b>'+
 (username?'<span dir="ltr">@'+escapeHtml(username)+'</span>':'')+'</div>'+
 '<details class="compact-topup-details"><summary>التفاصيل</summary><div class="purchase-product-name">'+escapeHtml(x.product_name||'طلب شراء')+'</div>'+
 '<div class="compact-topup-info"><b>'+Number(x.total_amount||0).toFixed(2)+' د.ل</b><span class="status '+state+'">'+escapeHtml(orderStatusText[x.status]||x.status)+'</span></div>'+
 '<div class="purchase-reference">رقم الطلب: <b dir="ltr">'+escapeHtml(String(x.id).slice(0,8).toUpperCase())+'</b></div>'+
 (x.admin_note?'<p class="purchase-note">'+escapeHtml(x.admin_note)+'</p>':'')+
 (actionable?'<div class="admin-request-actions"><button type="button" class="btn btn-primary" data-order-action="completed" data-id="'+id+'">تأكيد التنفيذ</button><button type="button" class="btn btn-soft" data-order-action="rejected" data-id="'+id+'">رفض وإرجاع الرصيد</button></div>':'')+
 '</details></article>';
}
function adminItem(title,sub,amount,id,status,actions,note){
  return '<article class="history-item admin-request"><div class="admin-request-details"><b>'+escapeHtml(title)+'</b><small>'+escapeHtml(sub)+'</small><small>رقم الطلب: '+escapeHtml(String(id).slice(0,8).toUpperCase())+(note?' · ملاحظة: '+escapeHtml(note):'')+'</small><div class="admin-request-actions">'+actions+'</div></div><div><b>'+Number(amount||0).toFixed(2)+' د.ل</b><div><span class="status '+(status==='pending'||status==='paid_pending_fulfillment'||status==='processing'||status==='fulfilling'?'pending':status==='approved'||status==='completed'?'approved':'rejected')+'">'+escapeHtml(statusText[status]||orderStatusText[status]||status)+'</span></div></div></article>'
}
function watchAdminRobuxStock(){
 if(adminRobuxStockWatcher)return;
 adminRobuxStockWatcher=setInterval(()=>{
  const view=document.getElementById('adminView');
  if(!view||view.classList.contains('hidden')||document.visibilityState!=='visible')return;
  supabaseClient.from('store_inventory').select('robux_available,robux_unlimited').eq('id',true).maybeSingle()
    .then(({data,error})=>{
      if(error||!data||view.classList.contains('hidden'))return;
      const indicator=document.getElementById('adminRobuxStockLive');
      if(indicator)indicator.textContent='المتوفر الآن: '+Math.max(0,Number(data.robux_available)||0).toLocaleString('en-US')+' روبوكس';
    }).catch(()=>{});
 },8000);
}
let trafficStatsTimer=null;
let trafficStatsLoading=false;
async function loadStoreTrafficStats(){
  const section=$('#adminTraffic');
  if(!section||$('#adminView')?.classList.contains('hidden')||trafficStatsLoading)return;
  trafficStatsLoading=true;
  const status=$('#trafficStatus');
  const button=$('#refreshTraffic');
  if(button)button.disabled=true;
  try{
    const {data,error}=await supabaseClient.rpc('get_store_traffic_summary');
    if(error)throw error;
    if(!data||typeof data!=='object')throw new Error('invalid_traffic_stats');
    const num=n=>Math.max(0,Number(n)||0).toLocaleString('en-US');
    const fields=[
      ['#trafficToday',data.today_visitors],
      ['#trafficWeek',data.week_visitors],
      ['#trafficAllVisits',data.total_visits],
      ['#trafficPurchases',data.purchases_total]
    ];
    for(const [selector,value] of fields){
      const el=$(selector);
      if(el)el.textContent=num(value);
    }
    const sub=$('#trafficPurchaseSub');
    if(sub)sub.textContent=num(data.purchases_today)+' طلب شراء اليوم · لا تشمل الطلبات الملغاة';
    if(status)status.textContent='منذ التفعيل فقط · '+num(data.all_time_visitors)+
      ' متصفح مميز إجمالًا · آخر تحديث: '+new Date().toLocaleTimeString('ar-LY',{hour:'2-digit',minute:'2-digit'})+
      ' · التقديرات بحسب المتصفح وليست عدد الأشخاص بالضرورة.';
  }catch(e){
    if(status)status.textContent='تعذر تحميل إحصائيات الزوار. اضغط تحديث وحاول مرة ثانية.';
    console.warn('[traffic] Admin summary unavailable',e);
  }finally{
    trafficStatsLoading=false;
    if(button)button.disabled=false;
  }
}
function watchStoreTrafficStats(){
  if(trafficStatsTimer)return;
  trafficStatsTimer=setInterval(()=>{
    const view=$('#adminView');
    if(view&&!view.classList.contains('hidden')&&document.visibilityState==='visible'){
      void loadStoreTrafficStats();
    }
  },60000);
}
async function loadAdminDashboard(){
  $('#adminStatus').innerHTML='<p class="muted">جاري التحقق من صلاحيات الإدارة…</p>';
  const user=await currentUser();
  if(!user){$('#adminStatus').innerHTML='<p>سجّل دخولك أولاً.</p>';$('#adminContent').classList.add('hidden');return}
  const {data:admin,error:adminError}=await supabaseClient.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
  if(adminError||!admin){$('#adminStatus').innerHTML='<p>ما عندكش صلاحية الوصول للوحة الإدارة.</p>';$('#adminContent').classList.add('hidden');return}
  $('#adminStatus').innerHTML='<p>تم التحقق من صلاحيات الإدارة للحساب: <b>'+escapeHtml(user.email)+'</b></p>';
  $('#adminContent').classList.remove('hidden');
  watchAdminRobuxStock();
  watchStoreTrafficStats();
  void loadStoreTrafficStats();
  const [topups,orders,productResult,inventoryResult,customerNames]=await Promise.all([
    supabaseClient.from('topup_requests').select('id,user_id,amount,method,phone,transfer_reference,status,created_at').order('created_at',{ascending:false}).limit(100),
    supabaseClient.from('purchase_orders').select('id,user_id,product_name,total_amount,roblox_username,status,created_at,admin_note').order('created_at',{ascending:false}).limit(100),
    supabaseClient.from('products').select('*').order('sort_order'),
    supabaseClient.from('store_inventory').select('robux_available,robux_unlimited').eq('id',true).maybeSingle(),
    supabaseClient.rpc('admin_customer_wallet_overview').select('customer_id,customer_name')
  ]);
  const topupNames=new Map((customerNames.data||[]).map(row=>[row.customer_id,row.customer_name]));
  if(!inventoryResult.error&&inventoryResult.data){
    $('#adminRobuxStock').value=Number(inventoryResult.data.robux_available)||0;
    const currentStock=$('#adminRobuxStockLive');
    if(currentStock)currentStock.textContent='المتوفر الآن: '+Math.max(0,Number(inventoryResult.data.robux_available)||0).toLocaleString('en-US')+' روبوكس';
    const mode=$('#adminRobuxStockMode');
    if(mode)mode.textContent=inventoryResult.data.robux_unlimited===true
      ? '♾ وضع غير محدود مفعّل. اكتب كمية واضغط حفظ المخزون لتفعيل الخصم من المخزون الحقيقي.'
      : 'المخزون محدود. كل طلب مدفوع يحجز الكمية تلقائيًا؛ تظل مخصومة عند اكتمال الطلب وترجع إذا رُفض.';
  }
  const topupRows=topups.data||[];
  const topupMessage=topups.error?
    '<p class="muted">تعذر تحميل طلبات الشحن: '+escapeHtml(topups.error.message)+'</p>':
    '<p class="muted">لا توجد طلبات شحن.</p>';
  $('#adminTopups').innerHTML=!topups.error&&topupRows.length?
    topupRows.map(row=>compactAdminTopup(row,topupNames.get(row.user_id))).join(''):topupMessage;
  if(orders.error)$('#adminPurchases').innerHTML='<p class="muted">تعذر تحميل طلبات الشراء: '+escapeHtml(orders.error.message)+'</p>';
  else $('#adminPurchases').innerHTML=orders.data?.length?orders.data.map(x=>compactAdminPurchase(x,topupNames.get(x.user_id))).join(''):'<p class="muted">لا توجد طلبات شراء.</p>';
  if(productResult.error)$('#adminProducts').innerHTML='<p class="muted">تعذر تحميل المنتجات: '+escapeHtml(productResult.error.message)+'</p>';
  else $('#adminProducts').innerHTML=productResult.data?.length?productResult.data.map(p=>{const img=safeProductImageUrl(p.image_url);return '<article class="history-item admin-request admin-product-row"><div class="admin-product-thumbnail">'+(img?'<img src="'+escapeHtml(img)+'" alt="" loading="lazy" decoding="async">':'<span class="admin-product-no-image">بدون صورة</span>')+'</div><div class="admin-request-details"><b>'+escapeHtml(p.name)+'</b><small>المعرّف: '+escapeHtml(p.product_key)+' · اللعبة: '+escapeHtml(p.game||'—')+' · الكمية: '+Number(p.amount||0)+'</small><small>'+(p.active?'ظاهر في المتجر':'مخفي')+' · الترتيب: '+Number(p.sort_order||0)+'</small><div class="admin-request-actions"><button class="btn btn-soft" data-product-edit="'+p.id+'">تعديل</button></div></div><b>'+Number(p.price||0).toFixed(2)+' د.ل</b></article>'}).join(''):'<p class="muted">ما فيش منتجات حالياً.</p>';
}
async function reviewTopup(id,decision){
  const note=adminNotePrompt();
  const {error}=await supabaseClient.rpc('admin_review_topup',{p_request_id:id,p_decision:decision,p_admin_note:note});
  if(error){toast(error.message==='topup_already_reviewed'?'تمت مراجعة الطلب من قبل.':('تعذر تحديث طلب الشحن: '+error.message));return}
  toast(decision==='approved'?'تم اعتماد الشحن وإضافة الرصيد.':'تم رفض طلب الشحن.');
  await loadAdminDashboard();
}
async function reviewPurchase(id,decision){
  const note=adminNotePrompt();
  if(decision==='rejected'&&!window.confirm('تأكيد رفض الطلب وإرجاع المبلغ إلى محفظة المستخدم؟'))return;
  const {error}=await supabaseClient.rpc('admin_review_purchase',{p_order_id:id,p_decision:decision,p_admin_note:note});
  if(error){toast('تعذر تحديث طلب الشراء: '+error.message);return}
  toast(decision==='completed'?'تم تأكيد تنفيذ الطلب.':'تم رفض الطلب وإرجاع الرصيد.');
  await loadAdminDashboard();
}
async function saveAdminRobuxStock(){const input=$('#adminRobuxStock');const stock=Number(input.value);if(!Number.isInteger(stock)||stock<0){toast('اكتب كمية صحيحة من صفر أو أكثر');return}const btn=$('#saveAdminRobuxStock');btn.disabled=true;btn.textContent='جاري الحفظ…';const {error}=await supabaseClient.rpc('admin_set_robux_stock',{p_stock:stock});btn.disabled=false;btn.textContent='حفظ المخزون';if(error){toast('تعذر حفظ المخزون: '+error.message);return}robuxAvailable=stock;toast('تم تحديث مخزون الروبوكس المتوفر للبيع: '+stock);await loadProducts();await loadAdminDashboard()}
let adminProductOriginalImage='';
let adminProductRemoveImage=false;
let adminProductPreviewObjectUrl='';
function adminProductImagePreviewUrl(){
 const file=$('#adminProductImageFile')?.files?.[0];
 if(file)return adminProductPreviewObjectUrl;
 return adminProductRemoveImage?'':adminProductOriginalImage;
}
function updateAdminProductPreview(){
 const name=$('#adminProductName')?.value.trim()||'اسم المنتج';
 const game=$('#adminProductGame')?.value.trim()||'المنتج';
 const description=$('#adminProductDescription')?.value.trim()||'تفاصيل المنتج تظهر هنا';
 const price=Number($('#adminProductPrice')?.value)||0;
 const preview=$('#adminProductPreviewImage');
 const url=adminProductImagePreviewUrl();
 $('#adminProductPreviewName').textContent=name;
 $('#adminProductPreviewGame').textContent=game;
 $('#adminProductPreviewDescription').textContent=description;
 $('#adminProductPreviewPrice').textContent=price.toFixed(2)+' د.ل';
 if(preview){
   if(url){preview.src=url;preview.hidden=false;}
   else{preview.hidden=true;preview.removeAttribute('src');}
 }
 $('#adminProductPreviewFallback').hidden=!!url;
}
function revokeAdminProductPreviewUrl(){
 if(adminProductPreviewObjectUrl){URL.revokeObjectURL(adminProductPreviewObjectUrl);adminProductPreviewObjectUrl='';}
}
function clearAdminProductForm(){
 revokeAdminProductPreviewUrl();
 adminProductOriginalImage='';
 adminProductRemoveImage=false;
 const form=$('#adminProductForm');
 form.reset();
 $('#adminProductId').value='';
 $('#adminProductSort').value='0';
 $('#adminProductActive').checked=true;
 $('#adminProductImageFile').value='';
 $('#adminProductImageStatus').textContent='';
 updateAdminProductPreview();
}
function validateAdminProductImage(file){
 if(!file)return '';
 if(!['image/png','image/jpeg','image/webp','image/heic','image/heif'].includes(file.type))return 'اختر صورة PNG أو JPG أو WebP أو HEIC فقط.';
 if(file.size>9*1024*1024)return 'حجم الصورة الأصلية كبير. الحد الأقصى 9 ميجابايت.';
 if(!file.size)return 'ملف الصورة فارغ.';
 return '';
}
function adminProductFileChanged(){
 const file=$('#adminProductImageFile')?.files?.[0];
 const status=$('#adminProductImageStatus');
 revokeAdminProductPreviewUrl();
 if(file){
   const error=validateAdminProductImage(file);
   if(error){status.textContent=error;$('#adminProductImageFile').value='';}
   else{
     adminProductRemoveImage=false;
     adminProductPreviewObjectUrl=URL.createObjectURL(file);
     status.textContent='الصورة جاهزة للمعاينة. سيتم رفعها عند حفظ المنتج.';
   }
 }else status.textContent='';
 updateAdminProductPreview();
}
function loadProductImageElement(file){
 return new Promise((resolve,reject)=>{
   const objectUrl=URL.createObjectURL(file);
   const image=new Image();
   image.onload=()=>{URL.revokeObjectURL(objectUrl);resolve(image);};
   image.onerror=()=>{URL.revokeObjectURL(objectUrl);reject(Error('تعذر قراءة الصورة. جرّب JPG أو PNG آخر.'));};
   image.src=objectUrl;
 });
}
async function optimizeProductImage(file){
 const error=validateAdminProductImage(file);if(error)throw Error(error);
 const image=await loadProductImageElement(file);
 const w=image.naturalWidth,h=image.naturalHeight;
 if(!w||!h||w*h>45000000)throw Error('أبعاد الصورة كبيرة جدًا. اختر صورة أقل دقة.');
 const factor=Math.min(1,1200/Math.max(w,h));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(w*factor));
 canvas.height=Math.max(1,Math.round(h*factor));
 const context=canvas.getContext('2d');
 if(!context)throw Error('تعذر معالجة الصورة على جهازك.');
 context.imageSmoothingEnabled=true;
 context.imageSmoothingQuality='high';
 context.drawImage(image,0,0,canvas.width,canvas.height);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.84));
 canvas.width=0;canvas.height=0;
 if(!blob)throw Error('تعذر تجهيز الصورة للرفع.');
 const mime=blob.type==='image/webp'?'image/webp':blob.type==='image/png'?'image/png':'';
 if(!mime)throw Error('صيغة الصورة غير مدعومة. جرّب صورة JPG أو PNG.');
 if(blob.size>3*1024*1024)throw Error('الصورة بعد التجهيز أكبر من 3 ميجابايت. اختر صورة أصغر.');
 return {blob,extension:mime==='image/webp'?'webp':'png'};
}
async function saveAdminProduct(e){
 e.preventDefault();
 const id=$('#adminProductId').value;
 const form=$('#adminProductForm');
 const submit=form.querySelector('button[type="submit"]');
 const imageStatus=$('#adminProductImageStatus');
 const imageFile=$('#adminProductImageFile').files?.[0]||null;
 const item={product_key:$('#adminProductKey').value.trim(),name:$('#adminProductName').value.trim(),game:$('#adminProductGame').value.trim()||null,amount:Number($('#adminProductAmount').value),price:Number($('#adminProductPrice').value),sort_order:Number($('#adminProductSort').value||0),description:$('#adminProductDescription').value.trim()||null,active:$('#adminProductActive').checked};
 if(!item.product_key||!item.name||!item.game||!Number.isInteger(item.amount)||item.amount<1||!Number.isFinite(item.price)||item.price<=0){toast('راجع اسم المنتج واللعبة والكمية والسعر');return}
 if(imageFile){
   const error=validateAdminProductImage(imageFile);
   if(error){imageStatus.textContent=error;toast(error);return;}
 }
 submit.disabled=true;
 submit.textContent='جاري حفظ المنتج…';
 let uploadedPath='';
 try{
   if(imageFile){
     imageStatus.textContent='جاري تجهيز ورفع الصورة…';
     const {blob,extension}=await optimizeProductImage(imageFile);
     const user=await currentUser();
     if(!user)throw Error('سجّل دخول الإدارة قبل رفع الصورة.');
     const random=window.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2);
     uploadedPath='products/'+user.id+'/'+random+'.'+extension;
     const result=await supabaseClient.storage.from('l1017n-product-images').upload(uploadedPath,blob,{contentType:blob.type,cacheControl:'31536000',upsert:false});
     if(result.error)throw Error('تعذر رفع الصورة: '+result.error.message);
     const link=supabaseClient.storage.from('l1017n-product-images').getPublicUrl(uploadedPath).data?.publicUrl||'';
     if(!safeProductImageUrl(link))throw Error('تعذر التحقق من رابط الصورة بعد رفعها.');
     item.image_url=link;
   }else if(adminProductRemoveImage){
     item.image_url=null;
   }
   const query=id?supabaseClient.from('products').update(item).eq('id',id):supabaseClient.from('products').insert(item);
   const {error}=await query;
   if(error)throw Error('تعذر حفظ المنتج: '+error.message);
   imageStatus.textContent='تم حفظ المنتج والصورة بنجاح.';
   toast('تم حفظ المنتج بنجاح');
   clearAdminProductForm();
   await loadProducts();
   await loadAdminDashboard();
 }catch(error){
   if(uploadedPath){
     const cleanup=await supabaseClient.storage.from('l1017n-product-images').remove([uploadedPath]);
     if(cleanup.error)console.warn('[admin/product-image] Failed to clean unattached upload');
   }
   imageStatus.textContent=String(error?.message||'تعذر حفظ المنتج');
   toast('فشل الحفظ. راجع رسالة الصورة والبيانات.');
 }finally{
   submit.disabled=false;submit.textContent='حفظ المنتج';
 }
}
function editAdminProduct(id){
 const btn=$('[data-product-edit="'+CSS.escape(id)+'"]');if(!btn)return;
 supabaseClient.from('products').select('*').eq('id',id).single().then(({data,error})=>{
   if(error||!data){toast('تعذر تحميل المنتج');return}
   revokeAdminProductPreviewUrl();
   adminProductOriginalImage=safeProductImageUrl(data.image_url);
   adminProductRemoveImage=false;
   $('#adminProductImageFile').value='';
   $('#adminProductImageStatus').textContent=adminProductOriginalImage?'الصورة الحالية محفوظة؛ اختر صورة جديدة لاستبدالها.':'المنتج ما عنده صورة مضافة بعد.';
   $('#adminProductId').value=data.id;$('#adminProductKey').value=data.product_key||'';$('#adminProductName').value=data.name||'';$('#adminProductGame').value=data.game||'';$('#adminProductAmount').value=data.amount||1;$('#adminProductPrice').value=data.price||'';$('#adminProductSort').value=data.sort_order||0;$('#adminProductDescription').value=data.description||'';$('#adminProductActive').checked=!!data.active;
   updateAdminProductPreview();
   $('#adminProductForm').scrollIntoView({behavior:'smooth',block:'center'});
 });
}
$('#adminProductImageFile')?.addEventListener('change',adminProductFileChanged);
$('#adminProductImageRemove')?.addEventListener('click',()=>{
  $('#adminProductImageFile').value='';
  revokeAdminProductPreviewUrl();
  adminProductRemoveImage=true;
  $('#adminProductImageStatus').textContent='سيتم إزالة الصورة عند حفظ المنتج.';
  updateAdminProductPreview();
});
['adminProductName','adminProductGame','adminProductPrice','adminProductDescription'].forEach(id=>{
  document.getElementById(id)?.addEventListener('input',updateAdminProductPreview);
});
updateAdminProductPreview();
$('#openAdminDashboard')?.addEventListener('click',openAdminDashboard);
$('#refreshAdmin')?.addEventListener('click',loadAdminDashboard);
$('#adminCodeRefresh')?.addEventListener('click',()=>void loadAdminCodeDeliveries());
$('#refreshTraffic')?.addEventListener('click',loadStoreTrafficStats);
$('#saveAdminRobuxStock')?.addEventListener('click',saveAdminRobuxStock);
$('#cancelAdminProductEdit')?.addEventListener('click',clearAdminProductForm);
$('#adminProductForm')?.addEventListener('submit',saveAdminProduct);
$('#adminView')?.addEventListener('click',e=>{
  const code=e.target.closest('[data-code-action]');if(code){void reviewAdminCodeDelivery(code);return}
  const topup=e.target.closest('[data-topup-action]');if(topup){reviewTopup(topup.dataset.id,topup.dataset.topupAction);return}
  const order=e.target.closest('[data-order-action]');if(order){reviewPurchase(order.dataset.id,order.dataset.orderAction);return}
  const product=e.target.closest('[data-product-edit]');if(product)editAdminProduct(product.dataset.productEdit);
});
supabaseClient.auth.onAuthStateChange(()=>{setTimeout(refreshAdminAccess,0)});
setTimeout(refreshAdminAccess,0);

// Old admin.html and returning advanced reports link to this one protected hub.
(function restoreUnifiedAdminRoute(){
  if(new URLSearchParams(location.search).get('admin')!=='1')return;
  let opened=false;
  async function enter(){
    if(opened)return;
    try{
      const user=await currentUser();
      if(!user){switchView('account');return;}
      const {data,error}=await supabaseClient.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
      if(error||!data){switchView('account');return;}
      opened=true;
      await openAdminDashboard();
    }catch(e){console.warn('[admin] Could not open unified management',e)}
  }
  setTimeout(()=>void enter(),400);
  supabaseClient.auth.onAuthStateChange((event)=>{
    if(event==='SIGNED_IN'||event==='INITIAL_SESSION'){
      setTimeout(()=>void enter(),600);
    }
  });
})();

/* Account settings interactions */
(function(){
 const root=document.getElementById('accountModern');if(!root)return;
 const detail=document.getElementById('accountSettingsDetail');
 const show=html=>{detail.innerHTML=html;detail.classList.remove('hidden');detail.scrollIntoView({behavior:'auto',block:'nearest'})};
 async function editName(){const user=await currentUser();if(!user)return;const name=prompt('اكتب اسمك الجديد',document.getElementById('accountModernName')?.textContent||'');if(name===null)return;const cleaned=name.trim();if(cleaned.length<2||cleaned.length>60){toast('الاسم لازم يكون بين حرفين و60 حرف');return}const {error}=await supabaseClient.auth.updateUser({data:{full_name:cleaned}});if(error){toast('تعذر حفظ الاسم');return}toast('تم تحديث الاسم');renderAccount()}
 root.addEventListener('click',async function(e){
 const copy=e.target.closest('#accountCopyId');
 if(copy){
  const account=await currentUser();
  if(!account){toast('سجّل دخولك أولاً');return;}
  const {data,error}=await supabaseClient.from('wallet_accounts')
    .select('libyana_phone').eq('user_id',account.id).maybeSingle();
  const normalized=!error?normalizeStorePhoneInput(data?.libyana_phone):null;
  if(!normalized){toast('تعذر جلب رقم الحساب المسجّل. جرّب تحديث الصفحة.');return;}
  const identifier='0'+normalized;
  showRegisteredAccountNumber(account.id,normalized);
  try{
   if(!navigator.clipboard?.writeText)throw Error('clipboard_unavailable');
   await navigator.clipboard.writeText(identifier);
   toast('تم نسخ رقم هاتف الحساب','success',{detail:'الرقم جاهز للصق.'});
  }catch(_){
   toast('تعذّر نسخ رقم هاتف الحساب','error',{detail:'اضغط مطولًا على رقم الحساب لنسخه يدويًا.'});
  }
  return;
 }
 const edit=e.target.closest('#accountEditName');if(edit){editName();return}
 const btn=e.target.closest('[data-account-action]');if(!btn)return;
 const action=btn.dataset.accountAction;
 if(action==='personal'){openPersonalDetails();return}
 else if(action==='history'){if(window.L1017nAccountHistory?.open)void window.L1017nAccountHistory.open();else toast('تعذر تحميل سجل الشحن والمدفوعات. حدّث الصفحة.');return}
 else if(action==='verify'){if(typeof window.openPhoneRegistrationPage==='function')window.openPhoneRegistrationPage();else openPersonalDetails({focusPhone:true});return}
 else if(action==='change-phone'){if(typeof window.openPhoneChangePage==='function')window.openPhoneChangePage();else toast('خدمة تغيير رقم الهاتف غير متاحة. حدّث الصفحة.');return}
 else if(action==='notifications')show('<h3>الإشعارات والتنبيهات</h3><p>تابع حالة طلباتك من قسم طلباتي. إعدادات إشعارات الهاتف غير متاحة حالياً.</p><button type="button" id="detailOrders">فتح طلباتي</button>'),detail.querySelector('#detailOrders').onclick=()=>switchView('orders');
 else if(action==='help'){
   const links=root.querySelector('#accountSupportLinks');
   if(!links)return;
   links.hidden=!links.hidden;
   btn.setAttribute('aria-expanded',String(!links.hidden));
   return;
 }
 });
})();

/* Dedicated personal details screen: actual user name and phone, no city */
async function openPersonalDetails(options={}){
 let page=document.getElementById('personalDetailsPage');
 if(page&&page.classList.contains('visible')){
   if(options.focusPhone){if(typeof window.openPhoneVerificationPage==='function')window.openPhoneVerificationPage();else page.querySelector('#personalPhoneSection')?.scrollIntoView({behavior:'auto',block:'center'});}
   return;
 }
 // Local session is for immediate UI only. Saving data and SMS proof of
 // phone ownership continue through the server's authorization checks.
 const {data:localAuth}=await supabaseClient.auth.getSession();
 const user=localAuth?.session?.user||await currentUser();
 if(!user)return;
 const name=storeAccountDisplayName(user);
 if(!page){page=document.createElement('div');page.id='personalDetailsPage';document.body.appendChild(page)}
 page.innerHTML=
  '<div class="personal-page-shell">'+
   '<div class="personal-page-header"><button type="button" id="personalBack" aria-label="رجوع إلى حسابي">'+
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>'+
    '<div><small>إعدادات حسابك</small><h2>المعلومات الشخصية</h2></div></div>'+
   '<div class="personal-page-user"><div class="personal-page-avatar">'+escapeHtml(storeAccountInitial(name))+'</div>'+
    '<div><strong id="personalDisplayName">'+escapeHtml(name)+'</strong><span dir="ltr">'+escapeHtml(user.email||'')+'</span></div></div>'+
   '<div class="personal-page-group-heading"><h3>بيانات الحساب</h3><span>معلوماتك الخاصة</span></div>'+
   '<form id="personalDetailsForm"><div class="personal-page-fields">'+
    '<label for="personalFullName"><span>الاسم الكامل</span><input id="personalFullName" type="text" maxlength="60" minlength="2" required value="'+escapeHtml(name).replace(/"/g,'&quot;')+'"></label>'+
    '<label for="personalEmail"><span>البريد الإلكتروني</span><input id="personalEmail" type="email" readonly value="'+escapeHtml(user.email||'').replace(/"/g,'&quot;')+'"></label>'+
    '</div><button type="submit" class="personal-save">حفظ تغييرات الاسم</button><p id="personalSaveStatus" role="status" aria-live="polite"></p></form>'+
   '<section class="personal-phone-section" id="personalPhoneSection" aria-label="توثيق رقم الهاتف">'+
    '<div class="personal-phone-heading"><div class="personal-phone-icon" aria-hidden="true">'+
     '<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>'+
    '</div><div class="personal-phone-heading-text"><strong>رقم الهاتف والتوثيق</strong><span>تأكيد الرقم وتغييره برسالة SMS</span></div>'+
    '<span id="personalPhoneBadge" class="personal-phone-badge" role="status" aria-live="polite">جاري التحقق</span></div>'+
    '<div id="personalPhoneSlot" class="personal-phone-slot"></div>'+
    '<div class="personal-phone-security"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>'+
     '<span>توثيق الرقم مطلوب قبل الشراء. لا تشارك رمز التحقق مع أي شخص.</span></div>'+
   '</section>'+
  '</div>';
 try{window.L1017nPersonalPremium?.decorate(page,user,name)}catch(err){console.warn('[account/premium] Using standard profile layout',err)}
 try{window.GameboxEmailProfile?.attach(page,user)}catch(err){console.warn('[account/photo] Photo controls unavailable',err)}
 page.classList.add('visible');
 const slot=page.querySelector('#personalPhoneSlot');
 const gate=document.getElementById('accountPhoneGate');
 const otp=document.getElementById('resalaVerifyBox');
 if(gate){gate.classList.remove('hidden');slot.appendChild(gate)}
 if(otp)slot.appendChild(otp);
 if(!gate){
   slot.innerHTML='<p class="personal-phone-loading">جاري تحميل إعدادات رقم الهاتف…</p>';
   // First account render may still be loading. Do not block this screen.
   void renderAccount().then(()=>{
     if(!page.classList.contains('visible'))return;
     const foundGate=document.getElementById('accountPhoneGate');
     const foundOtp=document.getElementById('resalaVerifyBox');
     if(foundGate){
       foundGate.classList.remove('hidden');
       slot.replaceChildren(foundGate);
       if(foundOtp)slot.appendChild(foundOtp);
       if(typeof window.renderResalaOtp==='function')
         void Promise.resolve(window.renderResalaOtp(user)).catch(err=>console.warn('[personal/phone] Status refresh failed:',err));
     }else slot.textContent='تعذر تحميل الهاتف. حاول إغلاق الصفحة وفتحها.';
   }).catch(err=>{
     console.warn('[personal/phone] Unable to load account form',err);
     if(page.classList.contains('visible'))slot.textContent='تعذر تحميل الهاتف. حاول مرة ثانية.';
   });
 }
 const close=()=>{
   const oldGate=document.getElementById('accountPhoneGate');
   const oldOtp=document.getElementById('resalaVerifyBox');
   const profile=document.getElementById('signedInProfile');
   if(oldGate&&profile&&profile.parentNode){
     profile.insertAdjacentElement('afterend',oldGate);
     if(oldOtp)oldGate.insertAdjacentElement('afterend',oldOtp);
   }
   page.classList.remove('visible');
 };
 page.querySelector('#personalBack').onclick=close;
 page.querySelector('#personalDetailsForm').onsubmit=async e=>{
   e.preventDefault();
   const value=page.querySelector('#personalFullName').value.trim(),status=page.querySelector('#personalSaveStatus');
   if(value.length<2){status.textContent='الاسم لازم يكون حرفين على الأقل';return}
   const {error}=await supabaseClient.auth.updateUser({data:{full_name:value}});
   if(error){status.textContent='تعذر حفظ الاسم، حاول مرة ثانية';return}
   status.textContent='تم حفظ الاسم بنجاح';
   page.querySelector('#personalDisplayName').textContent=value;
   const avatarInitial=page.querySelector('.premium-avatar-initial');
   if(avatarInitial)avatarInitial.textContent=storeAccountInitial(value);
   else page.querySelector('.personal-page-avatar').textContent=storeAccountInitial(value);
   document.getElementById('accountModernName').textContent=value;
   paintGoldAccountIdentity(user,value);
   try{const updated=(await supabaseClient.auth.getUser()).data?.user;if(updated)renderGoogleHeaderAvatar(updated)}catch(_){}
   if(typeof window.loadLeaderboard==='function')void window.loadLeaderboard();
 };
 if(gate&&typeof window.renderResalaOtp==='function'){
   // Refresh status without waiting for SMS network response.
   void Promise.resolve(window.renderResalaOtp(user)).catch(e=>console.warn('[personal/verify] Unable to refresh status:',e));
 }
 if(options.focusPhone){if(typeof window.openPhoneVerificationPage==='function')window.openPhoneVerificationPage();else page.querySelector('#personalPhoneSection')?.scrollIntoView({behavior:'auto',block:'center'});}
}
window.openPersonalDetails=openPersonalDetails;

/* PUBG Mobile category selector — separate from Roblox checkout */
function openPubgCategories(){
 if(typeof window.renderPremiumPubg === "function") { window.renderPremiumPubg(); return; }
 const image='game-covers/pubg-battlefront.webp';
 let page=document.getElementById('pubgCategoryPage');
 if(!page){page=document.createElement('section');page.id='pubgCategoryPage';document.body.appendChild(page)}
 page.innerHTML='<button class="pubg-back" type="button" aria-label="رجوع">➜</button><div class="pubg-hero"><img src="'+image+'" alt="PUBG Mobile"><h1>PUBG Mobile</h1><span class="pubg-badge">▣ &nbsp; أكواد وبطاقات</span></div><div class="pubg-features"><span>'+uiIcon('user')+'<small>دعم متواصل</small></span><span>'+uiIcon('shield-check')+'<small>دفع آمن</small></span><span>'+uiIcon('key')+'<small>كود فوري</small></span></div><h2>اختر الفئة</h2><div class="pubg-category-grid">'+[['codes','أكواد'],['charge','نشحنها لك'],['offers','العروض']].map(([key,label])=>'<button type="button" class="pubg-category" data-pubg-category="'+key+'"><img src="'+image+'" alt=""><strong>'+label+'</strong></button>').join('')+'</div><div id="pubgCategoryResults" class="hidden"></div>';
 page.classList.add('visible');
 page.querySelector('.pubg-back').onclick=()=>{page.classList.remove('visible');page.querySelector('#pubgCategoryResults').classList.add('hidden')};
 page.querySelectorAll('[data-pubg-category]').forEach(btn=>btn.onclick=()=>{
 const key=btn.dataset.pubgCategory,box=page.querySelector('#pubgCategoryResults');
 const all=products.filter(p=>/pubg|ببجي/i.test([p.game,p.name,p.product_key].join(' ')));
 const filtered=all.filter(p=>{const t=[p.name,p.product_key].join(' ').toLowerCase();const isOffer=/عرض|offer|promo|خصم/.test(t);const isCode=/كود|code|بطاق[ةه]|card|redeem|voucher/.test(t);return key==='offers'?isOffer:key==='codes'?isCode&&!isOffer:!isOffer&&!isCode});
 box.classList.remove('hidden');box.innerHTML='<h3>'+btn.querySelector('strong').textContent+'</h3>'+(filtered.length?filtered.map(p=>'<div class="pubg-item"><strong>'+escapeHtml(p.name)+'</strong><span>'+Number(p.price||0).toFixed(2)+' د.ل</span><button type="button" class="btn btn-primary" data-pubg-instant-buy="'+escapeHtml(p.id)+'">شراء واستلام الكود</button></div>').join(''):'<p class="pubg-empty">ما فيش باقات متاحة في هالفئة حالياً.</p>');
 box.querySelectorAll('[data-pubg-instant-buy]').forEach(b=>b.onclick=()=>{const p=filtered.find(x=>String(x.id)===b.dataset.pubgInstantBuy);if(p&&window.openInstantCodeCheckout)window.openInstantCodeCheckout(p.id,p.name,p.price)});
 box.scrollIntoView({behavior:'smooth',block:'nearest'});
 });
}
