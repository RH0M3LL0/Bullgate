/* Live layer: connects the screens to the Bullgates API and Supabase.
   Loads after app.js and auth.js. Click handlers run in the capture phase so they replace the demo actions. */
(function(){
'use strict';
const BG=window.BG,st=BG.st,sb=BG.sb;
const API='https://rhxfogdralaarvsxwuhy.supabase.co/functions/v1/api';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{const e=$('#toast');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>e.classList.remove('on'),4500)};
const typing=()=>{const a=document.activeElement;return !!a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)};
const softRender=()=>{if(!typing())BG.render()};

async function api(path,body){
 const h={'content-type':'application/json'};
 if(sb){const {data}=await sb.auth.getSession();if(data.session)h.authorization='Bearer '+data.session.access_token}
 const r=await fetch(API+path,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});
 const j=await r.json().catch(()=>({}));
 if(!r.ok){const e=new Error(j.error||'Something went wrong. Try again.');e.code=j.code;e.status=r.status;throw e}
 return j;
}
async function busy(btn,label,fn){
 const html=btn.innerHTML;btn.disabled=true;btn.setAttribute('aria-busy','true');btn.textContent=label;
 try{await fn()}finally{if(document.contains(btn)){btn.disabled=false;btn.removeAttribute('aria-busy');btn.innerHTML=html}}
}
const stop=e=>{e.preventDefault();e.stopImmediatePropagation()};

/* ---------- until real prices arrive, never show the sample ones ---------- */
st.pause=true;
/* never show the sample account: empty feeds and a plain starting state until real data loads */
BG.SWAPS.splice(0);BG.NOTES.splice(0);st.reports=[];st.alerts=[];st.kyc='none';st.used=0;st.unread=false;

/* ---------- live rates, history, networks ---------- */
let firstRates=true;
async function loadRates(){
 try{
  const j=await api('/rates');
  for(const k in BG.COINS){const q=j.rates[k];if(!q)continue;const c=BG.COINS[k];
   c.prev=c.r;c.r=c.base=q.rate;c.ch=q.change24h;c.open=q.rate/(1+q.change24h/100);
   ['1D','1W','1M'].forEach(g=>{const h=BG.HIST[k+g];if(h&&h.length)h[h.length-1]=q.rate})}
  BG.realRates=true;
  st.gas=j.gasFeePercent;st.minSwap=j.minSwapNgn;st.ttl=j.ttlSeconds;st.refReward=j.referralRewardNgn||0;
  const L=j.limits||{};['none','pending','verified'].forEach(k=>{if(L[k])st.lims[k]=[L[k].per_swap,L[k].daily]});
  const sv=j.service||{},was=[st.maint,st.pause,st.maintMsg].join('|');
  st.maint=sv.state==='maintenance';st.pause=sv.state==='paused';st.maintMsg=sv.message||'';
  st.rate.mode='auto';st.rate.updated=Date.parse(j.updatedAt);st.lastTick=Date.now();
  if(firstRates||was!==[st.maint,st.pause,st.maintMsg].join('|')){firstRates=false;if(!st.locked)softRender()}else BG.tick();
 }catch(e){/* keep the last prices; the app marks them stale after 15 minutes */}
}
async function loadHistory(){
 try{
  const j=await api('/history');
  for(const k in j.history){const c=BG.COINS[k];if(!c)continue;
   for(const g in j.history[k]){const a=j.history[k][g].map(v=>v>0?v:c.r);if(a.length)a[a.length-1]=c.r;BG.HIST[k+g]=a}}
  BG.tick();
 }catch(e){/* charts keep what they have */}
}
async function loadNets(){
 if(!sb)return;
 const {data,error}=await sb.from('networks').select('key,tokens');
 if(error||!data)return;
 const on={};data.forEach(n=>{on[n.key]=n.tokens});
 for(const k in BG.NETS){st.nets[k]=!!on[k];if(on[k])BG.NETS[k].t=on[k]}
 if(!st.nets[st.net]){const f=Object.keys(on)[0];if(f){st.net=f;st.addr=''}}
}
loadNets();loadRates();loadHistory();
setInterval(()=>{if(!document.hidden)loadRates()},20000);
setInterval(()=>{if(!document.hidden)loadHistory()},300000);

