/* GAMEBOXLY: tapping a Robux package opens its order menu directly.
 * No sticky "متابعة" footer and no payment on card tap. */
(function () {
  'use strict';
  document.documentElement.classList.add('gb-robux-direct-menu');
  var busy=false;
  function mountPackMultiplier({modal,tile,box,screen,sheet,summary,product,price}){
    const wallet=modal.dataset.checkoutWallet;
    if(wallet!=='libyana')return;
    const packages=robuxPackagesForWallet(wallet);
    const base=packages.find(pack=>String(pack.id)===tile.dataset.robux);
    if(!base)return;
    const baseQuantity=Number(base.amount);
    const home=modal.querySelector('.robux-store-box');
    if(!home)return;
    const controls=document.createElement('section');
    controls.className='robux-pack-multiplier';
    controls.setAttribute('aria-label','عدد الباقات');
    controls.innerHTML='<span>عدد الباقات</span>'
      +'<button type="button" data-pack-minus aria-label="إنقاص باقة واحدة" disabled>−</button>'
      +'<output aria-label="عدد الباقات">1</output>'
      +'<button type="button" data-pack-plus aria-label="إضافة باقة أخرى">+</button>'
      +'<small role="status"></small>';
    summary.after(controls);
    const minus=controls.querySelector('[data-pack-minus]');
    const plus=controls.querySelector('[data-pack-plus]');
    const amount=controls.querySelector('output');
    const status=controls.querySelector('[role="status"]');
    let count=1;
    let changing=false;
    async function change(next){
      if(changing||next<1||next===count||box.querySelector('#submitRobloxPurchase')?.textContent.startsWith('جاري'))return;
      const control=next>count?plus:minus;
      const quantity=baseQuantity*next;
      if(quantity>100000){
        status.textContent='الحد الأقصى للطلب 100,000 روبوكس.';
        return;
      }
      if(!canBuyRobuxPackage({amount:quantity})){
        status.textContent='الكمية المطلوبة تتجاوز المخزون المتاح.';
        return;
      }
      changing=true;
      plus.disabled=minus.disabled=true;
      box.inert=true;
      status.textContent='جاري تحديث الكمية…';
      let custom;
      try{
        const fixed=next===1?base:packages.find(pack=>Number(pack.amount)===quantity);
        let total=Number(fixed?.price);
        let id=String(fixed?.id||'');
        if(!fixed){
          const {data,error}=await supabaseClient.rpc('quote_custom_robux',{p_amount:quantity});
          if(error)throw error;
          total=Number(data);
          id='custom:'+quantity;
        }
        if(!screen.isConnected)return;
        if(!Number.isFinite(total)||total<=0||!canBuyRobuxPackage({amount:quantity}))throw new Error('quantity_unavailable');
        const username=box.querySelector('#robloxUsername')?.value;
        if(!fixed){
          custom=document.createElement('span');
          custom.hidden=true;
          custom.className='robux-custom-package selected';
          custom.dataset.robux=id;
          custom.dataset.customPrice=String(total);
          home.appendChild(custom);
        }
        home.appendChild(box);
        const prepared=window.selectPackage(id);
        sheet.appendChild(box);
        if(await prepared===false||!box.querySelector('#purchaseForm'))throw new Error('checkout_unavailable');
        const input=box.querySelector('#robloxUsername');
        if(input&&username)input.value=username;
        count=next;
        amount.textContent=String(count);
        product.textContent=quantity+' روبوكس';
        price.textContent=total.toFixed(2)+' د.ل';
        status.textContent='';
      }catch(_){
        status.textContent='تعذّر تحديث الكمية. حاول مرة ثانية.';
      }finally{
        custom?.remove();
        box.inert=false;
        changing=false;
        minus.disabled=count===1;
        plus.disabled=false;
        if(screen.isConnected)(control.disabled?plus:control).focus({preventScroll:true});
      }
    }
    plus.addEventListener('click',()=>void change(count+1));
    minus.addEventListener('click',()=>void change(count-1));
  }
  function openMenu(tile){
    if(busy||!tile||tile.disabled)return;
    var modal=tile.closest('#robuxModal');
    var box=modal&&modal.querySelector('#purchaseBox');
    if(!modal||!box)return;
    busy=true;
    tile.setAttribute('aria-busy','true');
    modal.querySelectorAll('.robux-package').forEach(function(item){
      var on=item===tile;
      item.classList.toggle('selected',on);
      var marker=item.querySelector('.robux-plus');
      if(marker)marker.innerHTML=on?'<svg class="l1017-icon" aria-hidden="true"><use href="#l1017-icon-check"></use></svg>':'＋';
    });
    Promise.resolve().then(async function(){
      if(typeof window.ensurePurchasePhone!=='function')throw new Error('نموذج الطلب غير جاهز');
      if(!await window.ensurePurchasePhone(document.body,closeRobuxCheckoutForSignIn))return;
      if(!modal.isConnected||modal.classList.contains('hidden'))return;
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
      mountPackMultiplier({modal,tile,box,screen,sheet,summary,product,price});
      screen.appendChild(sheet);
      box.style.display='block';
      var close=function(){
        var home=modal.querySelector('.robux-store-box');
        if(home&&box.isConnected)home.appendChild(box);
        box.style.display='none';
        screen.remove();
        modal.querySelectorAll('.robux-package.selected').forEach(function(item){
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
    var tile=event.target&&event.target.closest&&event.target.closest('#robuxModal .robux-package[data-robux]');
    if(!tile||tile.disabled)return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openMenu(tile);
  },true);
})();
