/* Staff pages. Real data only. Access = a staff email (table "admins") signed in with two-step login (Supabase MFA, TOTP).
   All reads go through database rules that allow staff only; all changes go through checked database functions. */
(function(){
'use strict';
const BG=window.BG,st=BG.st,sb=BG.sb,V=BG.V,shell=BG.shell,authShell=BG.authShell,pwf=BG.pwf,esc=BG.esc,ngn=BG.ngn;
if(!sb)return;
const API='https://rhxfogdralaarvsxwuhy.supabase.co/functions/v1/api';
const $=s=>document.querySelector(s);
const val=id=>(($('#'+id)||{}).value||'').trim();
const say=t=>{const e=$('#toast');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>e.classList.remove('on'),4500)};
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const when=d=>{const s=(Date.now()-new Date(d))/1000;return s<60?'Just now':s<3600?Math.floor(s/60)+' min ago':s<86400?Math.floor(s/3600)+' hr ago':new Date(d).toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'})};
const short=a=>a?a.slice(0,6)+'…'+a.slice(-4):'';
const num=n=>Number(n).toLocaleString('en-NG');
const person=u=>u?(u.full_name||u.email||'Unknown'):'Unknown';
const fail=e=>say(String((e&&e.message)||e||'Something went wrong').replace(/^.*?:\s(?=[A-Z])/,''));

const A={ok:false,checking:false,loaded:{},orders:[],jobs:{},stats:{},reports:[],leads:[],users:[],settings:{},nets:[],audit:[],wallet:null,walletErr:'',
 rep:null,rfl:'All',usr:null,ufl:'All',uq:'',lfl:'All',udata:{},rateMode:null,enroll:null};
const reset=()=>{A.ok=false;A.checking=false;A.loaded={};A.enroll=null;A.udata={}};
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')reset()});

async function api(path,body){
 const h={'content-type':'application/json'};
 const {data}=await sb.auth.getSession();if(data.session)h.authorization='Bearer '+data.session.access_token;
 const r=await fetch(API+path,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(j.error||'Something went wrong');
 return j;
}
const rpc=async(fn,args)=>{const r=await sb.rpc(fn,args);if(r.error)throw new Error(r.error.message);return r.data};
const q=async p=>{const r=await p;if(r.error)throw new Error(r.error.message);return r.data};

/* ---------- access gate ---------- */
async function gate(){
 const {data:{session}}=await sb.auth.getSession();if(!session)return false;
 if(!(await sb.rpc('is_admin_email')).data)return false;
 const lv=(await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data;
 if(!lv||lv.currentLevel!=='aal2')return false;
 return (await sb.rpc('is_admin')).data===true;
}
function check(){
 if(A.checking)return;A.checking=true;
 gate().then(ok=>{A.checking=false;A.ok=ok;if(ok)BG.render();else BG.go('alogin')}).catch(()=>{A.checking=false;BG.go('alogin')});
}
const waiting=(name,title)=>shell(name,'<p class="mut sm" style="padding:24px 0">Checking your access…</p>',title,true);
const loadingBody='<p class="mut sm" style="padding:24px 0">Loading…</p>';
function ensure(key,fn){
 if(A.loaded[key])return A.loaded[key]==='done';
 A.loaded[key]='loading';
 fn().then(()=>{A.loaded[key]='done';BG.render()}).catch(e=>{A.loaded[key]='done';fail(e);BG.render()});
 return false;
}
const refresh=(...keys)=>{keys.forEach(k=>delete A.loaded[k]);BG.render()};

/* ---------- sign in with two-step login ---------- */
V.alogin=()=>authShell('<div><h1>Staff sign in</h1><p class="mut" style="margin-top:4px">Staff only. You will need a code from your authenticator app.</p></div><div class="fld"><label for="ae">Email</label><input class="inp" id="ae" type="email" autocomplete="username"></div>'+pwf('ap','Password')+'<button class="btn full" data-adm="login">Continue</button><p class="foot"><button class="lnk" data-go="login">Back to customer log in</button></p>',true);
V.a2fa=()=>authShell('<div><h1>Enter your code</h1><p class="mut" style="margin-top:4px">Open your authenticator app and type the 6 digits it shows for Bullgates.</p></div><div class="fld"><label for="otp">6-digit code</label><input class="inp otp" id="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"><span class="hint" id="oh" role="alert"></span></div><button class="btn full" data-adm="verify">Verify and sign in</button><p class="foot"><button class="lnk" data-go="alogin">Back</button></p>',true);
V.a2setup=()=>{
 if(!A.enroll){beginEnroll();return authShell('<div><h1>Set up two-step login</h1><p class="mut" style="margin-top:4px">Preparing your code…</p></div>',true)}
 if(A.enroll.error)return authShell('<div><h1>Set up two-step login</h1><p class="mut" style="margin-top:4px">'+esc(A.enroll.error)+'</p></div><button class="btn full" data-go="alogin">Back</button>',true);
 const sec=(A.enroll.secret||'').replace(/(.{4})/g,'$1 ').trim();
 return authShell('<div><h1>Set up two-step login</h1><p class="mut" style="margin-top:4px">Staff accounts need this. It stops someone with your password from getting in.</p></div><div class="steps"><div><div class="numh"><i>1</i>Scan this code with an authenticator app</div><div class="qr"><img alt="Two-step login QR code" src="'+esc(A.enroll.qr)+'" style="width:100%;height:auto;display:block"></div><div class="secret">'+esc(sec)+'</div></div><div><div class="numh"><i>2</i>Type the 6 digits the app shows</div><div class="fld"><label for="otp">6-digit code</label><input class="inp otp" id="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"><span class="hint" id="oh" role="alert"></span></div></div></div><button class="btn full" data-adm="setup">Turn on</button><p class="xs mut">Lose your phone? A Supabase project owner can reset it in Authentication, Users.</p>',true);
};
async function beginEnroll(){
 try{
  const f=await sb.auth.mfa.listFactors();
  for(const x of (f.data&&f.data.all)||[])if(x.status==='unverified')await sb.auth.mfa.unenroll({factorId:x.id});
  const r=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Bullgates staff '+new Date().toISOString().slice(0,10)});
  if(r.error)throw r.error;
  A.enroll={id:r.data.id,qr:r.data.totp.qr_code,secret:r.data.totp.secret};
 }catch(e){A.enroll={error:e.message||'Could not start setup'}}
 BG.render();
}
async function login(btn){
 const email=val('ae'),pw=($('#ap')||{}).value||'';
 if(!email||!pw)return say('Enter your email and password');
 const r=await sb.auth.signInWithPassword({email,password:pw});
 if(r.error)return say('That email or password is not right');
 if(!(await sb.rpc('is_admin_email')).data){await sb.auth.signOut();return say('That account is not staff')}
 const lv=(await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data;
 if(lv&&lv.currentLevel==='aal2'){A.ok=true;return BG.go('admin')}
 const f=await sb.auth.mfa.listFactors();
 BG.go((f.data&&f.data.totp&&f.data.totp.length)?'a2fa':'a2setup');
}
async function verifyCode(setup){
 const code=val('otp'),h=$('#oh');
 if(!/^\d{6}$/.test(code)){if(h){h.textContent='Enter the 6 digits from your app.';h.style.color='var(--bad)'}return}
 let id=A.enroll&&A.enroll.id;
 if(!setup){const f=await sb.auth.mfa.listFactors();id=f.data&&f.data.totp&&f.data.totp[0]&&f.data.totp[0].id}
 if(!id)return say('No authenticator found. Sign in again.');
 const c=await sb.auth.mfa.challenge({factorId:id});if(c.error)return say(c.error.message);
 const v=await sb.auth.mfa.verify({factorId:id,challengeId:c.data.id,code});
 if(v.error){if(h){h.textContent='That code did not work. Check the time on your phone and try again.';h.style.color='var(--bad)'}return}
 A.enroll=null;A.ok=false;A.checking=false;BG.go('admin');
}

/* ---------- overview ---------- */
const SL={pending:'Pending',paid:'Paid',processing:'Processing',completed:'Completed',failed:'Failed',refunded:'Refunded'};
const pill=s=>'<span class="pill '+(s==='paid'?'processing':s)+'">'+(SL[s]||s)+'</span>';
async function loadOverview(){
 const [tx,jobs,rep,leads,set,audit]=await Promise.all([
  q(sb.from('transactions').select('*, users(full_name,email)').order('created_at',{ascending:false}).limit(60)),
  q(sb.from('payout_jobs').select('transaction_id,status,last_error,attempts')),
  sb.from('support_reports').select('id',{count:'exact',head:true}).eq('status','open'),
  sb.from('leads').select('id',{count:'exact',head:true}).eq('status','new'),
  q(sb.from('settings').select('key,value')),
  q(sb.from('audit_logs').select('*').order('created_at',{ascending:false}).limit(8))]);
 A.orders=tx;A.jobs=Object.fromEntries(jobs.map(j=>[j.transaction_id,j]));A.audit=audit;
 A.settings=Object.fromEntries(set.map(s=>[s.key,s.value]));
 A.stats={reports:rep.count||0,leads:leads.count||0};
 api('/admin/wallet').then(w=>{A.wallet=w;A.walletErr='';BG.render()}).catch(e=>{A.walletErr=e.message;BG.render()});
}
function rateCard(){
 const R=A.settings.rate||{mode:'auto',manual:1600},mode=A.rateMode||R.mode,man=mode==='manual';
 return '<div class="sect"><h2>Naira rate</h2><div class="box pad" style="display:grid;gap:14px"><div class="row"><div class="tabs" role="tablist" aria-label="Rate mode"><button role="tab" data-adm="ratemode" data-v="auto" aria-selected="'+!man+'">Auto</button><button role="tab" data-adm="ratemode" data-v="manual" aria-selected="'+man+'">Manual</button></div><span class="pill '+(man?'pending':'completed')+'">'+(man?'Pinned by you':'Live from CoinGecko')+'</span></div>'+
 '<div class="row"><span class="mut sm">1 US dollar (USDT, with margin)</span><b class="num slab" style="font-size:24px">'+ngn(BG.COINS.USDT.r)+'</b></div>'+
 (man?'<div class="fld"><label for="rman">Your rate (₦ per $1)</label><input class="inp" id="rman" inputmode="decimal" value="'+esc(R.manual)+'"><span class="hint">Auto updates are paused while this is on. Update it when the market moves.</span></div><button class="btn sm" data-adm="ratesave" style="justify-self:start">Save rate</button>'
  :'<button class="btn sm" data-adm="'+(R.mode==='auto'?'ratenow':'ratesave')+'" style="justify-self:start">'+(R.mode==='auto'?'Refresh now':'Turn auto back on')+'</button>')+
 '</div></div>';
}
V.admin=()=>{
 if(!A.ok){check();return waiting('admin','Admin overview')}
 if(!ensure('overview',loadOverview))return shell('admin',loadingBody,'Admin overview',true);
 const S=A.settings,mk=Number(S.markup_percent??2.5),gas=Number(S.gas_fee_percent??1.5),now=Date.now(),d=864e5;
 const day=A.orders.filter(o=>now-new Date(o.created_at)<d),paid=day.filter(o=>['paid','processing','completed'].includes(o.status));
 const vol=day.filter(o=>o.status==='completed').reduce((a,o)=>a+Number(o.fiat_amount),0),wait=A.orders.filter(o=>['paid','processing'].includes(o.status)).length;
 const stuck=A.orders.filter(o=>o.status==='failed'&&A.jobs[o.id]).length;
 const tile=(l,v)=>'<div><span class="mut">'+l+'</span><b class="num" style="font-size:22px">'+v+'</b></div>';
 const W=A.wallet,wal=W?'<div style="display:grid;gap:10px"><div class="row sm"><span class="mut">Wallet</span><span class="num" style="font-family:ui-monospace,Menlo,monospace;font-size:12px">'+esc(short(W.address))+' · chain '+esc(W.chain)+'</span></div>'+[['ETH',W.eth],['USDT',W.USDT],['USDC',W.USDC]].map(x=>'<div class="row sm"><span>'+x[0]+'</span><b class="num">'+(x[1]==null?'<span class="mut">'+esc(W[x[0]+'_note']||'n/a')+'</span>':Number(x[1]).toLocaleString('en-US',{maximumFractionDigits:6}))+'</b></div>').join('')+'</div>'
  :A.walletErr?'<p class="sm" style="color:var(--bad)">'+esc(A.walletErr)+'</p>':'<p class="sm mut">Loading balances…</p>';
 const rows=A.orders.slice(0,25).map(o=>{const j=A.jobs[o.id],can=j&&['failed','paid','processing'].includes(o.status)&&(o.status==='failed'||j.status==='dead'||j.status==='queued'),ref=j&&(o.status==='failed'||j.status==='dead')&&!o.blockchain_tx_hash;
  return '<tr><td class="mut">'+when(o.created_at)+'</td><td>'+esc(person(o.users))+'</td><td class="num">'+ngn(o.fiat_amount)+' → '+esc(String(Number(o.crypto_amount)))+' '+o.token+'</td><td>'+pill(o.status)+(j&&j.last_error&&o.status!=='completed'?'<div class="xs mut" style="max-width:240px">'+esc(j.last_error)+'</div>':'')+'</td><td><span style="display:flex;gap:6px;flex-wrap:wrap">'+(can&&o.status!=='refunded'?'<button class="btn sec sm" data-adm="retry" data-v="'+o.id+'">Retry payout</button>':'')+(ref?'<button class="btn sec sm" data-adm="refund" data-v="'+o.id+'">Refund</button>':'')+'</span></td></tr>'}).join('');
 return shell('admin',
 '<div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:16px">'+tile('Orders, last 24h',day.length)+tile('Paid, last 24h',paid.length)+tile('Completed volume, 24h',ngn(vol))+tile('Waiting to send',wait)+tile('Failed, needs a look',stuck)+tile('Open reports',A.stats.reports)+tile('New leads',A.stats.leads)+'</div>'+
 rateCard()+
 '<div class="split" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><div class="sect"><h2>Profit margin</h2><div class="row"><span class="mut sm">Added on top of the market price</span><b class="num slab" style="font-size:22px" id="amv">'+mk.toFixed(1)+'%</b></div><input type="range" id="amr" min="0" max="10" step="0.1" value="'+mk+'" aria-label="Margin"><button class="btn sm" data-adm="margin" style="justify-self:start">Save margin</button><h2 style="margin-top:14px">Gas fee</h2><div class="row"><span class="mut sm">Added to what the customer pays</span><b class="num slab" style="font-size:22px" id="agv">'+gas.toFixed(1)+'%</b></div><input type="range" id="agr" min="0" max="10" step="0.1" value="'+gas+'" aria-label="Gas fee percent"><button class="btn sm" data-adm="gas" style="justify-self:start">Save gas fee</button></div>'+
 '<div class="sect"><div class="row"><h2>Crypto ready to send</h2></div>'+wal+'</div></div>'+
 '<div class="sect"><div class="row"><h2>Recent orders</h2><span style="display:flex;gap:8px"><button class="btn sec sm" data-adm="reload">Refresh</button><button class="btn sec sm" data-adm="csv">Export CSV</button></span></div>'+(rows?'<div class="scroll"><table><thead><tr><th>Time</th><th>Customer</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p class="mut sm">No orders yet. Real swaps show up here.</p>')+'</div>'+
 '<div class="sect"><h2>What changed in this account</h2>'+(A.audit.length?'<div class="list">'+A.audit.map(x=>'<div class="row sm" style="padding:8px 0"><span>'+esc(x.category+' · '+x.action.replace(/_/g,' '))+'</span><span class="mut xs">'+when(x.created_at)+'</span></div>').join('')+'</div>':'<p class="mut sm">Nothing yet.</p>')+'</div>',
 'Admin overview',true);
};

/* ---------- reports ---------- */
const CATL={payment:'Payment',delivery:'Paid, nothing arrived',amount:'Amount looks wrong',failed:'Swap failed',account:'Account',other:'Something else'};
const RS={open:'Open',in_progress:'In progress',resolved:'Resolved'};
async function loadReports(){A.reports=await q(sb.from('support_reports').select('*, users(full_name,email), transactions(paystack_reference), report_messages(sender,body,created_at)').order('created_at',{ascending:false}).limit(150))}
V.reports=()=>{
 if(!A.ok){check();return waiting('reports','Reports')}
 if(!ensure('reports',loadReports))return shell('reports',loadingBody,'Reports',true);
 const L=A.reports.filter(r=>A.rfl==='All'||RS[r.status]===A.rfl),cur=A.reports.find(r=>r.id===A.rep);
 const list='<div class="sect ilist"><div class="tabs" role="tablist" aria-label="Filter" style="justify-self:start">'+['All','Open','In progress','Resolved'].map(x=>'<button role="tab" data-adm="rfl" data-v="'+x+'" aria-selected="'+(A.rfl===x)+'">'+x+'</button>').join('')+'</div><div class="box">'+(L.length?L.map(r=>'<button class="irow" data-adm="rsel" data-v="'+r.id+'" aria-current="'+(A.rep===r.id)+'"><span class="t">'+esc(person(r.users))+' · '+esc(CATL[r.category]||r.category)+'</span><span class="pill '+r.status+'">'+RS[r.status]+'</span><span class="xs mut num">'+esc(r.reference)+'</span><span class="xs mut">'+when(r.created_at)+'</span></button>').join(''):'<p class="mut sm" style="padding:16px">Nothing here. New reports show up in this list.</p>')+'</div></div>';
 let th;
 if(!cur)th='<div class="ithread box pad mut sm">Pick a report to read it and reply.</div>';
 else{const msgs=(cur.report_messages||[]).slice().sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
  th='<div class="ithread sect"><button class="lnk sm back-m" data-adm="rback">Back to reports</button><div class="box pad" style="display:grid;gap:14px"><div class="row"><div><h2 class="num">'+esc(cur.reference)+'</h2><span class="xs mut">'+esc(person(cur.users))+(cur.users&&cur.users.email?' · '+esc(cur.users.email):'')+' · '+when(cur.created_at)+'</span></div><span class="pill '+cur.status+'">'+RS[cur.status]+'</span></div><div class="ledger"><div><span>Category</span><span>'+esc(CATL[cur.category]||cur.category)+'</span></div><div><span>Swap</span><span class="num">'+esc((cur.transactions&&cur.transactions.paystack_reference)||'Not about a swap')+'</span></div></div><div class="thread"><div class="bub"><small>'+esc(person(cur.users))+'</small>'+esc(cur.message)+'</div>'+msgs.map(m=>'<div class="bub'+(m.sender==='admin'?' me':'')+'"><small>'+(m.sender==='admin'?'Bullgates support':esc(person(cur.users)))+' · '+when(m.created_at)+'</small>'+esc(m.body)+'</div>').join('')+'</div>'+
  (cur.status==='resolved'?'<div class="chrow"><button class="btn sec sm" data-adm="rstat" data-v="open">Reopen</button></div>':'<div class="fld"><label for="rr">Your reply</label><textarea class="inp" id="rr" rows="3" maxlength="2000"></textarea></div><div class="chrow"><button class="btn sm" data-adm="rsend">Send reply</button>'+(cur.status==='open'?'<button class="btn sec sm" data-adm="rstat" data-v="in_progress">Mark in progress</button>':'')+'<button class="btn sec sm" data-adm="rstat" data-v="resolved">Resolve</button></div><p class="xs mut">The customer sees your reply in the app.</p>')+'</div></div>'}
 return shell('reports','<div class="inbox'+(cur?' has':'')+'">'+list+th+'</div>','Reports',true);
};

/* ---------- customers ---------- */
async function loadUsers(){A.users=await q(sb.from('users').select('*').order('created_at',{ascending:false}).limit(300))}
async function loadUser(id){
 const [tx,notes]=await Promise.all([q(sb.from('transactions').select('fiat_amount,crypto_amount,token,status,created_at').eq('user_id',id).order('created_at',{ascending:false}).limit(200)),
  q(sb.from('admin_notes').select('note,created_at').eq('user_id',id).order('created_at',{ascending:false}).limit(20))]);
 A.udata[id]={tx,notes};BG.render();
}
const kycPill=u=>u.suspended_at?'<span class="pill hold">On hold</span>':'<span class="pill '+u.kyc_status+'">'+({none:'Not verified',pending:'In review',verified:'Verified',rejected:'Needs attention'})[u.kyc_status]+'</span>';
V.users=()=>{
 if(!A.ok){check();return waiting('users','Customers')}
 if(!ensure('users',loadUsers))return shell('users',loadingBody,'Customers',true);
 const qq=A.uq.toLowerCase(),L=A.users.filter(u=>(A.ufl==='All'||(A.ufl==='Needs review'&&u.kyc_status==='pending')||(A.ufl==='On hold'&&u.suspended_at))&&(!qq||(person(u)+' '+u.email).toLowerCase().includes(qq)));
 const rows=L.length?L.map(u=>'<button class="irow" data-adm="usel" data-v="'+u.id+'" aria-current="'+(A.usr===u.id)+'"><span class="t">'+esc(person(u))+'</span>'+kycPill(u)+'<span class="xs mut" style="grid-column:1/-1;overflow:hidden;text-overflow:ellipsis">'+esc(u.email)+'</span></button>').join(''):'<p class="mut sm" style="padding:16px">No customers match.</p>';
 const list='<div class="sect ilist"><div class="hsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input class="inp" id="auq" type="search" placeholder="Search name or email" aria-label="Search customers" autocomplete="off" value="'+esc(A.uq)+'"></div><div class="tabs" role="tablist" aria-label="Filter" style="justify-self:start">'+['All','Needs review','On hold'].map(x=>'<button role="tab" data-adm="ufl" data-v="'+x+'" aria-selected="'+(A.ufl===x)+'">'+x+'</button>').join('')+'</div><div class="box" id="aul">'+rows+'</div></div>';
 const u=A.users.find(x=>x.id===A.usr);let th;
 if(!u)th='<div class="ithread box pad mut sm">Pick a customer to see their details.</div>';
 else{
  if(!A.udata[u.id]){A.udata[u.id]={loading:true};loadUser(u.id).catch(fail)}
  const D=A.udata[u.id],ready=D&&D.tx;
  const paid=ready?D.tx.filter(t=>['paid','processing','completed'].includes(t.status)):[];
  const sw=ready?(D.tx.length?'<div class="list">'+D.tx.slice(0,5).map(s=>'<div class="row sm" style="padding:8px 0"><span>'+esc(String(Number(s.crypto_amount)))+' '+s.token+' <span class="mut xs">'+ngn(s.fiat_amount)+'</span></span>'+pill(s.status)+'</div>').join('')+'</div>':'<p class="sm mut">No swaps yet.</p>'):'<p class="sm mut">Loading…</p>';
  const notes=ready?(D.notes.length?'<div class="list">'+D.notes.map(n=>'<div class="sm" style="padding:8px 0">'+esc(n.note)+'<div class="xs mut">Admin · '+when(n.created_at)+'</div></div>').join('')+'</div>':'<p class="xs mut">No notes yet.</p>'):'';
  const k=u.kyc_status;
  th='<div class="ithread sect"><button class="lnk sm back-m" data-adm="uback">Back to customers</button><div class="box pad" style="display:grid;gap:16px"><div class="row"><div class="ph"><span class="av">'+esc(person(u).split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase())+'</span><div><h2>'+esc(person(u))+'</h2><span class="xs mut">'+esc(u.email)+'</span></div></div>'+kycPill(u)+'</div>'+
  '<div class="ledger"><div><span>Phone</span><span class="num">'+esc(u.phone||'Not given')+'</span></div><div><span>State</span><span>'+esc(u.state||'Not given')+'</span></div><div><span>Date of birth</span><span>'+esc(u.date_of_birth||'Not given')+'</span></div><div><span>Joined</span><span>'+when(u.created_at)+'</span></div><div><span>Profile</span><span>'+(u.profile_completed_at?'Complete':'Not finished')+'</span></div>'+(ready?'<div><span>Paid swaps</span><span class="num">'+paid.length+' · '+ngn(paid.reduce((a,t)=>a+Number(t.fiat_amount),0))+'</span></div>':'')+'</div>'+
  '<div class="chrow">'+(k!=='verified'?'<button class="btn sm" data-adm="kyc" data-v="'+u.id+'|verified">Approve identity</button>':'<button class="btn sec sm" data-adm="kyc" data-v="'+u.id+'|none">Remove verification</button>')+(k!=='rejected'?'<button class="btn sec sm" data-adm="kyc" data-v="'+u.id+'|rejected">Reject</button>':'')+(u.suspended_at?'<button class="btn sec sm" data-adm="unsus" data-v="'+u.id+'">Restore account</button>':'<button class="btn sec sm" data-adm="sus" data-v="'+u.id+'">Put on hold</button>')+'</div>'+
  '<div class="sect"><h2 style="font-size:14px">Recent swaps</h2>'+sw+'</div><div class="sect"><h2 style="font-size:14px">Private notes</h2>'+notes+'<div class="fld"><label for="ant">Add a note</label><textarea class="inp" id="ant" rows="2" maxlength="1000"></textarea></div><button class="btn sec sm" data-adm="note" data-v="'+u.id+'" style="justify-self:start">Save note</button><p class="xs mut">Customers never see notes.</p></div></div></div>';
 }
 return shell('users','<div class="inbox'+(u?' has':'')+'">'+list+th+'</div>','Customers',true);
};

/* ---------- leads ---------- */
async function loadLeads(){A.leads=await q(sb.from('leads').select('*').order('created_at',{ascending:false}).limit(200))}
const LST={new:'New',contacted:'Contacted',closed:'Closed'},LK={classes:'Classes',logistics:'Logistics'};
V.leads=()=>{
 if(!A.ok){check();return waiting('leads','Leads')}
 if(!ensure('leads',loadLeads))return shell('leads',loadingBody,'Leads',true);
 const L=A.leads.filter(l=>A.lfl==='All'||LST[l.status]===A.lfl);
 const row=l=>{const nx={new:['contacted','Mark contacted'],contacted:['closed','Close'],closed:['new','Reopen']}[l.status],wa=String(l.phone).replace(/\D/g,''),d=l.details||{};
  const detail=l.kind==='classes'?(({forex:'Forex',crypto:'Crypto',both:'Forex and crypto'})[d.course]||d.course||'')+(d.format?' · '+d.format:''):[d.from,d.to].filter(Boolean).join(' to ');
  return '<div class="lrow"><div class="row"><span><b>'+esc(l.name)+'</b> <span class="xs mut">· '+LK[l.kind]+' · '+when(l.created_at)+'</span></span><span class="pill '+(l.status==='new'?'pending':l.status==='contacted'?'processing':'completed')+'">'+LST[l.status]+'</span></div><div class="sm">'+esc(detail)+(l.message?' <span class="mut">· '+esc(l.message)+'</span>':'')+'</div><div class="chrow"><a class="btn sec sm" href="tel:+'+wa+'">Call '+esc(l.phone)+'</a><a class="btn sec sm" href="https://wa.me/'+wa+'" target="_blank" rel="noopener noreferrer">WhatsApp</a><button class="btn sm" data-adm="lstat" data-v="'+l.id+'|'+nx[0]+'">'+nx[1]+'</button></div></div>'};
 return shell('leads','<div class="fl"><div class="tabs" role="tablist" aria-label="Filter">'+['All','New','Contacted','Closed'].map(x=>'<button role="tab" data-adm="lfl" data-v="'+x+'" aria-selected="'+(A.lfl===x)+'">'+x+'</button>').join('')+'</div></div><div class="box list" style="max-width:720px">'+(L.length?L.map(row).join(''):'<p class="mut sm" style="padding:16px">No requests here. New ones from the landing page show up in this list.</p>')+'</div>','Leads',true);
};

/* ---------- settings ---------- */
async function loadSettings(){
 const [s,n]=await Promise.all([q(sb.from('settings').select('key,value')),q(sb.from('networks').select('*').order('sort'))]);
 A.settings=Object.fromEntries(s.map(r=>[r.key,r.value]));A.nets=n;
}
const tog=(act,v,on,label,dis)=>'<button class="tgl" role="switch" aria-checked="'+on+'" aria-label="'+esc(label)+'" data-adm="'+act+'" data-v="'+v+'"'+(dis?' disabled':'')+'><i></i></button>';
V.asettings=()=>{
 if(!A.ok){check();return waiting('asettings','Settings')}
 if(!ensure('settings',loadSettings))return shell('asettings',loadingBody,'Settings',true);
 const S=A.settings,svc=S.service||{},L=S.limits||{},em=(window.BG.profile()||{}).email||'';
 const svcSec='<section class="sect"><h2>Service status</h2><div class="box list"><div class="prow2"><span><b>Pause new swaps</b><span class="xs mut" style="display:block">Customers see a notice and cannot lock rates.</span></span>'+tog('svc','quotes_paused',!!svc.quotes_paused,'Pause new swaps')+'</div><div class="prow2"><span><b>Maintenance mode</b><span class="xs mut" style="display:block">Use this while you update the site.</span></span>'+tog('svc','maintenance',!!svc.maintenance,'Maintenance mode')+'</div><div class="prow2" style="display:grid"><div class="fld"><label for="amsg">Message for customers</label><input class="inp" id="amsg" maxlength="140" placeholder="We are doing maintenance. Back shortly." value="'+esc(svc.message||'')+'"></div><button class="btn sm" data-adm="svcmsg" style="justify-self:start">Save message</button></div></div></section>';
 const lim=k=>L[k]||{per_swap:0,daily:0};
 const limSec='<section class="sect"><h2>Swap limits</h2><div class="box pad" style="display:grid;gap:12px"><div class="lims"><span class="h"></span><span class="h">Per swap (₦)</span><span class="h">Per day (₦)</span>'+[['Not verified','none'],['In review','pending'],['Verified','verified']].map(x=>'<b>'+x[0]+'</b><input class="inp" id="al_'+x[1]+'_0" inputmode="numeric" value="'+num(lim(x[1]).per_swap)+'" aria-label="'+x[0]+' per swap"><input class="inp" id="al_'+x[1]+'_1" inputmode="numeric" value="'+num(lim(x[1]).daily)+'" aria-label="'+x[0]+' per day">').join('')+'</div><div class="fld"><label for="al_min">Smallest swap (₦)</label><input class="inp" id="al_min" inputmode="numeric" value="'+num(S.min_swap_ngn||0)+'"></div><div class="fld"><label for="al_ttl">Rate held for (seconds)</label><input class="inp" id="al_ttl" inputmode="numeric" value="'+num(S.quote_ttl_seconds||120)+'"></div><span class="hint xs mut">The daily limit counts paid swaps from midnight to midnight, Lagos time.</span><button class="btn sm" data-adm="limits" style="justify-self:start">Save limits</button></div></section>';
 const netSec='<section class="sect"><h2>Networks</h2><div class="box list">'+A.nets.map(n=>'<div class="prow2"><span><b>'+esc(n.label)+'</b><span class="xs mut" style="display:block">'+esc((n.tokens||[]).join(', '))+(n.key!=='ethereum'?' · payouts not built yet':'')+'</span></span>'+tog('net',n.key,n.enabled,n.label,n.key!=='ethereum'&&!n.enabled)+'</div>').join('')+'</div><p class="xs mut">Only Ethereum can pay out right now. Tron and BNB stay off until their payout code exists.</p></section>';
 const refSet='<section class="sect"><h2>Referral reward</h2><div class="box pad" style="display:grid;gap:10px"><div class="fld"><label for="arw">Reward per friend (₦)</label><input class="inp" id="arw" inputmode="numeric" value="'+num(S.referral_reward_ngn||0)+'"><span class="hint">Recorded for the person who invited them after the friend completes a first swap. Use 0 to turn referrals off.</span></div><button class="btn sm" data-adm="reward" style="justify-self:start">Save reward</button></div></section>';
 const secSec='<section class="sect"><h2>Your sign-in</h2><div class="box pad" style="display:grid;gap:12px"><p class="sm">Signed in as <b>'+esc(em)+'</b> with two-step login.</p><div class="grid2"><div class="fld"><label for="anp">New password</label><input class="inp" id="anp" type="password" autocomplete="new-password"></div><div class="fld"><label for="anp2">Type it again</label><input class="inp" id="anp2" type="password" autocomplete="new-password"></div></div><span class="hint xs mut">Use 10 or more characters.</span><button class="btn sm" data-adm="pw" style="justify-self:start">Change password</button><button class="btn sec sm" data-adm="signall" style="justify-self:start">Sign out of all devices</button></div></section>';
 return shell('asettings','<div style="display:grid;gap:28px;max-width:600px">'+svcSec+limSec+netSec+refSet+secSec+'</div>','Settings',true);
};

/* ---------- actions ---------- */
async function busy(btn,label,fn){
 if(!btn)return fn();
 const html=btn.innerHTML;btn.disabled=true;btn.textContent=label;
 try{await fn()}catch(e){fail(e)}finally{if(document.contains(btn)){btn.disabled=false;btn.innerHTML=html}}
}
const save=async(obj,ok)=>{await rpc('admin_save_settings',{p:obj});say(ok||'Saved');delete A.loaded.overview;delete A.loaded.settings;BG.render();if(obj.rate||obj.markup_percent||obj.gas_fee_percent)api('/rates').catch(()=>{})};
const n=id=>Number(String(($('#'+id)||{}).value).replace(/,/g,''));
function modalFor(title,sub,field,act,v,label){
 BG.modal('<header><div><h2 id="rt">'+title+'</h2><p class="sm mut">'+sub+'</p></div><button class="x" data-act="x" aria-label="Close">'+X+'</button></header><div class="fld"><label for="amr">Reason</label><textarea class="inp" id="amr" rows="3" maxlength="300"></textarea></div><div class="acts"><button class="btn sec" data-act="x">Cancel</button><button class="btn" data-adm="'+act+'" data-v="'+v+'">'+label+'</button></div>');
}
const csv=(name,rows)=>{const t=rows.map(r=>r.map(c=>{c=String(c==null?'':c);if(/^[=+\-@]/.test(c))c="'"+c;return '"'+c.replace(/"/g,'""')+'"'}).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download=name;a.click();URL.revokeObjectURL(a.href)};

document.addEventListener('click',e=>{
 const t=e.target.closest('[data-adm]');if(!t)return;
 const a=t.dataset.adm,v=t.dataset.v;e.preventDefault();
 const job=(label,fn)=>busy(t,label,fn);
 switch(a){
  case 'login':job('Signing in…',()=>login(t));break;
  case 'verify':job('Checking…',()=>verifyCode(false));break;
  case 'setup':job('Checking…',()=>verifyCode(true));break;
  case 'reload':refresh('overview');break;
  case 'ratemode':A.rateMode=v;if(v==='auto'&&(A.settings.rate||{}).mode!=='auto'){job('Saving…',()=>save({rate:{mode:'auto'}},'Auto rate is on'))}else BG.render();break;
  case 'ratesave':{const mode=A.rateMode||(A.settings.rate||{}).mode||'auto';job('Saving…',()=>save({rate:{mode,manual:mode==='manual'?n('rman'):((A.settings.rate||{}).manual||1600)}},'Rate saved').then(()=>{A.rateMode=null}));break}
  case 'ratenow':job('Fetching…',async()=>{await api('/rates');say('Rate refreshed')});break;
  case 'margin':job('Saving…',()=>save({markup_percent:n('amr')},'Margin saved'));break;
  case 'gas':job('Saving…',()=>save({gas_fee_percent:n('agr')},'Gas fee saved'));break;
  case 'csv':csv('bullgates-orders.csv',[['Time','Customer','Email','Naira','Crypto','Token','Status','Reference']].concat(A.orders.map(o=>[o.created_at,person(o.users),(o.users||{}).email,o.fiat_amount,o.crypto_amount,o.token,o.status,o.paystack_reference])));break;
  case 'retry':job('Queuing…',async()=>{await rpc('admin_retry_payout',{p_tx:v});fetch(API+'/jobs/run').catch(()=>{});say('Payout queued. It sends within a minute.');refresh('overview')});break;
  case 'refund':{const o=A.orders.find(x=>x.id===v);BG.modal('<header><div><h2 id="rt">Refund '+ngn(o.fiat_amount)+'?</h2><p class="sm mut">Paystack returns the money to '+esc(person(o.users))+'. This cannot be undone.</p></div><button class="x" data-act="x" aria-label="Close">'+X+'</button></header><div class="fld"><label for="amr">Reason</label><textarea class="inp" id="amr" rows="3" maxlength="300"></textarea></div><div class="acts"><button class="btn sec" data-act="x">Cancel</button><button class="btn" data-adm="refgo" data-v="'+v+'">Refund '+ngn(o.fiat_amount)+'</button></div>');break}
  case 'refgo':{const why=val('amr');if(why.length<3)return say('Give a reason');job('Refunding…',async()=>{await api('/admin/refund',{txId:v,reason:why});BG.closeModal();say('Refund sent');refresh('overview')});break}
  /* reports */
  case 'rfl':A.rfl=v;BG.render();break;
  case 'rsel':A.rep=v;BG.render();window.scrollTo(0,0);break;
  case 'rback':A.rep=null;BG.render();break;
  case 'rstat':job('Saving…',async()=>{await rpc('admin_set_report_status',{p_report:A.rep,p_status:v});say('Report updated');refresh('reports')});break;
  case 'rsend':{const b=val('rr');if(b.length<2)return say('Write a reply first');job('Sending…',async()=>{await rpc('admin_reply_report',{p_report:A.rep,p_body:b});say('Reply sent');refresh('reports')});break}
  /* customers */
  case 'ufl':A.ufl=v;BG.render();break;
  case 'usel':A.usr=v;BG.render();window.scrollTo(0,0);break;
  case 'uback':A.usr=null;BG.render();break;
  case 'kyc':{const p=v.split('|');job('Saving…',async()=>{await rpc('admin_set_kyc',{p_user:p[0],p_status:p[1]});say('Saved');refresh('users')});break}
  case 'sus':{const u=A.users.find(x=>x.id===v);modalFor('Put '+esc(person(u))+' on hold?','They cannot lock rates or pay until you restore the account.',0,'susgo',v,'Put on hold');break}
  case 'susgo':{const why=val('amr');if(why.length<3)return say('Give a reason');job('Saving…',async()=>{await rpc('admin_set_suspended',{p_user:v,p_on:true,p_reason:why});BG.closeModal();delete A.udata[v];say('Account on hold');refresh('users')});break}
  case 'unsus':job('Saving…',async()=>{await rpc('admin_set_suspended',{p_user:v,p_on:false,p_reason:''});delete A.udata[v];say('Account restored');refresh('users')});break;
  case 'note':{const b=val('ant');if(!b)return say('Write a note first');job('Saving…',async()=>{await rpc('admin_add_note',{p_user:v,p_note:b});delete A.udata[v];say('Note saved');BG.render()});break}
  /* leads */
  case 'lfl':A.lfl=v;BG.render();break;
  case 'lstat':{const p=v.split('|');job('Saving…',async()=>{await rpc('admin_set_lead_status',{p_lead:p[0],p_status:p[1]});say('Request updated');refresh('leads')});break}
  /* settings */
  case 'svc':{const s=Object.assign({maintenance:false,quotes_paused:false,message:''},A.settings.service||{});s[v]=!s[v];job('Saving…',()=>save({service:s},v==='maintenance'?(s[v]?'Maintenance mode on':'Maintenance mode off'):(s[v]?'New swaps paused':'New swaps resumed')));break}
  case 'svcmsg':{const s=Object.assign({maintenance:false,quotes_paused:false},A.settings.service||{},{message:val('amsg')});job('Saving…',()=>save({service:s},'Message saved'));break}
  case 'limits':{const o={};['none','pending','verified'].forEach(k=>{o[k]={per_swap:n('al_'+k+'_0'),daily:n('al_'+k+'_1')}});job('Saving…',()=>save({limits:o,min_swap_ngn:n('al_min'),quote_ttl_seconds:n('al_ttl')},'Limits saved'));break}
  case 'net':{const on=!(A.nets.find(x=>x.key===v)||{}).enabled;job('Saving…',async()=>{await rpc('admin_set_network',{p_key:v,p_enabled:on});say('Saved');refresh('settings')});break}
  case 'reward':job('Saving…',()=>save({referral_reward_ngn:n('arw')},'Reward saved'));break;
  case 'pw':{const a1=($('#anp')||{}).value||'',a2=($('#anp2')||{}).value||'';if(a1.length<10||a1!==a2)return say('Use 10 or more characters, typed the same twice');job('Saving…',async()=>{const r=await sb.auth.updateUser({password:a1});if(r.error)throw r.error;$('#anp').value=$('#anp2').value='';say('Password changed')});break}
  case 'signall':job('Signing out…',async()=>{await sb.auth.signOut({scope:'global'})});break;
 }
},false);
document.addEventListener('input',e=>{
 const i=e.target;
 if(i.id==='amr'&&!i.closest('.dlg')){const o=$('#amv');if(o)o.textContent=Number(i.value).toFixed(1)+'%'}
 else if(i.id==='agr'){const o=$('#agv');if(o)o.textContent=Number(i.value).toFixed(1)+'%'}
 else if(i.id==='auq'){A.uq=i.value;const l=$('#aul');if(l){const qq=A.uq.toLowerCase(),L=A.users.filter(u=>(A.ufl==='All'||(A.ufl==='Needs review'&&u.kyc_status==='pending')||(A.ufl==='On hold'&&u.suspended_at))&&(!qq||(person(u)+' '+u.email).toLowerCase().includes(qq)));l.innerHTML=L.length?L.map(u=>'<button class="irow" data-adm="usel" data-v="'+u.id+'" aria-current="'+(A.usr===u.id)+'"><span class="t">'+esc(person(u))+'</span>'+kycPill(u)+'<span class="xs mut" style="grid-column:1/-1;overflow:hidden;text-overflow:ellipsis">'+esc(u.email)+'</span></button>').join(''):'<p class="mut sm" style="padding:16px">No customers match.</p>'}}
});
})();
