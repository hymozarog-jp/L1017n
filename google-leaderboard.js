(function(){
'use strict';
/* Unified Google and email leaderboard. Name/photo remain customer controlled. */

function hasGoogle(user){
  return !!user && (user.app_metadata?.provider==='google' ||
    user.app_metadata?.providers?.includes('google') ||
    user.identities?.some(i=>i.provider==='google'));
}
function photoUrl(value){
  try{
    const u=new URL(String(value||''));
    const h=u.hostname.toLowerCase();
    if(u.protocol==='https:'&&(h==='googleusercontent.com'||h.endsWith('.googleusercontent.com')||h==='ggpht.com'||h.endsWith('.ggpht.com')||
        (h==='cmtxsjlehjworqypbxjz.supabase.co' && u.pathname.startsWith('/storage/v1/object/public/gamebox-avatars/'))))return u.href;
  }catch(e){}
  return '';
}
function node(tag,className,text){
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text!==undefined)el.textContent=String(text);
  return el;
}


function iconNode(name){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','l1017-icon');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('focusable','false');
  const use=document.createElementNS(ns,'use');
  use.setAttribute('href','#l1017-icon-'+name);
  svg.appendChild(use);
  return svg;
}
function iconLabel(tag,className,name,label){
  const el=node(tag,className);
  el.append(iconNode(name),document.createTextNode(String(label||'')));
  return el;
}

function formatDinar(amount) {
  return Number(amount||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
}
function publicName(item,rank){
  return String(item?.display_name||'').trim()||('متسوق المركز '+rank);
}
function rankAvatarFallback(tag,className,item){
  const name=normalizeStoreAccountName(item?.display_name);
  return name?node(tag,className,storeAccountInitial(name)):iconLabel(tag,className,'user','');
}
function attachImage(container,url,alt){
  const safe=photoUrl(url);
  if(!safe)return;
  const img=document.createElement('img');
  img.src=safe;
  img.alt=alt||'صورة Google';
  img.loading='lazy';
  img.referrerPolicy='no-referrer';
  img.onerror=()=>img.remove();
  container.appendChild(img);
}
function makeMoneyMeter(amount, topValue, compact){
  const value=Math.max(0,Number(amount)||0);
  const highest=Math.max(0,Number(topValue)||0);
  const percent=highest>0?Math.max(0,Math.min(100,value/highest*100)):0;
  const gap=Math.max(0,highest-value);
  const wrap=node('div','lb-money-widget'+(compact?' lb-money-compact':'')+(value===0?' lb-money-zero':''));
  const button=node('button','lb-money-action');
  button.type='button';
  button.setAttribute('aria-expanded','false');
  button.setAttribute('aria-label','افتح تفاصيل شحن رصيد المتسوق بالدينار الليبي: '+formatDinar(value)+' د.ل، ونسبتها من شحن المتصدر '+Math.round(percent)+' بالمئة');
  const headline=node('span','lb-money-topline');
  headline.append(
    iconLabel('span','lb-money-label','coins',' مقارنة بالمتصدر'),
    node('strong','lb-money-percent',Math.round(percent)+'٪')
  );
  button.appendChild(headline);
  const track=node('span','lb-money-rail');
  const fill=node('span','lb-money-fill');
  fill.style.setProperty('--lb-money-width',percent.toFixed(2)+'%');
  track.appendChild(fill);
  button.appendChild(track);
  const details=node('div','lb-money-details');
  details.hidden=true;
  details.appendChild(iconLabel('span','','coins',' إجمالي شحن المتسوق: '+formatDinar(value)+' د.ل'));
  details.appendChild(iconLabel('span','','trophy',' إجمالي شحن المتصدر: '+formatDinar(highest)+' د.ل'));
  details.appendChild(node('strong','', highest>0?'الفارق: '+formatDinar(gap)+' د.ل':'كل المشاركين عندهم 0.00 د.ل حاليًا'));
  button.addEventListener('click',function(){
    const wasOpen=button.getAttribute('aria-expanded')==='true';
    button.setAttribute('aria-expanded',String(!wasOpen));
    details.hidden=wasOpen;
  });
  wrap.append(button,details);
  return wrap;
}

const activityMetrics={
  orders:{label:'طلب مكتمل',icon:'list',empty:'ما فيش طلبات مكتملة في التصنيف حتى الآن.'},
  points:{label:'نقطة مكتسبة',icon:'trophy',empty:'ما فيش نقاط مكتسبة في التصنيف حتى الآن.'}
};
const formatScore=(value,metric)=>metric?(Number(value)||0).toLocaleString('en-US')+' '+metric.label:formatDinar(value)+' د.ل';

function makePodiumCard(item,rank,topValue,metric){
  const style=rank===1?'lb-first':rank===2?'lb-second':'lb-third';
  const card=node('div','lb-podium-card '+style+(item?'':' lb-empty'));
  const avatar=node('div','lb-podium-avatar');
  avatar.appendChild(rankAvatarFallback('span','',item));
  if(item)attachImage(avatar,item.avatar_url,'صورة المتسوق');
  avatar.appendChild(node('span','lb-podium-medal',String(rank)));
  card.appendChild(avatar);
  card.appendChild(node('strong','lb-podium-name',item?publicName(item,rank):'المركز متاح'));
  card.appendChild(item?iconLabel('div','lb-podium-amount',metric?.icon||'coins',' '+formatScore(item.points,metric)):node('div','lb-podium-amount','—'));
  card.appendChild(node('small','',item?(metric?'الإجمالي':'إجمالي الشحن'):'بانتظار متسوق'));
  if(item&&!metric)card.appendChild(makeMoneyMeter(item.points,topValue,false));
  return card;
}
function makeOtherRow(item,rank,topValue,metric){
  const row=node('div','lb-other-row');
  row.appendChild(node('span','lb-other-position',String(rank)));
  const avatar=rankAvatarFallback('span','lb-other-avatar',item);
  attachImage(avatar,item.avatar_url,'صورة المتسوق');
  row.appendChild(avatar);
  const info=node('div','lb-other-info');
  const infoTop=node('div','lb-other-info-top');
  infoTop.appendChild(node('span','lb-other-name',publicName(item,rank)));
  infoTop.appendChild(iconLabel('strong','lb-other-amount',metric?.icon||'coins',' '+formatScore(item.points,metric)));
  info.appendChild(infoTop);
  if(!metric)info.appendChild(makeMoneyMeter(item.points,topValue,true));
  row.appendChild(info);
  return row;
}
async function renderOwnRank(){
  const root=document.getElementById('lbMyRank');
  if(!root)return;
  const user=await currentUser();
  if(!user){root.classList.add('hidden');root.replaceChildren();return}
  const meta=user.user_metadata||{};
  if(!storeSavedAccountName(user))await loadStoreLegacyProfileName(user);
  const realName=storeAccountDisplayName(user,'متسوق');
  const {data,error}=await supabaseClient.rpc('get_my_store_leaderboard_rank');
  const own=(!error&&Array.isArray(data))?data[0]:null;
  if(error)console.warn('Personal rank unavailable',error);
  const rank=Number(own?.my_rank)||0;
  const spent=Math.max(Number(own?.my_spend)||0,0);
  const gap=Number(own?.gap_to_next)||0;
  const participating=!!own?.participating;
  const top=node('div','lb-self-top');
  const who=node('div','lb-self-user');
  const avatar=node('span','lb-self-avatar',storeAccountInitial(realName));
  attachImage(avatar,meta.avatar_url||meta.picture,'صورتك الشخصية');
  who.appendChild(avatar);
  const whoText=node('span','lb-self-name');
  whoText.appendChild(node('strong','',realName));
  whoText.appendChild(node('small','','بطاقة ترتيبك الشخصية'));
  who.appendChild(whoText);
  top.appendChild(who);
  const total=node('div','lb-self-spend');
  total.appendChild(node('small','','إجمالي شحن رصيدك'));
  total.appendChild(node('strong','',formatDinar(spent)+' د.ل'));
  top.appendChild(total);
  const position=node('div','lb-self-position');
  position.appendChild(node('small','','ترتيبك'));
  position.appendChild(node('strong','',rank?'#'+rank:'—'));
  top.appendChild(position);
  root.replaceChildren(top);
  const track=node('div','lb-progress-track');
  const fill=document.createElement('span');
  let progress=0,message='';
  if(rank===1){progress=100;message='أنت المتصدر حاليًا'}
  else if(rank>1){progress=Math.min(99,Math.round(100*spent/Math.max(spent+gap,0.01)));message='باقي لك '+formatDinar(gap+0.01)+' د.ل لتتقدم إلى المركز #'+(rank-1);}
  else if(!participating){message='فعّل المشاركة في التصنيف من الخيارات الموجودة تحت بطاقتك.'}
  else{message='شحن رصيد المحفظة يزيد ترتيبك بين المتسوقين.'}
  fill.style.width=progress+'%';
  track.appendChild(fill);
  root.appendChild(track);
  const caption=node('p','lb-progress-caption',message);if(rank===1)caption.prepend(iconNode('trophy'));root.appendChild(caption);
  addRankPrivacyToggle(root,user,participating);
  root.classList.remove('hidden');
}
const rankingPage=document.getElementById('leaderboardView');
let preferredMetric='money';
let leaderboardRequest=0;
rankingPage?.querySelector('[data-rank-metrics]')?.addEventListener('click',function(event){
  const button=event.target.closest('button[data-metric]');
  if(!button||button.dataset.metric===preferredMetric)return;
  preferredMetric=button.dataset.metric;
  this.querySelectorAll('button[data-metric]').forEach(item=>{
    item.setAttribute('aria-pressed',String(item===button));
  });
  void window.loadLeaderboard();
});
window.loadLeaderboard=async function(){
  const host=document.getElementById('leaderboardList');
  if(!host)return;
  const friendsMode=rankingPage?.dataset.rankMode==='friends';
  const metricKey=friendsMode?'money':preferredMetric;
  const metric=activityMetrics[metricKey];
  const request=++leaderboardRequest;
  if(rankingPage)rankingPage.dataset.rankMetric=metricKey;
  host.replaceChildren(node('p','lb-empty-message',friendsMode?'جاري تحميل ترتيب الأصدقاء…':'جاري تحميل الترتيب…'));
  // The personal card contains a public/global rank, never present it as
  // though it was the user's position among their friends.
  if(friendsMode){
    document.getElementById('lbMyRank')?.classList.add('hidden');
  }else if(!metric){
    renderOwnRank().catch(err=>console.warn('Could not show personal rank',err));
  }
  try{
    const result=metric
      ?await supabaseClient.rpc('get_store_activity_leaderboard',{metric_key:metricKey})
      :await supabaseClient.rpc(friendsMode?'get_store_friends_leaderboard':'get_store_leaderboard_with_google');
    if(result.error)throw result.error;
    const data=Array.isArray(result.data)?result.data:[];
    // Ignore a delayed previous-tab result so it cannot replace the open tab.
    if(request!==leaderboardRequest)return;
    if(metric&&!data.length){
      host.replaceChildren(node('p','lb-empty-message',metric.empty));
      return;
    }
    if(friendsMode&&!data.length){
      host.replaceChildren(node('p','lb-empty-message','ما عندك أصدقاء ظاهرين في التصنيف بعد. شارك كود الصداقة واقبلوا الطلبات، وفعّلوا الظهور في التصنيف.'));
      return;
    }
    const topValue=Math.max(0,Number(data[0]?.points)||0);
    const shell=node('div','lb-results');
    const podium=node('div','lb-podium');
    [2,1,3].forEach(rank=>podium.appendChild(makePodiumCard(data.find(item=>Number(item.rank)===rank),rank,topValue,metric)));
    shell.appendChild(podium);
    const header=node('div','lb-section-label');
    const label=iconLabel('h2','','list',friendsMode?' باقي الأصدقاء':' باقي المتصدرين');
    const count=node('small','',friendsMode?(data.length+' صديق في التصنيف'):(data.length+' مشارك في التصنيف'));
    header.append(label,count);
    shell.appendChild(header);
    const remaining=data.filter(item=>Number(item.rank)>3);
    if(remaining.length){
      const rows=node('div','lb-other-rows');
      remaining.forEach(item=>rows.appendChild(makeOtherRow(item,Number(item.rank),topValue,metric)));
      shell.appendChild(rows);
    }else{
      shell.appendChild(node('p','lb-empty-message',data.length?'المراكز التالية تظهر مع زيادة المتسوقين المشاركين.':'ما فيش مشاركين في التصنيف حتى الآن.'));
    }
    if(request!==leaderboardRequest)return;
    host.replaceChildren(shell);
  }catch(err){
    console.warn('Cannot load ranking',err);
    if(request!==leaderboardRequest)return;
    host.replaceChildren(node('p','lb-empty-message',friendsMode?
      'تعذر تحميل ترتيب الأصدقاء. سجّل دخولك أو حاول تحديث الصفحة.':
      'تعذر تحميل التصنيف حالياً. حاول تحديث الصفحة.'));
  }
};

// Ranking can be hidden in the podium or under Account > Ranking privacy.
// The name/photo preference is separate and is never overridden by hiding the rank.
function addRankPrivacyToggle(root,user,isVisible) {
  const row=node('label','lb-hide-row');
  const title=node('span','lb-hide-label','◉  إخفاء حسابي من التصنيف');
  const toggle=document.createElement('input');
  toggle.type='checkbox';
  toggle.className='lb-hide-switch';
  toggle.id='lbHideSwitch';
  toggle.checked=!isVisible;
  toggle.setAttribute('aria-label','إخفاء حسابي من التصنيف');
  row.append(title,toggle);
  root.appendChild(row);
  const privacyButton=node('button','btn btn-soft','إعدادات ظهور اسمي في التصنيف');
  privacyButton.type='button';
  privacyButton.dataset.accountAction='ranking-privacy';
  root.appendChild(privacyButton);
  root.appendChild(node('p','lb-hide-notice','فعّل «إظهار اسمي وصورتي» لو تبي يظهر اسمك للزوار.'));
  const status=node('p','lb-hide-status');
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  root.appendChild(status);
  toggle.addEventListener('change',async function(){
    const hide=toggle.checked;
    toggle.disabled=true;
    status.textContent='جاري الحفظ…';
    try{
      const prior=await supabaseClient.from('leaderboard_profiles')
        .select('nickname,share_google_profile').eq('user_id',user.id).maybeSingle();
      if(prior.error)throw prior.error;
      const nickname=prior.data?.nickname||'متسوق'+user.id.replace(/-/g,'').slice(0,14);
      const result=await supabaseClient.from('leaderboard_profiles').upsert({
        user_id:user.id,nickname,
        public_visible:!hide,
        // Keep their independent Google identity-sharing preference unchanged.
        share_google_profile:prior.data?.share_google_profile===true,
        updated_at:new Date().toISOString()
      },{onConflict:'user_id'});
      if(result.error)throw result.error;
      status.textContent=hide?'تم إخفاء ترتيبك عن الزوار.':'تم إظهار حسابك في التصنيف.';
      await window.loadLeaderboard();
    }catch(error){
      console.warn('Could not update ranking visibility',error);
      toggle.checked=!hide;
      status.textContent='تعذر الحفظ. جرّب مرة ثانية.';
    }finally{
      toggle.disabled=false;
    }
  });
}
// Account settings entry: the customer can control public rank and personal
// Google name/photo separately, without changing their wallet or orders.
async function showAccountRankingPrivacy(){
  const user=await currentUser();
  if(!user){
    const account=document.querySelector('#llBottomNav [data-ll-nav="account"]')||
      document.querySelector('.mobile-nav [data-view="account"]')||
      document.querySelector('.desktop-nav [data-view="account"]');
    account?.click();
    return;
  }
  let page=document.getElementById('l1017RankPrivacyPage');
  if(!page){
    page=document.createElement('section');
    page.id='l1017RankPrivacyPage';
    page.setAttribute('role','dialog');
    page.setAttribute('aria-modal','true');
    page.setAttribute('aria-label','خصوصية التصنيف');
    page.innerHTML='<div class="rank-privacy-shell">'+
      '<header class="rank-privacy-topbar">'+
        '<button type="button" class="rank-privacy-back" aria-label="إغلاق إعدادات التصنيف">'+
          '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>رجوع</button>'+
        '<span class="rank-privacy-top-title">إعدادات حسابك</span></header>'+
      '<section class="rank-privacy-lead">'+
        '<span class="rank-privacy-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l8 4v5c0 5-3 8-8 10-5-2-8-5-8-10V7l8-4Z"/><path d="m9 12 2 2 4-4"/></svg></span>'+
        '<h1>تحكم بظهور حسابك</h1>'+
        '<p>إنت اللي تختار شنو يبان للناس في ترتيب المتسوقين. غيّر الخيارات في أي وقت، وكل تغيير يتحفظ مباشرة.</p>'+
      '</section>'+
      '<div class="rank-privacy-content"></div>'+
      '<div class="rank-privacy-safety">'+
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4v5c0 5-3 8-8 10-5-2-8-5-8-10V7l8-4Z"/><path d="M9 12l2 2 4-4"/></svg>'+
        '<span>رقم هاتفك وبريدك وتفاصيل طلباتك ورصيد محفظتك ما يظهروش في التصنيف. إعدادات الخصوصية ما تأثرش على الشحن أو الشراء.</span>'+
      '</div></div>';
    document.body.appendChild(page);
    page.querySelector('.rank-privacy-back').addEventListener('click',()=>{
      page.classList.remove('is-visible');
      document.body.classList.remove('l1017-rank-privacy-open');
    });
    page.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();page.querySelector('.rank-privacy-back').click();}
    });
  }
  const oldInline=document.getElementById('accountSettingsDetail');
  if(oldInline){oldInline.classList.add('hidden');oldInline.replaceChildren();}
  page.classList.add('is-visible');
  document.body.classList.add('l1017-rank-privacy-open');
  page.scrollTop=0;
  const detail=page.querySelector('.rank-privacy-content');
  detail.replaceChildren();
  page.querySelector('.rank-privacy-back').focus({preventScroll:true});
  const heading=node('h3','','اختار اللي يبان في التصنيف');
  const intro=node('p','','تقدر تعرض اسمك وصورتك الشخصية في التصنيف سواء سجلت بالبريد أو Google. ويمكنك إخفاؤهما أو إخفاء ترتيبك بالكامل.');
  const controls=node('div','account-rank-privacy-controls');
  function preference(id,title,desc){
    const label=node('label','account-rank-privacy-option');
    const text=node('span','account-rank-option-copy');
    text.append(node('b','',title),node('small','',desc));
    const input=document.createElement('input');
    input.type='checkbox';input.id=id;
    input.setAttribute('aria-label',title);
    label.append(text,input);controls.appendChild(label);
    return input;
  }
  const visible=preference('accountRankPublic','إظهار حسابي في التصنيف','يشمل شحن الرصيد والطلبات المكتملة والنقاط. تقدر تلغي المشاركة في أي وقت.');
  const identity=preference('accountRankGoogle','إظهار اسمي وصورتي الشخصية','عند إيقافها يبقى ترتيبك ظاهرًا بصورة واسم مجهولين');
  const status=node('p','account-rank-privacy-status','جاري قراءة إعداداتك…');
  status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  detail.append(heading,intro,controls,status);

  visible.disabled=true;identity.disabled=true;
  try{
    const {data,error}=await supabaseClient.from('leaderboard_profiles')
      .select('nickname,public_visible,share_google_profile')
      .eq('user_id',user.id).maybeSingle();
    if(error)throw error;
    let saved={
      nickname:data?.nickname||'متسوق'+user.id.replace(/-/g,'').slice(0,12),
      public_visible:data?.public_visible??true,
      share_google_profile:data?.share_google_profile??false
    };
    visible.checked=saved.public_visible;
    identity.checked=saved.share_google_profile;
    visible.disabled=false;
    identity.disabled=false;
    status.textContent='الإعدادات تُحفظ مباشرة لجميع أنواع الحسابات، ولن تتأثر المحفظة أو الطلبات.';
    async function save(){
      const nextPublic=visible.checked,nextShare=identity.checked;
      visible.disabled=true;identity.disabled=true;
      status.textContent='جاري حفظ التغيير…';
      try{
        const {error:saveError}=await supabaseClient.from('leaderboard_profiles').upsert({
          user_id:user.id,nickname:saved.nickname,
          public_visible:nextPublic,share_google_profile:nextShare,
          updated_at:new Date().toISOString()
        },{onConflict:'user_id'});
        if(saveError)throw saveError;
        saved={...saved,public_visible:nextPublic,share_google_profile:nextShare};
        status.textContent=!nextPublic?'تم إخفاء حسابك من التصنيف.'
          :nextShare?'اسمك وصورتك ظاهران في التصنيف.'
          :'ترتيبك ظاهر بدون اسمك وصورتك الشخصية.';
        safelyRefreshRanks();
      }catch(err){
        console.warn('[rank/account-settings] Save failed',err);
        visible.checked=saved.public_visible;
        identity.checked=saved.share_google_profile;
        status.textContent='تعذر الحفظ. حاول مرة ثانية.';
      }finally{
        visible.disabled=false;identity.disabled=false;
      }
    }
    visible.addEventListener('change',save);
    identity.addEventListener('change',save);
  }catch(err){
    console.warn('[rank/account-settings] Read failed',err);
    status.textContent='تعذر قراءة إعدادات التصنيف. افتح الإعدادات مرة ثانية.';
  }
}
// Capture before the generic account menu click handler.
document.addEventListener('click',function(event){
  const btn=event.target.closest('[data-account-action="ranking-privacy"]');
  if(!btn)return;
  event.preventDefault();event.stopImmediatePropagation();
  void showAccountRankingPrivacy();
},true);

