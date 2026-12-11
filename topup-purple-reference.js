/* L1017N | purple compact top-up form — presentation and native USSD intent only.
   Authorization, SMS receipt validation and balance approval remain server-side. */
(function(){
  'use strict';
  const form=document.getElementById('topupForm');
  const legacyAmount=document.getElementById('topupAmount');
  if(!form||!legacyAmount||form.querySelector('.dt-purple-home'))return;
  const icon={
    chevron:'<path d="m6 9 6 6 6-6"/>',
    addPhone:'<rect x="4" y="3" width="10" height="18" rx="2"/><path d="M8 17h2m8-8v6m-3-3h6"/>',
    numbers:'<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M8 9h1m3 0h4M8 14h1m3 0h4"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    user:'<circle cx="12" cy="7.7" r="3.3"/><path d="M5.3 20v-1.8a6.7 6.7 0 0 1 13.4 0V20"/>',
    exchange:'<path d="M4 7h16m0 0-4-4m4 4-4 4M20 17H4m0 0 4-4m-4 4 4 4"/>',
    coins:'<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
    check:'<circle cx="12" cy="12" r="9"/><path d="m7.7 12 2.7 2.7 5.9-6"/>',
    copy:'<rect x="7" y="7" width="13" height="13" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
    wallet:'<rect x="3" y="6.5" width="18" height="13.5" rx="3"/><path d="M3.8 8a3 3 0 0 1 3-4h11M16 13h3"/>'
  };
  const svg=(name)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icon[name]+'</svg>';
  const methodArt={
    ussd:'<rect x="9" y="4" width="17" height="27" rx="4" fill="currentColor" fill-opacity=".18"/><path d="M14 8h7m-8 16h9m-9-4h9m-6-3-2 10m7-10-2 10"/><path d="M29 9c2 1.5 3 3.5 3 6m-4-3c1 .7 1.5 1.7 1.5 3" opacity=".8"/>',
    manual:'<path d="m6 13 18-7a3 3 0 0 1 4 2l1 5" fill="currentColor" fill-opacity=".35"/><rect x="4" y="12" width="26" height="17" rx="4" fill="currentColor" fill-opacity=".2"/><path d="M30 18h-7a3 3 0 0 0 0 6h7a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2Z" fill="currentColor" fill-opacity=".26"/><circle cx="24" cy="21" r="1" fill="currentColor" stroke="none"/><path d="M8 25h6" opacity=".65"/>',
    cards:'<rect x="6" y="7" width="23" height="15" rx="3" transform="rotate(-14 17.5 14.5)" fill="currentColor" fill-opacity=".25"/><rect x="5" y="13" width="26" height="17" rx="4" fill="var(--art-bg, #362821)"/><path d="M5 18h26M10 24h8m6 0h2"/><path d="m31 5 1 2.5 2.5 1L32 9.5 31 12l-1-2.5-2.5-1 2.5-1Z" fill="currentColor" stroke="none"/>'
  };
  const illustration=(method)=>'<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+methodArt[method]+'</svg>';
  function topupMethod(method,title,badge,steps){
    const id='dtMethod-'+method;
    const controls=method==='cards'?'':' aria-controls="dtTransferDetails"';
    const instructions=steps.map((step,index)=>
      '<span class="dt-method-step"><span aria-hidden="true">'+(index+1)+'</span>'+step+'</span>'
    ).join('');
    return '<button type="button" data-topup-method="'+method+'" aria-labelledby="'+id+'" aria-describedby="'+id+'-steps"'+controls+'>'+
      '<span class="dt-topup-method-art" aria-hidden="true">'+illustration(method)+'</span>'+
      '<span class="dt-topup-method-label"><strong id="'+id+'">'+title+'</strong><span class="dt-topup-method-badge" aria-hidden="true">'+badge+'</span></span>'+
      '<span class="dt-method-steps" id="'+id+'-steps">'+instructions+'</span></button>';
  }
  const panel=document.createElement('section');
  panel.className='dt-home dt-purple-home';
  panel.dir='rtl';
  panel.innerHTML=
    '<dialog class="dt-topup-methods" aria-labelledby="dtMethodTitle">'+
      '<div class="dt-topup-method-heading"><h2 id="dtMethodTitle">اختار طريقة تعبئة المحفظة</h2>'+
        '<button class="dt-topup-method-close" type="button" aria-label="إغلاق طرق الشحن" autofocus>'+svg('close')+'</button>'+
      '</div>'+
      '<div class="dt-topup-method-options">'+
        topupMethod('ussd','شحن رصيد ليبيانا','تلقائي',[
          'اكتب رقمك والمبلغ.',
          'اضغط «حوّل» وأكّد من تطبيق الهاتف.',
          'تابع تأكيد الشحن في المحفظة.'
        ])+
        topupMethod('manual','تحويل ليبيانا يدوي','يدوي',[
          'سجّل رقمك والمبلغ.',
          'حوّل من نفس الرقم إلى رقم المتجر.',
          'اضغط «تحقّق من التحويل» بعد ما تحوّل.'
        ])+
        topupMethod('cards','تعبئة كروت ليبيانا','كروت',[
          'اختار قيمة كرت ليبيانا.',
          'اكتب الرقم السري للكرت.',
          'أرسل الطلب للمراجعة.'
        ])+
      '</div></dialog>'+
    '<div id="dtTransferDetails" hidden>'+
    '<section class="dt-card dt-purple-form" aria-labelledby="dtPurpleTitle">'+
      '<div class="dt-purple-form-top"><span class="dt-purple-form-icon" aria-hidden="true">'+illustration('ussd')+'</span><span class="dt-manual-logo" aria-hidden="true" hidden>'+illustration('manual')+'</span><div class="dt-transfer-heading-copy"><h2 id="dtPurpleTitle" tabindex="-1">بيانات التحويل</h2><p>اكتب رقمك وحدّد مبلغ التحويل</p></div><button type="button" class="dt-manual-close" data-manual-back aria-label="الرجوع لطرق الشحن" hidden>'+svg('close')+'</button></div>'+
      '<div class="dt-purple-field dt-sender-field"><label for="dtSender"><span class="dt-purple-field-icon">'+svg('user')+'</span><span>الرقم المحوّل منه</span></label><div class="dt-quick-saved" hidden><bdi dir="ltr"></bdi><span>رقم محفوظ</span><button type="button" class="dt-quick-change">تغيير</button></div><input id="dtSender" type="tel" inputmode="tel" autocomplete="off" dir="ltr" placeholder="092xxxxxxx" aria-describedby="dtSenderHint"><p id="dtSenderHint">اكتب رقم خط ليبيانا اللي بتحوّل منه، يبدأ بـ 092 أو 094.</p></div>'+
      '<details class="dt-quick-manual"><summary>التحويل اليدوي</summary><div class="dt-purple-field"><label for="dtReceiver"><span class="dt-purple-field-icon">'+svg('exchange')+'</span><span>الرقم المحوّل إليه</span></label><div class="dt-purple-receiver"><input id="dtReceiver" type="text" dir="ltr" value="—" readonly aria-label="رقم المتجر المحوّل إليه"><button class="dt-copy" type="button" aria-label="نسخ رقم المتجر" title="نسخ الرقم">'+svg('copy')+'<span class="dt-copy-label" hidden>نسخ</span></button></div><p id="dtCopyFeedback" class="dt-copy-feedback" role="status" aria-atomic="true"></p></div><p class="dt-quick-manual-tip">جهّز طلب الشحن أولًا. لو ما فتحش تطبيق الهاتف، تقدر تحوّل لرقم المتجر من نفس خط ليبيانا وبنفس المبلغ.</p></details>'+
      '<div class="dt-purple-field"><label for="dtAmount"><span class="dt-purple-field-icon">'+svg('coins')+'</span><span>المبلغ المحوّل</span></label><div class="dt-purple-amount"><input id="dtAmount" type="text" inputmode="numeric" autocomplete="off" dir="ltr" placeholder="مثال: 10" maxlength="5" aria-label="قيمة المبلغ بالدينار الليبي"><span>د.ل</span></div></div>'+
      '<div class="dt-quick-amounts" role="group" aria-label="مبالغ شحن سريعة">'+
        [5,10,20,50].map(value=>'<button type="button" data-quick-amount="'+value+'" aria-pressed="false">'+value+' د.ل</button>').join('')+
        '<button type="button" data-quick-amount="custom" aria-pressed="false">مبلغ آخر</button></div>'+
      '<p class="dt-purple-message" id="dtPhoneStatus" role="status" aria-live="polite">اختار طريقة شحن ليبيانا أولًا.</p>'+
      '<div class="dt-transfer-actions"><button class="dt-purple-submit" id="dtConfirm" type="button"><svg class="dt-direct-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#l1017-icon-phone"></use></svg><span>متابعة الشحن</span><bdi class="dt-direct-amount" dir="rtl" hidden></bdi></button><button type="button" class="dt-manual-cancel" data-manual-back hidden>إلغاء</button></div>'+
      '<a class="dt-purple-fallback" id="dtFallback" hidden>فتح تطبيق الهاتف</a>'+
      '<button type="button" class="btn btn-soft full-width dt-manual-verify" id="dtManualVerify" hidden>تحقّق من التحويل</button>'+
      '<p id="dtManualInstructions" class="dt-manual-instructions" hidden>الطلب جاهز. حوّل من الرقم اللي كتبته وبنفس المبلغ، وبعدها اضغط «تحقّق من التحويل». ما تعاودش التحويل لو تأخّر التأكيد.</p>'+
    '</section>'+
    '<details class="dt-card dt-purple-guide dt-recharge-guide"><summary id="dtPurpleGuideTitle">كيف نشحن؟</summary>'+
      '<div class="dt-recharge-head"><span class="dt-recharge-head-icon" aria-hidden="true">'+svg('wallet')+'</span><div><h3>طريقة الشحن</h3><p>اتبع الخطوات بالترتيب لشحن محفظتك بليبيانا</p></div><span class="dt-recharge-count">4 خطوات</span></div>'+
      '<ol class="dt-recharge-timeline">'+
        '<li><span class="dt-recharge-number" aria-hidden="true">1</span><div class="dt-recharge-copy"><strong>اكتب رقمك والمبلغ</strong><small>اكتب رقم الخط اللي حوّلت منه وحدّد المبلغ بالدينار.</small></div></li>'+
        '<li><span class="dt-recharge-number" aria-hidden="true">2</span><div class="dt-recharge-copy"><strong>اضغط «حوّل»</strong><small>الموقع يجهّز لك تحويل الرصيد إلى رقم المتجر بالمبلغ اللي اخترته.</small></div></li>'+
        '<li><span class="dt-recharge-number" aria-hidden="true">3</span><div class="dt-recharge-copy"><strong>أكمل التحويل من ليبيانا</strong><small>أكّد التحويل من نفس شريحة ليبيانا وبنفس المبلغ.</small></div></li>'+
        '<li><span class="dt-recharge-number" aria-hidden="true">4</span><div class="dt-recharge-copy"><strong>تابع التحقق من التحويل</strong><small>الموقع يطابق إشعار التحويل مع رقمك والمبلغ. الطلب قد يحتاج مراجعة قبل إضافة الرصيد.</small></div></li>'+
      '</ol>'+
      '<p class="dt-recharge-hint">'+svg('check')+'<span>لو تأخّر التأكيد، ما تعاودش التحويل. تابع حالة الطلب في المحفظة.</span></p>'+
    '</details></div>';
  form.appendChild(panel);
  form.classList.add('dt-enabled');
  for(const child of form.children){
    if(child!==panel){child.hidden=true;child.style.setProperty('display','none','important');}
  }
  const sender=panel.querySelector('#dtSender');
  const receiverInput=panel.querySelector('#dtReceiver');
  const enteredAmount=panel.querySelector('#dtAmount');
  const msg=panel.querySelector('#dtPhoneStatus');
  const confirm=panel.querySelector('#dtConfirm');
  const directAmount=confirm.querySelector('.dt-direct-amount');
  const copy=panel.querySelector('.dt-copy');
  const copyFeedback=panel.querySelector('#dtCopyFeedback');
  const fallback=panel.querySelector('#dtFallback');
  const methodMenu=panel.querySelector('.dt-topup-methods');
  const transferDetails=panel.querySelector('#dtTransferDetails');
  const manualInstructions=panel.querySelector('#dtManualInstructions');
  const verify=panel.querySelector('#dtManualVerify');
  let verifying=false;
  const verifierState=()=>document.getElementById('tpReturnVerify')?.dataset.state;
  const waitingVerification=()=>['pending','delayed'].includes(verifierState());
  const guide=panel.querySelector('.dt-purple-guide');
  const transferTitle=panel.querySelector('#dtPurpleTitle');
  const transferSubtitle=panel.querySelector('.dt-transfer-heading-copy p');
  const manualButtons=panel.querySelectorAll('[data-manual-back]');
  const manualElements=panel.querySelectorAll('.dt-manual-logo, .dt-copy-label, [data-manual-back]');
  const receiverLabel=panel.querySelector('label[for="dtReceiver"] span:last-child');
  const receiverField=receiverInput.closest('details');
  const amountOptions=Array.from(panel.querySelectorAll('[data-quick-amount]'));
  const saved=panel.querySelector('.dt-quick-saved');
  const senderHint=panel.querySelector('#dtSenderHint');
  let senderRead=0,editingSender=false,authUser;
  const getDb=()=>typeof supabaseClient!=='undefined'?supabaseClient:null;
  let authBound=false;
  function showSavedSender(phone){
    saved.querySelector('bdi').textContent=phone;
    saved.hidden=!phone;
    sender.hidden=Boolean(phone);
    senderHint.hidden=Boolean(phone);
  }
  async function loadSavedSender(){
    const version=++senderRead;
    const db=getDb();
    bindAuth();
    if(!db||method!=='ussd'||sender.value||editingSender)return;
    const canApply=()=>version===senderRead&&method==='ussd'&&!sender.value&&!editingSender&&!busy&&!prepared;
    try{
      const {data:auth,error:authError}=await db.auth.getUser();
      if(!canApply()||authError||!auth?.user?.id)return;
      const {data,error}=await db.rpc('get_my_saved_sender_phones');
      if(!canApply()||error||!Array.isArray(data))return;
      const candidates=data.map(row=>({phone:normalize(row.phone),primary:row.primary===true}))
        .filter(row=>row.phone&&row.phone!==shopNumber());
      const phone=(candidates.find(row=>row.primary)||(candidates.length===1?candidates[0]:null))?.phone;
      if(!phone)return;
      sender.value=phone;
      showSavedSender(phone);
    }catch(_){/* Manual entry remains usable. */}
  }
  saved.querySelector('button').addEventListener('click',()=>{
    if(busy)return;
    editingSender=true;
    showSavedSender('');
    sender.focus();
    sender.select();
  });
  const senderField=sender.closest('.dt-purple-field');
  const amountLabel=panel.querySelector('label[for="dtAmount"] span:last-child');
  const methodButtons=Array.from(panel.querySelectorAll('[data-topup-method]'));
  const normalize=(v)=>{
    let d=String(v||'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632))
      .replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[\s()-]/g,'');
    d=d.replace(/^(?:\+218|00218|218)(?=9[24]\d{7}$)/,'');
    if(/^9[24]\d{7}$/.test(d))d='0'+d;
    return /^09[24]\d{7}$/.test(d)?d:'';
  };
  const message=(text,kind)=>{
    if(msg.textContent!==text)msg.textContent=text;
    if(msg.dataset.kind!==(kind||''))msg.dataset.kind=kind||'';
  };
  let busy=false,prepared=null,method=null;
  const isManual=()=>method==='manual';
  const actionLabel=()=>isManual()?'تسجيل طلب التحويل':readTransferAmount()?'حوّل':'متابعة الشحن';
  const helperText=()=>isManual()
    ?'جهّز الطلب أولًا، وبعدها حوّل من نفس الرقم وبنفس المبلغ إلى رقم المتجر.'
    :'أكّد التحويل من شريحة ليبيانا. الرصيد ينضاف بعد التحقق من وصوله.';
  function readTransferAmount(){
    const raw=enteredAmount.value.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776));
    const value=Number(raw);
    return /^\d+$/.test(raw)&&Number.isSafeInteger(value)&&value>=1&&value<=10000?value:0;
  }
  function refreshDirectAction(){
    const direct=method==='ussd';
    const value=direct?readTransferAmount():0;
    const label=value?value+' د.ل':'';
    confirm.classList.toggle('dt-direct-action',direct);
    if(directAmount.textContent!==label)directAmount.textContent=label;
    const state=document.getElementById('dtInlineTopupStatus')?.dataset.state;
    directAmount.hidden=!value||busy||state==='approved';
    if(!busy&&!confirm.disabled)confirm.querySelector('span').textContent=actionLabel();
    for(const option of amountOptions){
      option.disabled=busy;
      const pressed=option.dataset.quickAmount==='custom'
        ? value>0&&!amountOptions.some(b=>Number(b.dataset.quickAmount)===value)
        : Number(option.dataset.quickAmount)===value;
      option.setAttribute('aria-pressed',String(pressed));
    }
  }
  function refreshMethodActions(){
    refreshDirectAction();
    const ready=Boolean(prepared?.link?.isConnected);
    fallback.hidden=!method||isManual()||!ready;
    manualInstructions.hidden=!isManual()||!ready||!waitingVerification();
    copy.disabled=busy||(isManual()&&(!ready||verifierState()==='approved'||verifierState()==='rejected'));
    syncVerifyAction();
  }
  function syncVerifyAction(){
    const show=isManual()&&waitingVerification();
    verify.hidden=!show;
    confirm.hidden=show;
    verify.disabled=verifying;
    const label=verifying?'جاري التحقق…':'تحقّق من التحويل';
    if(verify.textContent!==label)verify.textContent=label;
  }
  verify.addEventListener('click',async()=>{
    if(!isManual()||!waitingVerification()||verifying)return;
    if(typeof window.L1017nDirectTransfer?.check!=='function'){
      message('حدّث الصفحة لمتابعة التحقق. ما تعاودش التحويل.','error');
      return;
    }
    verifying=true;syncVerifyAction();
    try{
      await window.L1017nDirectTransfer.check();
      if(waitingVerification())message('تقدر تتابع نتيجة التحقق هنا. ما تعاودش التحويل.','');
    }finally{verifying=false;syncVerifyAction();}
  });
  new MutationObserver(syncVerifyAction).observe(form,{childList:true,subtree:true,attributes:true,attributeFilter:['data-state']});
  function refreshAfterExistingManual(){
    if(!isManual()||!waitingVerification())return false;
    message('عندك تحويل قيد التحقق. تابع حالته وما تعاودش التحويل.','');
    syncVerifyAction();verify.focus();return true;
  }
  function updateTopupScreen(){
    const page=form.closest('#topupDedicatedPage');
    if(!page)return;
    const heading=page.querySelector('.topup-dedicated-title');
    heading.textContent=method?(isManual()?'تحويل يدوي':'شحن رصيد ليبيانا'):'شحن المحفظة';
    page.classList.toggle('libyana-method-active',Boolean(method));
    page.classList.toggle('libyana-manual-active',method==='manual');
    page.classList.toggle('libyana-ussd-active',method==='ussd');
    page.classList.toggle('libyana-picker-open',!method);
    page.scrollTop=0;
  }
  for(const button of manualButtons){
    button.addEventListener('click',()=>form.closest('#topupDedicatedPage')?.querySelector('.topup-dedicated-back')?.click());
  }
  function openMethodMenu(){
    if(method||methodMenu.open||!form.closest('#topupDedicatedPage'))return;
    updateTopupScreen();
    methodMenu.showModal();
  }
  function closeMethodMenu(){
    methodMenu.close();
    form.closest('#topupDedicatedPage')?.querySelector('.topup-dedicated-back')?.click();
  }
  form.addEventListener('l1017n:topup-open',openMethodMenu);
  methodMenu.querySelector('.dt-topup-method-close').addEventListener('click',closeMethodMenu);
  methodMenu.addEventListener('cancel',event=>{
    event.preventDefault();
    closeMethodMenu();
  });
  methodButtons.forEach(button=>button.addEventListener('click',()=>{
    if(busy)return;
    if(button.dataset.topupMethod==='cards'){
      if(typeof window.openCardTopupPage!=='function'){
        message('تعبئة الكروت غير جاهزة الآن. حدّث الصفحة وحاول مرة ثانية.','error');
        return;
      }
      methodMenu.close();
      method=null;
      form.closest('#topupDedicatedPage')?.querySelector('.topup-dedicated-back')?.click();
      window.openCardTopupPage();
      return;
    }
    method=button.dataset.topupMethod;
    const manual=isManual();
    methodMenu.close();
    transferDetails.hidden=false;
    guide.hidden=manual;
    receiverField.open=manual;
    if(!manual)void loadSavedSender();
    for(const element of manualElements)element.hidden=!manual;
    transferTitle.textContent=manual?'تحويل ليبيانا اليدوي':'بيانات التحويل';
    transferSubtitle.textContent=manual?'اشحن محفظة L1017n برصيد ليبيانا':'اكتب رقمك وحدّد مبلغ التحويل';
    receiverLabel.textContent=manual?'رقم ليبيانا للمتجر':'الرقم المحوّل إليه';
    amountLabel.textContent=manual?'مبلغ التحويل':'المبلغ المحوّل';
    enteredAmount.placeholder=manual?'0':'مثال: 10';
    if(manual)senderField.before(receiverField);
    else senderField.after(receiverField);
    refreshMethodActions();
    if(!confirm.disabled)confirm.querySelector('span').textContent=actionLabel();
    if(!prepared&&!document.getElementById('dtInlineTopupStatus'))message(helperText(),'');
    updateTopupScreen();
    transferTitle.focus({preventScroll:true});
  }));
  form.addEventListener('l1017n:topup-back',event=>{
    if(!method)return;
    event.preventDefault();
    const previous=method;
    method=null;
    senderRead++;
    copyFeedback.textContent='';
    transferDetails.hidden=true;
    refreshMethodActions();
    openMethodMenu();
    methodButtons.find(button=>button.dataset.topupMethod===previous)?.focus({preventScroll:true});
  });
  // Preparing a new USSD intent is not a rejection. Keep a visible loading
  // indicator until the backend either provides the dial link or reports an error.
  function showPreparing(){
    let box=document.getElementById('dtInlineTopupStatus');
    if(!box){
      box=document.createElement('div');
      box.className='dt-inline-credit';
      box.id='dtInlineTopupStatus';
      box.setAttribute('role','status');
      box.setAttribute('aria-live','polite');
      msg.insertAdjacentElement('afterend',box);
    }
    box.hidden=false;
    box.dataset.state='preparing';
    const dots=document.createElement('span');
    dots.className='dt-inline-credit-symbol dt-wait-dots';
    dots.setAttribute('aria-hidden','true');
    for(let i=0;i<3;i++){
      const dot=document.createElement('i');
      dot.className='dt-wait-dot';
      dots.appendChild(dot);
    }
    const text=document.createElement('span');
    text.className='dt-inline-credit-copy';
    const title=document.createElement('strong');
    title.textContent='جاري تجهيز طلب التحويل';
    const detail=document.createElement('small');
    detail.textContent='بعد تحويل الرصيد سنتابع التحقق تلقائيًا.';
    text.append(title,detail);
    box.replaceChildren(dots,text);
  }
  function hidePreparing(){
    const box=document.getElementById('dtInlineTopupStatus');
    if(box?.dataset.state==='preparing')box.remove();
  }
  const shopNumber=()=>normalize(window.L1017nDirectTransfer?.receiver);
  const senderNumber=()=>{
    const candidate=normalize(sender.value);
    const shop=shopNumber();
    return candidate&&(!shop||candidate!==shop)?candidate:'';
  };
  window.L1017nTopupWizard={
    getStep:()=>3,
    getSenderPhone:senderNumber,
    reset:()=>{prepared=null;refreshMethodActions();},
  };
  function resetApprovedPresentation(){
    const done=document.getElementById('dtInlineTopupStatus');
    if(done?.dataset.state==='approved'||done?.dataset.state==='rejected')done.remove();
    if(confirm.disabled){
      confirm.disabled=false;
      const label=confirm.querySelector('span');
      if(label)label.textContent=actionLabel();
    }
  }
  sender.addEventListener('input',()=>{
    editingSender=true;
    showSavedSender('');
    sender.removeAttribute('aria-invalid');
    prepared=null;refreshMethodActions();
    resetApprovedPresentation();
    if(shopNumber()&&normalize(sender.value)===shopNumber())message('هذا رقم المتجر؛ أدخل رقم ليبيانا الذي ستحوّل منه.','error');
    else message(helperText(),'');
  });
  enteredAmount.addEventListener('input',()=>{
    prepared=null;refreshMethodActions();
    resetApprovedPresentation();
    message(helperText(),'');
  });
  for(const option of amountOptions){
    option.addEventListener('click',()=>{
      if(busy)return;
      const value=option.dataset.quickAmount;
      if(value==='custom'){
        enteredAmount.focus();
        enteredAmount.select();
        return;
      }
      enteredAmount.value=value;
      enteredAmount.dispatchEvent(new Event('input',{bubbles:true}));
    });
  }
  copy.addEventListener('click',async()=>{
    const receiver=receiverInput.value;
    if(!normalize(receiver))return;
    let copied=false;
    let timeout;
    try{
      await Promise.race([
        navigator.clipboard.writeText(receiver),
        new Promise((_,reject)=>{timeout=setTimeout(reject,1800);})
      ]);
      copied=true;
    }catch(_){
      // Keep the displayed number selectable when clipboard permission fails.
    }finally{
      clearTimeout(timeout);
    }
    if(transferDetails.hidden||receiverInput.value!==receiver)return;
    const tone=copied?'success':'error';
    const notice=copied?'تم نسخ رقم المتجر':'تعذّر نسخ الرقم';
    const detail=copied?'الرقم جاهز للصق في تطبيق التحويل.':'اضغط مطوّلًا على الرقم لنسخه.';
    if(window.L1017nToast){
      copyFeedback.textContent='';
      window.L1017nToast.show(notice,tone,{detail});
    }else{
      copyFeedback.dataset.kind=tone;
      copyFeedback.textContent=notice+'. '+detail;
    }
    if(!copied){receiverInput.focus({preventScroll:true});receiverInput.select();}
  });
  function sync(){
    const receiver=window.L1017nDirectTransfer?.receiver;
    if(receiver&&receiverInput.value!==receiver){
      receiverInput.value=receiver;
      copyFeedback.textContent='';
    }
    const shop=normalize(receiver);
    if(shop&&normalize(sender.value)===shop){
      sender.setAttribute('aria-invalid','true');
      message('رقم المتجر للاستقبال فقط. اكتب رقمك الذي ستحوّل منه.','error');
    }
    // An active verification marker belongs to the in-progress USSD request.
    // Do not clear its dial link every time the status DOM updates.
  }
  panel.querySelector('.dt-purple-submit').addEventListener('click',async()=>{
    if(busy||!method)return;
    const transfer=window.L1017nDirectTransfer;
    if(!transfer||!shopNumber()){message('خدمة التحويل لم تجهز بعد. تحقق من الإنترنت وحاول مرة ثانية.','error');return;}
    const from=senderNumber();
    if(!from){
      sender.setAttribute('aria-invalid','true');
      message('اكتب رقم ليبيانا صحيح يبدأ بـ 092 أو 094 ويختلف عن رقم المتجر.','error');
      showSavedSender('');sender.focus();return;
    }
    const value=readTransferAmount();
    if(!value){
      message('اكتب مبلغًا صحيحًا من 1 إلى 10000 دينار.','error');enteredAmount.focus();return;
    }
    const key=from+':'+value;
    if(prepared?.key===key&&prepared.link?.isConnected){
      if(!isManual())prepared.link.click();
      else refreshMethodActions();
      return;
    }
    if(refreshAfterExistingManual())return;
    const chosenMethod=method;
    busy=true;confirm.disabled=true;
    methodButtons.forEach(button=>{button.disabled=true});
    enteredAmount.disabled=true;sender.disabled=true;
    confirm.querySelector('span').textContent='جاري تجهيز التحويل…';
    refreshMethodActions();
    try{
      legacyAmount.value=String(value);
      // This input event intentionally invalidates any prior request. Put the
      // loading card AFTER it so resetSelection cannot erase the spinner.
      legacyAmount.dispatchEvent(new Event('input',{bubbles:true}));
      showPreparing();
      message('جاري تجهيز طلب التحويل والتحقق من بياناته…','');
      const link=await transfer.prepare();
      // auto-topup now starts watching the request BEFORE returning the link.
      // The presence of tpReturnVerify therefore indicates progress, NOT
      // an error and NOT a reason to skip opening the native Phone app.
      if(!link||!link.href){
        const state=document.getElementById('tpReturnVerify')?.dataset.state;
        if(state==='pending'||state==='delayed'){
          message('طلبك قيد التحقق. لا تكرر التحويل إذا سبق أن حوّلت الرصيد.','');
          return;
        }
        hidePreparing();
        message(document.querySelector('#transferInstructions .auto-topup-status-detail')?.textContent?.trim()||'تعذر تجهيز التحويل. حاول مرة ثانية.','error');
        return;
      }
      if(senderNumber()!==from||!link.isConnected)return;
      prepared={key,link};
      fallback.href=link.href;
      refreshMethodActions();
      fallback.onclick=(e)=>{e.preventDefault();link.click();};
      if(method===chosenMethod&&!isManual())link.click();
    }catch(err){
      hidePreparing();
      message('تعذّر تجهيز التحويل. تحقق من الاتصال ثم حاول مرة ثانية.','error');
    }finally{
      busy=false;
      methodButtons.forEach(button=>{button.disabled=false});
      enteredAmount.disabled=false;sender.disabled=false;
      refreshMethodActions();
      const state=document.getElementById('dtInlineTopupStatus')?.dataset.state;
      if(state==='approved'){
        confirm.disabled=true;
        confirm.querySelector('span').textContent='تم الشحن';
        directAmount.hidden=true;
      }else{
        confirm.disabled=false;
        confirm.querySelector('span').textContent=actionLabel();
      }
    }
  });
  function bindAuth(){
    const db=getDb();
    if(authBound||!db?.auth?.onAuthStateChange)return;
    authBound=true;
    db.auth.onAuthStateChange((event,session)=>{
    const uid=session?.user?.id||null;
    if((authUser!==undefined&&authUser!==uid)||event==='SIGNED_OUT'){
      senderRead++;
      showSavedSender('');
      sender.value='';
      prepared=null;
      editingSender=false;
      refreshMethodActions();
    }
      authUser=uid;
    });
  }
  bindAuth();
  window.addEventListener('l1017n-direct-ready',()=>{sync();void loadSavedSender();});
  sync();
  openMethodMenu();
})();
