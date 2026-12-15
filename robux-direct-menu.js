/* GAMEBOXLY: tapping a Robux package opens its order menu directly.
 * No sticky "متابعة" footer and no payment on card tap. */
(function () {
  'use strict';
  document.documentElement.classList.add('gb-robux-direct-menu');
  var busy=false;
  function mountPackMultiplier({modal,tile,box,screen,sheet,summary,product,price,mountForm}){
    const wallet=modal.dataset.checkoutWallet;
    if(wallet!=='libyana')return;
    const packages=robuxPackagesForWallet(wallet);
    const base=packages.find(pack=>String(pack.id)===tile.dataset.robux);
    if(!base||base.product_key===robuxDayOfferKey)return;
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
      if(changing||next<1||next===count||screen.dataset.state!=="idle")return;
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
        const fixed=next===1?base:packages.find(pack=>Number(pack.amount)===quantity&&pack.product_key!==robuxDayOfferKey);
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
        mountForm();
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
  function openMenu(tile,repeatUsername=''){
    if(busy||document.getElementById('robuxPurchaseScreen')||!tile||tile.disabled)return false;
    var modal=tile.closest('#robuxModal');
    var box=modal&&modal.querySelector('#purchaseBox');
    if(!modal||!box)return;
    busy=true;
    tile.setAttribute('aria-busy','true');
    modal.querySelectorAll('.robux-package.selected').forEach(item=>item.classList.remove('selected'));
    tile.classList.add('selected');
    return Promise.resolve().then(async function(){
      if(typeof window.ensurePurchasePhone!=='function')throw new Error('نموذج الطلب غير جاهز');
      if(!modal.isConnected||modal.classList.contains('hidden'))return;
      if(typeof window.selectPackage!=='function')throw new Error('نموذج الطلب غير جاهز');
      const prepared=await window.selectPackage(tile.getAttribute('data-robux'));
      if(prepared===false||!box.querySelector('#purchaseForm'))throw new Error('تعذر فتح قائمة الطلب');
      document.getElementById('robuxPurchaseScreen')?.remove();
      var screen=document.createElement('section');
      screen.id='robuxPurchaseScreen';
      screen.className='robux-direct-menu l1017-robux-sheet';
      screen.dir='rtl';
      screen.setAttribute('role','dialog');
      screen.setAttribute('aria-modal','true');
      screen.setAttribute('aria-labelledby','robuxSheetTitle');
      screen.innerHTML=`
        <div class="robux-purchase-sheet">
          <header class="robux-sheet-head">
            <span class="robux-sheet-handle" aria-hidden="true"></span>
            <div class="robux-menu-top">
              <div class="robux-menu-heading">
                <img src="game-covers/robux-100-tokens.svg?v=robux-art2" alt="">
                <div><span class="robux-menu-kicker">شحن Roblox</span><h2 id="robuxSheetTitle"></h2></div>
              </div>
              <button type="button" class="robux-purchase-back" aria-label="إغلاق">×</button>
            </div>
          </header>
          <div class="robux-sheet-body">
            <section class="robux-menu-summary" aria-label="ملخص الطلب">
              <div><small>ملخص الطلب · باقة واحدة</small><strong></strong></div><span></span>
            </section>
            <p class="robux-sheet-eta">
              <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
              <span>يبدأ التنفيذ عادةً خلال <strong><bdi dir="ltr">0–30</bdi> دقيقة</strong> من تأكيد الدفع.<small>وقت وصول الشحنة يعتمد على المورّد.</small></span>
            </p>
          </div>
          <div class="robux-sheet-footer">
            <p class="robux-sheet-status" role="status" aria-live="polite" aria-atomic="true"></p>
            <button type="button" class="robux-sheet-orders" hidden>عرض طلباتي</button>
          </div>
        </div>`;
      const sheet=screen.firstElementChild;
      const head=sheet.querySelector('.robux-sheet-head');
      const scroll=sheet.querySelector('.robux-sheet-body');
      const footer=sheet.querySelector('.robux-sheet-footer');
      const status=footer.querySelector('.robux-sheet-status');
      const orders=footer.querySelector('.robux-sheet-orders');
      const back=head.querySelector('button');
      const summary=scroll.firstElementChild;
      const product=summary.querySelector('strong');
      const price=summary.querySelector('span');
      const title=head.querySelector('h2');
      title.textContent=product.textContent=tile.querySelector('strong')?.textContent||'باقة روبوكس';
      price.textContent=tile.querySelector('small:not(.stock-label)')?.textContent||'';
      scroll.appendChild(box);
      box.style.display='block';
      let purchaseForm,submit,field,verify,result;
      let closing=false,cleanupTimer=0,drag=null;
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
      function setState(state,message){
        screen.dataset.state=state;
        const pending=state==='submitting';
        const checking=state==='checking';
        back.disabled=pending;
        box.inert=checking;
        if(purchaseForm)purchaseForm.setAttribute('aria-busy',String(pending||checking));
        if(field)field.readOnly=pending||checking;
        if(verify)verify.disabled=pending||checking;
        status.textContent=message||'';
      }
      function mountForm(){
        purchaseForm=box.querySelector('#purchaseForm');
        field=purchaseForm.querySelector('#robloxUsername');
        verify=purchaseForm.querySelector('#verifyRobloxBtn');
        result=purchaseForm.querySelector('#robloxVerifyResult');
        const nextSubmit=purchaseForm.querySelector('#submitRobloxPurchase');
        submit?.remove();
        submit=nextSubmit;
        submit.setAttribute('form',purchaseForm.id);
        submit.setAttribute('aria-describedby','robuxSheetHint');
        status.id='robuxSheetHint';
        footer.appendChild(submit);
        setState('idle');
        status.textContent='تحقّق من اسم المستخدم قبل الشراء.';
        submit.textContent='اشترِ الآن';
        field.setAttribute('aria-describedby',result.id);
        field.addEventListener('focus',syncViewport);
        field.addEventListener('blur',syncViewport);
        verify.addEventListener('click',()=>{
          if(screen.classList.contains('has-keyboard')&&document.activeElement===field)field.blur();
        });
        field.addEventListener('invalid',event=>{
          event.preventDefault();
          field.setAttribute('aria-invalid','true');
          result.className='roblox-verify-result error';
          result.textContent='اكتب اسم مستخدم Roblox صحيح.';
          field.focus();
        });
        field.addEventListener('input',()=>{
          field.removeAttribute('aria-invalid');
          if(screen.dataset.state!=='submitting')setState('idle','تحقّق من اسم المستخدم قبل الشراء.');
          submit.textContent='اشترِ الآن';
        });
        // Keep the existing wallet submit handler. This observer only renders
        // its response and keeps the unchanged field verification visible.
        formObserver.disconnect();
        formObserver.observe(result,{attributes:true,childList:true,subtree:true,characterData:true});
        formObserver.observe(submit,{attributes:true,attributeFilter:['disabled'],childList:true,characterData:true,subtree:true});
      }
      const formObserver=new MutationObserver(()=>{
        if(!screen.isConnected||['checking','success'].includes(screen.dataset.state))return;
        if(submit.textContent.startsWith('جاري')){
          if(screen.dataset.state!=='submitting')setState('submitting','جاري إرسال طلب الشراء…');
          return;
        }
        if(screen.dataset.state==='submitting')setState(
          result.classList.contains('error')?'error':'idle',
          result.classList.contains('error')?result.textContent:''
        );
        if(submit.textContent!=='اشترِ الآن')submit.textContent='اشترِ الآن';
        if(screen.dataset.state!=='error'){
          if(result.classList.contains('success')){
            field.removeAttribute('aria-invalid');
            status.textContent='راجع الحساب قبل تأكيد الشراء.';
          }
          else if(result.classList.contains('error')){
            if(!/^[A-Za-z0-9_]{3,20}$/.test(field.value.trim()))field.setAttribute('aria-invalid','true');
            if(status.textContent)status.textContent='';
          }
        }
      });
      mountForm();
      if(repeatUsername)field.value=repeatUsername;
      setState('checking','جاري التحقق من حسابك…');
      mountPackMultiplier({modal,tile,box,screen,sheet:scroll,summary,product,price,mountForm});
      let orderId=null;
      screen.addEventListener('l1017n:robux-order-created',event=>{
        event.preventDefault();
        orderId=event.detail.orderId;
        setState('success','تم إنشاء طلبك. تقدر تتابع حالة الشحن في «طلباتي».');
        box.hidden=true;
        submit.hidden=true;
        orders.hidden=false;
        orders.focus({preventScroll:true});
      });
      orders.addEventListener('click',()=>{
        if(orderId)window.L1017nJustPlacedOrderId=String(orderId);
        close(true);
        window.closeRobuxPackages();
        window.switchView('orders',reduced.matches?'instant':'smooth');
      });

      const viewport=window.visualViewport;
      let unoccludedHeight=0,lastWidth=0,viewportFrame=0;
      function revealField(){
        if(document.activeElement!==field||!screen.isConnected||!screen.classList.contains('has-keyboard'))return;
        const frame=scroll.getBoundingClientRect();
        const row=field.closest('.roblox-verify-row').getBoundingClientRect();
        if(row.top<frame.top+8)scroll.scrollTop+=row.top-frame.top-8;
        else if(row.bottom>frame.bottom-8)scroll.scrollTop+=row.bottom-frame.bottom+8;
      }
      function syncViewport(){
        if(viewport&&Math.abs(viewport.scale-1)<.01){
          const height=viewport.height;
          const width=viewport.width;
          const layoutHeight=document.documentElement.clientHeight;
          const focused=document.activeElement===field;
          const wasEditing=screen.classList.contains('has-keyboard');
          if(!unoccludedHeight||Math.abs(width-lastWidth)>40)unoccludedHeight=Math.max(height,layoutHeight);
          else if(!focused&&!wasEditing)unoccludedHeight=Math.max(height,layoutHeight);
          const editing=(focused||wasEditing)&&Math.max(unoccludedHeight,layoutHeight)-height>100;
          lastWidth=width;
          screen.style.setProperty('--robux-vh',height+'px');
          screen.style.setProperty('--robux-vt',Math.max(0,viewport.offsetTop)+'px');
          screen.classList.toggle('has-keyboard',editing);
          cancelAnimationFrame(viewportFrame);
          if(editing&&focused)viewportFrame=requestAnimationFrame(revealField);
        }else{
          screen.style.removeProperty('--robux-vh');
          screen.style.removeProperty('--robux-vt');
          screen.classList.remove('has-keyboard');
        }
      }
      const oldInert=modal.inert;
      function clean(){
        clearTimeout(cleanupTimer);
        cancelAnimationFrame(viewportFrame);
        formObserver.disconnect();
        lifecycle.disconnect();
        viewport?.removeEventListener('resize',syncViewport);
        viewport?.removeEventListener('scroll',syncViewport);
        modal.inert=oldInert;
        box.inert=false;
        const home=modal.querySelector('.robux-store-box');
        if(home&&screen.contains(box)&&!home.querySelector('#purchaseBox')){
          box.hidden=false;
          if(purchaseForm&&submit&&footer.contains(submit)){submit.hidden=false;purchaseForm.appendChild(submit);submit.removeAttribute('form');}
          home.appendChild(box);
        }
        box.style.display='none';
        tile.classList.remove('selected');
      }
      const lifecycle=new MutationObserver(()=>{if(!screen.isConnected)clean();});
      function close(immediate=false){
        if(screen.dataset.state==='submitting'||closing)return;
        closing=true;
        const finish=()=>{
          clean();
          screen.remove();
          if(repeatUsername)window.closeRobuxPackages();
          else if(tile.isConnected&&!modal.classList.contains('hidden'))tile.focus({preventScroll:true});
        };
        if(immediate||reduced.matches){finish();return;}
        screen.classList.add('is-closing');
        cleanupTimer=setTimeout(finish,120);
      }
      back.addEventListener('click',()=>close());
      screen.addEventListener('click',event=>{if(event.target===screen)close();});
      screen.addEventListener('keydown',event=>{
        if(event.key==='Escape'){event.preventDefault();close();return;}
        if(event.key!=='Tab')return;
        const focusable=[...screen.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href]')]
          .filter(el=>el.getClientRects().length&&!el.closest('[hidden],[inert]'));
        if(!focusable.length){event.preventDefault();return;}
        const first=focusable[0],last=focusable[focusable.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
      });
      head.addEventListener('pointerdown',event=>{
        if(event.pointerType==='mouse'||!event.isPrimary||event.target.closest('button')||screen.dataset.state==='submitting')return;
        drag={id:event.pointerId,x:event.clientX,y:event.clientY,time:performance.now()};
        head.setPointerCapture(event.pointerId);
      });
      head.addEventListener('pointermove',event=>{
        if(drag?.id!==event.pointerId)return;
        const dy=event.clientY-drag.y;
        if(Math.abs(event.clientX-drag.x)>Math.max(30,Math.abs(dy))){drag=null;screen.classList.remove('is-dragging');sheet.style.removeProperty('--robux-drag');return;}
        if(!reduced.matches){
          screen.classList.add('is-dragging');
          sheet.style.setProperty('--robux-drag',Math.max(0,dy)+'px');
        }
      });
      function endDrag(event){
        if(drag?.id!==event.pointerId)return;
        const distance=event.clientY-drag.y;
        const fast=distance>42&&distance/(performance.now()-drag.time)>.6;
        drag=null;
        screen.classList.remove('is-dragging');
        if(event.type==='pointerup'&&(distance>85||fast))close();
        sheet.style.removeProperty('--robux-drag');
      }
      head.addEventListener('pointerup',endDrag);
      head.addEventListener('pointercancel',endDrag);
      lifecycle.observe(document.body,{childList:true});
      syncViewport();
      viewport?.addEventListener('resize',syncViewport,{passive:true});
      viewport?.addEventListener('scroll',syncViewport,{passive:true});
      // The catalog stays in place so closing returns to the same card.
      modal.inert=true;
      screen.classList.add('is-open');
      document.body.appendChild(screen);
      // Yield one frame so the visible sheet paints before focus or account SDK work.
      const isCurrent=()=>screen.isConnected&&!closing&&!modal.classList.contains('hidden');
      requestAnimationFrame(()=>requestAnimationFrame(async ()=>{
        if(!isCurrent())return;
        back.focus({preventScroll:true});
        const allowed=await window.ensurePurchasePhone(document.body,closeRobuxCheckoutForSignIn,isCurrent);
        if(!isCurrent())return;
        if(!allowed){close(true);return;}
        setState('idle','تحقّق من اسم المستخدم قبل الشراء.');
        if(!screen.contains(document.activeElement))back.focus({preventScroll:true});
      }));
      return true;
    }).catch(function(err){
      console.warn('[robux/menu]',err);
      if(typeof window.toast==='function')window.toast('تعذر فتح القائمة، حاول من جديد');
      return false;
    }).finally(function(){
      busy=false;
      tile.removeAttribute('aria-busy');
    });
  }
  window.L1017nOpenRobuxOrderRepeat=(tile,username)=>/^[A-Za-z0-9_]{3,20}$/.test(username)&&openMenu(tile,username);
  document.addEventListener('click',function(event){
    var tile=event.target&&event.target.closest&&event.target.closest('#robuxModal .robux-package[data-robux]');
    if(!tile||tile.disabled)return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openMenu(tile);
  },true);
})();
