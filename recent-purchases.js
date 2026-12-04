/* L1017n real purchase activity feed. Only paid or completed purchases,
   anonymized by default. Identity appears solely after explicit opt-in. */
(function(){
 "use strict";
 const feed=document.getElementById("storeRecentPurchases");
 if(!feed)return;
 const list=feed.querySelector("#storeRecentPurchaseList");
 const count=feed.querySelector("#recentPurchaseCount");
 const timestamp=feed.querySelector("#recentPurchaseUpdated");
 const more=feed.querySelector("#recentPurchaseMore");
 const refresh=feed.querySelector("#recentPurchaseRefresh");
 const filters=feed.querySelector("#recentPurchaseFilters");
 let entries=[],category="all",expanded=false,loading=false,lastStamp="",lastRefresh=0,loadAttempts=0;
 const initialLimit=3;
 const relativeTime=new Intl.RelativeTimeFormat("ar-LY",{numeric:"always"});
 const productArt=[
   [/netflix|نتفلكس|نتفليكس/i,"subscriptions","netflix-monthly.webp"],
   [/cloudflare|كلاود فلير|كلود فلير/i,"subscriptions","cloudflare-pro-monthly.webp"],
   [/chat\s*gpt|شات جي[بي]+تي|اشتراك/i,"subscriptions",""],
   [/playstation|psn|بلاي\s*ستيشن/i,"gifts","game-covers/packages/psn.webp"],
   [/gift\s*card|بطاق[ةا]|steam|ستيم|xbox|إكس بوكس/i,"gifts",""],
   [/robux|روبوكس|roblox|روبلوكس/i,"games","game-covers/roblox-mark.svg","robux"],
   [/MM2|nightblade|deathshard|elderwood|minty|سلاح/i,"games","game-covers/mm2-nightblade.svg","mm2"],
   [/دراقون|سرق|brainrot|dragon/i,"games","game-covers/mobile/dragon-card.webp"],
   [/pubg|ببجي|شدات|شدّات|\buc\b/i,"games","game-covers/mobile/pubg-battlefront.webp"],
   [/fortnite|فورت نايت|v-bucks|فيبوكس/i,"games","game-covers/fortnite.svg"],
   [/rocket league|روكيت لي[قغ]/i,"other","rocket-league-ranks.webp"]
 ];
 const dateFmt=new Intl.DateTimeFormat("ar-LY",{timeZone:"Africa/Tripoli",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
 const priceFmt=new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
 const asEl=(tag,cls,txt)=>{
   const e=document.createElement(tag);
   if(cls)e.className=cls;
   if(txt!==undefined)e.textContent=String(txt);
   return e;
 };
 function storeClient(){return typeof supabaseClient!=="undefined"?supabaseClient:null}
 function labelOf(name){
   const match=productArt.find(([pattern])=>pattern.test(name||""));
   return match?{category:match[1],image:match[2],style:match[3]||""}:{category:"other",image:"",style:""};
 }
 function formatTime(when){
   const minutes=Math.max(0,Math.floor((Date.now()-when.getTime())/60000));
   if(minutes===0)return "الآن";
   if(minutes<60)return relativeTime.format(-minutes,"minute");
   if(minutes<1440)return relativeTime.format(-Math.floor(minutes/60),"hour");
   return dateFmt.format(when);
 }
 function formatPrice(value){
   const number=Number(value);
   return Number.isFinite(number)&&number>0?priceFmt.format(number):"—";
 }
 function show(){
   if(!list)return;
   const filtered=category==="all"?entries:entries.filter(p=>labelOf(p.product_name).category===category);
   const rows=expanded?filtered:filtered.slice(0,initialLimit);
   const frag=document.createDocumentFragment();
   if(!rows.length){
     frag.appendChild(asEl("p","recent-purchase-empty",category==="all"?"ما فيش مشتريات معتمدة للعرض حتى الآن.":"ما فيش مشتريات حديثة في القسم هذا."));
   }
   rows.forEach((p,i)=>{
     const style=labelOf(p.product_name);
     const item=asEl("article","recent-purchase-card");
     item.setAttribute("aria-label","شراء "+String(p.product_name||"")+" بقيمة "+formatPrice(p.purchase_value)+" دينار");
     if(i===0&&category==="all"&&lastStamp&&lastStamp===String(p.purchased_at)+"|"+String(p.product_name)&&Date.now()-lastRefresh<19000){
       item.classList.add("recent-purchase-new");
     }
     const visual=asEl("div","recent-purchase-art");
     visual.setAttribute("aria-hidden","true");
     if(style.style)visual.classList.add("recent-purchase-art-"+style.style);
     if(style.image){
       const image=asEl("img");
       image.src=style.image;
       image.alt="";
       image.loading="lazy";
       image.decoding="async";
       image.onerror=()=>{image.remove();visual.textContent="◈"};
       visual.appendChild(image);
     }else{
       visual.textContent="◈";
     }
     const main=asEl("div","recent-purchase-main");
     main.appendChild(asEl("strong","recent-purchase-product",String(p.product_name||"منتج رقمي").slice(0,100)));
     const sub=asEl("div","recent-purchase-secondary");
     if(p.buyer_name)sub.appendChild(asEl("span","recent-purchase-buyer",String(p.buyer_name).slice(0,36)));
     const when=new Date(p.purchased_at);
     if(!Number.isNaN(when.getTime())){
       const t=asEl("time","recent-purchase-time",formatTime(when));
       t.title=dateFmt.format(when);
       t.dateTime=when.toISOString();
       sub.appendChild(t);
     }
     main.appendChild(sub);
     const side=asEl("div","recent-purchase-side");
     const price=asEl("b","recent-purchase-price",formatPrice(p.purchase_value));
     price.appendChild(asEl("small",""," د.ل"));
     price.dir="ltr";
     side.appendChild(price);
     const completed=p.purchase_status==="completed";
     const status=asEl("span","recent-purchase-status "+(completed?"is-completed":"is-progress"));
     const icon=asEl("span","recent-purchase-status-icon",completed?"✓":"◷");
     icon.setAttribute("aria-hidden","true");
     status.append(icon,asEl("span","",completed?"تم التسليم":"قيد التنفيذ"));
     side.appendChild(status);
     item.append(visual,main,side);
     frag.appendChild(item);
   });
   list.replaceChildren(frag);
   count.textContent=entries.length?entries.length+" عملية حديثة":"آخر المشتريات";
   more.hidden=filtered.length<=initialLimit;
   more.textContent=expanded?"عرض أقل":"عرض المزيد";
   more.setAttribute("aria-expanded",String(expanded));
 }
 async function load(silent=false){
   if(loading)return;
   const db=storeClient();
   if(!db){
     if(loadAttempts++<5){setTimeout(()=>load(silent),2500)}
     else if(!entries.length){list.replaceChildren(asEl("p","recent-purchase-empty","تعذر تحميل بيانات المتجر. حدّث الصفحة."))}
     return;
   }
   loading=true;refresh.disabled=true;
   if(!silent&&!entries.length)list.replaceChildren(asEl("p","recent-purchase-empty","جاري تحميل المشتريات الحقيقية…"));
   try{
     const {data,error}=await db.rpc("get_public_purchase_activity",{p_limit:60});
     if(error)throw error;
     const next=Array.isArray(data)?data:[];
     const newest=next[0]?String(next[0].purchased_at)+"|"+String(next[0].product_name):"";
     const changed=!!lastStamp&&newest!==lastStamp;
     lastStamp=newest;
     entries=next;
     filters.hidden=false;
     lastRefresh=changed?Date.now():0;
     show();
     const now=new Date();
     timestamp.textContent="آخر تحديث "+new Intl.DateTimeFormat("ar-LY",{timeZone:"Africa/Tripoli",hour:"2-digit",minute:"2-digit"}).format(now);
     timestamp.classList.remove("has-error");
   }catch(err){
     if(!entries.length)filters.hidden=true;
     console.warn("[purchase-feed] Unable to load",err?.message||"unknown");
     if(!entries.length)list.replaceChildren(asEl("p","recent-purchase-empty","تعذر تحميل المشتريات حاليًا. حاول التحديث."));
     timestamp.textContent="تعذر التحديث";
     timestamp.classList.add("has-error");
   }finally{loading=false;refresh.disabled=false}
 }
 function updateWhenVisible(){
   if(document.hidden)return;
   const store=document.getElementById("storeView");
   if(store?.classList.contains("hidden"))return;
   void load(true);
 }
 filters.addEventListener("click",event=>{
   const button=event.target.closest("button[data-category]");
   if(!button||button.dataset.category===category)return;
   category=button.dataset.category;
   expanded=false;
   filters.querySelectorAll("button").forEach(filter=>{
     filter.setAttribute("aria-pressed",String(filter===button));
   });
   show();
 });
 more?.addEventListener("click",()=>{expanded=!expanded;show()});
 refresh?.addEventListener("click",()=>void load(false));
 window.addEventListener("focus",updateWhenVisible);
 document.addEventListener("visibilitychange",updateWhenVisible);
 setInterval(updateWhenVisible,20000);
 void load();
 
 // Consent is independent from the leaderboard. No opt-in means anonymous
 // purchase rows; nothing about a user's wallet or purchase identity leaks.
 const privacyButton=document.getElementById("accountPurchasePrivacyButton");
 // Purchase privacy is opened from Ranking, not the account settings panel.
 // Keep it independent so the ranking screen stays visible on close.
 function purchasePrivacyPage(){
   let page=document.getElementById("l1017PurchasePrivacyPage");
   if(page)return page;
   page=asEl("section");
   page.id="l1017PurchasePrivacyPage";
   page.setAttribute("role","dialog");
   page.setAttribute("aria-modal","true");
   page.setAttribute("aria-label","خصوصية المشتريات");
   page.innerHTML='<div class="purchase-privacy-shell">'+
     '<header class="purchase-privacy-topbar">'+
       '<button type="button" class="purchase-privacy-back" aria-label="الرجوع إلى التصنيف">‹ رجوع</button>'+
       '<strong>خصوصية المشتريات</strong></header>'+
     '<div class="purchase-privacy-content"></div></div>';
   document.body.appendChild(page);
   const close=()=>{
     page.classList.remove("is-visible");
     document.body.classList.remove("l1017-purchase-privacy-open");
     if(privacyButton?.isConnected)privacyButton.focus({preventScroll:true});
   };
   page.querySelector(".purchase-privacy-back").addEventListener("click",close);
   page.addEventListener("keydown",event=>{
     if(event.key==="Escape"){event.preventDefault();close()}
   });
   return page;
 }
 function setPrivacyStatus(node,message,isError=false){node.textContent=message;node.dataset.error=String(isError)}
 async function openPrivacy(){
   const db=storeClient();
   if(!db)return;
   const {data:session,error:sessionError}=await db.auth.getUser();
   if(sessionError||!session?.user){
     const login=document.querySelector('#llBottomNav [data-ll-nav="account"]')||
       document.querySelector('.mobile-nav [data-view="account"]');
     login?.click();
     return;
   }
   const user=session.user;
   const page=purchasePrivacyPage();
   const detail=page.querySelector(".purchase-privacy-content");
   detail.replaceChildren();
   page.classList.add("is-visible");
   document.body.classList.add("l1017-purchase-privacy-open");
   page.scrollTop=0;
   page.querySelector(".purchase-privacy-back").focus({preventScroll:true});
   const title=asEl("h3","","خصوصية آخر المشتريات");
   const description=asEl("p","","كل عملية شراء مدفوعة تظهر في القسم العام بالمنتج والقيمة والحالة. اسم المشتري مخفي افتراضيًا؛ إذا وافقت، يظهر اسم حسابك بجانب مشترياتك.");
   const box=asEl("label","recent-purchase-privacy-label");
   const checkbox=asEl("input");
   checkbox.type="checkbox";
   checkbox.id="purchaseActivityIdentityOptIn";
   checkbox.disabled=true;
   const desc=asEl("span","","إظهار اسمي في سجل المشتريات العام");
   box.append(checkbox,desc);
   const note=asEl("p","recent-purchase-privacy-note","لا يظهر البريد الإلكتروني أو رقم الهاتف أو اسم Roblox أو رقم الطلب أبدًا. تقدر تلغي الموافقة في أي وقت.");
   const status=asEl("p","recent-purchase-privacy-status","جاري تحميل إعدادات الخصوصية…");
   status.setAttribute("role","status");status.setAttribute("aria-live","polite");
   detail.append(title,description,box,note,status);

   try{
     const {data,error}=await db.from("leaderboard_profiles")
       .select("nickname,public_visible,share_google_profile,show_in_purchase_feed")
       .eq("user_id",user.id).maybeSingle();
     if(error)throw error;
     let saved=!!data?.show_in_purchase_feed;
     checkbox.checked=saved;
     checkbox.disabled=false;
     setPrivacyStatus(status,saved?"اسمك ظاهر بجانب مشترياتك.":"مشترياتك تظهر بدون اسمك.");
     checkbox.addEventListener("change",async()=>{
       const next=checkbox.checked;
       checkbox.disabled=true;
       setPrivacyStatus(status,"جاري حفظ الإعدادات…");
       try{
         const update={
           user_id:user.id,
           nickname:data?.nickname||"متسوق"+user.id.replace(/-/g,"").slice(0,12),
           public_visible:data?.public_visible??false,
           share_google_profile:data?.share_google_profile??false,
           show_in_purchase_feed:next,
           updated_at:new Date().toISOString()
         };
         const {error:saveError}=await db.from("leaderboard_profiles").upsert(update,{onConflict:"user_id"});
         if(saveError)throw saveError;
         saved=next;
         setPrivacyStatus(status,next?"تمت الموافقة: سيظهر اسم حسابك بجانب مشترياتك.":"تم إخفاء اسمك من سجل المشتريات.");
         void load(true);
       }catch(err){
         console.warn("[purchase-feed/consent] Save failed",err?.message||"unknown");
         checkbox.checked=saved;
         setPrivacyStatus(status,"تعذر حفظ الاختيار. حاول مرة ثانية.",true);
       }finally{checkbox.disabled=false}
     });
   }catch(err){
     console.warn("[purchase-feed/consent] Load failed",err?.message||"unknown");
     setPrivacyStatus(status,"تعذر قراءة إعدادات الخصوصية. جرّب مرة ثانية.",true);
   }
 }
 privacyButton?.addEventListener("click",event=>{event.stopPropagation();void openPrivacy()});
 window.L1017nPurchaseActivity={refresh:()=>load(true),openPrivacy};
})();
