(function () {
  'use strict';
  const receiver = '0910005566';
  const dialog = document.getElementById('madarTopupDialog');
  const form = dialog.querySelector('#madarTransferForm');
  const amount = form.elements.amount;
  const sender = form.elements.sender;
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

  function westernDigits(value) {
    return value
      .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
      .replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit));
  }

  function normalizeSender(value) {
    // Clipboard and RTL phone formatting can insert invisible direction marks.
    const compact = westernDigits(value.normalize('NFKC'))
      .replace(/[\s\p{Cf}\p{Pd}()]/gu, '');
    const local = compact.replace(/^(?:\+218|00218|218)0?(?=9[13][0-9]{7}$)/, '0');
    const digits = /^9[13][0-9]{7}$/.test(local) ? '0' + local : local;
    return /^09[13][0-9]{7}$/.test(digits) ? digits : '';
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
    const showCode = Boolean(customer && value && !sending);
    fields.hidden = submitted || (!customer && !loading);
    submit.hidden = submitted || (!customer && !loading);
    orders.hidden = !submitted;
    submit.disabled = sending || loading;
    submit.textContent = sending ? 'جاري إرسال الطلب…'
      : loading ? 'جاري تحميل الحساب…'
      : 'إرسال للمراجعة';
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
    setStatus('');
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
    sender.removeAttribute('aria-invalid');
    amount.removeAttribute('aria-invalid');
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
      setStatus('');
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
    const phone = normalizeSender(sender.value);
    const value = transferAmount();
    if (!phone || phone === receiver || !value) {
      const invalidField = !phone || phone === receiver ? sender : amount;
      setStatus(!phone ? 'اكتب رقمك كاملًا: 10 أرقام تبدأ بـ 091 أو 093، أو بصيغة ‎+218.'
        : phone === receiver ? 'اكتب الرقم اللي حوّلت منه، مش رقم المتجر.'
        : 'اكتب مبلغًا صحيحًا من 1 إلى 20 د.ل.', 'error');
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
      if (error?.message === 'madar_sender_not_saved') {
        setStatus('لم يُقبل رقم التحويل حاليًا. تواصل مع الإدارة لمراجعة طلبك قبل ما تعاود التحويل.', 'error');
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
