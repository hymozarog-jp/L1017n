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
        topupMethod('cards','تعبئة كروت ليبيانا','كروت',[
          'اختار قيمة كرت ليبيانا.',
          'اكتب الرقم السري للكرت.',
          'أرسل الطلب للمراجعة.'
        ])+
      '</div></dialog>'+
    '<dialog class="dt-phone-remove-dialog" aria-labelledby="dtRemovePhoneTitle" aria-describedby="dtRemovePhoneDescription">'+
      '<div class="dt-phone-remove-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16m-10 4v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></div>'+
      '<h2 id="dtRemovePhoneTitle">إزالة الرقم؟</h2>'+
      '<p id="dtRemovePhoneDescription">تبي تزيل هذا الرقم من أرقامك المحفوظة؟</p><bdi class="dt-remove-number" dir="ltr"></bdi>'+
      '<div class="dt-remove-dialog-actions"><button type="button" class="dt-remove-cancel" autofocus>إلغاء</button><button type="button" class="dt-remove-confirm">إزالة الرقم</button></div></dialog>'+
    '<div id="dtTransferDetails" hidden>'+
    '<section class="dt-card dt-purple-form" aria-labelledby="dtPurpleTitle">'+
      '<div class="dt-purple-form-top"><span class="dt-purple-form-icon" aria-hidden="true">'+illustration('ussd')+'</span><div class="dt-transfer-heading-copy"><h2 id="dtPurpleTitle" tabindex="-1">بيانات التحويل</h2><p>حدّد مبلغ التحويل واستخدم أي رقم ليبيانا محفوظ</p></div></div>'+
      '<div class="dt-purple-field dt-sender-field"><label for="dtSender"><span class="dt-purple-field-icon">'+svg('user')+'</span><span>الرقم المحوّل منه</span></label><div class="dt-quick-saved" hidden><bdi dir="ltr"></bdi><span>رقم محفوظ</span><button type="button" class="dt-quick-change">تغيير</button></div><input id="dtSender" type="tel" inputmode="tel" autocomplete="off" dir="ltr" placeholder="092xxxxxxx" aria-describedby="dtSenderHint"><p id="dtSenderHint">اكتب رقم خط ليبيانا اللي بتحوّل منه، يبدأ بـ 092 أو 094.</p><div class="dt-saved-phones" hidden><div class="dt-phones-header"><strong>أرقامك المحفوظة</strong><span class="dt-phone-count"></span></div><div class="dt-phone-list" role="group" aria-label="الأرقام المتاحة للتحويل"></div><div class="dt-inline-phone-add"><input class="dt-new-saved-phone" type="tel" inputmode="tel" autocomplete="off" dir="ltr" placeholder="092 أو 094" maxlength="16" aria-label="إضافة رقم ليبيانا"><button type="button" class="dt-save-phone">✓ حفظ</button></div><div class="dt-phone-actions"><button type="button" class="dt-manage-phones">إدارة الأرقام</button></div><p class="dt-phone-save-status" role="status" aria-live="polite"></p></div></div>'+
      '<div class="dt-purple-field"><label for="dtAmount"><span class="dt-purple-field-icon">'+svg('coins')+'</span><span>المبلغ المحوّل</span></label><div class="dt-purple-amount"><input id="dtAmount" type="text" inputmode="numeric" autocomplete="off" dir="ltr" placeholder="مثال: 10" maxlength="5" aria-label="قيمة المبلغ بالدينار الليبي" aria-describedby="dtAmountLimit"><span>د.ل</span></div><p class="dt-amount-limit" id="dtAmountLimit">الحد الأدنى <bdi>1 د.ل</bdi>، الحد الأقصى <bdi>50 د.ل</bdi> للتحويل الواحد.</p></div>'+
      '<div class="dt-quick-amounts" role="group" aria-label="مبالغ شحن سريعة">'+
        [5,10,20,50].map(value=>'<button type="button" data-quick-amount="'+value+'" aria-pressed="false">'+value+' د.ل</button>').join('')+
        '<button type="button" data-quick-amount="custom" aria-pressed="false">مبلغ آخر</button></div>'+
      '<p class="dt-purple-message" id="dtPhoneStatus" role="status" aria-live="polite">اختار طريقة شحن ليبيانا أولًا.</p>'+
      '<div class="dt-transfer-actions"><button class="dt-purple-submit" id="dtConfirm" type="button"><svg class="dt-direct-icon dt-transfer-illustration dt-box-illustration" width="42" height="42" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="dt-box-motion"><path d="M5 17 24 8 43 17 24 26Z" fill="#c5f2ac" stroke="#edffdb" stroke-width="1.6"/><path d="M5 17v19l19 9V26Z" fill="#79c78c" stroke="#e0fbd4" stroke-width="1.5"/><path d="M24 26v19l19-9V17Z" fill="#3f956d" stroke="#d9f9d1" stroke-width="1.5"/><path d="m15 12 19 10v7l-6 3v-9L9 15Z" fill="#f4df9f" stroke="#fff8d2" stroke-width="1.1"/><path d="M29 37l8-4m-8 7 5-3" stroke="#dcf9d2" stroke-width="1.4"/><path d="m12 28 6 3v6l-6-3Z" fill="#eaffd8" opacity=".9"/></g><path class="dt-box-spark" d="M39 2v8m-4-4h8M7 5v6m-3-3h6" stroke="#efffdc" stroke-width="1.8"/></svg><span>متابعة الشحن</span><bdi class="dt-direct-amount" dir="rtl" hidden></bdi></button></div>'+
      '<div id="dtUssdHandoff" class="dt-ussd-handoff" hidden>'+
        '<label for="dtUssdCode">كود ليبيانا (USSD)</label>'+
        '<div class="dt-ussd-controls"><button class="dt-ussd-copy" id="dtCopyUssd" type="button">'+svg('copy')+'<span>نسخ الكود</span></button>'+
          '<input id="dtUssdCode" type="text" dir="ltr" readonly></div>'+
        '<p>الصق الكود في لوحة الاتصال واستخدم أي خط ليبيانا محفوظ عندك. لو حوّلت، ما تعاودش التحويل.</p>'+
        '<p id="dtCopyFeedback" class="dt-copy-feedback" role="status" aria-atomic="true"></p>'+
      '</div>'+
    '</section>'+
    '<details class="dt-card dt-purple-guide dt-recharge-guide"><summary id="dtPurpleGuideTitle">كيف نشحن؟</summary>'+
      '<div class="dt-recharge-head"><span class="dt-recharge-head-icon" aria-hidden="true">'+svg('wallet')+'</span><div><h3>طريقة الشحن</h3><p>اتبع الخطوات بالترتيب لشحن محفظتك بليبيانا</p></div><span class="dt-recharge-count">4 خطوات</span></div>'+
      '<ol class="dt-recharge-timeline">'+
        '<li><span class="dt-recharge-number" aria-hidden="true">1</span><div class="dt-recharge-copy"><strong>اكتب رقمك والمبلغ</strong><small>اكتب رقم الخط اللي بتحوّل منه وحدّد المبلغ بالدينار.</small></div></li>'+
        '<li><span class="dt-recharge-number" aria-hidden="true">2</span><div class="dt-recharge-copy"><strong>اضغط «حوّل»</strong><small>الموقع يجهّز لك تحويل الرصيد إلى رقم المتجر بالمبلغ اللي اخترته.</small></div></li>'+
        '<li><span class="dt-recharge-number" aria-hidden="true">3</span><div class="dt-recharge-copy"><strong>أكمل التحويل من ليبيانا</strong><small>افتح تطبيق الهاتف، أو انسخ الكود والصقه في لوحة الاتصال. أكّد من نفس شريحة ليبيانا.</small></div></li>'+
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
  const enteredAmount=panel.querySelector('#dtAmount');
  const msg=panel.querySelector('#dtPhoneStatus');
  const confirm=panel.querySelector('#dtConfirm');
  const directAmount=confirm.querySelector('.dt-direct-amount');
  const handoff=panel.querySelector('#dtUssdHandoff');
  const codeInput=panel.querySelector('#dtUssdCode');
  const copy=panel.querySelector('#dtCopyUssd');
  const copyFeedback=panel.querySelector('#dtCopyFeedback');
  const methodMenu=panel.querySelector('.dt-topup-methods');
  const transferDetails=panel.querySelector('#dtTransferDetails');
  const transferTitle=panel.querySelector('#dtPurpleTitle');
  const amountOptions=Array.from(panel.querySelectorAll('[data-quick-amount]'));
  const saved=panel.querySelector('.dt-quick-saved');
  const senderHint=panel.querySelector('#dtSenderHint');
  let senderRead=0,editingSender=false,authUser;
  const phonesBox=panel.querySelector('.dt-saved-phones');
  const phonesList=phonesBox.querySelector('.dt-phone-list');
  const phoneCount=phonesBox.querySelector('.dt-phone-count');
  const savePhone=phonesBox.querySelector('.dt-save-phone');
  const newPhone=phonesBox.querySelector('.dt-new-saved-phone');
  const managePhones=phonesBox.querySelector('.dt-manage-phones');
  const phoneSaveStatus=phonesBox.querySelector('.dt-phone-save-status');
  let savedPhones=[],savedOwner=null,savingPhone=false,savedAccountCount=0,savedHasPrimary=false;
  function clearPhoneList(){
    if(removeDialog.open)removeDialog.close('cancel');
    savedPhones=[];savedOwner=null;savedAccountCount=0;savedHasPrimary=false;phonesList.replaceChildren();phonesBox.hidden=true;newPhone.value='';phoneSaveStatus.textContent='';
  }
  function syncPhoneControls(){
    const phone=normalize(sender.value);
    const candidate=normalize(newPhone.value);
    const selected=candidate&&savedPhones.some(row=>row.phone===candidate);
    if(!phonesBox.hidden){
      for(const button of phonesList.querySelectorAll('button')){
        button.disabled=busy||savingPhone;
        if(button.className==='dt-phone-option')button.setAttribute('aria-pressed',String(button.dataset.phone===phone));
      }
    }
    savePhone.disabled=busy||savingPhone||!savedOwner||savedPhones.length>=3||!candidate||selected||candidate===shopNumber();
    newPhone.disabled=busy||savingPhone||savedPhones.length>=3||!savedOwner;
    managePhones.disabled=busy||savingPhone;
  }
  function renderPhoneList(newlySaved=""){
    phonesList.replaceChildren();
    for(const row of savedPhones.filter(row=>row.phone&&row.phone!==shopNumber())){
      const button=document.createElement('div');
      button.className='dt-phone-option';button.dataset.phone=row.phone;
      const number=document.createElement('bdi');number.dir='ltr';number.textContent=row.phone;
      const badge=document.createElement('span');badge.className='dt-saved-badge'+(row.phone===newlySaved?' dt-just-saved':'');
      badge.setAttribute('title','رقم محفوظ');
      const tick=document.createElement('span');tick.className='dt-saved-tick';tick.textContent='✓';tick.setAttribute('aria-hidden','true');
      const label=document.createElement('span');label.textContent=row.primary?'أساسي · محفوظ':'محفوظ';
      badge.append(tick,label);
      button.append(number,badge);
      const line=document.createElement('div');line.className='dt-phone-row';
      const remove=document.createElement('button');remove.type='button';remove.className='dt-remove-phone';
      remove.setAttribute('aria-label','إزالة الرقم '+row.phone);remove.title='إزالة الرقم';
      remove.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16m-10 4v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
      remove.addEventListener('click',()=>void removeSavedPhone(row.phone));
      line.append(button,remove);phonesList.appendChild(line);
    }
    phoneCount.textContent=savedPhones.length+' / 3 ليبيانا';
    phonesBox.hidden=!savedOwner;
    syncPhoneControls();
  }
  const getDb=()=>typeof supabaseClient!=='undefined'?supabaseClient:null;
  let authBound=false;
  function showSavedSender(phone){
    saved.querySelector('bdi').textContent=phone;
    saved.hidden=!phone||Boolean(savedOwner);
    const hasSaved=savedPhones.some(row=>row.phone!==shopNumber());
    sender.hidden=hasSaved||Boolean(phone);
    senderHint.hidden=hasSaved||Boolean(phone);
  }
  async function loadSavedSender(newlySaved=""){
    const version=++senderRead;
    const db=getDb();
    bindAuth();
    if(!db||method!=='ussd')return;
    const canApply=()=>version===senderRead&&method==='ussd';
    const canPrefill=()=>canApply()&&!sender.value&&!editingSender&&!busy&&!prepared;
    try{
      const {data:auth,error:authError}=await db.auth.getUser();
      if(!canApply()||authError||!auth?.user?.id){if(canApply())clearPhoneList();return;}
      const uid=auth.user.id;
      const {data,error}=await db.rpc('get_my_saved_sender_phones');
      if(!canApply()||error||!Array.isArray(data)||(authUser!==undefined&&authUser!==uid))return;
      const wasSaved=savedPhones.some(row=>row.phone===normalize(sender.value));
      savedOwner=uid;
      // Keep all returned numbers for the existing account limit, but only
      // expose valid Libyana numbers in the transfer selection list.
      savedPhones=data.map(row=>({phone:normalize(row.phone),primary:row.primary===true})).filter(row=>row.phone);
      const count=data.filter(row=>typeof row.phone==='string').length;
      const hasPrimary=data.some(row=>row.primary===true);
      savedAccountCount=count;savedHasPrimary=hasPrimary;
      const candidates=savedPhones.filter(row=>row.phone!==shopNumber());
      const phone=(candidates.find(row=>row.primary)||(candidates.length===1?candidates[0]:null))?.phone;
      if(wasSaved&&!savedPhones.some(row=>row.phone===normalize(sender.value))&&!busy&&!prepared){sender.value='';showSavedSender('');editingSender=false;}
      if(phone&&canPrefill()){sender.value=phone;showSavedSender(phone);}
      else if(!editingSender&&savedPhones.some(row=>row.phone===normalize(sender.value)))showSavedSender(normalize(sender.value));
      renderPhoneList(newlySaved);
      if(candidates.length){sender.hidden=true;senderHint.hidden=true;message('حوّل من أي رقم ليبيانا محفوظ عندك، من غير اختيار رقم.','');}
      else if(!sender.value){sender.hidden=false;senderHint.hidden=false;}
    }catch(_){/* Manual entry remains usable. */}
  }
  saved.querySelector('button').addEventListener('click',()=>{
    if(busy)return;
    editingSender=true;
    showSavedSender('');
    sender.focus();
    sender.select();
    syncPhoneControls();
  });
  managePhones.addEventListener('click',()=>{
    if(busy||savingPhone)return;
    if(typeof window.openAccountPhonesPage==='function')window.openAccountPhonesPage('libyana');
  });
  newPhone.addEventListener('input',syncPhoneControls);
  const removeDialog=panel.querySelector('.dt-phone-remove-dialog');
  removeDialog.querySelector('.dt-remove-cancel').addEventListener('click',()=>removeDialog.close('cancel'));
  removeDialog.querySelector('.dt-remove-confirm').addEventListener('click',()=>removeDialog.close('remove'));
  removeDialog.addEventListener('cancel',event=>{event.preventDefault();removeDialog.close('cancel');});
  function confirmPhoneRemoval(phone){
    if(removeDialog.open)return Promise.resolve(false);
    removeDialog.returnValue='';
    removeDialog.querySelector('.dt-remove-number').textContent=phone;
    return new Promise(resolve=>{
      const finish=()=>{resolve(removeDialog.returnValue==='remove');};
      removeDialog.addEventListener('close',finish,{once:true});
      try{removeDialog.showModal();}
      catch(_){removeDialog.removeEventListener('close',finish);resolve(false);}
    });
  }
  async function removeSavedPhone(phone){
    if(busy||savingPhone||!savedOwner||method!=='ussd'||!savedPhones.some(row=>row.phone===phone))return;
    if(prepared){phoneSaveStatus.textContent='راجع التحويل الحالي أولًا قبل إزالة الرقم.';return;}
    const uid=savedOwner;
    if(!await confirmPhoneRemoval(phone))return;
    if(busy||savingPhone||prepared||savedOwner!==uid||method!=='ussd'||!savedPhones.some(row=>row.phone===phone))return;
    const db=getDb();if(!db)return;
    const current=()=>savedOwner===uid&&method==='ussd'&&(authUser===undefined||authUser===uid);
    const previouslyDisabled=confirm.disabled;
    savingPhone=true;confirm.disabled=true;syncPhoneControls();
    phoneSaveStatus.textContent='جاري إزالة الرقم…';
    try{
      const {data:auth,error:authError}=await db.auth.getUser();
      if(!current()||authError||auth?.user?.id!==uid)return;
      const {data,error}=await db.rpc('delete_my_saved_contact_phone',{p_phone:phone.slice(1)});
      if(!current())return;
      if(error?.message?.includes('contact_phone_pending_topup'))throw Error('فيه طلب شحن قيد المتابعة من هذا الرقم. حاول بعد انتهائه.');
      if(error||data!==true)throw Error('تعذر إزالة الرقم. حاول مرة ثانية.');
      await loadSavedSender();
      if(current())phoneSaveStatus.textContent='تمت إزالة الرقم بنجاح.';
    }catch(error){if(current())phoneSaveStatus.textContent=error.message||'تعذر إزالة الرقم.';}
    finally{savingPhone=false;if(!busy&&!previouslyDisabled&&document.getElementById('dtInlineTopupStatus')?.dataset.state!=='approved')confirm.disabled=false;syncPhoneControls();}
  }
  savePhone.addEventListener('click',async()=>{
    if(savePhone.disabled||busy||savingPhone||!savedOwner||method!=='ussd')return;
    const phone=normalize(newPhone.value);
    if(!phone||phone===shopNumber()||savedPhones.length>=3||savedPhones.some(row=>row.phone===phone))return;
    const uid=savedOwner, db=getDb();
    if(!db)return;
    const current=()=>savedOwner===uid&&method==='ussd'&&(authUser===undefined||authUser===uid);
    const previouslyDisabled=confirm.disabled;
    savingPhone=true;confirm.disabled=true;syncPhoneControls();
    phoneSaveStatus.textContent='جاري حفظ الرقم…';
    try{
      const {data:auth,error:authError}=await db.auth.getUser();
      if(!current()||authError||auth?.user?.id!==uid)return;
      const fn=savedHasPrimary?'save_my_additional_contact_phone':'save_my_libyana_phone';
      const {data,error}=await db.rpc(fn,{p_phone:phone.slice(1)});
      if(!current())return;
      if(error?.code==='23505')throw Error('هذا الرقم مستخدم في حساب آخر أو محفوظ مسبقًا.');
      if(error?.message?.includes('contact_phone_limit'))throw Error('تقدر تحفظ ثلاثة أرقام ليبيانا فقط.');
      if(error||String(data)!==phone.slice(1))throw Error('تعذّر حفظ الرقم. حاول مرة ثانية.');
      phoneSaveStatus.textContent='تم حفظ الرقم بنجاح.';
      await loadSavedSender(phone);
      if(current()){newPhone.value='';if(!prepared&&!busy&&!normalize(sender.value)&&savedPhones.some(row=>row.phone===phone)){sender.value=phone;sender.dispatchEvent(new Event('input',{bubbles:true}));editingSender=false;showSavedSender(phone);}}
    }catch(error){if(current())phoneSaveStatus.textContent=error.message||'تعذر حفظ الرقم.';}
    finally{savingPhone=false;if(!busy&&!previouslyDisabled&&document.getElementById('dtInlineTopupStatus')?.dataset.state!=='approved')confirm.disabled=false;syncPhoneControls();}
  });
  window.addEventListener('l1017n:account-phones-updated',()=>{if(method==='ussd')void loadSavedSender();});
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
  const actionLabel=()=>readTransferAmount()?'حوّل':'متابعة الشحن';
  const helperText=()=>savedPhones.some(row=>row.phone!==shopNumber())?'حوّل من أي رقم ليبيانا محفوظ عندك. الرصيد ينضاف بعد مطابقة التحويل.':'أكّد التحويل من شريحة ليبيانا. الرصيد ينضاف بعد التحقق من وصوله.';
  function readTransferAmount(){
    const raw=enteredAmount.value.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776));
    const value=Number(raw);
    return /^\d+$/.test(raw)&&Number.isSafeInteger(value)&&value>=1&&value<=50?value:0;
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
    syncHandoff();
    syncPhoneControls();
  }
  function syncHandoff(){
    const state=document.getElementById('dtInlineTopupStatus')?.dataset.state||document.getElementById('tpReturnVerify')?.dataset.state;
    const ready=method==='ussd'&&Boolean(prepared?.link?.isConnected && prepared.code)&&
      !['matched','approved','rejected','expired','cancelled'].includes(state);
    handoff.hidden=!ready;
    copy.disabled=busy||!ready;
    const value=ready?prepared.code:'';
    if(codeInput.value!==value){
      codeInput.value=value;
      copyFeedback.textContent='';
    }
  }
  new MutationObserver(syncHandoff).observe(form,{childList:true,subtree:true,attributes:true,attributeFilter:['data-state']});
  function updateTopupScreen(){
    const page=form.closest('#topupDedicatedPage');
    if(!page)return;
    const heading=page.querySelector('.topup-dedicated-title');
    heading.textContent=method?'شحن رصيد ليبيانا':'شحن المحفظة';
    page.classList.toggle('libyana-method-active',Boolean(method));
    page.classList.toggle('libyana-ussd-active',method==='ussd');
    page.classList.toggle('libyana-picker-open',!method);
    page.scrollTop=0;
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
    if(button.dataset.topupMethod!=='ussd')return;
    method='ussd';
    methodMenu.close();
    transferDetails.hidden=false;
    void loadSavedSender();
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
    if(removeDialog.open)removeDialog.close('cancel');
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
    if(savedPhones.some(row=>row.phone!==shopNumber()))return 'all-saved';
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
    const invalid=enteredAmount.value.trim()!==''&&!readTransferAmount();
    if(invalid){enteredAmount.setAttribute('aria-invalid','true');message('المبلغ لازم يكون من 1 إلى 50 د.ل.','error');}
    else{enteredAmount.removeAttribute('aria-invalid');message(helperText(),'');}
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
    const code=codeInput.value;
    if(handoff.hidden||!code)return;
    let copied=false;
    let timeout;
    try{
      await Promise.race([
        navigator.clipboard.writeText(code),
        new Promise((_,reject)=>{timeout=setTimeout(reject,1800);})
      ]);
      copied=true;
    }catch(_){/* The readonly field is selectable if clipboard access fails. */}
    finally{clearTimeout(timeout);}
    if(handoff.hidden||codeInput.value!==code)return;
    copyFeedback.dataset.kind=copied?'success':'error';
    copyFeedback.textContent=copied?'تم نسخ الكود.':'تعذّر النسخ تلقائيًا. اضغط مطوّلًا على الكود وانسخه.';
    if(!copied){codeInput.focus({preventScroll:true});codeInput.select();}
  });
  function sync(){
    const shop=shopNumber();
    if(shop&&normalize(sender.value)===shop){
      sender.setAttribute('aria-invalid','true');
      message('رقم المتجر للاستقبال فقط. اكتب رقمك الذي ستحوّل منه.','error');
    }
    // An active verification marker belongs to the in-progress USSD request.
    // Do not clear its dial link every time the status DOM updates.
  }
  panel.querySelector('.dt-purple-submit').addEventListener('click',async()=>{
    if(busy||savingPhone||!method)return;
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
      message('اكتب مبلغًا صحيحًا من 1 إلى 50 دينارًا.','error');enteredAmount.focus();return;
    }
    const key=from+':'+value;
    if(prepared?.key===key&&prepared.link?.isConnected){
      if(!handoff.hidden)prepared.link.click();
      return;
    }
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
        const state=document.getElementById('dtInlineTopupStatus')?.dataset.state||document.getElementById('tpReturnVerify')?.dataset.state;
        if(state==='pending'||state==='delayed'){
          message('طلبك قيد التحقق. لا تكرر التحويل إذا سبق أن حوّلت الرصيد.','');
          return;
        }
        hidePreparing();
        message(document.querySelector('#transferInstructions .auto-topup-status-detail')?.textContent?.trim()||'تعذر تجهيز التحويل. حاول مرة ثانية.','error');
        return;
      }
      if(senderNumber()!==from||!link.isConnected)return;
      const code=link.textContent.trim();
      prepared={key,link,code:/^\*[0-9*]+#$/.test(code)?code:''};
      refreshMethodActions();
      if(method===chosenMethod)link.click();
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
      clearPhoneList();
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
