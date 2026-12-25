/* L1017n PlayStation cards from the server-verified Prime Card catalog. */
(function () {
  'use strict';
  const db = () => typeof supabaseClient !== 'undefined' ? supabaseClient : null;
  const regionMeta={us:['أمريكا','USD','🇺🇸'],sa:['السعودية','SAR','🇸🇦'],ae:['الإمارات','AED','🇦🇪'],tr:['تركيا','TRY','🇹🇷'],gb:['المملكة المتحدة','GBP','🇬🇧'],fr:['فرنسا','EUR','🇫🇷'],kw:['الكويت','USD','🇰🇼'],qa:['قطر','USD','🇶🇦'],bh:['البحرين','USD','🇧🇭'],om:['عُمان','USD','🇴🇲'],lb:['لبنان','USD','🇱🇧'],ca:['كندا','CAD','🇨🇦'],in:['الهند','INR','🇮🇳'],pl:['بولندا','PLN','🇵🇱']};
  const supportedRegions=Object.values(regionMeta).map(x=>x[0]);
  let root, entries = [], selectedRegion = null, regionScroll = 0, requestSeq = 0;
  const el = (tag, cls, label) => { const n = document.createElement(tag); if (cls) n.className = cls; if (label !== undefined) n.textContent = label; return n; };
  const cardArt = 'game-covers/psn-user-card.webp';
  const money = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v).toFixed(2) + ' د.ل' : 'السعر غير متاح';
  const flags = [['أمريك','🇺🇸'],['USA','🇺🇸'],['US','🇺🇸'],['سعود','🇸🇦'],['SA','🇸🇦'],['إمارات','🇦🇪'],['AE','🇦🇪'],['تركي','🇹🇷'],['TR','🇹🇷'],['بريطان','🇬🇧'],['UK','🇬🇧'],['GB','🇬🇧'],['كويت','🇰🇼'],['قطر','🇶🇦'],['بحرين','🇧🇭'],['كند','🇨🇦'],['ألمان','🇩🇪'],['فرنس','🇫🇷'],['أسترال','🇦🇺'],['يابان','🇯🇵']];
  function countryFlag(label){return Object.values(regionMeta).find(x=>x[0]===label)?.[2]||'🎮';}
  function mount() {
    if (root) return;
    root = el('section', 'psn-screen');
    root.id = 'psnStoreScreen';
    root.dir = 'rtl'; root.hidden = true;
    root.setAttribute('role','dialog'); root.setAttribute('aria-modal','true'); root.setAttribute('aria-label','بطاقات بلايستيشن');
    root.innerHTML = '<div class="psn-wrap"><header class="psn-head"><button type="button" class="psn-back" aria-label="رجوع">→</button><div><p class="psn-eyebrow">PLAYSTATION STORE</p><h1 class="psn-title">بطاقات بلايستيشن</h1><p class="psn-sub">اختر دولة حسابك · الدفع برصيد ليبيانا</p></div><span class="psn-mark"><img src="game-covers/psn-user-card.webp" alt="" aria-hidden="true"></span></header><p class="psn-region-warning">مهم: البطاقة تعمل فقط مع دولة حساب PlayStation المطابقة. تأكد من الريجن قبل تأكيد الطلب.</p><div class="psn-tools" hidden aria-hidden="true"><input class="psn-search" type="hidden" value=""><input class="psn-only" type="checkbox" hidden></div><p class="psn-status" role="status" aria-live="polite">جاري تحميل بطاقات المورد…</p><div class="psn-regions"></div><div class="psn-list" hidden><h2 class="psn-region-title"></h2><small class="ll-stock-count ll-list-count" data-psn-count></small><div class="psn-products"></div></div><p class="psn-foot">الأسعار بالدينار الليبي. يُراجع السعر والمخزون مباشرة عند الشراء. الكود يظهر في طلباتي بعد تسليم المورد.</p></div>';
    document.body.append(root);
    root.querySelector('.psn-back').onclick = goBack;
    root.querySelector('.psn-search').oninput = draw;
    root.querySelector('.psn-only').onchange = draw;
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        goBack();
      }
    });
  }
  function open() {
    mount();
    root.hidden = false;
    document.body.classList.add('psn-open');
    selectedRegion = null;
    root.querySelector('.psn-search').value = '';
    root.querySelector('.psn-only').checked = false;
    root.scrollTop = 0; root.querySelector('.psn-back').focus({ preventScroll:true });
    draw();
    void reload();
  }
  function goBack() {
    if (!selectedRegion) {
      close();
      return;
    }
    const previousRegion = selectedRegion;
    selectedRegion = null;
    draw();
    root.scrollTop = regionScroll;
    [...root.querySelectorAll('.psn-region')].find(button => button.dataset.region === previousRegion)
      ?.focus({preventScroll:true});
  }
  function close() {
    if (!root) return;
    root.hidden = true;
    document.body.classList.remove('psn-open');
    requestSeq++;
    document.querySelector('[data-ll-game="psn"], [data-game-open="psn"]')?.focus({preventScroll:true});
  }
  function draw() {
    if (!root || root.hidden) return;
    const regions = root.querySelector('.psn-regions');
    const list = root.querySelector('.psn-list');
    const items = root.querySelector('.psn-products');
    const query = root.querySelector('.psn-search').value.trim().toLocaleLowerCase();
    const only = root.querySelector('.psn-only').checked;
    regions.replaceChildren(); items.replaceChildren();
    root.querySelector('.psn-back').setAttribute('aria-label', selectedRegion ? 'العودة إلى دول بلايستيشن' : 'العودة إلى المتجر');
    const filtered = entries.filter(p => (!only || p.available) && (p.name+' '+p.region).toLocaleLowerCase().includes(query));
    const keys = supportedRegions.filter(region => filtered.some(product => product.region === region));
    if (!selectedRegion) {
      list.hidden = true;
      regions.hidden = false;
      for (const region of keys) {
        const b = el('button','psn-region');
        b.type = 'button'; const flag = el('span','psn-flag',countryFlag(region));
        const thumb = el('img','psn-region-thumb'); thumb.src=cardArt; thumb.alt=''; thumb.decoding='async'; thumb.loading='lazy';
        const cover = el('span','psn-region-art'); cover.append(thumb, flag);
        const meta = el('span','psn-region-meta');
        const available = filtered.filter(p=>p.region===region&&p.available).length;
        meta.append(el('strong','','بلايستيشن '+region),el('small','ll-stock-count',available+' باقة متوفرة'));
        const footer=el('span','psn-region-footer'); footer.append(meta,el('span','psn-arr','←'));
        b.append(cover, footer);
        b.dataset.region = region;
        b.onclick = () => {
          regionScroll = root.scrollTop;
          selectedRegion = region;
          draw();
          root.scrollTop = 0;
          root.querySelector('.psn-back').focus({preventScroll:true});
        };
        regions.append(b);
      }
    } else {
      list.hidden = false;
      regions.hidden = true;
      root.querySelector('.psn-region-title').textContent = countryFlag(selectedRegion)+' بلايستيشن '+selectedRegion;
      const regionProducts = filtered.filter(p=>p.region===selectedRegion);
      root.querySelector("[data-psn-count]").textContent = regionProducts.filter(p=>p.available).length+" باقة متوفرة";
      for (const product of regionProducts) {
        const b = el('button','psn-product');
        b.type = 'button'; b.disabled = !(product.sales_enabled||product.wait_for_funds); b.dataset.favId = String(product.id);
        const art = el('span','psn-product-art');
        const photo=el('img','psn-package-image'); photo.src=cardArt; photo.alt='بطاقة بلايستيشن'; photo.loading='lazy'; photo.decoding='async';
        art.append(photo,el('span','psn-product-country',countryFlag(selectedRegion)));
        if (!product.available) art.append(el('span','psn-sold-out','غير متوفر'));
        const detail=el('span','psn-product-detail');
        const meta=el('span','ll-pack-meta');
        const stock=el('small','ll-stock-state',product.available?'متوفر':'غير متوفر');
        stock.dataset.available=String(product.available);
        meta.append(el('span','psn-price',money(product.price)),stock);
        detail.append(el('strong','',product.name),meta,el('span','psn-buy',product.sales_enabled?'شراء الآن':product.wait_for_funds?'اطلب الآن':'قيد التجهيز'));
        b.append(art,detail);
        if (product.sales_enabled||product.wait_for_funds) b.onclick = () => {if(typeof window.openPrimeCardPlayStationCheckout==='function')window.openPrimeCardPlayStationCheckout(product.id);};
        items.append(b);
      }
    }
    const status = root.querySelector('.psn-status');
    if (!entries.length) status.textContent = 'بطاقات PlayStation قيد التحديث لدى المورد. لا يمكن الشراء قبل تأكيد السعر والتوفر.';
    else if (!filtered.length || (selectedRegion && !filtered.some(p=>p.region===selectedRegion))) status.textContent = 'لا توجد باقات مطابقة للبحث حاليًا.';
    else if(!filtered.some(p=>p.sales_enabled))status.textContent=filtered.some(p=>p.wait_for_funds)?'يمكنك الطلب الآن؛ التنفيذ عند تجهيز رصيد المورد. إذا لم يبدأ خلال 30 دقيقة يُعاد المبلغ لمحفظتك.':'البطاقات معروضة بأسعارها الحالية. الشراء يتاح عند توفر رصيد المورد.';
    else status.textContent = '';
  }
  async function reload(quiet = false) {
    const seq = ++requestSeq; const api = db();
    if (!api) { root.querySelector('.psn-status').textContent = 'تعذر الاتصال بخدمة البطاقات.'; return; }
    if (!quiet) root.querySelector('.psn-status').textContent = 'جاري تحديث قائمة بطاقات البلايستيشن…';
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), 8000);
    try {
      const {data,error} = await api.rpc('primecard_catalog').abortSignal(controller.signal);
      if (seq!==requestSeq || root.hidden) return;
      if (error) throw error;
      entries=(Array.isArray(data)?data:[]).filter(p=>p.category==='playstation-codes'&&p.delivery_type==='codes'&&Number(p.price_libyana)>0&&/^playstation-[a-z]{2}(?:-usd)?-\d+$/.test(p.sku)).map(p=>{
        const key=p.sku.split('-')[1],meta=regionMeta[key];
        return meta?{id:p.sku,region:meta[0],name:p.amount+' '+(p.sku.includes('-usd-')?'USD':meta[1]),amount:Number(p.amount),price:p.price_libyana,available:true,sales_enabled:p.sales_enabled===true,wait_for_funds:p.wait_for_funds===true}:null;
      }).filter(Boolean).sort((a,b)=>a.amount-b.amount);
      draw();
      
    } catch (_) {
      if (seq===requestSeq && !root.hidden) root.querySelector('.psn-status').textContent = 'تعذّر الاتصال بخدمة بطاقات PlayStation. أعد فتح القسم بعد قليل.';
    } finally {
      clearTimeout(deadline);
    }
  }
  setInterval(() => { if (root && !root.hidden && !document.hidden) void reload(true); }, 60000);
  window.openPsnStore = open;
  window.L1017nPsnStore = {open,refresh:reload};
})();