/* ---------- swap: lock rate, pay ---------- */
async function lock(t){
 if(!BG.user()){BG.go('login');return}
 if(BG.svcState()!=='ok'||BG.limitMsg())return;
 const addr=((($('#addr')||{}).value)||st.addr||'').trim();st.addr=addr;
 if(!BG.addrOk(addr)){BG.render();const m=$('#am');if(m){m.hidden=false;m.className='msg bad';m.textContent=addr?BG.addrBad():'Enter the wallet address that should receive the crypto.'}return}
 await busy(t,'Locking rate…',async()=>{
  try{
   const q=await api('/quote',{token:st.tok,network:st.net,fiatAmount:st.amt,walletAddress:addr});
   st.quote=q;st.lockRate=q.rate;st.gas=q.gasFeePercent;st.locked=true;BG.render();
  }catch(err){
   if(err.code==='profile_incomplete'){BG.go('finish');say(err.message);return}
   BG.render();const l=$('#lim');if(l){l.hidden=false;l.textContent=err.message}
  }
 });
}
async function pay(t){
 if(!st.quote)return;
 await busy(t,'Opening payment…',async()=>{
  try{
   const c=await api('/checkout',{quoteId:st.quote.quoteId,returnUrl:location.origin+location.pathname});
   try{sessionStorage.setItem('bg_ref',c.reference)}catch(e){}
   location.href=c.authorizationUrl;
  }catch(err){
   say(err.message);
   if(err.code==='quote_expired'){st.locked=false;st.quote=null;BG.render()}
  }
 });
}

/* ---------- coming back from Paystack ---------- */
async function verifyRef(ref,n){
 n=n||0;
 try{
  const r=await api('/verify',{reference:ref});
  if(r.status==='pending'&&n<6){say('Waiting for your bank to confirm…');setTimeout(()=>verifyRef(ref,n+1),4000);return}
  if(r.status==='failed')say('That payment did not go through. You were not charged.');
  else if(r.status==='pending')say('We have not seen your payment yet. If you paid, it will show in Activity shortly.');
  else say('Payment received. We are sending your crypto now.');
 }catch(e){say(e.message)}
 BG.go('activity');BG.reload();
}
let handledReturn=false;
function checkReturn(){
 if(handledReturn)return;
 const q=new URLSearchParams(location.search),ref=q.get('reference')||q.get('trxref');
 if(!ref||!/^bgx_[0-9a-f]+$/.test(ref))return;
 handledReturn=true;history.replaceState(null,'',location.pathname+'#activity');verifyRef(ref);
}
/* while a swap is in flight, look again every 8 seconds (for up to 30 minutes) */
setInterval(()=>{if(document.hidden||!BG.user())return;if(BG.SWAPS.some(s=>s.st==='processing'))BG.reload()},8000);

/* ---------- after every data load ---------- */
BG.afterLoad=function(p){
 if(p.notification_prefs)Object.assign(st.prefs,p.notification_prefs);
 checkReturn();
 const gated=['home','swap','activity','help','profile','landing','login','signup'];
 if(p.id&&!p.profile_completed_at&&gated.includes(st.screen))BG.go('finish');
};

/* ---------- fill forms with the real person's details ---------- */
function fill(){
 const p=BG.profile();if(!p||!p.id)return;
 const set=(id,v)=>{const e=document.getElementById(id);if(e&&v!=null&&v!=='')e.value=v};
 const user=BG.user(),nm=p.full_name||(user&&user.user_metadata&&user.user_metadata.full_name)||'';
 if($('#pn')){set('pn',nm);set('pd',p.date_of_birth);set('pp',p.phone);set('ps',p.state);set('pa',p.address)}
 if($('#fn')){set('fn',nm);set('dob',p.date_of_birth);set('ph',p.phone);set('stt',p.state);set('ad',p.address)}
 if($('#pn')&&!p.date_of_birth)$('#pd').value='';
 if($('#fn')&&!p.date_of_birth)$('#dob').value='';
 if(p.kyc_status==='verified'){['pn','pd'].forEach(i=>{const e=document.getElementById(i);if(e)e.readOnly=true})}
}
new MutationObserver(fill).observe($('#root'),{childList:true});
/* dialogs and menus are outside #root: swap the sample email there too */
new MutationObserver(()=>{const u=BG.user();if(!u)return;const w=document.createTreeWalker($('#ov'),NodeFilter.SHOW_TEXT);let x;
 while((x=w.nextNode())){const v=x.nodeValue.replace(/ada@(gmail|example)\.com/g,u.email);if(v!==x.nodeValue)x.nodeValue=v}}).observe($('#ov'),{childList:true,subtree:true});

