/* Shared feedback for storefront actions and startup failures. */
(function(){
 "use strict";
 let node,timer,frame,active=null;
 const queue=[];
 const marks={
  removed:"<path d='M6 12h12'/>",
  success:"<path d='m5 12 4 4 10-10'/>",
  error:"<path d='m7 7 10 10M17 7 7 17'/>",
  warning:"<path d='M12 6v7m0 4h.01'/>",
  info:"<path d='M12 11v5m0-8h.01'/>"
 };
 function guessTone(message){
  const match=message.replace(/[\u064b-\u065f\u0670]/g,"");
  if(/تعذر|فشل|خطأ|غير صحيح|انتهت مهلة/.test(match))return "error";
  if(/رصيد.*غير كاف|ما يكفي|غير (?:متاح|جاهز|متوفر)|نفدت|^(?:سجل الدخول|سجل دخولك|سبق أن)/.test(match))return "warning";
  if(/^(?:تم |تمت |نسخ )|بنجاح/.test(match))return "success";
  return "info";
 }
 function presentNext(){
  if(active||!queue.length)return;
  const notice=queue.shift();
  active=notice;
  const {text,tone,detail,duration}=notice;
  if(!node){
   node=document.createElement("div");
   node.id="l1017StoreNotice";
   node.hidden=true;
   if(typeof node.showPopover==='function')node.setAttribute('popover','manual');
   node.innerHTML='<span class="store-notice-mark" aria-hidden="true"></span>'
    +'<span class="store-notice-copy"><span class="store-notice-text"></span>'
    +'<small class="store-notice-detail" hidden></small></span>';
  }
  const dialogs=document.querySelectorAll("dialog[open]");
  const host=dialogs[dialogs.length-1]||document.body;
  if(node.parentNode!==host)host.append(node);
  node.classList.remove("is-visible");
  node.dataset.tone=tone;
  node.setAttribute("role",tone==="error"?"alert":"status");
  node.querySelector(".store-notice-mark").innerHTML='<svg viewBox="0 0 24 24">'+marks[tone]+'</svg>';
  node.querySelector(".store-notice-text").textContent=text;
  const detailNode=node.querySelector(".store-notice-detail");
  detailNode.textContent=detail;
  detailNode.hidden=!detail;
  node.hidden=false;
  if(node.hasAttribute("popover")&&!node.matches(":popover-open")){
   try{node.showPopover();}catch(_){node.removeAttribute("popover");}
  }
  frame=requestAnimationFrame(()=>node.classList.add("is-visible"));
  timer=setTimeout(()=>dismiss(notice),duration??(tone==="error"||tone==="warning"?4300:3200));
 }
 function dismiss(notice){
  if(active!==notice){
   const index=queue.indexOf(notice);
   if(index!==-1)queue.splice(index,1);
   return;
  }
  if(notice.closing)return;
  notice.closing=true;
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  node.classList.remove("is-visible");
  setTimeout(()=>{
   if(node.hasAttribute("popover")&&node.matches(":popover-open"))node.hidePopover();
   node.hidden=true;
   active=null;
   notice.onDismiss?.();
   presentNext();
  },220);
 }
 function show(message,tone,{detail="",duration,onDismiss}={}){
  const text=String(message||"").trim();
  if(!text||!document.body)return;
  if(!Object.hasOwn(marks,tone))tone=guessTone(text);
  const matches=notice=>notice&&!notice.closing&&notice.text===text&&notice.tone===tone&&notice.detail===detail;
  if(!onDismiss&&(matches(active)||queue.some(matches)))return;
  const notice={text,tone,detail,duration,onDismiss};
  queue.push(notice);
  presentNext();
  return ()=>dismiss(notice);
 }
 // Buttons report their own result. Also acknowledge native copying of a selection.
 document.addEventListener("copy",event=>{
  if(!event.isTrusted)return;
  const target=event.target;
  if(target?.matches?.('input[type="password"],[data-store-copy-fallback]'))return;
  const selected=target?.matches?.("input,textarea")
   ?target.selectionStart!==target.selectionEnd
   :window.getSelection()?.isCollapsed===false;
  if(selected)setTimeout(()=>{
   if(!event.defaultPrevented)show("تم نسخ النص","success",{detail:"النص جاهز للصق."});
  },0);
 });
 window.L1017nToast=Object.freeze({show});
})();
