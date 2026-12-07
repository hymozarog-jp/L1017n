(function () {
  'use strict';
  const receiver = '0910005566';
  const dialog = document.getElementById('madarTopupDialog');
  const form = dialog.querySelector('#madarTransferForm');
  const amount = form.elements.amount;
  const sender = form.elements.sender;
  const savedSenders = document.getElementById('madarSavedSenders');
  const saveSender = form.elements.saveSender;
  const saveSenderLabel = saveSender.closest('label');
  const fields = form.querySelector('.madar-transfer-fields');
  const submit = form.querySelector('[type="submit"]');
  const codeDetails = form.querySelector('[data-madar-code-details]');
  const copyNumber = form.querySelector('[data-madar-copy-number]');
  const copyCode = form.querySelector('[data-madar-copy-code]');
  const closeButtons = dialog.querySelectorAll('[data-madar-close]');
  form.querySelector('[data-madar-receiver]').textContent = receiver;
  const code = form.querySelector('output');
  const status = dialog.querySelector('#madarTransferStatus');
  const manage = dialog.querySelector('[data-madar-manage]');
  let customer = null;
  let request = null;
  let loading = false;
  let submitted = false;
  let sending = false;
  let revision = 0;
  let savedNumbers = new Set();
  let hasPrimary = false;
  let phonesLoaded = false;

  function normalizeSender(value) {
    const digits = value
      .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
      .replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))
      .replace(/[\s()-]/g, '')
      .replace(/^(?:\+218|00218|218)(?=9[13][0-9]{7}$)/, '0');
    return /^09[13][0-9]{7}$/.test(digits) && digits !== receiver ? digits : '';
  }

  function render() {
    const value = amount.valueAsNumber;
    const valid = Number.isInteger(value) && value >= 1 && value <= 20;
    const phone = normalizeSender(sender.value);
    const needsSave = Boolean(phone) && !savedNumbers.has(phone);
    const canEdit = Boolean(customer) && phonesLoaded && !loading;
    const ready = canEdit && !submitted && valid && Boolean(phone) && (!needsSave || saveSender.checked);
    saveSenderLabel.hidden = !needsSave;
    saveSender.disabled = !canEdit;
    fields.hidden = submitted;
    submit.hidden = submitted;
    submit.disabled = !ready;
    submit.textContent = sending ? 'جاري تسجيل الطلب…' : 'إرسال للمراجعة';
    copyNumber.disabled = loading || !customer;
    codeDetails.hidden = !ready;
    code.textContent = ready ? '*140*4*1*1*' + receiver + '*' + value + '#' : '';
    sender.disabled = !canEdit;
    amount.disabled = !canEdit;
    for (const button of closeButtons) button.disabled = sending;
  }

  function changeTransfer() {
    status.textContent = '';
    render();
  }

  async function open() {
    if (dialog.open) return;
    const token = ++revision;
    loading = true;
    submitted = false;
    codeDetails.open = false;
    customer = null;
    form.reset();
    savedNumbers = new Set();
    savedSenders.replaceChildren();
    hasPrimary = false;
    phonesLoaded = false;
    manage.hidden = true;
    status.textContent = '';
    render();
    dialog.showModal();

    try {
      const user = await currentUser();
      if (token !== revision) return;
      customer = user?.id ?? null;
      if (!user) {
        status.textContent = 'سجّل دخولك أولاً لشحن محفظة المدار.';
        manage.textContent = 'اذهب إلى حسابي';
        manage.hidden = false;
        return;
      }
      const {data, error} = await supabaseClient.rpc('get_my_saved_sender_phones');
      if (token !== revision) return;
      if (error) throw error;
      const phones = Array.isArray(data) ? data : [];
      hasPrimary = phones.some(item => item.primary);
      savedNumbers = new Set(phones.map(item => normalizeSender(item.phone)).filter(Boolean));
      for (const phone of savedNumbers) savedSenders.append(new Option(phone, phone));
      if (savedNumbers.size === 1) sender.value = savedNumbers.values().next().value;
      phonesLoaded = true;
    } catch {
      if (token === revision) status.textContent = 'تعذر تحميل أرقامك. اقفل النافذة وافتحها مرة ثانية.';
    } finally {
      if (token === revision) {
        loading = false;
        render();
      }
    }
  }

  document.addEventListener('click', event => {
    if (event.target.closest('#madarWalletTopup, #customerWalletChip[data-wallet-carrier="madar"] #customerTopupShortcut')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      void open();
    }
  }, true);
  for (const button of closeButtons) button.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => {
    if (sending) event.preventDefault();
  });
  dialog.addEventListener('close', () => { revision++; });
  manage.addEventListener('click', () => {
    dialog.close();
    document.querySelector('#topupDedicatedPage .topup-dedicated-back')?.click();
    if (typeof switchView === 'function') switchView('account');
  });
  amount.addEventListener('input', changeTransfer);
  sender.addEventListener('input', () => {
    saveSender.checked = false;
    changeTransfer();
  });
  saveSender.addEventListener('change', changeTransfer);

  async function copyTransferValue(value, label) {
    const token = revision;
    try {
      await navigator.clipboard.writeText(value);
      if (token !== revision || !dialog.open) return;
      if (window.L1017nToast) window.L1017nToast.show('تم نسخ ' + label, 'success');
      else status.textContent = 'تم نسخ ' + label + '.';
    } catch {
      if (token === revision && dialog.open) status.textContent = 'اضغط مطولًا على ' + label + ' لنسخه يدويًا.';
    }
  }
  copyNumber.addEventListener('click', () => void copyTransferValue(receiver, 'رقم المتجر'));
  copyCode.addEventListener('click', () => {
    if (code.textContent) void copyTransferValue(code.textContent, 'كود المدار');
  });
  async function notifyAdmin(requestId) {
    try {
      const {data, error} = await supabaseClient.functions.invoke('l1017n-topup-notify', {
        body: {request_id: requestId}
      });
      if (!error && data?.ok) return;
    } catch {
      // The request is already recorded for review.
    }
    console.warn('[madar top-up] Telegram notification could not be confirmed.');
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const phone = normalizeSender(sender.value);
    const value = amount.valueAsNumber;
    const key = customer + ':' + value + ':' + phone;
    const token = revision;
    if (request?.key !== key) request = {key, id: crypto.randomUUID()};
    const pending = request;
    loading = sending = true;
    render();
    try {
      if (!savedNumbers.has(phone)) {
        const method = hasPrimary ? 'save_my_additional_contact_phone' : 'save_my_libyana_phone';
        const {data: saved, error: saveError} = await supabaseClient.rpc(method, {p_phone: phone.slice(1)});
        if (saveError || saved !== phone.slice(1)) throw saveError || new Error('madar_save_failed');
        hasPrimary = true;
        savedNumbers.add(phone);
        savedSenders.append(new Option(phone, phone));
        sender.value = phone;
        window.dispatchEvent(new Event('l1017n:account-phones-updated'));
      }
      const {data, error} = await supabaseClient.rpc('submit_madar_topup', {
        p_request_id: pending.id, p_amount: value, p_sender_phone: phone
      });
      if (error || !data) throw error || new Error('request_not_created');
      if (request === pending) request = null;
      if (token === revision) {
        submitted = true;
        status.textContent = 'تم تسجيل طلب الشحن للمراجعة. تابع حالته من «طلباتي».';
      }
      void notifyAdmin(data);
      if (typeof renderWallet === 'function') void renderWallet().catch(() => {});
    } catch (error) {
      if (token !== revision) return;
      if (error?.code === '23505') {
        status.textContent = 'هذا الرقم محفوظ في حساب آخر. اكتب رقم خطك المسجّل باسمك.';
      } else if (/contact_phone_limit|primary_phone_required/.test(error?.message || '')) {
        status.textContent = 'راجع أرقام الهاتف المحفوظة في حسابك، ثم جرّب مرة ثانية.';
        manage.textContent = 'إدارة أرقام الهاتف';
        manage.hidden = false;
      } else if (!savedNumbers.has(phone)) {
        status.textContent = 'تعذر حفظ رقمك. أعد المحاولة، بدون إعادة التحويل.';
      } else {
        status.textContent = 'تعذر تأكيد تسجيل الطلب. أعد الضغط على إرسال، بدون إعادة التحويل.';
      }
    } finally {
      sending = false;
      if (token === revision) {
        loading = false;
        render();
      }
    }
  });

  window.openMadarTopup = open;
})();
