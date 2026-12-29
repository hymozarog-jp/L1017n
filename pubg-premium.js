/* L1017n · Premium PUBG Mobile page. Presentation only; purchases use the existing secured RPC. */
(function () {
  "use strict";

  const PAGE_ID = "pubgCategoryPage";
  const PUBG_ART = "game-covers/pubg-battlefront.webp";
  const PACKAGE_ART = {codes:"game-covers/packages/pubg-codes.webp",charge:"game-covers/packages/pubg-charge.webp"};
  const CATEGORIES = [
    { key: "codes", title: "أكواد الشحن", latin: "REDEEM CODES", visual: "UC", subtitle: "استلم الكود بعد الشراء" },
    { key: "charge", title: "شحن عن طريق ID", latin: "DIRECT TOP-UP", visual: "+", subtitle: "اشحن الشدات إلى UID" },
    { key: "offers", title: "عروض ببجي", latin: "PUBG OFFERS", visual: "UC", subtitle: "عروض المورد المتاحة" }
  ];

  let lastFocused = null;
  let currentCategory = "codes";
  let stockFilter = "all";
  let pubgCatalog = [];
  let catalogReady = false;
  let catalogError = "";
  let catalogRequest = 0;
  let primecardLive = false;

  function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  function reducedMotion() {
    return !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function allPubgProducts() {
    // Source of truth: the live products API. Do not depend on the separate
    // legacy global products array, which can still be empty when PUBG opens.
    return pubgCatalog;
  }
  async function fetchPubgProducts(root, quiet = false) {
    const requestId=++catalogRequest;
    if(!quiet){
      catalogReady=false;
      root.querySelectorAll("[data-pubg-count]").forEach(label=>{label.textContent="جاري التحميل…";});
      if(root.classList.contains("pubg-inner-page"))setCategory(root,currentCategory,false);
    }
    catalogError="";
    const controller=new AbortController();
    const deadline=setTimeout(()=>controller.abort(),8000);
    const refresh=()=> {
      if(!root.isConnected||!root.classList.contains("visible")||requestId!==catalogRequest)return;
      root.querySelectorAll("[data-pubg-category]").forEach(button=>{
        const label=button.querySelector("[data-pubg-count]");
        if(label)label.textContent=catalogError?"تعذر تحديث الباقات":countLabel(categoryProducts(button.dataset.pubgCategory).filter(canBuyPubg).length);
      });
      if (root.classList.contains("pubg-inner-page")) setCategory(root,currentCategory,false);
    };
    try {
      if(typeof supabaseClient==="undefined")throw new Error("خدمة المنتجات غير جاهزة");
      const supplier=await supabaseClient.rpc("primecard_catalog").abortSignal(controller.signal);
      if(requestId!==catalogRequest)return;
      if(!supplier.error && Array.isArray(supplier.data)){
        primecardLive=true;
        pubgCatalog=supplier.data.filter(p=>/^pubg-(code|id|offer)-[0-9]+$/.test(p.sku)&&["pubg-codes","pubg-topup","pubg-offers"].includes(p.category)&&Number(p.price_libyana)>0).map(p=>({...p,id:p.sku,source:"primecard",name:pubgName(p),price:Number(p.price_libyana),available:p.sales_enabled===true||p.wait_for_funds===true}));
        catalogReady=true;
        refresh();return;
      }
      throw new Error("supplier_catalog_unavailable");
    } catch(error) {
      if(requestId!==catalogRequest)return;
      pubgCatalog=[];
      primecardLive=false;
      catalogReady=true;
      catalogError="تعذّر الاتصال بخدمة باقات ببجي. أعد المحاولة بعد قليل.";
      console.warn("[pubg] Live catalog loading failed",error);
      refresh();
    } finally {
      clearTimeout(deadline);
    }
  }
  function pubgName(p) {
    if(p.category==="freefire-topup")return p.amount+" جوهرة";
    return p.category==="pubg-offers"?(["pubg-offer-4980","pubg-offer-4984","pubg-offer-4987","pubg-offer-4990"].includes(p.sku)?"PUBG Prime":"PUBG Prime Plus")+" · "+p.amount+" شهر":p.amount+" UC";
  }
  function categoryFor(p) {
    return ({"freefire-topup":"charge","pubg-codes":"codes","pubg-topup":"charge","pubg-offers":"offers"})[p.category]||"offers";
  }
  function categoryProducts(key) {
    return allPubgProducts().filter((p) => categoryFor(p) === key);
  }
  function productImageSrc(value){
    const image=String(value||'');
    const prefix='https://cmtxsjlehjworqypbxjz.supabase.co/storage/v1/object/public/l1017n-product-images/products/';
    return image.startsWith(prefix)&&/^[a-z0-9_/-]+\.(?:png|jpe?g|webp)$/i.test(image.slice(prefix.length))?image:'';
  }
  function countLabel(count) {
    return count + " باقة قابلة للطلب";
  }
  function canBuyPubg(product) {
    return product.source==="primecard"&&(product.sales_enabled===true||product.wait_for_funds===true);
  }

  function page() {
    let element = document.getElementById(PAGE_ID);
    if (!element) {
      element = document.createElement("section");
      element.id = PAGE_ID;
      document.body.appendChild(element);
    }
    return element;
  }
  function productCard(product) {
    const name = safe(product.name || "شدات PUBG Mobile");
    const price = Number(product.price);
    const mode = categoryFor(product);
    const available = canBuyPubg(product);
    const delivery = {codes:"كود رقمي", charge:"شحن مباشر · UID", offers:"عرض ببجي"}[mode];
    const amount = Number(product.amount);
    const freefire=product.category==="freefire-topup";
    const ucArt = (mode === "codes" || mode === "charge") && Number.isSafeInteger(amount) && amount > 0;
    const art = freefire ? '<svg class="pubg-uc-art" viewBox="0 0 503 503" aria-hidden="true" focusable="false"><image href="freefire-gems-cover.svg?v=20261229" width="503" height="503"/><text x="251.5" y="435" text-anchor="middle" direction="ltr" font-family="Arial,sans-serif" font-size="80" font-weight="900" fill="#fff">'+amount+'</text></svg>' : ucArt ? '<svg class="pubg-uc-art" viewBox="0 0 503 503" aria-hidden="true" focusable="false"><image href="pubg-uc-package-cover.svg?v=20261227" width="503" height="503"/><text x="251.5" y="428" text-anchor="middle" direction="ltr" font-family="Arial,sans-serif" font-size="'+(amount>=10000?73:91)+'" font-weight="900" fill="#fff6e6" stroke="#42254f" stroke-width="3" paint-order="stroke fill">'+amount+'</text></svg>' : '<img class="pubg-pack-cover-image" src="'+safe(PACKAGE_ART[mode] || PUBG_ART)+'" alt="" loading="lazy" decoding="async">';
    return '<article class="pubg-pack pubg-pack-detailed" data-fav-id="' + safe(product.id || product.name || "") + '">'
      + '<div class="pubg-pack-cover">' + art
      + (available ? '' : '<span class="pubg-stock-badge">غير متوفر</span>') + '</div>'
      + '<div class="pubg-pack-headline"><span class="pubg-pack-kind">' + delivery + '</span><h3 class="pubg-pack-name">' + name + '</h3>'
      + '</div><div class="pubg-pack-bottom"><div class="ll-pack-meta"><div class="pubg-price"><strong>'
      + (Number.isFinite(price) && price > 0 ? price.toFixed(2) + ' <span>د.ل</span>' : 'قيد التحديث')
      + '</strong></div><small class="ll-stock-state" data-available="' + available + '">' + (product.sales_enabled?'متوفر':product.wait_for_funds?'بانتظار التنفيذ':'غير متوفر') + '</small></div>'
      + (available
        ? '<button type="button" class="pubg-buy" data-pubg-buy="' + safe(product.id) + '" aria-label="شراء ' + name + '">' + (product.wait_for_funds&&!product.sales_enabled?"اطلب الآن":"شراء الآن") + '</button>'
        : '<button type="button" class="pubg-buy" disabled>غير متوفر</button>')
      + '</div></article>';
  }
  let purchasing=false;
  async function openPubgAccountCheckout(product) {
    if(purchasing)return;
    const session=await supabaseClient.auth.getSession();
    const uid=session?.data?.session?.user?.id;
    if(!uid){closePremiumPubg();if(typeof switchView==="function")switchView("account");return;}
    let p;
    try{const quote=await supabaseClient.rpc("primecard_catalog");
      if(quote.error)throw quote.error;
      p=quote.data.find(x=>x.sku===product.sku&&x.category===product.category);
    }catch{}
    if(!p||!(p.sales_enabled||p.wait_for_funds)){
      window.alert("الباقة غير متاحة الآن. لم يخصم أي رصيد.");return;
    }
    document.getElementById("pubgAccountCheckoutOverlay")?.remove();
    const freefire=p.category==="freefire-topup";
    const direct=p.delivery_type==="instant_topup", waiting=p.wait_for_funds===true&&!p.sales_enabled, price=Number(p.price_libyana);
    const overlay=document.createElement("section");overlay.id="pubgAccountCheckoutOverlay";overlay.dir="rtl";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
    overlay.innerHTML='<div class="pubg-account-checkout"><button type="button" class="pubg-account-close" aria-label="إغلاق">×</button><img class="pubg-checkout-product-image" src="'+(freefire?'freefire-gems-cover.svg':'pubg-uc-package-cover.svg')+'" alt=""><h2>'+safe(pubgName(p))+'</h2><p>الدفع من محفظة ليبيانا فقط · برايم كارد</p><div class="pubg-account-summary"><span>السعر</span><strong>'+price.toFixed(2)+' د.ل</strong></div>'+
    (direct?'<label>معرف لاعب '+(freefire?'فري فاير':'ببجي')+' (UID)<input id="pubgCheckoutUID" inputmode="numeric" maxlength="20" autocomplete="off" dir="ltr" placeholder="معرف اللاعب"></label><label class="pc-consent"><input type="checkbox" id="pubgVerifyConsent">أوافق على إرسال معرف اللاعب للمورد للتحقق والشحن.</label><button type="button" id="pubgVerify" class="pubg-account-confirm">تحقق من الحساب</button><p id="pubgVerified" role="status"></p>':'<label class="pc-consent"><input type="checkbox" id="pubgVerifyConsent">أوافق على شراء الكود واستلامه في طلباتي.</label>')+
    (waiting?'<p class="pc-note">سيتم خصم السعر بعد موافقتك. إذا لم يبدأ التنفيذ خلال 30 دقيقة يرجع الرصيد تلقائياً.</p><label class="pc-consent"><input type="checkbox" id="pubgWait">أوافق على الانتظار حتى 30 دقيقة.</label>':'')+
    '<button type="button" id="pubgPay" class="pubg-account-confirm" disabled>تأكيد الطلب · '+price.toFixed(2)+' د.ل</button><p id="pubgAccountStatus" role="status"></p><button type="button" class="pubg-account-orders" hidden>فتح طلباتي</button></div>';
    document.body.appendChild(overlay);document.body.classList.add("pubg-account-checkout-open");
    const q=s=>overlay.querySelector(s), close=()=>{if(!purchasing){overlay.remove();document.body.classList.remove("pubg-account-checkout-open");}};
    q(".pubg-account-close").onclick=close;overlay.onclick=e=>{if(e.target===overlay)close();};
    const buy=q("#pubgPay"), msg=q("#pubgAccountStatus"), check=q("#pubgVerifyConsent"), wait=q("#pubgWait"), input=q("#pubgCheckoutUID"), orders=q(".pubg-account-orders");
    let verified="",expires=0,locked=false,checking=false;
    const update=()=>{buy.disabled=locked||purchasing||!check.checked||(waiting&&!wait.checked)||(direct&&(verified!==input.value.trim()||Date.now()>=expires));};
    check.onchange=()=>{if(!check.checked){verified="";expires=0;}update();};if(wait)wait.onchange=update;
    if(direct){
      input.oninput=()=>{verified="";expires=0;q("#pubgVerified").textContent="";update();};
      q("#pubgVerify").onclick=async()=>{
        const player=input.value.trim(),v=q("#pubgVerified");if(checking||locked)return;
        if(!/^[0-9]{5,20}$/.test(player)||!check.checked){v.textContent="أدخل معرف اللاعب ووافق على التحقق.";return;}
        checking=true;verified="";expires=0;update();v.textContent="جاري التحقق…";
        try{const r=await supabaseClient.functions.invoke(freefire?"l1017n-primecard-freefire-verify":"l1017n-primecard-pubg-verify",{body:{category:p.category,username:player,consent:true}});
          if(input.value.trim()!==player||!check.checked||!overlay.isConnected)return;
          if(r.error||r.data?.valid!==true||r.data.username!==player){v.textContent="تعذر التحقق من الحساب. تأكد من المعرف وحاول مجدداً.";return;}
          verified=player;expires=Date.now()+Math.min(300,Number(r.data.expires_in)||300)*1000;v.textContent="✓ تم التحقق من الحساب"+(r.data.display_name?" · "+r.data.display_name:"");setTimeout(update,300000);
        }catch{v.textContent="تعذر التحقق الآن.";}finally{checking=false;update();}
      };
    }
    orders.onclick=()=>{close();closePremiumPubg();if(typeof switchView==="function")switchView("orders");};
    buy.onclick=async()=>{
      update();if(buy.disabled||locked)return;
      const current=await supabaseClient.auth.getSession();if(current?.data?.session?.user?.id!==uid){msg.textContent="سجّل دخولك مرة أخرى.";return;}
      update();if(buy.disabled||locked)return;
      const keyName="primecard-pending:"+uid+":"+p.sku;let key;
      try{key=localStorage.getItem(keyName)||crypto.randomUUID();localStorage.setItem(keyName,key);}catch{msg.textContent="تعذر تأكيد الطلب بأمان.";return;}
      purchasing=true;locked=true;update();[check,wait,input,q("#pubgVerify")].filter(Boolean).forEach(x=>x.disabled=true);msg.textContent="جاري تأكيد الطلب…";
      try{const r=await supabaseClient.rpc(waiting?"primecard_checkout_wait":"primecard_checkout",{p_sku:p.sku,p_client:key,p_price:price,p_recipient:direct?verified:null,p_consent:true,...(waiting?{p_wait_consent:true}:{})});
        if(r.error||!r.data?.order_id)throw r.error||Error("unconfirmed");
        localStorage.removeItem(keyName);buy.textContent="تم استلام الطلب";msg.textContent=r.data.waiting_funds?"طلبك بانتظار التنفيذ. تابع طلباتي.":"تم الدفع، تابع التنفيذ في طلباتي.";
      }catch(e){msg.textContent="لم نتأكد من الطلب. راجع طلباتي قبل المحاولة من جديد.";buy.textContent="راجع طلباتك";}
      finally{purchasing=false;orders.hidden=false;update();}
    };
    update();
  }

  function paintOffers(panel, key) {
    const list = categoryProducts(key);
    const available = list.filter(canBuyPubg);
    const unavailable = list.filter(product => !canBuyPubg(product));
    const sections = {all:list, available, unavailable};
    const visible = list;
    const labels = {all:"الكل", available:"متوفر", unavailable:"غير متوفر"};
    const filters = ''; // Display every package; redundant stock filter UI removed.
    panel.innerHTML = '<div class="pubg-results-heading"><div><h2>'
      + safe(CATEGORIES.find(category => category.key === key).title) + '</h2></div></div>' + (catalogReady&&!catalogError?'<small class="ll-stock-count ll-list-count">'+countLabel(available.length)+'</small>':'')
      + (!catalogReady
        ? '<div class="pubg-empty-state" role="status"><strong>جاري تحميل باقات ببجي…</strong></div>'
        : catalogError
        ? '<div class="pubg-empty-state" role="alert"><strong>' + safe(catalogError) + '</strong><button type="button" class="pubg-retry-catalog">إعادة المحاولة</button></div>'
        : filters + (visible.length && !available.length ? '<p class="pubg-supplier-paused" role="status">الشراء غير متاح حاليًا. ستظهر الأسعار عند تحديث المورد.</p>' : '') + (visible.length
          ? '<div class="pubg-packages">' + visible.map(productCard).join("") + '</div>'
          : '<p class="pubg-empty-state">' + (primecardLive && !list.length ? 'لا توجد باقات في هذه الفئة حاليًا.' : 'لا توجد باقات تطابق الفلتر.') + '</p>'));

    panel.querySelectorAll("[data-pubg-stock]").forEach(button => {
      button.addEventListener("click", () => {
        const selected = button.dataset.pubgStock;
        if (selected === stockFilter) return;
        stockFilter = selected;
        paintOffers(panel, key);
        panel.querySelector('[data-pubg-stock="' + selected + '"]')?.focus({preventScroll:true});
      });
    });
    panel.querySelector(".pubg-retry-catalog")?.addEventListener("click",()=>{
      void fetchPubgProducts(document.getElementById(PAGE_ID));
    });
    panel.querySelectorAll("[data-pubg-buy]").forEach((button) => {
      button.addEventListener("click", () => {
        const selected = list.find((p) => String(p.id) === button.dataset.pubgBuy);
        if (!selected || !canBuyPubg(selected)) return;
        void openPubgAccountCheckout(selected);
      });
    });
  }
  // Same two-screen experience as Roblox: categories first, packages on a separate inner screen.
  function showPubgCategories(root, scroll = 0) {
    root.classList.remove("pubg-inner-page", "pubg-codes-page", "pubg-charge-page", "pubg-offers-page");
    root.querySelectorAll("[data-pubg-category]").forEach(button => {
      button.classList.remove("selected");
      button.setAttribute("aria-pressed","false");
    });
    const heading=root.querySelector("[data-pubg-title]");
    if(heading)heading.textContent="ببجي موبايل";
    const back=root.querySelector("[data-pubg-close]");
    if(back){
      back.setAttribute("aria-label","العودة إلى المتجر");
      const label=back.querySelector("[data-pubg-back-label]");
      if(label)label.textContent="رجوع";
    }
    root.querySelector("#pubgCategoryResults")?.setAttribute("aria-hidden","true");
    root.scrollTop=scroll;
  }
  function setCategory(root, key, shouldScroll = true) {
    if(!CATEGORIES.some(item => item.key === key)) return;
    if (shouldScroll) stockFilter = "all";
    currentCategory = key;
    root.classList.add("pubg-inner-page");
    root.classList.toggle("pubg-codes-page",key==="codes");
    root.classList.toggle("pubg-charge-page",key==="charge");
    root.classList.toggle("pubg-offers-page",key==="offers");
    root.querySelectorAll("[data-pubg-category]").forEach(button => {
      const active=button.dataset.pubgCategory === key;
      button.classList.toggle("selected",active);
      button.setAttribute("aria-pressed",String(active));
    });
    const heading=root.querySelector("[data-pubg-title]");
    if(heading)heading.textContent=key==="codes"?"أكواد الشحن":key==="offers"?"عروض ببجي":"شحن عن طريق ID";
    const back=root.querySelector("[data-pubg-close]");
    if(back){
      back.setAttribute("aria-label","رجوع إلى أقسام ببجي");
      const label=back.querySelector("[data-pubg-back-label]");
      if(label)label.textContent="رجوع";
    }
    const panel=root.querySelector("#pubgCategoryResults");
    if(!panel) return;
    panel.removeAttribute("aria-hidden");
    paintOffers(panel,key);
    panel.classList.remove("pubg-results-enter");
    void panel.offsetWidth;
    panel.classList.add("pubg-results-enter");
    if(shouldScroll)root.scrollTop=0;
  }
  function closePremiumPubg() {
    const root = document.getElementById(PAGE_ID);
    if (!root || !root.classList.contains("visible")) return;
    root.classList.remove("visible");
    ++catalogRequest; // Ignore any late response after closing.
    root.setAttribute("aria-hidden", "true");
    document.body.classList.remove("pubg-premium-open");
    if (lastFocused && lastFocused.isConnected) lastFocused.focus({ preventScroll: true });
  }

  function openPremiumPubg() {
    lastFocused = document.activeElement;
    const root = page();
    root.dataset.game="pubg";
    currentCategory="codes";
    stockFilter="all";
    catalogReady=false;
    catalogError="";
    primecardLive=false;
    pubgCatalog=[];
    root.className = "pubg-premium visible";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "متجر ببجي موبايل");
    root.removeAttribute("aria-hidden");
    root.innerHTML = '<div class="pubg-shell">'
      + '<header class="pubg-topbar"><div class="pubg-brand" data-pubg-title>ببجي موبايل</div>'
      + '<button class="pubg-close" type="button" data-pubg-close aria-label="العودة إلى المتجر"><span aria-hidden="true">←</span> <span data-pubg-back-label>رجوع</span></button></header>'
      + '<section class="pubg-hero" aria-labelledby="pubgHeroTitle">'
      + '<div class="pubg-hero-copy"><span class="pubg-kicker"><i></i> L1017N / PUBG MOBILE</span>'
      + '<h1 id="pubgHeroTitle">PUBG <span>MOBILE</span></h1>'
      + '<p class="pubg-hero-title-ar">عالم الشدات في مكان واحد.</p>'
      + '<p class="pubg-hero-description">اختار أكواد الشحن، أو الشحن على معرف اللاعب UID.</p>'
      + '</div><div class="pubg-hero-visual"><div class="pubg-hero-halo"></div>'
      + '<img src="game-covers/pubg-battlefront.webp" alt="صورة ببجي موبايل" loading="eager" decoding="async"></div>'
      + '</section>'
      + '<div class="pubg-reference-features" aria-label="خطوات الطلب">'
      + '<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4V5zM9 8v2m0 4v2"/></svg><small>اختار الباقة</small></span>'
      + '<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h17v14H3zM3 6V4h14v2M15 11h6v5h-6z"/></svg><small>دفع بالمحفظة</small></span>'
      + '<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v4H8zM8 5H5v16h14V5h-3M8 14l3 3 5-6"/></svg><small>تابع طلبك</small></span>'
      + '</div>'
      + '<section class="pubg-category-section" aria-label="طرق شحن ببجي">'
      + '<div class="pubg-section-label"><div><h2>شدات ببجي</h2></div></div>'
      + '<div class="pubg-choice-grid" role="group" aria-label="خيارات شحن ببجي">'
      + CATEGORIES.map(item =>
        '<button type="button" class="pubg-choice pubg-choice-' + item.key + '" data-pubg-category="' + item.key + '" aria-pressed="false">'
        + '<span class="pubg-choice-art pubg-choice-art-' + item.key + '" aria-hidden="true">'
        + '<img class="pubg-choice-battle" src="'+safe(PACKAGE_ART[item.key]||PUBG_ART)+'" alt="" loading="lazy" decoding="async">'
        + '</span>'
        + '<span class="pubg-choice-info"><strong>' + item.title + '</strong>'
        + '<small class="pubg-package-count ll-stock-count"><span data-pubg-count>جاري التحميل…</span></small></span>'
        + '</button>').join("")
      + '</div></section>'
      + '<div id="pubgCategoryResults" class="pubg-results" aria-live="polite" aria-hidden="true"></div>'
      + '<footer class="pubg-footer"><span>L1017N STORE</span><span>اختر طريقة الشحن المناسبة لحسابك.</span></footer>'
      + '</div>';

    document.body.classList.add("pubg-premium-open");
    root.scrollTop = 0;
    let categoryButton, categoryScroll = 0;
    const back = root.querySelector("[data-pubg-close]");
    back.addEventListener("click", () => {
      if(root.classList.contains("pubg-inner-page")){
        showPubgCategories(root, categoryScroll);
        categoryButton?.focus({preventScroll:true});
      } else closePremiumPubg();
    });
    root.querySelectorAll("[data-pubg-category]").forEach(button => {
      button.addEventListener("click", () => {
        categoryButton = button;
        categoryScroll = root.scrollTop;
        setCategory(root, button.dataset.pubgCategory);
        back.focus({preventScroll:true});
      });
    });
    root.onkeydown = event => {
      if(event.key === "Escape" && !event.defaultPrevented){
        event.preventDefault();
        back.click();
      }
    };
    setCategory(root,"codes",false);
    showPubgCategories(root);
    void fetchPubgProducts(root);
    root.querySelector("[data-pubg-close]").focus({ preventScroll: true });
  }

  async function fetchFreeFire(root){
    const token=++catalogRequest;
    const result=root.querySelector("#pubgCategoryResults");
    result.innerHTML='<div class="pubg-empty-state" role="status">جاري تحميل باقات فري فاير…</div>';
    try{
      const r=await supabaseClient.rpc("primecard_catalog");
      if(token!==catalogRequest||root.dataset.game!=="freefire"||!root.classList.contains("visible"))return;
      if(r.error||!Array.isArray(r.data))throw Error("catalog");
      const list=r.data.filter(p=>p.category==="freefire-topup"&&/^freefire-id-(100|210|530|1080|2200)$/.test(p.sku)&&Number(p.price_libyana)>0).map(p=>({...p,id:p.sku,name:pubgName(p),price:Number(p.price_libyana),source:"primecard"})).sort((a,b)=>a.amount-b.amount);
      result.innerHTML='<div class="pubg-results-heading"><div><h2>جواهر فري فاير</h2><p>شحن مباشر إلى معرف اللاعب (ID)</p></div></div>'+ (list.length?'<div class="pubg-packages">'+list.map(productCard).join("")+'</div>':'<p class="pubg-empty-state">الباقات غير متاحة حاليًا.</p>');
      result.querySelectorAll("[data-pubg-buy]").forEach(b=>b.onclick=()=>{const p=list.find(x=>x.sku===b.dataset.pubgBuy);if(p&&canBuyPubg(p))void openPubgAccountCheckout(p);});
    }catch(e){
      if(token!==catalogRequest)return;
      result.innerHTML='<div class="pubg-empty-state" role="alert">تعذر تحميل الباقات. <button type="button" class="pubg-retry-catalog">إعادة المحاولة</button></div>';
      result.querySelector("button").onclick=()=>void fetchFreeFire(root);
    }
  }
  function openFreeFire(){
    lastFocused=document.activeElement;
    const root=page();
    root.dataset.game="freefire";
    root.className="pubg-premium visible pubg-inner-page pubg-charge-page";
    root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");root.setAttribute("aria-label","متجر فري فاير");
    root.removeAttribute("aria-hidden");
    root.innerHTML='<div class="pubg-shell"><header class="pubg-topbar"><div class="pubg-brand">فري فاير</div><button class="pubg-close" type="button" data-pubg-close>رجوع ←</button></header><div id="pubgCategoryResults" class="pubg-results" aria-live="polite"></div></div>';
    root.querySelector("[data-pubg-close]").onclick=closePremiumPubg;
    root.onkeydown=e=>{if(e.key==="Escape")closePremiumPubg();};
    document.body.classList.add("pubg-premium-open");root.scrollTop=0;
    void fetchFreeFire(root);root.querySelector("[data-pubg-close]").focus({preventScroll:true});
  }
  window.openFreeFireStore=openFreeFire;

  setInterval(() => {
    const root=document.getElementById(PAGE_ID);
    if(root?.classList.contains("visible")&&!document.hidden){if(root.dataset.game==="freefire"){if(!document.getElementById("pubgAccountCheckoutOverlay"))void fetchFreeFire(root);}else void fetchPubgProducts(root,true);}
  },60000);
  window.renderPremiumPubg = openPremiumPubg;
  window.closePremiumPubg = closePremiumPubg;
})();
