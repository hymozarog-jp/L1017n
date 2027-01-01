(function(){
  var s=document.createElement('script');
  s.src='legacy-app.js?robux-price-align-20261229=1&madar-robux-same-prices-20270101=1&robux-inner-art-20261227=1&tiktok-manual-20261224=1&social-merchant-price-20261224=1&robux-day-offer-20261212=1&robux-continue-20261215=1&orders-robux-delivery-20261215=1&account-name-reminder-20261215=1&v=catalog-maintenance-20261211&robux-libyana-1000-offer-1&remember-robux-one-tap-1&madar-packages-1&order-product-photos-1&robux-bottom-sheet-1&robux-art-5e3d56b&checkout-account-required-20261206-2&store-names-20261206&copy-confirmation-20261204&notice-queue-20261204&smooth-dock-20261202&cf-cover-20261130&cloudflare-pro-20261130&netflix-order-delivery-20261129';
  s.onerror=function(){console.error('تعذر تحميل وظائف المتجر')};
  s.onload=function(){
    var auto=document.createElement('script');
    auto.src='auto-topup.js?all-saved-senders-20261226=1&no-topup-popup-20261220=1&manual-check-20261211=1&v=typed-libyana-sender-20261207&notice-queue-20261204&copy-top-20261128-2&restore-transfer-code-20261118&saved-sender-20261118&inline-real-credit-20261108-2&dial-code-telegram-20261105-1&sms-auto-amount-20261109=1&native-dialer-auto-20261109=1&three-dots-20261109=2-horizontal&no-telegram-approval=20261109-1&direct-transfer-label-20261109-1';
    auto.onerror=function(){console.error('تعذر تحميل الشحن الآلي');var b=document.getElementById('transferInstructions');if(b)b.textContent='تعذر تحميل خدمة الشحن الآلي؛ لا تحوّل حتى يتم إصلاحها.'};
    document.body.appendChild(auto);
    var ranking=document.createElement('script');
    ranking.src='google-leaderboard.js?rank-display-only-20261230=1&store-social-20261223=2&v=money-rank-top-20261222&compact-rank-20261222&rank-one-control-20261211&rank-privacy-toolbar-1&activity-ranks-1&ranking-name-visibility-20261206';
    ranking.onerror=function(){console.error('تعذر تحميل عرض التصنيف')};
    document.body.appendChild(ranking);
    // Record first-party anonymous browser sessions only after the store API loads.
    var visitorCounter=document.createElement('script');
    visitorCounter.src='traffic-counter.js?v=anonymous-dashboard-20261109-1';
    visitorCounter.onerror=function(){console.warn('[traffic] Counter unavailable')};
    document.body.appendChild(visitorCounter);
    var loadUnifiedAdminHub=function(){
      var hub=document.createElement('script');
      hub.src='admin-hub.js?v=admin-code-deliveries-20261124-2&omnex-roblox-catalog-20261111-1&wallet-fullscreen-20261110-1&unified-finance-20261110-1&robux-profit-sync-20261109-1&visitors-accounts-20261111-1';
      hub.onerror=function(){console.warn('[admin] Unified administration interface unavailable')};
      document.body.appendChild(hub);
    };
    var extras=document.createElement('script');
    extras.src='store-business-extras.js?v=redeem-one-point-20261202&account-points-20261202&top-feedback-20261130&general-review-20261130&review-form-state-20261130&review-actions-20261130&one-review-per-customer-20261110-1&latest-order-review-once-20261110-1&reviewer-names-20261110-1&reference-customer-reviews-20261110-1&points-progress-20261110-1&unified-finance-20261110-1&completion-rating-20261110-1&robux-cost-calculator-20261109-1&public-review-form=1';
    extras.onload=loadUnifiedAdminHub;
    extras.onerror=function(){
      console.warn('[store] Rewards and reviews unavailable');
      loadUnifiedAdminHub();
    };
    document.body.appendChild(extras);
    // Independent admin-only Robux sales counter; does not touch wallet/inventory.
    var soldTracker=document.createElement('script');
    soldTracker.src='admin-robux-sales.js?v=sold-counter-20261109-2-direct-total';
    soldTracker.onerror=function(){console.warn('[admin] Robux sales tracker unavailable')};
    document.body.appendChild(soldTracker);
  };
  document.body.appendChild(s);
})();
