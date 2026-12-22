/* L1017n Royale • decorative leaderboard layer only.
   Uses the existing real server-rendered ranking; never changes money, rank or privacy. */
(function(){
 'use strict';
 function boot(){
  const page=document.getElementById('leaderboardView');
  const host=document.getElementById('leaderboardList');
  if(!page||!host||page.dataset.royalMounted==='1')return;
  page.dataset.royalMounted='1';
  page.classList.add('royal-leaderboard');
  const intro=document.createElement('section');
  intro.className='royal-intro';
  intro.setAttribute('aria-label','لوحة المتصدرين');
  intro.innerHTML=
   '<div class="royal-crown" aria-hidden="true">'+
   '<svg viewBox="0 0 64 60" fill="none" xmlns="http://www.w3.org/2000/svg">'+
   '<path d="M6 20 21 31 32 10 43 31 58 20 53 46H11L6 20Z" fill="#F8BE4B" stroke="#FFF0A0" stroke-width="2.6" stroke-linejoin="round"/>'+
   '<path d="M11 47H53V53H11V47Z" fill="#C77C24" stroke="#FFF1AC" stroke-width="2.6"/>'+
   '<circle cx="32" cy="8" r="4" fill="#FFF5BD"/><circle cx="6" cy="19" r="3.6" fill="#FFF5BD"/><circle cx="58" cy="19" r="3.6" fill="#FFF5BD"/>'+
   '<path d="M32 31 37 36 32 41 27 36Z" fill="#C36BFF" stroke="#FCDAFF" stroke-width="1.4"/>'+
   '</svg></div>'+
   '<div class="royal-leaves"><h1>المتصدرين الثلاثة</h1></div>'+
   '<p>أكثر المتسوقين شحنًا في متجر L1017n</p>';
  const toolbar=page.querySelector('.l1017-rank-toolbar');
  if(toolbar)toolbar.insertAdjacentElement('afterend',intro);
  else page.prepend(intro);
  const stats=document.createElement('section');
  stats.className='royal-stats';
  stats.setAttribute('aria-label','إحصائيات التصنيف');
  const values=[
   {icon:'trophy',title:'المراكز المشغولة',id:'ranked'},
   {icon:'coins',title:'مجموع شحن الثلاثة',id:'total'},
   {icon:'user',title:'مشارك في التصنيف',id:'members'}
  ];
  for(const item of values){
   const card=document.createElement('div');
   card.className='royal-stat';
   const mark=document.createElement('span');mark.className='royal-stat-icon';mark.innerHTML='<svg class="l1017-icon" aria-hidden="true"><use href="#l1017-icon-'+item.icon+'"></use></svg>';mark.setAttribute('aria-hidden','true');
   const number=document.createElement('strong');number.dataset.royalStat=item.id;number.textContent='—';
   const description=document.createElement('small');description.textContent=item.title;
   card.append(mark,number,description);stats.appendChild(card);
  }
  page.appendChild(stats);
  const countdown=page.querySelector('.lb-prize-countdown');
  if(countdown){
   const endsAt=Date.parse(countdown.dataset.endsAt);
   if(Number.isFinite(endsAt)){
    countdown.hidden=false;
    function updateCountdown(){
     const seconds=Math.ceil((endsAt-Date.now())/1000);
     if(seconds<=0){
      countdown.textContent='انتهى العدّ التنازلي';
      return;
     }
     const days=Math.floor(seconds/86400);
     const hours=Math.floor(seconds/3600)%24;
     const minutes=Math.floor(seconds/60)%60;
     const clock=[hours,minutes,seconds%60].map(value=>String(value).padStart(2,'0')).join(':');
     const time=document.createElement('bdi');
     time.dir='ltr';
     time.textContent=clock;
     countdown.replaceChildren('المتبقي: '+days+' يوم · ',time);
     setTimeout(updateCountdown,1000);
    }
    updateCountdown();
   }
  }
  const set=(id,text)=>{const n=stats.querySelector('[data-royal-stat="'+id+'"]');if(n&&n.textContent!==text)n.textContent=text};
  // Compact "your rank" summary above the top three. Reuse the personal
  // rank already fetched from get_my_store_leaderboard_rank; never guess a place.
  const ownRank=document.getElementById('lbMyRank');
  function showCompactRank(topRows){
   let mini=host.querySelector('#royalMiniMyRank');
   const number=ownRank?.querySelector('.lb-self-position strong')?.textContent?.trim();
   if(page.dataset.rankMode==='friends'||!ownRank||ownRank.classList.contains('hidden')||!number){
    mini?.remove();
    return;
   }
   if(!mini){
    mini=document.createElement('aside');
    mini.id='royalMiniMyRank';
    mini.className='royal-mini-my-rank';
    mini.dir='rtl';
    mini.setAttribute('role','status');
    mini.setAttribute('aria-live','polite');
    mini.innerHTML='<div class="royal-personal-profile"><span class="royal-personal-avatar" aria-hidden="true"></span>'+
      '<span class="royal-mini-rank-copy"><small>بطاقة ترتيبك</small><strong class="royal-personal-name">متسوق</strong></span>'+
      '<button type="button" class="royal-mini-rank-settings" title="خصوصية التصنيف" aria-label="إعدادات خصوصية التصنيف">'+
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.3 1-1.6 2.8-1.6-.6a8 8 0 0 1-1.7 1l-.3 1.7h-3.2l-.3-1.7a8 8 0 0 1-1.7-1l-1.6.6-1.6-2.8 1.3-1a8 8 0 0 1 0-2l-1.3-1 1.6-2.8 1.6.6a8 8 0 0 1 1.7-1L12.4 7h3.2l.3 1.7a8 8 0 0 1 1.7 1l1.6-.6 1.6 2.8-1.3 1a8 8 0 0 1 0 2Z" transform="translate(-2 -1)"/></svg></button></div>'+
      '<div class="royal-personal-metrics">'+
       '<div class="royal-personal-stat royal-personal-place"><span>ترتيبك الحالي</span><strong class="royal-mini-rank-number"></strong></div>'+
       '<div class="royal-personal-stat"><span>إجمالي شحنك</span><strong class="royal-personal-total"></strong></div>'+
      '</div>';
    mini.querySelector('.royal-mini-rank-settings').addEventListener('click',()=>{
      document.querySelector('[data-account-action="ranking-privacy"]')?.click();
    });
    topRows.insertAdjacentElement('afterend',mini);
   }
   // A dash is preserved if the real personal-rank endpoint has no rank.
   const value=mini.querySelector('.royal-mini-rank-number');
   if(value&&value.textContent!==number)value.textContent=number;
   const name=ownRank.querySelector('.lb-self-name strong')?.textContent?.trim()||'متسوق';
   const nameView=mini.querySelector('.royal-personal-name');
   if(nameView.textContent!==name)nameView.textContent=name;
   // The verified rank RPC mounts its own privacy control only on success.
   // If it did not return a row, leave the total unknown instead of displaying zero.
   const total=ownRank.querySelector('#lbHideSwitch')?(ownRank.querySelector('.lb-self-spend strong')?.textContent?.trim()||'—'):'—';
   const totalView=mini.querySelector('.royal-personal-total');
   if(totalView.textContent!==total)totalView.textContent=total;
   const originalAvatar=ownRank.querySelector('.lb-self-avatar');
   const originalImage=originalAvatar?.querySelector('img');
   const initials=originalAvatar?.textContent?.trim()||name.slice(0,1)||'؟';
   const avatar=mini.querySelector('.royal-personal-avatar');
   const imageUrl=originalImage?.getAttribute('src')||'';
   if(avatar.dataset.source!==imageUrl||avatar.dataset.initials!==initials){
    avatar.dataset.source=imageUrl;avatar.dataset.initials=initials;avatar.textContent=initials;
    if(imageUrl){const image=originalImage.cloneNode(false);image.alt='';image.onerror=()=>image.remove();avatar.appendChild(image);}
   }
  }
  function decorate(){
   const topRows=host.querySelector('.lb-top-rows');
   if(!topRows){
    set('ranked','—');set('total','—');set('members','—');
    return;
   }
   showCompactRank(topRows);
   const cards=[...topRows.querySelectorAll('.lb-other-row')];
   let sum=0;
   for(const card of cards){
    const amount=card.querySelector('.lb-other-amount')?.textContent||'';
    const match=amount.match(/[0-9][0-9,]*(?:\.[0-9]+)?/);
    if(match){const value=Number(match[0].replace(/,/g,''));if(Number.isFinite(value))sum+=value}
   }
   const countText=host.querySelector('.lb-results>.lb-section-label small')?.textContent||'';
   const countMatch=countText.match(/[0-9]+/);
   const count=countMatch?Number(countMatch[0]):host.querySelectorAll('.lb-other-row').length;
   set('ranked',String(cards.length));
   set('total',sum.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' د.ل');
   set('members',String(count));
   host.querySelectorAll('.lb-other-row').forEach((row,index)=>{
     row.style.setProperty('--royal-index',String(Math.min(index,12)));
   });
  }
  let scheduled=false;
  function schedule(){
   if(scheduled)return;
   scheduled=true;
   requestAnimationFrame(()=>{scheduled=false;decorate()});
  }
  const observer=new MutationObserver(schedule);
  observer.observe(host,{childList:true});
  // The personal rank loads asynchronously; reflect later login, logout,
  // rank recalculation and visibility changes in the mini summary.
  if(ownRank)observer.observe(ownRank,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  schedule();
  document.getElementById('l1017RankRefresh')?.addEventListener('click',schedule);
  document.getElementById('refreshLeaderboard')?.addEventListener('click',schedule);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
 else boot();
})();