/* ---------- profile and finish-setup ---------- */
const val=id=>(($('#'+id)||{}).value||'').trim();
async function saveProfile(btn,ids,terms){
 const r=await sb.rpc('save_profile',{p_full_name:val(ids.n),p_phone:val(ids.p),p_dob:val(ids.d)||null,p_state:val(ids.s),p_address:val(ids.a),p_accept_terms:terms});
 if(r.error)throw new Error(r.error.message.replace(/^.*?:\s*/,''));
}
async function saveProfileScreen(t){
 await busy(t,'Saving…',async()=>{
  try{await saveProfile(t,{n:'pn',d:'pd',p:'pp',s:'ps',a:'pa'},false);await BG.reload();say('Saved')}catch(e){say(e.message)}
 });
}
async function finishScreen(t){
 const agreed=document.querySelector('#root input[type=checkbox]');
 if(!agreed||!agreed.checked){say('Please accept the terms first');return}
 await busy(t,'Saving…',async()=>{
  try{
   await saveProfile(t,{n:'fn',d:'dob',p:'ph',s:'stt',a:'ad'},true);
   const pw=($('#pw3')||{}).value||'';
   if(pw){if(pw.length<10)throw new Error('Use a password of 10 or more characters, or leave it empty.');const u=await sb.auth.updateUser({password:pw});if(u.error)throw u.error}
   const rc=val('rc');if(rc){const r=await sb.rpc('apply_referral',{p_code:rc});if(r.error)say(r.error.message.replace(/^.*?:\s*/,''))}
   await BG.reload();BG.go('home');
  }catch(e){say(e.message||'Could not save. Try again.')}
 });
}

/* ---------- reports, leads, alerts, notifications ---------- */
const CATMAP={late:'delivery',amount:'amount',failed:'failed',other:'other'};
async function sendReport(t){
 const txt=val('rm');
 const sid=($('#rs')||{}).value||'',cat=(document.querySelector('input[name=rcat]:checked')||{}).value||'other';
 await busy(t,'Sending…',async()=>{
  const r=await sb.from('support_reports').insert({user_id:BG.user().id,tx_id:/^[0-9a-f-]{36}$/.test(sid)?sid:null,category:CATMAP[cat]||'other',message:txt}).select('reference').single();
  if(r.error){say(r.error.message.replace(/^.*?:\s*/,'')||'Could not send. Try again.');return}
  const x=BG.SWAPS.find(q=>q.id===sid),d=$('#ov .dlg');
  if(d){d.innerHTML=BG.doneHTML(r.data.reference,x).replace(/ada@gmail\.com/g,esc(BG.user().email));d.focus()}
  BG.reload();
 });
}
async function sendLead(t){
 const kind=t.dataset.v,cl=kind==='classes',n=val('ln'),p=val('lp').replace(/[\s\-()]/g,''),m=val('lm');
 await busy(t,'Sending…',async()=>{
  const details=cl?{course:$('#lc').value,format:$('#lf').value}:{from:val('lfrom'),to:val('lto')};
  const r=await sb.rpc('submit_lead',{p_kind:kind,p_name:n,p_phone:p,p_email:null,p_message:cl?null:m,p_details:details});
  if(r.error){say(r.error.message.replace(/^.*?:\s*/,''));return}
  const pretty=p.startsWith('0')?'+234 '+p.slice(1,4)+' '+p.slice(4,7)+' '+p.slice(7):'+'+p.replace(/^\+/,'');
  const d=$('#ov .dlg');if(d){d.innerHTML=BG.leadDone(pretty);d.focus()}
 });
}
async function addAlert(){
 const n=Number(String(($('#at')||{}).value).replace(/,/g,''));
 if(!(n>0)){say('Enter a price in Naira');return}
 const r=await sb.from('rate_alerts').insert({user_id:BG.user().id,token:st.tok,direction:$('#ad').value,target:n});
 if(r.error){say(r.error.message.replace(/^.*?:\s*/,'')||'Could not set the alert');return}
 await BG.reload();say('Alert set');
}
async function delAlert(id){const r=await sb.from('rate_alerts').delete().eq('id',id);if(r.error)say('Could not delete the alert');else{await BG.reload();say('Alert deleted')}}
function savePrefs(){
 setTimeout(()=>{if(!BG.user())return;const P=st.prefs;
  sb.rpc('save_notification_prefs',{p:{master:P.master,payment:P.payment,sent:P.sent,failed:P.failed,identity:P.identity,support:P.support}})},0);
}

