(function () {
  'use strict';

  function createDialog() {
    const dialog = document.createElement('dialog');
    dialog.id = 'insufficientBalanceDialog';
    dialog.dir = 'rtl';
    dialog.setAttribute('aria-labelledby', 'insufficientBalanceTitle');
    dialog.innerHTML = `
      <svg class="balance-wallet-art" viewBox="0 0 112 112" width="112" height="112" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="balanceWalletFill" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="#aa7df3"/>
            <stop offset="1" stop-color="#6539ad"/>
          </linearGradient>
        </defs>
        <circle cx="56" cy="56" r="51" fill="#a877f5" opacity=".12"/>
        <path d="M25 45V37a8 8 0 0 1 6-8l37-10a7 7 0 0 1 9 5l4 14" fill="#624395" stroke="#cdaefb" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="20" y="36" width="69" height="49" rx="12" fill="url(#balanceWalletFill)" stroke="#e0c9ff" stroke-width="2.5"/>
        <path d="M75 50h14a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H75a10 10 0 0 1 0-20z" fill="#4f2889" stroke="#d8baff" stroke-width="2"/>
        <circle cx="76" cy="60" r="2.6" fill="#f2e5ff"/>
        <path d="M30 73h14" stroke="#e0c9ff" stroke-width="2.5" stroke-linecap="round" opacity=".75"/>
        <circle cx="83" cy="82" r="13" fill="#f5ce87" stroke="#34224e" stroke-width="3"/>
        <path d="M83 76v6m0 5h.01" stroke="#64401d" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
      <h2 id="insufficientBalanceTitle">رصيد غير كافي</h2>
      <p class="balance-shortfall" role="status" aria-live="polite" hidden></p>
      <button type="button" class="balance-topup">شحن المحفظة</button>
      <form method="dialog">
        <button type="submit" class="balance-cancel" autofocus>إلغاء</button>
      </form>`;
    document.body.append(dialog);
    return dialog;
  }

  function readRemaining(draft) {
    return Promise.resolve().then(() => draft.readRemaining()).catch(() => null);
  }

  function returnToDraft(draft, topup, wallet, display, priority) {
    const {sheet} = draft;
    const back=wallet==='almadar'
      ? topup.querySelector('[data-madar-close]')
      : topup.querySelector('.topup-dedicated-back');
    const review = document.createElement('button');
    review.type='button';
    review.className='btn btn-soft full-width robux-topup-review';
    review.textContent='راجع طلبك بعد التعبئة';
    review.addEventListener('click', () => back?.click());
    topup.append(review);
    let finished=false;
    function cleanup(){
      watcher.disconnect();
      review.remove();
    }
    async function check(){
      if(finished)return;
      if(!sheet.isConnected){finished=true;cleanup();return;}
      if(topup.isConnected&&(wallet!=='almadar'||topup.open))return;
      finished=true;cleanup();
      draft.onReturning?.();
      if(display)sheet.style.setProperty('display',display,priority);
      else sheet.style.removeProperty('display');
      sheet.querySelector('.robux-purchase-back')?.focus({preventScroll:true});
      const remaining=await readRemaining(draft);
      if(sheet.isConnected)draft.onResume?.(remaining);
    }
    const watcher=new MutationObserver(()=>void check());
    watcher.observe(document.body,{childList:true});
    if(wallet==='almadar')watcher.observe(topup,{attributes:true,attributeFilter:['open']});
  }

  window.showInsufficientBalance = function (beforeTopup, wallet, draft) {
    const dialog = document.getElementById('insufficientBalanceDialog') || createDialog();
    if (dialog.open) return;
    const shortfall=dialog.querySelector('.balance-shortfall');
    const carrier=wallet==='almadar'?'المدار':'ليبيانا';
    shortfall.hidden=!draft;
    shortfall.textContent=draft?'جاري التحقق من رصيد '+carrier+'…':'';
    dialog.querySelector('.balance-topup').onclick = () => {
      if(wallet==='almadar'){
        dialog.close();
        beforeTopup?.();
        void window.openMadarTopup?.();
      }else{
        window.openDedicatedTopup?.({wallet:'libyana'});
      }
      const topup=wallet==='almadar'?document.getElementById('madarTopupDialog'):document.getElementById('topupDedicatedPage');
      if(!topup||(wallet==='almadar'&&!topup.open))return;
      if(wallet!=='almadar'){
        topup.classList.add('balance-topup-page');
        beforeTopup?.();
        dialog.close();
        topup.querySelector('.topup-dedicated-back')?.focus({preventScroll:true});
      }
      if(draft?.sheet?.isConnected){
        const {style}=draft.sheet;
        const display=style.getPropertyValue('display'),priority=style.getPropertyPriority('display');
        style.setProperty('display','none','important');
        returnToDraft(draft,topup,wallet,display,priority);
      }
    };
    dialog.showModal();
    if(draft)void readRemaining(draft).then(remaining=>{
      if(!dialog.open||!draft.sheet.isConnected||shortfall.hidden)return;
      shortfall.textContent=remaining===0?'الرصيد يكفي الآن. ارجع للطلب وراجعه قبل الشراء.':
        remaining>0?'ناقصك '+remaining.toFixed(3)+' د.ل في محفظة '+carrier+'.':
        'تعذّر قراءة الرصيد الآن. تقدر تشوفه من المحفظة.';
    });
  };
})();