// Keep the legacy account screen clean; ranking settings live only in the rank card.
window.renderLeaderboardProfile=async function(){
  const old=document.querySelector('.account-panel #leaderboardProfileForm');
  if(old)old.remove();
  return renderOwnRank();
};

// The leaderboard is optional. Avoid sending rejected ranking requests to the
// global unhandled-rejection handler or starting overlapping rank fetches.
let rankRefreshQueued=false;
function safelyRefreshRanks(){
  if(rankRefreshQueued)return;
  rankRefreshQueued=true;
  setTimeout(function(){
    rankRefreshQueued=false;
    void Promise.resolve().then(()=>window.renderLeaderboardProfile())
      .catch(err=>console.warn('[rank/account] Could not refresh:',err));
    void Promise.resolve().then(()=>window.loadLeaderboard())
      .catch(err=>console.warn('[rank/list] Could not refresh:',err));
  },30);
}
supabaseClient.auth.onAuthStateChange(function(event){
  if(['SIGNED_IN','SIGNED_OUT','INITIAL_SESSION','USER_UPDATED'].includes(event)){
    safelyRefreshRanks();
  }
});
document.addEventListener('click',function(e){
  if(e.target.closest('[data-view="leaderboard"]'))safelyRefreshRanks();
  if(e.target.closest('#refreshLeaderboard')){
    e.preventDefault();e.stopImmediatePropagation();
    safelyRefreshRanks();
  }
},true);
safelyRefreshRanks();
})();