document.addEventListener('click',e=>{
 const t=e.target.closest('[data-act]'),s=st.screen;
 if(!t&&s==='finish'){const b=e.target.closest('button.btn.full[data-go="home"]');if(b){stop(e);if(sb)finishScreen(b)}return}
 if(!t)return;
 const a=t.dataset.act;
 if(a==='lock'){stop(e);lock(t)}
 else if(a==='pay'){stop(e);pay(t)}
 else if(a==='saved'&&s==='profile'){stop(e);saveProfileScreen(t)}
 else if(a==='send'&&BG.user()){if(t.disabled){stop(e);return}const ok=val('rm').length>=10;if(ok){stop(e);sendReport(t)}}
 else if(a==='lsend'&&sb){const cl=t.dataset.v==='classes',p=val('lp').replace(/[\s\-()]/g,'');
  if(val('ln').length>=2&&/^(0\d{10}|\+?234\d{10})$/.test(p)&&(cl||val('lm').length>=10)){stop(e);sendLead(t)}}
 else if(a==='aadd'&&BG.user()){stop(e);addAlert()}
 else if(a==='adel'&&BG.user()){stop(e);delAlert(t.dataset.v)}
 else if(a==='readall'&&BG.user()){sb.rpc('mark_notifications_read').then(()=>{BG.NOTES.forEach(n=>n.r=1)})}
 else if(a==='pref')savePrefs();
 else if(a==='inst'&&deferred){stop(e);deferred.prompt();deferred=null;st.install=false;BG.render()}
 else if(a==='testmail'){stop(e);say('Email sending is not switched on yet.')}
 else if(a==='others'){stop(e);BG.sb.auth.signOut({scope:'others'}).then(r=>say(r.error?'Could not sign out other devices':'Signed out of all other devices'))}
 else if(a==='rcpdl'){stop(e);if(!document.getElementById('pst')){const s=document.createElement('style');s.id='pst';s.textContent='@media print{body>*:not(#ov){display:none!important}#ov{position:static!important;background:none!important}.acts,.x{display:none!important}}';document.head.appendChild(s)}window.print()}
 else if(a==='copyref'){stop(e);const link=location.origin+'/?ref='+(st.refCode||'');(navigator.clipboard?navigator.clipboard.writeText(link):Promise.reject()).then(()=>say('Invite link copied'),()=>say(link))}
},true);

/* ---------- reset password page ---------- */
const LOCK='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/></svg>';
const TICK='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const badge=(svg,tone)=>'<span style="display:grid;place-items:center;width:56px;height:56px;border-radius:50%;color:'+tone+';background:color-mix(in srgb,'+tone+' 14%,transparent);border:1px solid color-mix(in srgb,'+tone+' 40%,transparent)">'+svg+'</span>';
const RULES=[['len','At least 10 characters'],['mix','A letter and a number'],['same','Both boxes match']];
const rule=(k,t)=>'<li data-rule="'+k+'" style="display:flex;gap:8px;align-items:center;font-size:13px;color:rgb(var(--muted));text-align:left"><i style="display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;border:1.5px solid currentColor;font-style:normal;font-size:10px;line-height:1"></i><span>'+t+'</span></li>';
BG.V.reset=()=>BG.authShell(
 '<div style="display:grid;gap:10px;justify-items:center">'+badge(LOCK,'var(--brand)')+'<h1>Choose a new password</h1><p class="mut" style="max-width:300px">Pick one you have not used on Bullgates before. You will be signed in right after.</p></div>'+
 '<div class="fld"><label for="p4">New password</label><div class="pwrap"><input class="inp" id="p4" type="password" autocomplete="new-password" data-meter="1"><button type="button" data-act="showpw">Show</button></div><div class="meter" id="mt"><i></i><i></i><i></i><i></i></div></div>'+
 '<div class="fld"><label for="p4c">Confirm new password</label><div class="pwrap"><input class="inp" id="p4c" type="password" autocomplete="new-password"><button type="button" data-act="showpw">Show</button></div></div>'+
 '<ul id="rl" style="list-style:none;margin:0;padding:12px 14px;display:grid;gap:8px;border:1px solid rgb(var(--line));border-radius:8px;background:rgb(var(--wash))">'+RULES.map(r=>rule(r[0],r[1])).join('')+'</ul>'+
 '<div class="msg bad" id="rse" role="alert" hidden></div>'+
 '<button class="btn full" id="upd" disabled>Save new password</button>'+
 '<p class="foot"><button class="lnk" data-go="login">Back to log in</button></p>',true);
