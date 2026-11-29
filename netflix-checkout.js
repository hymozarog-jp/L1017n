(function(){
  "use strict";
  const productKey="netflix-monthly";
  const requestKey="l1017n.netflix-checkout-request";
  const cardSelector='[data-service="netflix"]';
  let offer=null;
  let busy=false;
  let offerLoaded=false;
  let requestId=null;

  function whatsappUrl(orderId){
    if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(orderId)))return null;
    const support=document.querySelector('a.support-whatsapp[href^="https://wa.me/"]');
    if(!support)return null;
    const url=new URL(support.href);
    url.searchParams.set("text","السلام عليكم، دفعت لاشتراك نتفلكس لمدة شهر عبر موقع L1017n ونبي نستلمه. رقم الطلب: "+orderId);
    return url.href;
  }
  window.L1017nNetflixCheckout={whatsappUrl};

  function client(){
    return typeof supabaseClient==="undefined"?null:supabaseClient;
  }
  const priceText=value=>Number(value).toFixed(2)+" د.ل";
  function updateCards(){
    const stock=Number(offer?.stock_quantity)||0;
    const available=Boolean(offer?.active&&stock>0);
    document.querySelectorAll(cardSelector).forEach(card=>{
      card.querySelector("[data-netflix-availability]").textContent=available?"متوفر":"غير متوفر";
      card.querySelector("[data-netflix-stock]").textContent=available?"المتوفر: "+stock:"غير متاح حاليًا";
      if(offer)card.querySelector("[data-netflix-price]").textContent=priceText(offer.price);
      card.querySelector("[data-netflix-buy]").disabled=!available;
    });
  }
  async function refresh(attempt=0){
    const api=client();
    if(!api&&attempt<20){
      setTimeout(()=>void refresh(attempt+1),500);
      return;
    }
    try{
      if(!api)throw Error("store_unavailable");
      const {data,error}=await api.from("products")
        .select("price,active,stock_quantity").eq("product_key",productKey).maybeSingle();
      if(error)throw error;
      offer=data;
    }catch{
      offer=null;
    }
    offerLoaded=true;
    updateCards();
  }
  function currentRequest(){
    if(requestId)return requestId;
    try{requestId=sessionStorage.getItem(requestKey);}catch{}
    if(!requestId){
      requestId=crypto.randomUUID();
      try{sessionStorage.setItem(requestKey,requestId);}catch{}
    }
    return requestId;
  }
  function clearRequest(){
    requestId=null;
    try{sessionStorage.removeItem(requestKey);}catch{}
  }
  function openCheckout(){
    if(document.getElementById("netflixCheckout")||!offer?.active||Number(offer.stock_quantity)<1)return;
    const expectedPrice=Number(offer.price);
    const dialog=document.createElement("dialog");
    dialog.id="netflixCheckout";
    dialog.dir="rtl";
    dialog.setAttribute("aria-labelledby","netflixCheckoutTitle");
    dialog.innerHTML='<form class="netflix-checkout-form">'
      +'<header class="netflix-checkout-header">'
      +'<img src="netflix-monthly.webp" alt="" width="56" height="56">'
      +'<div><h2 id="netflixCheckoutTitle">شراء اشتراك نتفلكس</h2><p>اشتراك لمدة شهر</p></div></header>'
      +'<dl class="netflix-checkout-summary">'
      +'<div><dt>طريقة الدفع</dt><dd>رصيد المحفظة</dd></div>'
      +'<div><dt>الإجمالي</dt><dd><strong data-netflix-total></strong></dd></div></dl>'
      +'<p class="netflix-checkout-note">بعد الدفع، يظهر زر واتساب لاستلام الاشتراك.</p>'
      +'<p class="netflix-checkout-result" role="status" data-netflix-result></p>'
      +'<div class="netflix-checkout-actions"><button type="submit">تأكيد الدفع</button>'
      +'<button type="button" data-netflix-close autofocus>إغلاق</button></div></form>';
    dialog.querySelector("[data-netflix-total]").textContent=priceText(expectedPrice);
    const form=dialog.querySelector("form");
    const submit=form.querySelector('[type="submit"]');
    const result=form.querySelector("[data-netflix-result]");
    const closeButton=form.querySelector("[data-netflix-close]");
    closeButton.addEventListener("click",()=>dialog.close());
    dialog.addEventListener("cancel",event=>{if(busy)event.preventDefault();});
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      if(busy)return;
      busy=true;
      submit.disabled=true;
      closeButton.disabled=true;
      result.textContent="جاري التحقق من الحساب…";
      try{
        const api=client();
        if(!api)throw Error("store_unavailable");
        const {data:auth,error:authError}=await api.auth.getUser();
        if(authError||!auth?.user)throw Error("not_authenticated");
        if(typeof window.ensurePurchasePhone!=="function")throw Error("store_unavailable");
        if(!await window.ensurePurchasePhone(dialog)){
          result.textContent="أضف رقم هاتفك في حسابك قبل الدفع.";
          return;
        }

        result.textContent="جاري تأكيد الدفع…";
        const {data:order,error}=await api.rpc("purchase_netflix_subscription",{
          p_request_id:currentRequest(),p_expected_price:expectedPrice
        });
        if(error)throw error;
        const url=whatsappUrl(order?.id);
        if(!order?.id)throw Error("unknown_purchase_result");
        clearRequest();
        submit.remove();
        if(["rejected","refunded"].includes(order.status)){
          result.textContent="هذا الطلب مرفوض أو مسترجع. راجع طلباتي.";
          return;
        }
        dialog.querySelector(".netflix-checkout-note").hidden=true;
        result.textContent="تم الدفع. تواصل مع المتجر لاستلام اشتراكك.";
        if(url){
          const link=document.createElement("a");
          link.className="netflix-checkout-whatsapp";
          link.href=url;
          link.target="_blank";
          link.rel="noopener noreferrer";
          link.textContent="واتساب لاستلام الاشتراك";
          closeButton.before(link);
        }
        void api.functions.invoke("l1017n-purchase-notify",{body:{order_id:order.id}}).catch(()=>{});
        if(typeof renderWallet==="function")void Promise.resolve(renderWallet()).catch(()=>{});
        if(typeof renderOrders==="function")void Promise.resolve(renderOrders()).catch(()=>{});
        void refresh();
      }catch(error){
        const reason=String(error?.message||"");
        if(/insufficient_balance/.test(reason)){
          clearRequest();
          result.textContent="رصيد المحفظة غير كافٍ. اشحن المحفظة ثم أعد المحاولة.";
        }else if(/netflix_out_of_stock|netflix_price_changed/.test(reason)){
          clearRequest();
          result.textContent="تغيّر السعر أو التوفر. أغلق النافذة وراجع الباقة.";
          submit.remove();
          void refresh();
        }else if(/not_authenticated/.test(reason)){
          result.textContent="سجّل الدخول إلى حسابك ثم أعد المحاولة.";
        }else{
          result.textContent="تعذّر تأكيد الدفع. راجع طلباتي أو أعد المحاولة من نفس النافذة.";
        }
      }finally{
        busy=false;
        closeButton.disabled=false;
        submit.disabled=false;
      }
    });
    document.body.append(dialog);
    dialog.showModal();
  }
  document.addEventListener("click",event=>{
    if(event.target.closest("[data-netflix-buy]"))openCheckout();
    if(event.target.closest('[data-ll-category="subscriptions"]')&&offerLoaded)void refresh();
  });
  window.addEventListener("l1017n:storefront-ready",()=>void refresh(),{once:true});
  const storefrontObserver=new MutationObserver(()=>{
    if(!document.querySelector("#llSubscriptionsSection [data-netflix-buy]"))return;
    storefrontObserver.disconnect();
    if(offerLoaded)updateCards();
  });
  if(!document.querySelector("#llSubscriptionsSection [data-netflix-buy]")){
    storefrontObserver.observe(document.body,{childList:true,subtree:true});
  }
  void refresh();
})();
