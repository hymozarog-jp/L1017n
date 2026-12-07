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

  function render() {
    const value = amount.valueAsNumber;
    const valid = Number.isInteger(value) && value >= 1 && value <= 20;
    const ready = Boolean(customer) && !loading && !submitted && valid && Boolean(sender.value);
    fields.hidden = submitted;
    submit.hidden = submitted;
    submit.disabled = !ready;
    submit.textContent = sending ? 'جاري تسجيل الطلب…' : 'إرسال للمراجعة';
    copyNumber.disabled = loading || !customer;
    codeDetails.hidden = !ready;
    code.textContent = ready ? '*140*4*1*1*' + receiver + '*' + value + '#' : '';
    sender.disabled = loading || !customer;
    amount.disabled = loading || !customer;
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
    sender.replaceChildren(new Option('جاري تحميل أرقامك…', ''));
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
      const phones = (data || []).filter(item => /^09[13][0-9]{7}$/.test(item.phone) && item.phone !== receiver);
      sender.replaceChildren(new Option('اختر رقم المدار المحوّل', ''));
      for (const item of phones) sender.add(new Option(item.phone, item.phone));
      if (phones.length === 1) sender.value = phones[0].phone;
      if (!phones.length) {
        status.textContent = 'أضف رقم خط المدار اللي بتحوّل منه في حسابك.';
        manage.textContent = 'إدارة أرقام الهاتف';
        manage.hidden = false;
      }
    } catch {
      if (token === revision) status.textContent = 'تعذر تحميل أرقامك. اقفل النافذة وافتحها مرة ثانية.';
    } finally {
      if (token === revision) {
        loading = false;
        if (!sender.value && sender.options.length === 1) sender.options[0].text = 'رقم المدار المحوّل';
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
  sender.addEventListener('change', changeTransfer);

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
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const key = customer + ':' + amount.valueAsNumber + ':' + sender.value;
    const token = revision;
    if (request?.key !== key) request = {key, id: crypto.randomUUID()};
    const pending = request;
    loading = sending = true;
    render();
    try {
      const {data, error} = await supabaseClient.rpc('submit_madar_topup', {
        p_request_id: pending.id, p_amount: amount.valueAsNumber, p_sender_phone: sender.value
      });
      if (error || !data) throw error || new Error('request_not_created');
      if (request === pending) request = null;
      if (token === revision) {
        submitted = true;
        status.textContent = 'وصل طلبك للإدارة. تابع حالته من «طلباتي».';
      }
      if (typeof renderWallet === 'function') void renderWallet().catch(() => {});
    } catch (error) {
      if (token !== revision) return;
      status.textContent = error?.message === 'madar_sender_not_saved'
        ? 'أضف رقم المحوّل في حسابك أولاً.'
        : 'تعذر تأكيد تسجيل الطلب. أعد الضغط على إرسال، بدون إعادة التحويل.';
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
