(function(){
  var pageId='robloxGamePage';
  var supabaseUrl='https://cmtxsjlehjworqypbxjz.supabase.co';
  var supabaseKey='sb_publishable_NrahtO5qp8p4OgjODMbxdQ_XqbUWSAk';
  var robloxImage='game-covers/roblox-mark.svg?v=logo-square1';
  var mm2Image='game-covers/official/mobile/mm2.webp?v=official-art-20261102';
  var brainrotImage='game-covers/official/mobile/brainrot.webp?v=official-art-20261102';
  var mm2MintyImage='https://luger.gg/cdn/shop/files/11_491b96a8-e468-4b75-805c-450d32b73de7.png?v=1777750613';
  // Product-specific cutout PNG artwork: no black screenshot background.
  var mm2DeathshardImage='game-covers/mm2-deathshard.png?v=local-cutout1';
  var mm2ElderwoodBladeImage='game-covers/mm2-elderwood-blade.png?v=local-cutout1';
  var mm2NightbladeImage='game-covers/mm2-nightblade.svg?v=nightblade-20261105-1';
  var mm2PixelKnifeImage='game-covers/mm2-pixel-owner.svg?v=pixel-knife-owner-20261106-2';
  var mm2PhantomImage='game-covers/mm2-phantom.svg?v=phantom-20261107-1';
  function mm2Artwork(product){
    var custom=String(product&&product.image_url||'');
    var prefix='https://cmtxsjlehjworqypbxjz.supabase.co/storage/v1/object/public/l1017n-product-images/products/';
    if(custom.startsWith(prefix)&&/^[a-z0-9_/-]+\.(?:png|jpe?g|webp)$/i.test(custom.slice(prefix.length)))return custom;
    var key=String(product&&product.product_key||'');
    if(['mm2-harvester','mm2-icepiercer','mm2-bat','mm2-blizzard-snowstorm'].includes(key))return key+'-dec20.webp?v=transparent-20261220';
    if(key==='mm2-icecream')return 'game-covers/mm2-icecream.webp';
    if(key==='mm2-sweet-treat')return 'mm2-sweet-treat.svg?v=20261226';
    if(key==='mm2-swirly-blade'||key==='mm2-eternal-iv')return key+'.webp?v=20261226';
    if(key==='mm2-treat'||key==='mm2-green-luger'||key==='mm2-candy'||key==='mm2-chroma-darkbringer'||key==='mm2-heartblade')return key+'-optimized.webp?v=20261222';
    if(key==='mm2-minty-gun')return mm2MintyImage;
    if(key==='mm2-deathshard')return mm2DeathshardImage;
    if(key==='mm2-elderwood-blade')return mm2ElderwoodBladeImage;
    if(key==='mm2-nightblade')return mm2NightbladeImage;
    if(key==='mm2-pixel-knife')return mm2PixelKnifeImage;
    if(key==='mm2-phantom')return mm2PhantomImage;
    if(key==='mm2-embersickle'||key==='mm2-immortal'||key==='mm2-mortal')return 'game-covers/'+key+'.webp';
    return '';
  }
var styleId='robloxGamePageStyles';

  function addStyles(){
    if(document.getElementById(styleId))return;
    var s=document.createElement('style');s.id=styleId;
    s.textContent=`
      #${pageId}{position:fixed;inset:0;z-index:99990;overflow:auto;background:radial-gradient(ellipse at 70% 0%,#192c58 0%,#080d1e 45%,#050913 100%);color:#fff;padding:22px 18px 44px;font-family:'IBM Plex Sans Arabic',sans-serif;direction:rtl}
      #${pageId} .rgp-shell{max-width:860px;margin:auto}
      #${pageId} .rgp-top{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:18px;min-width:0}
      #${pageId} .rgp-inner-heading{font-size:clamp(21px,4.5vw,29px);line-height:1.45;font-weight:900;margin:0 0 15px;color:#f6f7ff}
      #${pageId}.rgp-inner-page .rgp-hero,#${pageId}.rgp-inner-page .rgp-reference-features,#${pageId}.rgp-inner-page .rgp-title{display:none!important}
      #${pageId}.rgp-inner-page .rgp-top{position:sticky;top:-16px;z-index:5;min-height:65px;margin-bottom:18px;padding:10px 12px;background:rgba(8,15,31,.94);border:1px solid #29405c;border-radius:17px;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
      #${pageId}.rgp-inner-page .rgp-brand{min-width:0;overflow-wrap:anywhere;font-size:clamp(19px,4.5vw,24px);letter-spacing:0}
      #${pageId}.rgp-inner-page .rgp-back{flex-shrink:0;min-height:42px;padding:8px 15px;white-space:nowrap}
      #${pageId}.rgp-inner-page .rgp-mm2-subcategory{margin-top:0}
      #${pageId}.rgp-inner-page .rgp-packages{margin-top:10px}
      #${pageId} .rgp-brand{font-weight:800;font-size:20px;letter-spacing:.5px}
      #${pageId} .rgp-back{border:1px solid #23415f;background:#091727;color:#fff;border-radius:999px;padding:10px 18px;cursor:pointer;font:inherit}
      #${pageId} .rgp-hero{position:relative;min-height:245px;border-radius:28px;overflow:hidden;border:1px solid #1268c9;box-shadow:0 25px 80px rgba(0,93,255,.18);background:#071526}
      #${pageId} .rgp-hero img{position:absolute;top:0;bottom:0;left:0;width:44%;height:100%;object-fit:contain;object-position:center;opacity:.97;filter:drop-shadow(0 8px 18px rgba(0,0,0,.45))}
      #${pageId} .rgp-hero:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(2,8,18,.06) 0%,rgba(2,8,18,.32) 44%,rgba(2,8,18,.9) 100%)}
      #${pageId} .rgp-hero-content{position:relative;z-index:2;min-height:245px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:30px;max-width:650px}
      #${pageId} .rgp-kicker{color:#55b5ff;font-weight:700;letter-spacing:2px;font-size:13px}
      #${pageId} .rgp-hero h1{font-size:clamp(42px,7vw,78px);margin:8px 0 6px;line-height:1;font-weight:900}
      #${pageId} .rgp-hero p{font-size:19px;color:#d8e8fa;margin:0;line-height:1.8}
      #${pageId} .rgp-title{margin:32px 0 16px;font-size:28px}
      #${pageId} .rgp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
      #${pageId} .rgp-card{position:relative;min-height:235px;border-radius:24px;overflow:hidden;border:1px solid #185c9c;background:#071322;cursor:pointer;text-align:right;color:#fff;padding:0;box-shadow:0 16px 50px rgba(0,0,0,.28);transition:.2s transform,.2s border-color}
      #${pageId} .rgp-card:hover{transform:translateY(-4px);border-color:#38a8ff}
      #${pageId} .rgp-card.mm2{border-color:#7b2630}
      #${pageId} .rgp-card.mm2:hover{border-color:#ff4454}
      #${pageId} .rgp-card img{width:100%;height:155px;object-fit:cover;display:block;filter:saturate(1.08)}
      #${pageId} .rgp-card:not(.mm2):not(.steal) img{object-fit:contain;object-position:center;background:radial-gradient(ellipse at center,#29456c 0%,#152641 55%,#071322 100%);padding:10px 22px;box-sizing:border-box}
      #${pageId} .rgp-card-body{padding:18px 20px 20px;background:linear-gradient(180deg,#091827,#06101d)}
      #${pageId} .rgp-card.mm2 .rgp-card-body{background:linear-gradient(180deg,#1a0b10,#0c070a)}
      #${pageId} .rgp-card h3{font-size:24px;margin:0 0 4px}
      #${pageId} .rgp-card p{margin:0 0 14px;color:#a9bfd4}
      #${pageId} .rgp-action{display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:10px 16px;background:linear-gradient(110deg,#7553e6,#436be6);font-weight:700}
      #${pageId} .mm2 .rgp-action{background:linear-gradient(110deg,#b84c9c,#7446cb)}
      #${pageId} .rgp-packages{margin-top:22px;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
      #${pageId} .rgp-mm2-subcategory{margin-top:14px}
      #${pageId} .rgp-mm2-subcategory .rgp-inner-heading{margin:0 0 14px}
      #${pageId} .rgp-mm2-subcategory .rgp-packages{margin-top:20px}
      #${pageId} .rgp-package{border:1px solid #214968;background:#091a2b;border-radius:18px;padding:18px;text-align:right;color:#fff;cursor:pointer;font:inherit}
      #${pageId} .rgp-package:hover{border-color:#35a9ff}
      #${pageId} .rgp-package.rgp-soldout{
        cursor:not-allowed;opacity:.79;
        border-color:#894658;background:linear-gradient(155deg,#251b28,#121a2b);
      }
      #${pageId} .rgp-package.rgp-soldout:hover{border-color:#894658}
      #${pageId} .rgp-package.rgp-soldout .mm2-item-art img{filter:grayscale(.38) brightness(.83)}
      #${pageId} .rgp-package.rgp-soldout .mm2-price{color:#c4bbcd!important}
      #${pageId} .rgp-package.rgp-soldout .mm2-delivery{color:#ffb3bc;font-weight:800}
      #${pageId} .rgp-package strong{display:block;font-size:18px}
      #${pageId} .rgp-package .mm2-item-art{display:flex;align-items:center;justify-content:center;height:150px;background:radial-gradient(ellipse at 50% 35%,#484a78 0%,#283355 53%,#1a2740 100%);border-radius:14px;margin-bottom:12px;overflow:hidden}
      #${pageId} .rgp-package .mm2-item-art img{background:transparent!important;mix-blend-mode:normal;filter:drop-shadow(0 9px 12px #0007)}
      #${pageId} .rgp-package .mm2-item-art img{max-height:132px;max-width:94%;width:auto;height:auto;object-fit:contain;border-radius:8px}
      #${pageId} .rgp-package .mm2-price{display:block;color:#93f5b0!important;font-size:20px;font-weight:800;margin-top:8px}
      #${pageId} .rgp-package .mm2-delivery{display:block;color:#a8b5c8;font-size:12px;margin-top:5px}
      #rgpMm2Checkout{position:fixed;inset:0;z-index:999999;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.82);direction:rtl}
      #rgpMm2Checkout .mm2-checkout-box{width:min(100%,430px);background:#121a2d;color:#fff;border:1px solid #644d85;border-radius:22px;padding:22px;box-shadow:0 25px 90px #0009}
      #rgpMm2Checkout .mm2-checkout-box img{width:100%;height:145px;object-fit:contain;background:radial-gradient(ellipse at center,#484a78,#202d49);border-radius:14px;padding:7px;box-sizing:border-box}
      #rgpMm2Checkout .mm2-checkout-box input{display:block;width:100%;box-sizing:border-box;border:1px solid #5f6c84;border-radius:11px;padding:13px;margin:9px 0 14px;background:#0b1324;color:#fff;font:inherit;direction:ltr}
      #rgpMm2Checkout .mm2-actions{display:flex;gap:10px}
      #rgpMm2Checkout .mm2-actions button{flex:1;cursor:pointer;padding:13px;border-radius:11px;font:inherit;font-weight:700;border:1px solid #654e86;background:#272139;color:#fff}
      #rgpMm2Checkout .mm2-actions button[type=submit]{background:#8253c9;border:0}
      #rgpMm2Checkout .mm2-actions button:disabled{opacity:.55;cursor:wait}
      #rgpMm2Checkout .mm2-state{font-size:13px;color:#f8ca95;min-height:20px;margin-top:12px;line-height:1.7}
      #${pageId} .rgp-package span{display:block;color:#62b9ff;margin-top:5px}
      #${pageId} .rgp-empty{padding:30px;text-align:center;border:1px dashed #28455e;border-radius:18px;color:#9bb0c5}
      html body #rgpMm2Checkout.gb-package-dialog.mm2-checkout-v2{background:radial-gradient(ellipse at 92% -12%,#362258 0%,#19192e 40%,#111424 78%)!important;padding:calc(12px + env(safe-area-inset-top,0px)) 16px calc(18px + env(safe-area-inset-bottom,0px))!important}
      html body #rgpMm2Checkout.mm2-checkout-v2>.mm2-checkout-box{display:grid;gap:12px;width:min(100%,540px)!important}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-head strong{font-size:16px;display:block}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-kicker{display:block;color:#c2b4ec;font:750 10px/1.5 system-ui;letter-spacing:.09em}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-back{display:flex;gap:5px;align-items:center;justify-content:center;min-height:44px;border:1px solid #605382;border-radius:13px;background:#242039;color:#fff;font:inherit;font-size:14px;padding:7px 11px;cursor:pointer}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-back svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(88px,35%);align-items:center;gap:10px;padding:14px;border-radius:20px;border:1px solid #594778;background:linear-gradient(145deg,#2c2346,#201f38);min-width:0}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-hero.no-art{grid-template-columns:1fr}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-hero h2{font-size:clamp(20px,5.3vw,29px)!important;line-height:1.2!important;text-align:right;overflow-wrap:anywhere;margin:6px 0 10px!important}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-tag{display:inline-block;color:#d2c4ff;background:#b894ff1c;border-radius:999px;font-size:11px;font-weight:750;padding:4px 9px;line-height:1.5}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-total{color:#adf2c1;font-size:clamp(22px,6vw,30px);font-weight:850;line-height:1.15;font-variant-numeric:tabular-nums}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-art{display:grid;place-items:center;min-width:0;height:clamp(88px,28vw,136px);border-radius:14px;background:radial-gradient(ellipse at center,#644b8855,transparent 74%)}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-art>img{display:block;width:100%!important;height:100%!important;max-height:136px!important;max-width:100%!important;object-fit:contain!important;padding:2px!important;margin:0!important;background:transparent!important;filter:drop-shadow(0 6px 10px #0b06178c)}
      html body #rgpMm2Checkout.gb-package-dialog.mm2-checkout-v2 form{display:grid;gap:9px;min-width:0;border:1px solid #504368!important;border-radius:19px!important;background:#1c1d33!important;padding:14px!important;margin:0}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-form-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
      #rgpMm2Checkout.mm2-checkout-v2 label{font-weight:800;font-size:15px}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-help,#rgpMm2Checkout.mm2-checkout-v2 .mm2-method{margin:0;color:#c5bddc;font-size:12px;line-height:1.55}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-method{text-align:center}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-check-status{color:#dbcaff;font-size:11px;font-weight:750}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-check-status.is-verified{color:#adf2c1}
      html body #rgpMm2Checkout.mm2-checkout-v2 #mm2RobloxName{font-size:16px!important;min-height:48px!important;padding:10px 12px;margin:0!important;scroll-margin-block:16px;background:#12162b!important;border-color:#675c82!important}
      #rgpMm2Checkout.mm2-checkout-v2 input::placeholder{color:#aea7c2;opacity:1}
      html body #rgpMm2Checkout.mm2-checkout-v2 form>.btn-soft{display:block!important;width:100%!important;min-height:44px!important;margin:0!important;border-radius:12px!important;background:#31274b!important;border:1px solid #746296!important;color:#f5efff!important;font-size:14px!important}
      #rgpMm2Checkout.mm2-checkout-v2 .roblox-verify-result:empty,#rgpMm2Checkout.mm2-checkout-v2 .mm2-state:empty{display:none!important}
      #rgpMm2Checkout.mm2-checkout-v2 .roblox-verify-result,#rgpMm2Checkout.mm2-checkout-v2 .mm2-state{min-height:0;margin:0;padding:9px 10px;background:#13192e;border-radius:11px;font-size:13px;line-height:1.6;overflow-wrap:anywhere}
      html body #rgpMm2Checkout.mm2-checkout-v2 .mm2-actions>button[type="submit"]{width:100%;min-height:49px!important;margin:0!important;border:0!important;border-radius:12px!important;background:linear-gradient(115deg,#b09aff,#835bed)!important;color:#140b27!important;font-size:15px!important;font-weight:900!important}
      html body #rgpMm2Checkout.mm2-checkout-v2 .mm2-actions>button[type="submit"]:disabled{opacity:1!important;background:#373149!important;color:#c4bad9!important;cursor:not-allowed!important}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-delivery-note{display:flex;align-items:flex-start;gap:10px;border:1px solid #49405f;border-radius:15px;background:#18192d;padding:12px;font-size:12px;line-height:1.65;color:#c9bfdc}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-delivery-note strong{display:block;color:#f7efff;margin-bottom:2px;font-size:13px}
      #rgpMm2Checkout.mm2-checkout-v2 .mm2-delivery-note svg{flex:none;width:20px;height:20px;fill:none;stroke:#c6adff;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
      #rgpMm2Checkout.mm2-checkout-v2 :is(button,input):focus-visible{outline:2px solid #d5bfff!important;outline-offset:2px}
      @media(max-width:359px){html body #rgpMm2Checkout.gb-package-dialog.mm2-checkout-v2{padding-inline:11px!important}#rgpMm2Checkout.mm2-checkout-v2 .mm2-hero{padding:12px}}
      @media(max-width:700px){
        #${pageId} .rgp-mm2-subcategory .rgp-packages{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
        #${pageId} .rgp-mm2-subcategory .rgp-package{min-width:0;padding:12px 9px}
        #${pageId} .rgp-mm2-subcategory .rgp-package strong{font-size:14px;line-height:1.5;overflow-wrap:anywhere}
        #${pageId} .rgp-mm2-subcategory .rgp-package .mm2-item-art{height:124px}
        #${pageId} .rgp-mm2-subcategory .rgp-package .mm2-item-art img{max-height:118px}
      }
      @media(max-width:720px){#${pageId}{padding:16px 12px 35px}#${pageId} .rgp-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#${pageId} .rgp-hero{min-height:210px}#${pageId} .rgp-hero-content{min-height:210px;padding:22px}#${pageId} .rgp-hero h1{font-size:40px}#${pageId} .rgp-hero p{font-size:13px}#${pageId} .rgp-card{min-height:0;border-radius:18px}#${pageId} .rgp-card img{height:130px}#${pageId} .rgp-card-body{padding:12px 10px 15px}#${pageId} .rgp-card h3{font-size:17px}#${pageId} .rgp-card p{font-size:12px;line-height:1.6}#${pageId} .rgp-action{font-size:11px;padding:8px 9px}#${pageId} .rgp-title{font-size:21px}}
    `;
    document.head.appendChild(s);
  }

  // Roblox opens a category hub first. Each category retains its own page.
  window.openRobloxGameMenu=function(){
    showRobloxPage();
  };
  window.openRobloxGiftCards=function(){
    showRobloxPage('codes');
  };
  window.openMm2StoreCategory=function(){
    showRobloxPage('mm2');
  };
  window.openBrainrotStoreCategory=function(){
    showRobloxPage('brainrot');
  };
  function closePage(){var p=document.getElementById(pageId);if(p)p.remove()}
  function setInnerHeader(root,label,category){
    if(!root)return;
    root.classList.add('rgp-inner-page');
    root.classList.toggle('rgp-mm2-page',category==='mm2');
    root.classList.toggle('rgp-brainrot-page',category==='brainrot');
    var brand=root.querySelector('.rgp-brand');
    if(brand)brand.textContent=label;
    var back=root.querySelector('[data-rgp-back]');
    if(back){var backLabel=back.querySelector('.rgp-back-label');if(backLabel)backLabel.textContent='رجوع';back.setAttribute('aria-label',root.dataset.directCategory?'رجوع إلى المتجر':'رجوع إلى أقسام روبلوكس');}
    var title=root.querySelector('.rgp-title');
    if(title)title.hidden=true;
    root.scrollTop=0;
  }
  window.setRobloxInnerHeader=setInnerHeader;
  function refreshRobuxHubPackageCount(){
    var label=document.querySelector('#'+pageId+' [data-rgp-robux-package-count]');
    if(!label)return;
    var count=typeof window.l1017AvailableRobuxPackageCount==='function'?window.l1017AvailableRobuxPackageCount():null;
    label.textContent=count===null?'جاري التحقق من الباقات…':count+' باقة متوفرة';
  }
  function refreshMm2HubAvailability(){
    var card=document.querySelector('#'+pageId+' [data-rgp-choice="mm2"]');
    if(!card)return;
    var label=card.querySelector('[data-mm2-availability]');
    if(!label)return;
    try{
      if(typeof catalogState==='undefined'||catalogState!=='ready'||!Array.isArray(products))return;
      var available=products.some(function(p){return /^mm2-/i.test(String(p.product_key||''))&&canBuyMm2(p)});
      card.dataset.availability=available?'available':'unavailable';
      label.textContent=available?'تصفح الباقات':'غير متوفر حالياً';
      card.setAttribute('aria-label',available?'MM2 - تصفح الباقات':'MM2 - غير متوفر حالياً');
    }catch(_){}
  }
  ['l1017n:catalog-updated','l1017n:catalog-status','l1017n:storefront-ready','l1017n:checkout-wallet-changed'].forEach(function(event){window.addEventListener(event,refreshRobuxHubPackageCount);window.addEventListener(event,refreshMm2HubAvailability);});
  function showRobloxPage(directCategory,restoreHub){
    addStyles();closePage();
    var p=document.createElement('div');p.id=pageId;
    // A category opened from the Roblox hub returns to the Roblox hub.
    // Direct links from banners continue to return to the storefront.
    p.dataset.directCategory=restoreHub?'':directCategory||'';
    p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');
    p.setAttribute('aria-label',directCategory?'قسم روبلوكس':'أقسام روبلوكس');
    if(!directCategory)p.classList.add('rgp-category-hub');
    p.innerHTML=`<div class="rgp-shell">
      <div class="rgp-top"><button class="rgp-back" type="button" data-rgp-back aria-label="رجوع إلى المتجر"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 5 7 7-7 7"/></svg><span class="rgp-back-label">رجوع</span></button><div class="rgp-brand">روبلوكس</div><span class="rgp-header-spacer" aria-hidden="true"></span></div>
      <section class="rgp-hero"><img src="${robloxImage}" alt="شعار روبلوكس"><div class="rgp-hero-content"><span class="rgp-kicker">L1017N • ROBLOX</span><h1>Roblox</h1><span class="rgp-category-tag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4V5zM9 8v2m0 4v2"/></svg>باقات ومستلزمات</span><p>اختار القسم، وتصفح الباقات والأسعار بكل سهولة.</p></div></section>
      <div class="rgp-reference-features"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4V5zM9 8v2m0 4v2"/></svg><small>اختر الباقة</small></span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h17v14H3zM3 6V4h14v2M15 11h6v5h-6z"/></svg><small>دفع بالمحفظة</small></span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v4H8zM8 5H5v16h14V5h-3M8 14l3 3 5-6"/></svg><small>تابع طلبك</small></span></div><h2 class="rgp-title">أقسام روبلوكس</h2><p class="rgp-hub-subtitle">شحن روبوكس وMM2 وماب السرقة في قسم واحد، وكل خيار يفتح صفحته.</p>
      <div class="rgp-grid">
        <button class="rgp-card" type="button" data-rgp-choice="robux"><img src="${robloxImage}" alt="شحن روبوكس باسم المستخدم"><div class="rgp-card-body"><h3>شحن روبوكس</h3><p class="rgp-robux-package-count" data-rgp-robux-package-count role="status">جاري التحقق من الباقات…</p><span class="rgp-action">فتح الصفحة ←</span></div></button>
        <button class="rgp-card codes" type="button" data-rgp-choice="codes"><img src="game-covers/packages/roblox-code-card-20261118.webp" alt=""><div class="rgp-card-body"><h3>أكواد روبلوكس</h3><p>بطاقات وأكواد Roblox</p><span class="rgp-action">فتح الصفحة ←</span></div></button>
        <button class="rgp-card mm2" type="button" data-rgp-choice="mm2" data-availability="checking"><img src="${mm2Image}" alt=""><div class="rgp-card-body"><h3>MM2</h3><p class="rgp-mm2-availability" data-mm2-availability role="status">جاري التحقق من التوفر…</p><span class="rgp-action">فتح القسم ←</span></div></button>
        <button class="rgp-card steal" type="button" data-rgp-choice="brainrot"><img src="game-covers/official/mobile/brainrot.webp?v=official-art-20261102" alt="شخصيات ماب السرقة"><div class="rgp-card-body"><h3>ماب السرقة</h3><p>شخصيات وأغراض Steal a Brainrot</p><span class="rgp-action">فتح القسم ←</span></div></button>
      </div>
    </div>`;
    document.body.appendChild(p);
    refreshRobuxHubPackageCount();
    refreshMm2HubAvailability();
    if(typeof window.refreshRobloxStealCover==='function')window.refreshRobloxStealCover(p);
    p.addEventListener('click',function(e){
      if(e.target.closest('[data-rgp-back]')){
        if(restoreHub)restoreHub();
        else if(p.classList.contains('rgp-inner-page')&&!p.dataset.directCategory)showRobloxPage();
        else closePage();
        return;
      }
      var choice=e.target.closest('[data-rgp-choice]');if(!choice)return;
      if(choice.dataset.rgpChoice==='robux'){
        if(typeof window.openRobuxPackages!=='function'){
          alert('باقات روبوكس غير جاهزة. حدّث الصفحة وحاول ثانية.');
          return;
        }
        var returnToHub=returnToCurrentHub(choice);
        closePage();
        window.openRobuxPackages();
        var back=document.querySelector('#robuxModal [data-close-packages]');
        if(back){
          back.setAttribute('aria-label','العودة إلى أقسام روبلوكس');
          back.addEventListener('click',function(event){
            event.stopPropagation();
            if(typeof window.closeRobuxPackages==='function')window.closeRobuxPackages();
            returnToHub();
          });
        }
        return;
      }
      if(choice.dataset.rgpChoice==='codes'){
        if(typeof window.openRobloxCodesPage==='function'){
          showRobloxPage('codes',returnToCurrentHub(choice));
        } else alert('صفحة الأكواد غير جاهزة. حدّث الصفحة.');
        return;
      }
      if(choice.dataset.rgpChoice==='mm2'||choice.dataset.rgpChoice==='brainrot'){
        showRobloxPage(choice.dataset.rgpChoice,returnToCurrentHub(choice));
        return;
      }
      return;
    });
    function returnToCurrentHub(choice){
      var scroll=p.scrollTop;
      return function(){
        closePage();
        document.body.appendChild(p);
        refreshRobuxHubPackageCount();
        refreshMm2HubAvailability();
        p.scrollTop=scroll;
        choice.focus({preventScroll:true});
      };
    }
    // Open category content immediately; no intermediate Roblox category menu.
    if(directCategory==='codes')void window.openRobloxCodesPage(p);
    else if(directCategory==='mm2')void showMm2Page();
    else if(directCategory==='brainrot'){
      if(typeof window.openStealBrainrotCategory==='function')window.openStealBrainrotCategory();
      else {closePage();alert('تعذر تحميل ماب السرقة، حدّث الصفحة.');}
    }
  }

  function canBuyMm2(product){
    return product.active===true&&Number(product.price)>0;
  }

  async function showMm2Page(){
    var p=document.getElementById(pageId);if(!p)return;
    var grid=document.createElement('div');grid.className='rgp-packages';grid.innerHTML='<div class="rgp-empty">جاري تحميل باقات MM2…</div>';
    var section=document.createElement('section');section.className='rgp-mm2-subcategory';
    var heading=document.createElement('h2');heading.className='rgp-inner-heading';heading.textContent='باقات MM2';
    var count=document.createElement('small');count.className='ll-stock-count ll-list-count';count.hidden=true;
    section.append(heading,count,grid);
    var categoryGrid=p.querySelector('.rgp-grid')||p.querySelector('.rgp-mm2-subcategory');
    if(!categoryGrid)return;
    categoryGrid.replaceWith(section);
    setInnerHeader(p,'MM2','mm2');
    try{
      var client=window.supabase.createClient(supabaseUrl,supabaseKey);
      // This read-only RPC returns MM2 products including sold-out ones;
      // the actual one-unit reservation is enforced atomically in PostgreSQL.
      var r=await client.rpc('get_mm2_product_stock');
      if(r.error)throw r.error;
      var list=(r.data||[]).filter(function(product){
        return canBuyMm2(product)||product.product_key==='mm2-icecream';
      });
      var availableCount=list.filter(canBuyMm2).length;
      count.textContent=availableCount+' باقة متوفرة';count.hidden=availableCount===0;
      if(availableCount===0){
        grid.classList.add('rgp-unavailable-grid');
        grid.innerHTML='<div class="rgp-unavailable-panel" role="status"><div class="rgp-unavailable-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="14" rx="3"/><path d="M9 7V5a3 3 0 0 1 6 0v2M12 12v4"/></svg></div><span class="rgp-unavailable-pill">غير متوفر حالياً</span><h3>قسم MM2 غير متوفر</h3><p>تقدر تتصفح باقي أقسام روبلوكس إلى حين توفر الباقات من جديد.</p><button type="button" class="rgp-unavailable-back" data-rgp-back>رجوع إلى الأقسام</button></div>';
        return
      }
      // Preserve the existing stock RPC; image URLs are read from public products.
      var images=await client.from('products').select('id,image_url').eq('game','mm2').eq('active',true);
      if(!images.error){
        var urls=new Map((images.data||[]).map(function(p){return [String(p.id),p.image_url]}));
        list=list.map(function(p){return Object.assign({},p,{image_url:urls.get(String(p.id))||null})});
      }
      grid.innerHTML=list.map(function(x){
        var image=mm2Artwork(x);
        var art=image
          ? '<span class="mm2-item-art"><img class="l1017n-catalog-image" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+escapeHtml(image)+'" alt="صورة سلاح '+escapeHtml(x.name)+'"></span>'
          : '';
        if(!canBuyMm2(x)){
          var stockLabel=Number(x.price)>0?'غير متوفر':'السعر قريبًا';
          return '<article class="rgp-package">'+art+
            '<span class="mm2-pack-info"><strong>'+escapeHtml(x.name)+'</strong>'+
            '<small class="ll-stock-state" data-available="false">'+stockLabel+'</small></span></article>';
        }
        return '<button class="rgp-package" type="button" data-mm2-id="'+escapeHtml(x.id)+'">'+art+
          '<span class="mm2-pack-info"><strong>'+escapeHtml(x.name)+'</strong>'+
          '<span class="ll-pack-meta"><span class="mm2-price">'+Number(x.price).toFixed(2)+' د.ل</span>'+
          '<small class="ll-stock-state" data-available="true" title="التسليم داخل اللعبة">متوفر</small></span>'+
          '<span class="gb-card-open">شراء الآن</span></span></button>';
      }).join('');
      grid.addEventListener('click',function(e){
        var b=e.target.closest('[data-mm2-id]');if(!b)return;
        var product=list.find(function(p){return String(p.id)===String(b.dataset.mm2Id)});
        if(product&&canBuyMm2(product))showMm2Checkout(product,b);
      });
    }catch(err){grid.innerHTML='<div class="rgp-empty">تعذر تحميل باقات MM2. حاول مرة ثانية.</div>'}
  }


  function showMm2Checkout(product,opener){
    if(typeof window.ensurePurchasePhone!=='function'||typeof window.bindRobloxCheckoutVerification!=='function'){
      if(typeof toast==='function')toast('تعذّر تحميل التحقق من الحساب. حدّث الصفحة.','error');
      return;
    }
    // Open immediately; account and phone verification run after the dialog paints.
    if(document.getElementById('rgpMm2Checkout'))return;
    var overlay=document.createElement('div');overlay.id='rgpMm2Checkout';
    overlay.className='gb-package-dialog mm2-checkout-v2';
    overlay.dataset.gbPackageMenuReady='1';
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
    overlay.setAttribute('aria-labelledby','mm2CheckoutTitle');
    var checkoutArt=mm2Artwork(product);
    overlay.innerHTML='<div class="mm2-checkout-box">'+
      '<header class="mm2-head"><div><span class="mm2-kicker">L1017N · MM2</span><strong id="mm2CheckoutTitle" tabindex="-1">إتمام الشراء</strong></div>'+
      '<button type="button" class="mm2-back" data-mm2-cancel aria-label="العودة إلى الباقات"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5 7 7-7 7"/></svg>رجوع</button></header>'+
      '<section class="mm2-hero'+(checkoutArt?'':' no-art')+'"><div><span class="mm2-tag">قطعة داخل اللعبة</span><h2><bdi>'+escapeHtml(product.name)+'</bdi></h2>'+
      '<span class="mm2-total"><bdi>'+Number(product.price).toFixed(2)+'</bdi> د.ل</span></div>'+
      (checkoutArt?'<div class="mm2-art"><img class="l1017n-catalog-image" loading="eager" referrerpolicy="no-referrer" src="'+escapeHtml(checkoutArt)+'" alt="صورة '+escapeHtml(product.name)+'"></div>':'')+'</section>'+
      '<form><div class="mm2-form-head"><label for="mm2RobloxName">اسم مستخدم Roblox</label><span class="mm2-check-status" aria-hidden="true">غير متحقق</span></div>'+
      '<p class="mm2-help" id="mm2NameHelp">اكتب اسم المستخدم، مش اسم العرض، وتأكد من الحساب قبل الدفع.</p>'+
      '<input id="mm2RobloxName" type="text" pattern="[A-Za-z0-9_]{3,20}" minlength="3" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="mm2NameHelp" required placeholder="Roblox username">'+
      '<div class="mm2-state" role="status" aria-live="polite"></div>'+
      '<div class="mm2-actions"><button type="submit" disabled>تأكيد الشراء</button></div><p class="mm2-method">الدفع من رصيد المحفظة بعد التأكيد.</p></form>'+
      '<aside class="mm2-delivery-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8 12 4l8 4v8l-8 4-8-4zM4 8l8 4 8-4m-8 4v8"/></svg>'+
      '<div><strong>كيف تستلمها؟</strong>بعد الشراء، ابعت رقم الطلب للمتجر على واتساب أو تيليجرام للاستلام داخل MM2.</div></aside></div>';
    document.body.appendChild(overlay);
    const back=overlay.querySelector('[data-mm2-cancel]');
    function close(){if(!overlay.isConnected)return;overlay.remove();if(opener?.isConnected)opener.focus({preventScroll:true})}
    function cancel(){if(!buying)close()}
    back.addEventListener('click',cancel);
    overlay.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();cancel()}});
    overlay.addEventListener('click',function(e){if(e.target===overlay)cancel()});
    var form=overlay.querySelector('form'),send=form.querySelector('[type="submit"]'),state=form.querySelector('.mm2-state');
    var client=typeof supabaseClient!=='undefined'?supabaseClient:null;
    let buying=false, soldOut=false, accountReady=false;
    const verification=window.bindRobloxCheckoutVerification({
      input:form.querySelector('#mm2RobloxName'),
      client,
      onChange:()=>{state.textContent='';syncPurchaseButton();}
    });
    const checkStatus=overlay.querySelector('.mm2-check-status');
    function syncPurchaseButton(){
      const verified=Boolean(verification.getUsername());
      send.disabled=!accountReady||buying||soldOut||!verified;
      back.disabled=buying;
      checkStatus.textContent=verified?'تم التحقق':'غير متحقق';
      checkStatus.classList.toggle('is-verified',verified);
    }
    form.addEventListener('submit',async function(e){
      e.preventDefault();
      if(!accountReady||buying||soldOut)return;
      const username=verification.getUsername();
      if(!username){state.textContent='تحقق من حساب Roblox قبل الشراء.';return}
      buying=true;
      verification.setLocked(true);
      syncPurchaseButton();
      state.textContent='جارٍ مراجعة الحساب ورصيد المحفظة…';
      try{
        if(!await window.ensurePurchasePhone(document.body,()=>{close();closePage()}))return;
        var result=await client.rpc('create_purchase_order',{p_product_id:product.id,p_roblox_username:username});
        if(result.error)throw result.error;
        if(result.data?.id)void client.functions.invoke('l1017n-purchase-notify',{body:{order_id:result.data.id}})
          .then(({error})=>{if(error)console.warn('[purchase] Telegram notification pending')})
          .catch(()=>console.warn('[purchase] Telegram notification unavailable'));
        close();closePage();
        if(typeof renderWallet==='function')Promise.resolve(renderWallet()).catch(function(){});
        if(typeof renderOrders==='function')Promise.resolve(renderOrders()).catch(function(){});
        var order=result.data;
        var opened=order&&order.id&&window.L1017nManualHandover&&window.L1017nManualHandover.open({
          id:order.id,product_name:order.product_name||product.name,
          total_amount:order.total_amount??product.price,
          roblox_username:order.roblox_username||username,
          game:"mm2",product_key:product.product_key
        });
        if(!opened){
          if(typeof toast==='function')toast('تم الشراء بنجاح. افتح طلباتي وتواصل مع المتجر عبر واتساب أو تيليجرام لاستلام السلاح.');
          else alert('تم الشراء بنجاح. افتح طلباتي وتواصل مع المتجر لاستلام السلاح.');
        }
      }catch(err){
        var msg=String(err&&err.message||'');
        if(/insufficient_balance/i.test(msg))window.showInsufficientBalance?.();
        state.textContent=/insufficient_balance/i.test(msg)?'رصيد المحفظة غير كافٍ. اشحن المحفظة أولاً.':
          /phone_verification_required_before_purchase/i.test(msg)?'وثّق رقم الهاتف برسالة SMS قبل الشراء.':
          /product_not_available/i.test(msg)?'نفدت الكمية! المنتج أصبح غير متوفر. ما انخصم منك رصيد.':
          'تعذر إكمال الطلب. لم يتم تأكيد أي خصم. حاول لاحقًا.';
        if(/product_not_available/i.test(msg)){
          soldOut=true;
          void showMm2Page().catch(function(){});
          return;
        }
      }finally{
        buying=false;
        verification.setLocked(false);
        syncPurchaseButton();
      }
    });
    verification.setLocked(true);
    syncPurchaseButton();
    state.textContent='جارٍ التحقق من حسابك…';
    const isCurrent=()=>overlay.isConnected&&document.getElementById('rgpMm2Checkout')===overlay;
    // Yield two animation frames so the product summary is visible even on a slow connection.
    requestAnimationFrame(()=>requestAnimationFrame(async()=>{
      if(!isCurrent())return;
      overlay.querySelector('#mm2CheckoutTitle').focus({preventScroll:true});
      try{
        const allowed=await window.ensurePurchasePhone(document.body,()=>{close();closePage()},isCurrent);
        if(!isCurrent())return;
        if(!allowed){close();return;}
        accountReady=true;
        verification.setLocked(false);
        state.textContent='';
        syncPurchaseButton();
      }catch(error){
        if(!isCurrent())return;
        state.textContent='تعذّر التحقق من حسابك. ارجع للباقات وحاول مرة ثانية.';
      }
    }));
  }

  // Refresh visible MM2 stock when returning to the store on mobile.
  // Browsers with an already-open checkout still rely on the atomic DB guard.
  window.addEventListener('focus',function(){
    var p=document.getElementById(pageId);
    if(p&&p.classList.contains('rgp-mm2-page')&&!document.getElementById('rgpMm2Checkout')){
      void showMm2Page().catch(function(){});
    }
  });

  function escapeHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

  document.addEventListener('click',function(e){
    // Capture existing Roblox tiles before legacy handlers open packages directly.
    var roblox=e.target.closest('[data-product="roblox"],#productGrid [data-game-open="roblox"]');
    if(!roblox)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
    window.openRobloxGameMenu();
  },true);
})();
