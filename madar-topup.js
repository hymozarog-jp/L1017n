(function () {
  'use strict';
  const receiver = '0910005566';
  const dialog = document.getElementById('madarTopupDialog');
  const form = dialog.querySelector('#madarTransferForm');
  const amount = form.elements.amount;
  const sender = form.elements.sender;
  const savedSenders = document.getElementById('madarSavedSenders');
  const senderHint = document.getElementById('madarSenderHint');
  const fields = form.querySelector('.madar-transfer-fields');
  const submit = form.querySelector('[type="submit"]');
  const codeDetails = form.querySelector('[data-madar-code-details]');
  const directAmount = codeDetails.querySelector('.dt-direct-amount');
  const codeHint = codeDetails.querySelector('[data-madar-code-hint]');
  const copyNumber = form.querySelector('[data-madar-copy-number]');
  const copyCode = form.querySelector('[data-madar-copy-code]');
  const closeButtons = dialog.querySelectorAll('[data-madar-close]');
  form.querySelector('[data-madar-receiver]').textContent = receiver;
  const code = form.querySelector('output');
  const status = dialog.querySelector('#madarTransferStatus');
  const manage = dialog.querySelector('[data-madar-manage]');
  const orders = dialog.querySelector('[data-madar-orders]');
  let customer = null;
  let request = null;
  let loading = false;
  let submitted = false;
  let sending = false;
  let revision = 0;
  let savedNumbers = new Set();
  let hasPrimary = false;
  let phonesLoaded = false;

  function westernDigits(value) {
    return value
      .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
      .replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit));
  }

  function normalizeSender(value) {
    const digits = westernDigits(value)
      .replace(/[\s()-]/g, '')
      .replace(/^(?:\+218|00218|218)?(?=9[13][0-9]{7}$)/, '0');
    return /^09[13][0-9]{7}$/.test(digits) && digits !== receiver ? digits : '';
  }

  function transferAmount() {
    const digits = westernDigits(amount.value).trim().replace(/[٫,]/g, '.');
    const value = /^\d{1,2}(?:\.0+)?$/.test(digits) ? Number(digits) : 0;
    return value >= 1 && value <= 20 ? value : 0;
  }

  function setStatus(message, state = 'info') {
    status.textContent = message;
    status.dataset.state = state;
  }

  function render() {
    const value = transferAmount();
    const phone = normalizeSender(sender.value);
    const saveOnSubmit = phonesLoaded && Boolean(phone) && !savedNumbers.has(phone);
    const showCode = Boolean(customer && value && !sending);
    senderHint.textContent = saveOnSubmit
      ? 'الرقم جديد. بالضغط على «حفظ الرقم وإرسال الطلب»، ينحفظ في حسابك.'
      : 'رقم مدار يبدأ بـ 091 أو 093.';
    fields.hidden = submitted || (!customer && !loading);
    submit.hidden = submitted || (!customer && !loading);
    orders.hidden = !submitted;
    submit.disabled = sending || loading;
    submit.textContent = sending ? 'جاري إرسال الطلب…'
      : loading ? 'جاري تحميل الحساب…'
      : !phonesLoaded ? 'إعادة تحميل الأرقام'
      : saveOnSubmit ? 'حفظ الرقم وإرسال الطلب' : 'إرسال للمراجعة';
    copyNumber.disabled = !customer || sending;
    codeDetails.hidden = !customer || sending;
    directAmount.textContent = value ? value + ' د.ل' : '';
    directAmount.hidden = !value;
    code.hidden = !showCode;
    copyCode.hidden = !showCode;
    codeHint.hidden = showCode;
    code.textContent = showCode ? '*140*4*1*1*' + receiver + '*' + value + '#' : '';
    sender.disabled = !customer || sending;
    amount.disabled = !customer || sending;
    for (const button of closeButtons) button.disabled = sending;
  }

  function editTransfer(event) {
    event.currentTarget.removeAttribute('aria-invalid');
    if (phonesLoaded) setStatus('');
    render();
  }

  async function loadPhones(token) {
    loading = true;
    setStatus('جاري تحميل الأرقام المحفوظة…');
    render();
    try {
      const {data, error} = await supabaseClient.rpc('get_my_saved_sender_phones');
      if (token !== revision) return;
      if (error) throw error;
      const phones = Array.isArray(data) ? data : [];
      hasPrimary = phones.some(item => item.primary);
      savedNumbers = new Set(phones.map(item => normalizeSender(item.phone)).filter(Boolean));
      savedSenders.replaceChildren(...[...savedNumbers].map(phone => new Option(phone, phone)));
      if (!sender.value && savedNumbers.size === 1) sender.value = savedNumbers.values().next().value;
      phonesLoaded = true;
      setStatus('');
    } catch {
      if (token === revision) setStatus('تعذر تحميل أرقامك. اضغط «إعادة تحميل الأرقام» للمحاولة.', 'error');
    } finally {
      if (token === revision) {
        loading = false;
        render();
      }
    }
  }

  async function open() {
    if (dialog.open) return;
    const token = ++revision;
    loading = true;
    submitted = false;
    codeDetails.open = false;
    customer = null;
    form.reset();
    sender.removeAttribute('aria-invalid');
    amount.removeAttribute('aria-invalid');
    savedNumbers = new Set();
    savedSenders.replaceChildren();
    hasPrimary = false;
    phonesLoaded = false;
    manage.hidden = true;
    setStatus('جاري التحقق من تسجيل الدخول…');
    render();
    dialog.showModal();

    try {
      const user = await currentUser();
      if (token !== revision) return;
      customer = user?.id ?? null;
      if (!user) {
        setStatus('سجّل دخولك أولاً عشان ترسل طلب الشحن.');
        manage.textContent = 'اذهب إلى حسابي';
        manage.hidden = false;
        return;
      }
      await loadPhones(token);
    } catch {
      if (token === revision) {
        setStatus('تعذر التحقق من تسجيل الدخول. افتح حسابك وحاول مرة ثانية.', 'error');
        manage.textContent = 'اذهب إلى حسابي';
        manage.hidden = false;
      }
    } finally {
      if (token === revision) {
        loading = false;
        render();
      }
    }
  }

  document.addEventListener('click', event => {
    if (event.target.closest('#customerWalletChip[data-wallet-carrier="madar"] #customerTopupShortcut')) {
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
  orders.addEventListener('click', () => {
    dialog.close();
    document.querySelector('#topupDedicatedPage .topup-dedicated-back')?.click();
    if (typeof switchView === 'function') switchView('orders');
  });
  amount.addEventListener('input', editTransfer);
  sender.addEventListener('input', editTransfer);
  sender.addEventListener('change', editTransfer);

  async function copyTransferValue(value, label) {
    const token = revision;
    try {
      await navigator.clipboard.writeText(value);
      if (token !== revision || !dialog.open) return;
      if (window.L1017nToast) window.L1017nToast.show('تم نسخ ' + label, 'success');
      else setStatus('تم نسخ ' + label + '.');
    } catch {
      if (token === revision && dialog.open) setStatus('اضغط مطولًا على ' + label + ' لنسخه يدويًا.');
    }
  }
  copyNumber.addEventListener('click', () => void copyTransferValue(receiver, 'رقم المتجر'));
  copyCode.addEventListener('click', () => {
    if (code.textContent) void copyTransferValue(code.textContent, 'كود المدار');
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || submitted || !customer) return;
    if (!phonesLoaded) {
      await loadPhones(revision);
      return;
    }
    const phone = normalizeSender(sender.value);
    const value = transferAmount();
    if (!phone || !value) {
      const invalidField = phone ? amount : sender;
      setStatus(phone ? 'اكتب مبلغًا صحيحًا من 1 إلى 20 د.ل.' : 'اكتب رقم مدار صحيح يبدأ بـ 091 أو 093.', 'error');
      invalidField.setAttribute('aria-invalid', 'true');
      invalidField.focus();
      return;
    }
    setStatus('');
    const key = customer + ':' + value + ':' + phone;
    const token = revision;
    if (request?.key !== key) request = {key, id: crypto.randomUUID()};
    const pending = request;
    sending = true;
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
      const {data, error} = await supabaseClient.functions.invoke('l1017n-topup-notify', {
        body: {action: 'submit_madar', request_id: pending.id, amount: value, sender_phone: phone}
      });
      if (error || data?.request_id !== pending.id) {
        const result = await error?.context?.json?.().catch(() => null);
        throw new Error(result?.error || 'madar_submission_failed');
      }
      if (data.notification?.error) {
        console.warn('[madar top-up] Review request saved, notification pending.');
      }
      if (request === pending) request = null;
      if (token === revision) {
        submitted = true;
        setStatus('تم إرسال طلب الشحن للإدارة. تقدر تتابع حالته من «طلباتي».', 'success');
      }
      if (typeof renderWallet === 'function') void renderWallet().catch(() => {});
    } catch (error) {
      if (token !== revision) return;
      if (error?.code === '23505') {
        setStatus('هذا الرقم محفوظ في حساب آخر. اكتب رقم خطك.', 'error');
      } else if (/contact_phone_limit|primary_phone_required/.test(error?.message || '')) {
        setStatus('راجع أرقام الهاتف المحفوظة في حسابك، ثم جرّب مرة ثانية.', 'error');
        manage.textContent = 'إدارة أرقام الهاتف';
        manage.hidden = false;
      } else if (error?.message === 'madar_sender_not_saved') {
        phonesLoaded = false;
        setStatus('تغيّرت الأرقام المحفوظة. أعد تحميلها وراجع الرقم قبل الإرسال.', 'error');
      } else if (!savedNumbers.has(phone)) {
        setStatus('تعذر حفظ رقمك. أعد المحاولة بدون إعادة التحويل.', 'error');
      } else {
        setStatus('تعذر تأكيد تسجيل الطلب. جرّب زر الإرسال مرة ثانية بدون إعادة التحويل.', 'error');
      }
    } finally {
      sending = false;
      if (token === revision) render();
    }
  });

  window.openMadarTopup = open;
})();
