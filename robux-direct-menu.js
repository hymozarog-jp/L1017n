/* GAMEBOXLY: tapping a Robux package opens its order menu directly.
 * No sticky "متابعة" footer and no payment on card tap. */
(function () {
  'use strict';
  document.documentElement.classList.add('gb-robux-direct-menu');
  var busy=false;
  function mountQuantityPicker(modal){
    const grid=modal.querySelector('.robux-store-box .package-grid');
    if(!grid||modal.dataset.checkoutWallet!=='libyana'||modal.querySelector('[data-extra-robux]'))return;
    const panel=document.createElement('section');
    panel.className='robux-quantity-calculator';
    panel.setAttribute('data-extra-robux','');
    panel.setAttribute('aria-labelledby','extraRobuxHeading');
    panel.innerHTML='<h2 class="rqc-label" id="extraRobuxHeading">اختار كمية الروبوكس</h2>'
      +'<div class="rqc-picker">'
      +'<button type="button" class="rqc-step" data-change="25" aria-label="زيادة الكمية 25 روبوكس">+</button>'
      +'<output id="robuxCustomQuantity" class="rqc-input-box" aria-label="كمية الروبوكس">100</output>'
      +'<button type="button" class="rqc-step" data-change="-25" aria-label="خفض الكمية 25 روبوكس">−</button></div>'
      +'<p class="rqc-stock-hint" role="status"></p>'
      +'<button type="button" class="rqc-select robux-custom-package" disabled><strong>100 روبوكس</strong><small></small><span>متابعة</span></button>';
    grid.before(panel);
    const amount=panel.querySelector('output');
    const status=panel.querySelector('[role="status"]');
    const increase=panel.querySelector('[data-change="25"]');
    const decrease=panel.querySelector('[data-change="-25"]');
    const buy=panel.querySelector('.robux-custom-package');
    let quantity=100;
    let revision=0;
    let timer;
    function limit(){
      if(!robuxStockLoaded)return 0;
      return robuxUnlimited?100000:Math.min(robuxAvailable,100000);
    }
    function update(){
      const quoteRevision=++revision;
      const maximum=limit();
      clearTimeout(timer);
      amount.textContent=String(quantity);
      increase.disabled=quantity>=maximum;
      decrease.disabled=quantity<=100;
      buy.disabled=true;
      delete buy.dataset.robux;
      delete buy.dataset.customPrice;
      buy.querySelector('strong').textContent=quantity+' روبوكس';
      buy.querySelector('small').textContent='';
      if(!robuxStockLoaded){status.textContent='جاري التحقق من المخزون…';return;}
      if(quantity>maximum){status.textContent='الكمية المختارة تتجاوز المخزون المتاح.';return;}
      status.textContent='جاري حساب السعر…';
      timer=setTimeout(async()=>{
        if(!panel.isConnected||modal.classList.contains('hidden'))return;
        try{
          const {data,error}=await supabaseClient.rpc('quote_custom_robux',{p_amount:quantity});
          if(quoteRevision!==revision||!panel.isConnected)return;
          const total=Number(data);
          if(error||!Number.isFinite(total)||total<=0)throw new Error('quote_unavailable');
          const price=total.toFixed(2)+' د.ل';
          buy.dataset.robux='custom:'+quantity;
          buy.dataset.customPrice=String(total);
          buy.querySelector('small').textContent=price;
          buy.setAttribute('aria-label','متابعة شراء '+quantity+' روبوكس بسعر '+price);
          status.textContent='الإجمالي '+price;
          buy.disabled=false;
        }catch(_){
          if(quoteRevision===revision&&panel.isConnected)status.textContent='تعذّر حساب السعر. غيّر الكمية وحاول مرة ثانية.';
        }
      },160);
    }
    increase.addEventListener('click',()=>{quantity=Math.min(quantity+25,limit());update();});
    decrease.addEventListener('click',()=>{quantity=Math.max(quantity-25,100);update();});
    panel.addEventListener('robux-refresh-quote',update);
    update();
  }
  let observedModal;
  const modalObserver=new MutationObserver(()=>mountQuantityPicker(observedModal));
  function watchRobuxModal(){
    const modal=document.getElementById('robuxModal');
    if(modal===observedModal)return;
    modalObserver.disconnect();
    observedModal=modal;
    if(!modal)return;
    mountQuantityPicker(modal);
    modalObserver.observe(modal,{childList:true});
  }
  new MutationObserver(watchRobuxModal).observe(document.body,{childList:true});
  watchRobuxModal();
  document.addEventListener('robux-inventory-updated',event=>{
    event.target.querySelector('[data-extra-robux]')?.dispatchEvent(new Event('robux-refresh-quote'));
  },true);
  function openMenu(tile){
    if(busy||!tile||tile.disabled)return;
    var modal=tile.closest('#robuxModal');
    var box=modal&&modal.querySelector('#purchaseBox');
    if(!modal||!box)return;
    busy=true;
    tile.setAttribute('aria-busy','true');
    modal.querySelectorAll('.robux-package,.robux-custom-package').forEach(function(item){
      var on=item===tile;
      item.classList.toggle('selected',on);
      var marker=item.querySelector('.robux-plus');
      if(marker)marker.innerHTML=on?'<svg class="l1017-icon" aria-hidden="true"><use href="#l1017-icon-check"></use></svg>':'＋';
    });
    Promise.resolve().then(async function(){
      if(typeof window.selectPackage!=='function')throw new Error('نموذج الطلب غير جاهز');
      const prepared=await window.selectPackage(tile.getAttribute('data-robux'));
      if(prepared===false||!box.querySelector('#purchaseForm'))throw new Error('تعذر فتح قائمة الطلب');
      document.getElementById('robuxPurchaseScreen')?.remove();
      var screen=document.createElement('section');
      screen.id='robuxPurchaseScreen';
      screen.className='robux-direct-menu';
      screen.dir='rtl';
      screen.setAttribute('role','dialog');
      screen.setAttribute('aria-modal','true');
      screen.setAttribute('aria-label','قائمة طلب روبوكس');
      var top=document.createElement('div');
      top.className='robux-menu-top';
      var back=document.createElement('button');
      back.type='button';
      back.className='robux-purchase-back';
      back.textContent='رجوع للباقات ←';
      var kicker=document.createElement('span');
      kicker.className='robux-menu-kicker';
      kicker.textContent='L1017N';
      top.append(back,kicker);
      var heading=document.createElement('div');
      heading.className='robux-menu-heading';
      var art=document.createElement('img');
      art.src='game-covers/robux-100-tokens.svg?v=robux-art2';
      art.alt='';
      var words=document.createElement('div');
      var headingTitle=document.createElement('h2');
      headingTitle.textContent='تأكيد الطلب';
      words.append(headingTitle);
      heading.append(art,words);
      var summary=document.createElement('div');
      summary.className='robux-menu-summary';
      var product=document.createElement('strong');
      product.textContent=tile.querySelector('strong')?.textContent||'100 روبوكس';
      var price=document.createElement('span');
      price.textContent=tile.querySelector('small:not(.stock-label)')?.textContent||'';
      summary.append(product,price);
      var sheet=document.createElement('div');
      sheet.className='robux-purchase-sheet';
      sheet.append(top,heading,summary,box);
      screen.appendChild(sheet);
      box.style.display='block';
      var close=function(){
        var home=modal.querySelector('.robux-store-box');
        if(home&&box.isConnected)home.appendChild(box);
        box.style.display='none';
        screen.remove();
        modal.querySelectorAll('.robux-package.selected,.robux-custom-package.selected').forEach(function(item){
          item.classList.remove('selected');
          var marker=item.querySelector('.robux-plus');
          if(marker)marker.textContent='＋';
        });
        tile.focus({preventScroll:true});
      };
      back.addEventListener('click',close);
      screen.addEventListener('keydown',function(event){
        if(event.key==='Escape'){event.preventDefault();close();}
      });
      document.body.appendChild(screen);
      back.focus({preventScroll:true});
    }).catch(function(err){
      console.warn('[robux/menu]',err);
      if(typeof window.toast==='function')window.toast('تعذر فتح القائمة، حاول من جديد');
    }).finally(function(){
      busy=false;
      tile.removeAttribute('aria-busy');
    });
  }
  document.addEventListener('click',function(event){
    var tile=event.target&&event.target.closest&&event.target.closest('#robuxModal :is(.robux-package,.robux-custom-package)[data-robux]');
    if(!tile||tile.disabled)return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openMenu(tile);
  },true);
})();