if(st.screen==='reset')setTimeout(()=>BG.render(),0);
function ruleState(){
 const a=($('#p4')||{}).value||'',b=($('#p4c')||{}).value||'';
 const ok={len:a.length>=10,mix:/[A-Za-z]/.test(a)&&/\d/.test(a),same:a.length>0&&a===b};
 document.querySelectorAll('#rl [data-rule]').forEach(li=>{const g=ok[li.dataset.rule];li.style.color=g?'var(--ok)':'rgb(var(--muted))';li.firstChild.textContent=g?'✓':'';li.firstChild.style.background=g?'color-mix(in srgb,var(--ok) 18%,transparent)':'transparent'});
 const u=$('#upd');if(u&&!u.getAttribute('aria-busy'))u.disabled=!(ok.len&&ok.mix&&ok.same);
 return ok.len&&ok.mix&&ok.same;
}
document.addEventListener('input',e=>{if(e.target.id==='p4'||e.target.id==='p4c')ruleState()});
new MutationObserver(()=>{if($('#rl')&&!$('#rl').dataset.init){$('#rl').dataset.init='1';ruleState()}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',async e=>{
 const t=e.target.closest('#upd');if(!t)return;stop(e);
 const err=m=>{const b=$('#rse');if(b){b.innerHTML=m;b.hidden=false}};
 if(!ruleState())return;
 $('#rse').hidden=true;
 await busy(t,'Saving…',async()=>{
  const {data}=await sb.auth.getSession();
  if(!data.session){err('This reset link has expired or was already used. <button class="lnk" data-go="forgot">Get a new link</button>');return}
  const r=await sb.auth.updateUser({password:$('#p4').value});
  if(r.error){const m=String(r.error.message||'');err(/different|same/i.test(m)?'Your new password must be different from the old one.':/weak|pwned|easy/i.test(m)?'That password is too easy to guess. Try a longer one.':'Could not save the password. Request a new link and try again.');return}
  const f=document.querySelector('.auth .form');
  if(f)f.innerHTML='<div style="display:grid;gap:12px;justify-items:center;padding:8px 0">'+badge(TICK,'var(--ok)')+'<h1>Password changed</h1><p class="mut" style="max-width:300px">You are signed in. Taking you to your account…</p></div><button class="btn full" data-go="home">Go to my account</button>';
  setTimeout(()=>{if(location.hash==='#reset')location.hash='home'},1800);
 });
},true);

/* remove the mock email preview screen; remember ?ref= for sign-up */
try{delete BG.V.email}catch(_){}
try{const rf=new URLSearchParams(location.search).get('ref');if(rf&&/^[A-Za-z0-9]{4,16}$/.test(rf))localStorage.setItem('bg_ref',rf.toUpperCase())}catch(_){}
const rcFill=new MutationObserver(()=>{const i=document.getElementById('rc');if(i&&!i.value){try{const r=localStorage.getItem('bg_ref');if(r)i.value=r}catch(_){}}});
rcFill.observe(document.body,{childList:true,subtree:true});

/* ---------- install prompt (PWA) ---------- */
let deferred=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e});
addEventListener('appinstalled',()=>{st.install=false});
if(matchMedia('(display-mode: standalone)').matches)st.install=false;
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
