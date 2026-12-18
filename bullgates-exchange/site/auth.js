/* Accounts and account data through Supabase. These two values are public (publishable). */
(function(){
'use strict';
const URL_='https://rhxfogdralaarvsxwuhy.supabase.co';
const KEY='sb_publishable_6MM_M391_LjUsTFWKvEgFw_JfqQ2Bh6';
const BG=window.BG,st=BG.st;
const PRIVATE=['home','swap','activity','help','profile','finish'];
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{const e=$('#toast');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>e.classList.remove('on'),4500)};
const here=()=>location.origin+location.pathname;
const sb=window.supabase?window.supabase.createClient(URL_,KEY,{auth:{flowType:'pkce'}}):null;
let user=null,profile={},ready=false;BG.sb=sb;BG.user=()=>user;BG.profile=()=>profile;BG.reload=()=>load();BG.ready=()=>ready;

/* never show the sample account */
BG.SWAPS.splice(0);BG.NOTES.splice(0);st.used=0;st.unread=false;

const when=d=>{const s=(Date.now()-new Date(d))/1000;return s<60?'Just now':s<3600?Math.floor(s/60)+' min ago':s<86400?Math.floor(s/3600)+' hr ago':new Date(d).toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'})};

async function load(){
 if(!user)return;
 const [p,tx,n,rr,al,rp,rf]=await Promise.all([
  sb.from('users').select('*').eq('id',user.id).maybeSingle(),
  sb.from('transactions').select('*').order('created_at',{ascending:false}).limit(100),
  sb.from('notifications').select('*').order('created_at',{ascending:false}).limit(20),
  sb.rpc('my_referral_stats'),
  sb.from('rate_alerts').select('*').eq('active',true).order('created_at'),
  sb.from('support_reports').select('*, report_messages(sender,body,created_at)').order('created_at',{ascending:false}).limit(30),
  Promise.resolve(0)]);
 if(p.error||tx.error||n.error){say('Could not load your account. Check your connection.');return}
 profile=p.data||{};st.userEmail=user.email;st.userName=profile.full_name||(user.user_metadata&&user.user_metadata.full_name)||user.email.split('@')[0];st.google=(user.app_metadata&&(user.app_metadata.providers||[]).includes('google'))||false;st.kyc=profile.kyc_status||'none';st.sus=!!profile.suspended_at;st.refCode=profile.referral_code||'';st.refJoined=(rr.data&&rr.data.joined)||0;st.refSwapped=(rr.data&&rr.data.swapped)||0;
 BG.SWAPS.splice(0,BG.SWAPS.length,...tx.data.map(r=>({id:r.id,t:r.token,fiat:Number(r.fiat_amount),got:String(Number(r.crypto_amount)),when:when(r.created_at),
  st:(r.status==='pending'&&Date.now()-new Date(r.created_at)>18e5)?'failed':(r.status==='pending'||r.status==='paid')?'processing':r.status,ref:esc(r.paystack_reference),addr:esc(r.wallet_address.slice(0,6)+'…'+r.wallet_address.slice(-4)),
  hash:r.blockchain_tx_hash?esc(r.blockchain_tx_hash.slice(0,10)+'…'):'',why:(r.status==='pending'&&Date.now()-new Date(r.created_at)>18e5)?'You did not finish paying, so no money was taken.':r.status==='failed'?'We could not complete this swap. If you were charged, report it and we will sort it out.':r.status==='refunded'?'Your ₦'+Number(r.fiat_amount).toLocaleString('en-NG')+' was returned to you.':'',rno:r.receipt_no||'',net:r.network})).filter(s=>BG.COINS[s.t]));
 st.wallets=[];const seen={};tx.data.forEach(r=>{if(!seen[r.wallet_address]){seen[r.wallet_address]=1;st.wallets.push({a:r.wallet_address.slice(0,8)+'…'+r.wallet_address.slice(-6),n:({ethereum:'Ethereum',tron:'Tron (TRC20)',bsc:'BNB Smart Chain'})[r.network]||r.network})}});
 st.alerts=(al.data||[]).map(x=>({id:x.id,tok:x.token,dir:x.direction,target:Number(x.target)}));
 const CAT={payment:'Something else',delivery:'Paid, nothing arrived',amount:'Amount looks wrong',failed:'Swap failed',account:'Something else',other:'Something else'};
 st.reports=(rp.data||[]).map(x=>({ref:x.reference,cat:CAT[x.category]||'Something else',when:when(x.created_at),msg:x.message,tx:'',status:x.status,replies:(x.report_messages||[]).filter(m=>m.sender==='admin').map(m=>({from:'admin',body:m.body,when:when(m.created_at)})),who:profile.full_name||''}));
 BG.NOTES.splice(0,BG.NOTES.length,...n.data.map(r=>({id:r.id,k:esc(r.title),b:esc(r.body),w:when(r.created_at),r:r.read_at?1:0})));
 st.unread=n.data.some(r=>!r.read_at);
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'});
 st.used=tx.data.filter(r=>['paid','processing','completed'].includes(r.status)&&new Date(r.created_at).toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'})===today).reduce((a,r)=>a+Number(r.fiat_amount),0);
 BG.render();
 if(BG.afterLoad)BG.afterLoad(profile);
}

/* swap the sample name and email for the signed-in person's */
function personalise(){
 if(!user)return;
 const name=profile.full_name||user.user_metadata.full_name||user.email.split('@')[0];
 const ini=name.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
 const w=document.createTreeWalker($('#root'),NodeFilter.SHOW_TEXT);let x;
 while((x=w.nextNode())){const v=x.nodeValue.replace(/Ada Obi/g,name).replace(/ada@(gmail|example)\.com/g,user.email);if(v!==x.nodeValue)x.nodeValue=v}
 document.querySelectorAll('.av').forEach(a=>{if(a.textContent==='AO')a.textContent=ini});
}
function guard(){if(ready&&!user&&PRIVATE.includes(st.screen))BG.go('login')}
new MutationObserver(()=>{personalise();guard()}).observe($('#root'),{childList:true});

const need=()=>{if(!sb||location.protocol==='file:'){say('Sign-in needs the site running online');return false}return true};
async function run(btn,fn){btn.disabled=true;try{await fn()}catch(e){say(e.message||'Something went wrong. Try again.')}finally{btn.disabled=false}}
const check=r=>{if(r.error)throw r.error;return r.data};

document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const s=st.screen,val=id=>(($('#'+id)||{}).value||'').trim();
 if(b.textContent.trim()==='Log out'){if(sb)sb.auth.signOut();return}
 let job=null;
 if(b.hasAttribute('data-google'))job=async()=>check(await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:here()}}));
 else if(s==='login'&&b.matches('.btn.full'))job=async()=>{if(!val('e')||!val('p'))return say('Enter your email and password');check(await sb.auth.signInWithPassword({email:val('e'),password:$('#p').value}));location.hash='home'};
 else if(s==='signup'&&b.matches('.btn.full'))job=async()=>{
  const pw=($('#p2')||{}).value||'';
  if(val('n').length<2||!val('e2')||pw.length<10)return say('Enter your name, email and a password of 10 or more characters');
  if([...document.querySelectorAll('#root input[type=checkbox]')].some(c=>!c.checked))return say('Please accept the terms first');
  const d=check(await sb.auth.signUp({email:val('e2'),password:pw,options:{emailRedirectTo:here(),data:{full_name:val('n')}}}));
  if(d.session)location.hash='home';else say('Check your email and tap the link to confirm your account')};
 else if(b.id==='sendreset')job=async()=>{if(!val('e3'))return say('Enter your email');const box=$('#sent');box.hidden=true;const em=val('e3').toLowerCase();const ex=await sb.rpc('email_exists',{p_email:em});if(ex.error)return say('Something went wrong. Try again.');if(ex.data!==true){box.className='msg bad';box.textContent='That email does not exist.';box.hidden=false;return}check(await sb.auth.resetPasswordForEmail(em,{redirectTo:here()}));box.className='msg ok';box.textContent=box.dataset.ok;box.hidden=false};
 else if(b.id==='upd')job=async()=>{const a=$('#p4').value;if(a.length<10||a!==$('#p4c').value)return say('Use 10 or more characters, typed the same twice');check(await sb.auth.updateUser({password:a}));say('Password updated');location.hash='home'};
 if(!job)return;
 e.preventDefault();e.stopPropagation();
 if(need())run(b,job);
},true);

if(!sb)return;
const q=new URLSearchParams(location.search);
if(q.get('error_description'))say(q.get('error_description'));
sb.auth.onAuthStateChange((ev,session)=>{setTimeout(async()=>{
 const before=user&&user.id;user=session?session.user:null;
 if(ev==='INITIAL_SESSION'){ready=true;if(q.has('code')){history.replaceState(null,'',location.pathname+location.hash);if(user&&st.screen!=='reset')location.hash='home';else if(!user)say('Sign-in did not finish. Try again.')}guard()}
 if(ev==='PASSWORD_RECOVERY')location.hash='reset';
 if(ev==='SIGNED_OUT'){profile={};st.userEmail='';st.userName='';st.google=false;BG.SWAPS.splice(0);BG.NOTES.splice(0);st.used=0;st.unread=false;guard()}
 if(user&&user.id!==before)await load();
},0)});
setInterval(()=>{if(!document.hidden&&['home','activity'].includes(st.screen)&&!st.open)load()},30000);
})();
