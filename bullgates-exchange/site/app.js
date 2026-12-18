
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ngn=n=>'₦'+Number(n).toLocaleString('en-NG',{maximumFractionDigits:2});
const G='<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const IC={home:'M3 11l9-8 9 8v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z',swap:'M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4',act:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',help:'M12 22a10 10 0 100-20 10 10 0 000 20zM9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01',user:'M20 21a8 8 0 10-16 0M12 11a4 4 0 100-8 4 4 0 000 8z',grid:'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',bell:'M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',moon:'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',paste:'M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2M9 2h6v4H9z'};
const ico=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+IC[n]+'"/></svg>';
const STATES=['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT Abuja','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara'];

/* sample data */
const COINS={USDT:{n:'Tether',r:1590,ch:0.2,g:'₮',seed:3,vol:.004},USDC:{n:'USD Coin',r:1589,ch:-0.1,g:'$',seed:7,vol:.004},ETH:{n:'Ethereum',r:5238000,ch:2.4,g:'Ξ',seed:11,vol:.03}};
const SWAPS=[
 {id:'a',t:'USDT',fiat:50000,got:'31.4465',when:'4 min ago',st:'processing',ref:'bgx_7f3a91c2d0',addr:'0x71C7…8976F'},
 {id:'b',t:'ETH',fiat:1200000,got:'0.229095',when:'5 hr ago',st:'completed',ref:'bgx_2b8e55a14c',addr:'0x71C7…8976F',hash:'0x83f7…a1c9'},
 {id:'c',t:'USDT',fiat:150000,got:'94.3396',when:'Yesterday',st:'completed',ref:'bgx_91d04ee7b3',addr:'0x71C7…8976F',hash:'0x4be2…77d0'},
 {id:'d',t:'USDC',fiat:45000,got:'28.3197',when:'2 days ago',st:'failed',ref:'bgx_c40a7712fe',addr:'0x71C7…8976F',why:'Network fee spiked. We are retrying your swap.'}];
const NOTES=[{k:'Payment received',b:'We received ₦50,000. Sending your USDT now.',w:'4 min ago'},{k:'Crypto sent',b:'0.229095 ETH is on its way to your wallet.',w:'5 hr ago'},{k:'Identity under review',b:'We are checking your details. This usually takes a few minutes.',w:'Yesterday',r:1},{k:'Swap not completed',b:'Your ₦45,000 swap did not go through. Open it to report a problem.',w:'2 days ago',r:1}];

function series(seed,n,base,vol){let s=seed*9301,v=base,o=[];for(let i=0;i<n;i++){s=(s*16807+7)%2147483647;const r=(s/2147483647-.5);v=v*(1+r*vol+Math.sin(i/n*6.3+seed)*vol*.25);o.push(v)}return o}
function chart(tok,range,W,H){W=W||640;H=H||210;const n={'1D':24,'1W':28,'1M':30}[range],c=COINS[tok],d=hist(tok,range),L=0,B=22,T=16,mn=Math.min(...d),mx=Math.max(...d),pad=(mx-mn)*.15||1,lo=mn-pad,hi=mx+pad;
 const X=i=>L+i*(W-L-8)/(n-1),Y=v=>H-B-(v-lo)/(hi-lo)*(H-B-T);const pts=d.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ');
 let g='';[0,.5,1].forEach(f=>{const y=(H-B)-f*(H-B-T);g+='<line class="g" x1="0" x2="'+W+'" y1="'+y+'" y2="'+y+'"/><text x="2" y="'+(y-4)+'">'+ngn(Math.round(lo+(hi-lo)*f))+'</text>'});
 const lab=(()=>{const span={'1D':864e5,'1W':6048e5,'1M':2592e6}[range],o={timeZone:'Africa/Lagos'},f=range==='1D'?t=>new Date(t).toLocaleTimeString('en-GB',Object.assign({hour:'2-digit',minute:'2-digit'},o)):range==='1W'?t=>new Date(t).toLocaleDateString('en-GB',Object.assign({weekday:'short'},o)):t=>new Date(t).toLocaleDateString('en-GB',Object.assign({day:'numeric',month:'short'},o));return [0,1,2,3].map(i=>f(Date.now()-span+span*i/4)).concat('Now')})();
 lab.forEach((t,i)=>g+='<text x="'+(i*(W-4)/4)+'" y="'+(H-5)+'" text-anchor="'+(i===0?'start':i===4?'end':'middle')+'">'+t+'</text>');
 return '<svg class="chart" viewBox="0 0 '+W+' '+H+'" data-lo="'+lo+'" data-hi="'+hi+'" role="img" aria-label="'+tok+' price in Naira">'+g+'<polygon class="ar" points="'+X(0)+','+(H-B)+' '+pts+' '+X(n-1)+','+(H-B)+'"/><polyline class="ln" points="'+pts+'"/><circle class="ping" cx="'+X(n-1)+'" cy="'+Y(d[n-1])+'" r="3.5"/><circle cx="'+X(n-1)+'" cy="'+Y(d[n-1])+'" r="3.5" fill="var(--brand)"/></svg>'}

const st={screen:'landing',tok:'USDT',range:'1D',amt:50000,addr:'',locked:false,busy:false,open:null,flt:'All',noteOpen:false,unread:true,margin:2.5,gas:1.5,reports:[],enter:true,rate:{mode:'auto',manual:1600,updated:Date.now()-120000},mail:'payment',prefs:{master:true,payment:true,sent:true,failed:true,identity:true}};

/* ---- pieces ---- */
function payTotal(a){return st.locked&&st.quote?st.quote.fiatAmount:a+Math.ceil(a*st.gas/100)}
function burger(c){return '<button class="burger '+(c||'')+'" data-act="menu" aria-label="'+(st.menu?'Close menu':'Open menu')+'" aria-expanded="'+!!st.menu+'"><i></i><i></i><i></i></button>'}
function brand(s){return '<div class="brand"><span class="crest-s" role="img" aria-label="Bullgates crest"></span><div><div class="slab">Bullgates</div><small>'+(s||'EXCHANGE')+'</small></div></div>'}
function ffInit(){document.querySelectorAll('.fld>label').forEach(l=>{const f=l.parentElement;if(f.classList.contains('ff'))return;const i=f.querySelector('.inp');if(!i||i.type==='checkbox')return;f.classList.add('ff');if(i.tagName!=='SELECT'&&!i.placeholder)i.placeholder=' '})}
function shake(el){const f=el&&el.closest('.fld');if(!f)return;f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}
const CRL='images/crest-light.png',CRD='images/crest-dark.png';
function markHTML(sm){return '<div class="mark'+(sm?' s':'')+'" role="img" aria-label="Bullgates crest"><img class="cl" src="'+CRL+'" alt=""><img class="cd" src="'+CRD+'" alt=""></div>'}
function lockup(c){return c?'<div class="lock c"><div class="wm">Bullgates</div><div class="ex"><i></i>EXCHANGE<i></i></div></div>':'<div class="lock"><div class="rl"><i></i><b></b><i></i></div><div class="wm">Bullgates</div><div class="ex">EXCHANGE</div><div class="rl"><i></i><b></b><i></i></div></div>'}
function authShell(inner){const compact=true;return '<div class="auth">'+markHTML(compact)+lockup(compact)+'<div class="form">'+inner+'</div>'+legalLinks()+'</div>'}
function pwf(id,label,extra){return '<div class="fld"><label for="'+id+'">'+label+'</label><div class="pwrap"><input class="inp" id="'+id+'" type="password" autocomplete="'+(extra||'current-password')+'"><button type="button" data-act="showpw" aria-label="Show password">Show</button></div></div>'}
function gbtn(l){return '<button class="gbtn" type="button" data-google>'+G+l+'</button>'}
function btn(l,go,id){return '<button class="btn full" '+(go?'data-go="'+go+'"':'')+' id="'+(id||'')+'" data-busy="1">'+l+'</button>'}

const V={};
V.reset=()=>authShell('<div><h1>Choose a new password</h1><p class="mut" style="margin-top:4px">Pick something you have not used before.</p></div><div class="fld"><label for="p4">New password</label><div class="pwrap"><input class="inp" id="p4" type="password" autocomplete="new-password" data-meter="1"><button type="button" data-act="showpw">Show</button></div><div class="meter" id="mt"><i></i><i></i><i></i><i></i></div><span class="hint" id="mh">At least 10 characters.</span></div><div class="fld"><label for="p4c">Confirm new password</label><div class="pwrap"><input class="inp" id="p4c" type="password" autocomplete="new-password"><button type="button" data-act="showpw">Show</button></div><span class="hint" id="p4e" role="alert"></span></div>'+btn('Update password','login','upd')+'<p class="foot"><button class="lnk" data-go="login">Back to log in</button></p>',true);
V.login=()=>authShell('<div><h1>Log in</h1><p class="mut" style="margin-top:4px">Welcome back.</p></div><div class="fld"><label for="e">Email</label><input class="inp" id="e" type="email" autocomplete="email"></div>'+pwf('p','Password')+'<div class="row"><label class="chk" style="color:inherit"><input type="checkbox" checked> Keep me logged in</label><button class="lnk sm" data-go="forgot">Forgot password?</button></div>'+btn('Log in','home')+'<div class="alt">or</div>'+gbtn('Continue with Google')+'<p class="foot">New here? <button class="lnk" data-go="signup">Create an account</button></p>');
V.signup=()=>authShell('<div><h1>Create an account</h1><p class="mut" style="margin-top:4px">It takes a minute.</p></div><div class="fld"><label for="n">Full name</label><input class="inp" id="n" autocomplete="name"><span class="hint">As it appears on your ID.</span></div><div class="fld"><label for="e2">Email</label><input class="inp" id="e2" type="email" autocomplete="email"></div><div class="fld"><label for="p2">Password</label><div class="pwrap"><input class="inp" id="p2" type="password" autocomplete="new-password" data-meter="1"><button type="button" data-act="showpw">Show</button></div><div class="meter" id="mt"><i></i><i></i><i></i><i></i></div><span class="hint" id="mh">At least 10 characters.</span></div><div class="fld"><label for="rc">Referral code <span class="mut">(optional)</span></label><input class="inp" id="rc" autocapitalize="characters" maxlength="8"></div><label class="chk"><input type="checkbox"> <span>I agree to the <button class="lnk" type="button" data-go="terms">Terms of Service</button> and <button class="lnk" type="button" data-go="privacy">Privacy Policy</button>.</span></label>'+btn('Create account','home')+'<div class="alt">or</div>'+gbtn('Sign up with Google')+'<p class="foot">Have an account? <button class="lnk" data-go="login">Log in</button></p>');
V.forgot=()=>authShell('<div><h1>Reset your password</h1><p class="mut" style="margin-top:4px">We will email you a link to choose a new one.</p></div><div class="fld"><label for="e3">Email</label><input class="inp" id="e3" type="email"></div>'+btn('Send reset link',null,'sendreset')+'<div class="msg ok" id="sent" data-ok="Check your inbox. Your reset link is on its way and stays valid for 1 hour. Open it on this device. Not there? Look in spam." hidden>Check your inbox. Your reset link is on its way and stays valid for 1 hour. Open it on this device. Not there? Look in spam.</div><p class="foot"><button class="lnk" data-go="login">Back to log in</button></p>',true);
V.finish=()=>authShell('<div><h1>Finish setting up</h1><p class="mut" style="margin-top:4px">Google shared your name and email. We need a few more details to keep your account and swaps safe.</p></div><div class="msg" style="display:flex;gap:8px;align-items:center">'+G+'<span class="sm">Signed in with Google as <b>'+(st.userEmail||'')+'</b></span></div><div class="fld"><label for="fn">Full name</label><input class="inp" id="fn" value=""><span class="hint">As it appears on your ID.</span></div><div class="grid2"><div class="fld"><label for="dob">Date of birth</label><input class="inp" id="dob" type="date" value=""></div><div class="fld"><label for="ph">Phone <span class="mut">(optional)</span></label><input class="inp" id="ph" type="tel" placeholder="0803 123 4567" autocomplete="tel"></div></div><div class="grid2"><div class="fld"><label for="stt">State</label><select class="inp" id="stt">'+STATES.map(s=>'<option'+(s==='Lagos'?' selected':'')+'>'+s+'</option>').join('')+'</select></div><div class="fld"><label for="ad">Address <span class="mut">(optional)</span></label><input class="inp" id="ad" autocomplete="street-address"></div></div><div class="fld"><label for="pw3">Password <span class="mut">(optional)</span></label><div class="pwrap"><input class="inp" id="pw3" type="password" autocomplete="new-password"><button type="button" data-act="showpw">Show</button></div><span class="hint">Lets you log in without Google too.</span></div><div class="fld"><label for="rc">Referral code <span class="mut">(optional)</span></label><input class="inp" id="rc" autocapitalize="characters" maxlength="8"></div><label class="chk"><input type="checkbox" checked> <span>I am 18 or older and agree to the <button class="lnk" type="button" data-go="terms">Terms of Service</button> and <button class="lnk" type="button" data-go="privacy">Privacy Policy</button>.</span></label>'+btn('Save and continue','home'),true);

function shell(active,body,title,admin){
 const items=admin?[['admin','Overview','grid'],['reports','Reports','inbox'],['users','Customers','users'],['leads','Leads','act'],['asettings','Settings','cog']]:[['home','Home','home'],['swap','Swap','swap'],['activity','Activity','act'],['help','Help','help'],['profile','Profile','user']];
 const nav=items.map(i=>'<button data-go="'+i[0]+'"'+(active===i[0]?' aria-current="page"':'')+'>'+ico(i[2])+i[1]+navBdg(i[0])+'</button>').join('');
 const bn=items.map(i=>'<button data-go="'+i[0]+'"'+(active===i[0]?' aria-current="page"':'')+'>'+ico(i[2])+i[1]+navBdg(i[0])+'</button>').join('');
 return '<div class="app'+(st.menu?' menu-open':'')+'"><div class="scrim" data-act="menu"></div><aside class="side">'+burger('sx')+brand()+'<nav aria-label="Main">'+nav+'</nav><div class="me"><span class="av">AO</span><div style="min-width:0"><div style="font-weight:500">'+(admin?'Admin':(st.userName||'Your account'))+'</div><button class="lnk xs" data-go="'+(admin?'alogin':'login')+'" style="color:rgb(var(--muted))">Log out</button></div></div></aside><div class="main"><div class="top"><h1>'+title+'</h1><div class="r2"><button class="ib" data-act="bell" aria-label="Notifications">'+ico('bell')+(st.unread?'<span class="dot"></span>':'')+'</button><button class="ib" data-act="theme" aria-label="Switch light or dark mode">'+ico('moon')+'</button>'+burger()+'</div>'+notes()+'</div>'+(admin?'':svcBanner())+'<main class="page">'+body+'</main></div><nav class="bnav" aria-label="Main">'+bn+'</nav></div>'}
const PREFS=[['payment','Payment received','When we confirm your Naira payment.'],['sent','Crypto sent','When your crypto has been sent to your wallet.'],['failed','Swap not completed','If a swap fails or we retry it.'],['identity','Identity updates','When your verification is approved or needs attention.']];
const NK={'Payment received':'payment','Crypto sent':'sent','Identity under review':'identity','Swap not completed':'failed'};
const MAILI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM3 7l9 6 9-6"/></svg>';
function tgl(key,on,dis){return '<button class="tgl" role="switch" aria-checked="'+on+'" aria-label="'+key+'" data-act="pref" data-v="'+key+'"'+(dis?' disabled':'')+'><i></i></button>'}
function notifSec(){const P=st.prefs,m=P.master;return '<section class="sect"><h2>Notifications</h2><p class="sm mut">Everything shows in the app. Turn on email to get it in your inbox too.</p><div class="box list"><div class="prow"><span><b>Email notifications</b><span class="xs mut" style="display:block">Sent to <b class="fg" style="font-weight:600">'+(st.userEmail||'')+'</b></span></span>'+tgl('master',m)+'</div><div id="plist" class="'+(m?'':'off')+'">'+PREFS.map(p=>'<div class="prow"><span><span class="pt">'+p[1]+'</span><span class="xs mut" style="display:block">'+p[2]+'</span></span>'+tgl(p[0],P[p[0]],!m)+'</div>').join('')+'<div class="prow"><span><span class="pt">Security alerts</span><span class="xs mut" style="display:block">New sign-ins and password changes. Always on.</span></span>'+tgl('sec',true,true)+'</div></div></div><p class="xs mut">Email delivery starts once Bullgates connects an email sender. Alerts always show in the app.</p></section>'}
const MAILS={payment:{tab:'Payment received',subj:'We received your ₦50,000',h:'Payment received',p:'Thanks, Ada. We received your payment and we are sending your crypto now. This usually takes a few minutes.',rows:[['You paid','₦50,000'],['You receive','31.4465 USDT'],['Rate locked','₦1,590 / USDT'],['Reference','bgx_7f3a91c2d0']],cta:'View swap'},
 sent:{tab:'Crypto sent',subj:'Your 0.229095 ETH is on its way',h:'Crypto sent',p:'Your crypto has been sent to your wallet. Network confirmation can take a few minutes.',rows:[['You receive','0.229095 ETH'],['To wallet','0x71C7…8976F'],['Transaction','0x83f7…a1c9'],['Reference','bgx_2b8e55a14c']],cta:'Track on Etherscan'},
 failed:{tab:'Swap failed',subj:'Your ₦45,000 swap did not go through',h:'Swap not completed',p:'Your swap did not complete.',warn:'If you were charged, we are retrying your swap. You do not need to pay again.',rows:[['Amount','₦45,000'],['Coin','USDC'],['Reference','bgx_c40a7712fe']],cta:'Report a problem'}};
V.email=()=>{const m=MAILS[st.mail];return '<div class="mailwrap"><div class="tabs" role="tablist" aria-label="Email type">'+Object.keys(MAILS).map(k=>'<button role="tab" data-act="mail" data-v="'+k+'" aria-selected="'+(st.mail===k)+'">'+MAILS[k].tab+'</button>').join('')+'</div><div class="mailmeta"><div><b>From</b>Bullgates Exchange</div><div><b>To</b>'+(st.userEmail||'')+'</div><div><b>Subject</b><span style="font-weight:600">'+m.subj+'</span></div></div>'+
 '<article class="mail"><div class="hd">'+markHTML(true)+'<div class="lock c"><div class="wm">Bullgates</div><div class="ex"><i></i>EXCHANGE<i></i></div></div></div><div class="bd"><h1>'+m.h+'</h1><p>'+m.p+'</p>'+(m.warn?'<div class="warn">'+m.warn+'</div>':'')+'<table>'+m.rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('')+'</table><a class="cta" href="#">'+m.cta+'</a></div>'+
 '<div class="ft"><span><b>Need help?</b> Reply to this email, message us on <a href="https://wa.me/2347025285501">WhatsApp</a> or call <a href="tel:+2347025285501">+234 702 528 5501</a>.</span><span>You get this email because email notifications are on. <a href="#">Manage in Profile</a></span><span>Never share your password or codes. Bullgates will never ask for them.</span></div></article></div>'};
function rateAge(){const m=Math.floor((Date.now()-st.rate.updated)/60000);return m<1?'just now':m+' min ago'}
function rateCard(){const R=st.rate,man=R.mode==='manual',age=Math.floor((Date.now()-R.updated)/60000),stale=!man&&age>=15,r=man?R.manual:COINS.USDT.r;
 return '<div class="sect"><h2>Naira rate</h2><div class="box pad" style="display:grid;gap:14px"><div class="row"><div class="tabs" role="tablist" aria-label="Rate mode"><button role="tab" data-act="rmode" data-v="auto" aria-selected="'+!man+'">Auto</button><button role="tab" data-act="rmode" data-v="manual" aria-selected="'+man+'">Manual</button></div><span class="pill '+(stale?'failed':'completed')+'">'+(man?'Pinned by you':stale?'Stale':'Healthy')+'</span></div>'+
 '<div class="row"><span class="mut sm">1 US dollar (USDT)</span><b class="num slab" style="font-size:24px">'+ngn(r)+'</b></div>'+
 (man?'<div class="fld"><label for="rman">Your rate (₦ per $1)</label><input class="inp" id="rman" inputmode="decimal" value="'+R.manual+'"><span class="hint">Auto updates are paused. Update this when the market moves.</span></div><button class="btn sm" data-act="rpin" style="justify-self:start">Save rate</button>'
  :'<div class="ledger"><div><span>Source</span><span>CoinGecko</span></div><div><span>Updated</span><span>'+rateAge()+'</span></div></div><button class="btn sec sm" data-act="rrefresh" style="justify-self:start">Refresh now</button>')+
 '<p class="xs mut" id="reff">Customers pay about <b class="num" style="color:rgb(var(--fg))">'+ngn(Math.round(r*(1+st.margin/100)*100)/100)+'</b> per USDT with your '+st.margin.toFixed(1)+'% margin.</p><p class="xs mut">'+(man?'Quotes use your pinned rate.':'If the rate is older than 15 minutes or jumps more than 3%, quotes pause and you get an email.')+'</p></div></div>'}
function notes(){return '<div class="np'+(st.noteOpen?' on':'')+'" role="region" aria-label="Notifications"><header><span>Notifications</span><button class="lnk sm" data-act="readall">Mark all as read</button></header>'+NOTES.map(n=>'<div class="ni'+((n.r||!st.unread)?' read':'')+'"><i></i><div><b>'+n.k+'</b><div class="mut sm">'+n.b+'</div><div class="xs" style="display:flex;gap:8px;align-items:center"><span class="mut">'+n.w+'</span>'+(st.prefs.master&&st.prefs[NK[n.k]]?'<span class="em">'+MAILI+'Emailed</span>':'<span class="mut">In-app only</span>')+'</div></div></div>').join('')+'<footer><span>'+(st.prefs.master?'Also sent to your email':'Email notifications are off')+'</span><button class="lnk xs" data-go="profile">Manage</button></footer></div>'}
function rates(){return '<div class="rates">'+Object.keys(COINS).map(k=>{const c=COINS[k];return '<button data-act="tok" data-v="'+k+'"><span class="xs mut">'+k+' · '+c.n+'</span><span class="v num">'+ngn(c.r)+'</span><span class="xs num '+(c.ch>=0?'up':'dn')+'">'+(c.ch>=0?'+':'')+c.ch.toFixed(1)+'% 24h</span></button>'}).join('')+'</div>'}
function rangeTabs(){return '<div class="tabs" role="tablist" aria-label="Range">'+['1D','1W','1M'].map(r=>'<button role="tab" data-act="range" data-v="'+r+'" aria-selected="'+(st.range===r)+'">'+r+'</button>').join('')+'</div>'}
function coinTabs(){return '<div class="tabs" role="tablist" aria-label="Coin">'+Object.keys(COINS).map(k=>'<button role="tab" data-act="tok" data-v="'+k+'" aria-selected="'+(st.tok===k)+'">'+k+'</button>').join('')+'</div>'}
function mkt(){const c=COINS[st.tok];return '<div class="stats"><div><span class="mut">24h high</span><b class="num">'+ngn(Math.round(Math.max(...hist(st.tok,'1D'))))+'</b></div><div><span class="mut">24h low</span><b class="num">'+ngn(Math.round(Math.min(...hist(st.tok,'1D'))))+'</b></div><div><span class="mut">24h change</span><b class="num '+(c.ch>=0?'up':'dn')+'">'+(c.ch>=0?'+':'')+c.ch.toFixed(1)+'%</b></div></div>'}
function swapRows(list){return list.map(s=>'<div><button class="sw" data-act="open" data-v="'+s.id+'" aria-expanded="'+(st.open===s.id)+'"><span class="coin">'+COINS[s.t].g+'</span><span><span class="t1">'+s.got+' '+s.t+'</span><span class="xs mut num">'+ngn(s.fiat)+' · '+s.when+'</span></span><span class="pill '+s.st+'">'+s.st[0].toUpperCase()+s.st.slice(1)+'</span></button>'+(st.open===s.id?'<div class="det"><div class="mut">Reference <span class="num" style="color:rgb(var(--fg))">'+s.ref+'</span></div><div class="mut">Wallet <span style="color:rgb(var(--fg))">'+s.addr+'</span></div>'+(s.hash?'<div class="mut">Receipt <span style="color:var(--bt)">'+s.hash+'</span></div>':'')+(s.why?'<div style="color:var(--bad)">'+s.why+'</div>':'')+'<div class="acts">'+(s.st==='completed'?'<button class="btn sec sm" data-act="receipt" data-v="'+s.id+'">Receipt</button>':'')+'<button class="btn sec sm" data-act="report" data-v="'+s.id+'">Report a problem</button></div></div>':'')+'</div>').join('')}

V.home=()=>shell('home','<div class="sect"><div class="row"><h2>Live rates</h2>'+liveBadge()+'</div>'+rates()+'</div>'+
 
 '<div class="split" style="grid-template-columns:minmax(0,1fr) minmax(0,300px)"><div class="sect"><div class="row"><h2>Recent swaps</h2><button class="lnk sm" data-go="activity">See all</button></div><div class="list">'+swapRows(SWAPS.slice(0,3))+'</div></div>'+
 '<div class="sect"><h2>Your limit</h2><div class="box pad" style="display:grid;gap:8px"><div class="row"><span class="mut sm">Per swap</span><b class="num">₦100,000</b></div><div class="bar2"><i style="width:50%"></i></div><p class="xs mut">Your last swap used 50% of it. Identity check is in review. After approval the limit is ₦5,000,000.</p><button class="btn sec sm" data-go="profile" style="justify-self:start">View verification</button></div></div></div>','Home');

V.swap=()=>{const c0=COINS[st.tok],c=st.locked?Object.assign({},c0,{r:st.lockRate||c0.r}):c0,rcv=Math.floor(st.amt/c.r*Math.pow(10,st.tok==='ETH'?6:4))/Math.pow(10,st.tok==='ETH'?6:4);const ok=/^0x[a-fA-F0-9]{40}$/.test(st.addr);
 const form=st.locked?'<div class="msg ok" id="lockmsg">Rate locked at <b class="num">'+ngn(c.r)+'</b> per '+st.tok+'. Pay within <b class="num" id="cd">1:00</b>.</div><div class="ledger box pad"><div><span>Gas fee</span><span>'+st.gas+'%</span></div><div><span>Total to pay</span><b class="num">'+ngn(payTotal(st.amt))+'</b></div><div><span>You receive</span><b class="num">'+rcv.toLocaleString('en-US',{maximumFractionDigits:6})+' '+st.tok+'</b></div><div><span>To wallet</span><span class="mono num" style="font-family:ui-monospace,Menlo,monospace;font-size:12px;color:rgb(var(--fg))">'+esc(st.addr.slice(0,8)+'…'+st.addr.slice(-6))+'</span></div></div><button class="btn full" data-act="pay">Pay '+ngn(payTotal(st.amt))+'</button><button class="btn sec full" data-act="unlock">Change amount</button>'
 :'<div class="fld"><label for="amt">Amount</label><div class="amt"><span>₦</span><input id="amt" inputmode="numeric" autocomplete="off" value="'+st.amt.toLocaleString('en-NG')+'"></div><div class="chips">'+[10000,50000,100000].map(n=>'<button data-act="chip" data-v="'+n+'">₦'+n/1000+'k</button>').join('')+'</div></div><div class="fld"><span class="lab">You receive</span>'+coinTabs()+'<div class="recv"><span class="mut">Estimated</span><b class="num" id="rcv">'+rcv.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:st.tok==='ETH'?6:4})+' '+st.tok+'</b></div></div><div class="fld"><label for="addr">Wallet address</label><div class="addr"><input class="inp" id="addr" spellcheck="false" autocomplete="off" placeholder="0x…" value="'+esc(st.addr)+'"><button type="button" data-act="paste" aria-label="Paste address">'+ico('paste')+'</button></div><div class="msg'+(st.addr&&ok?' ok':'')+'" id="am" '+(st.addr?'':'hidden')+'>'+(ok?'Valid Ethereum-style address. Make sure your wallet is on the Ethereum network.':'That does not look like an address. It starts with 0x and has 42 characters.')+'</div></div><div class="ledger"><div><span>Rate<span class="live sm"><i></i>Live</span></span><span class="num" id="rt">1 '+st.tok+' = '+ngn(c.r)+'</span></div><div><span>Gas fee</span><span>'+st.gas+'%</span></div><div><span>Total to pay</span><b class="num" id="tot">'+ngn(payTotal(st.amt))+'</b></div><div><span>Rate held for</span><span>'+Math.round(((st.quote&&st.quote.ttlSeconds)||st.ttl||120)/60*10)/10+' min</span></div></div><button class="btn full" data-act="lock" id="lockbtn">Lock rate</button><p class="xs mut">Crypto transfers cannot be reversed. Check the address before you pay.</p>';
 return shell('swap','<div class="split"><div class="sect" style="gap:14px">'+form+'</div><div class="sect"><div class="row"><h2>'+st.tok+' price</h2>'+rangeTabs()+'</div><div class="box pad">'+chart(st.tok,st.range)+'</div>'+mkt()+'</div></div>','Swap')};

V.activity=()=>{const f=st.flt;const list=SWAPS.filter(s=>f==='All'||s.st===f.toLowerCase()||(f==='Pending'&&(s.st==='processing')));
 return shell('activity','<div class="fl"><div class="tabs" role="tablist" aria-label="Filter">'+['All','Completed','Pending','Failed'].map(x=>'<button role="tab" data-act="flt" data-v="'+x+'" aria-selected="'+(f===x)+'">'+x+'</button>').join('')+'</div></div><div class="list" style="max-width:640px">'+(list.length?swapRows(list):'<p class="mut" style="padding:24px 0">No swaps here yet.</p>')+'</div>','Activity')};

const FAQ=[['How long does a swap take?','After your payment is confirmed, we send the crypto to your wallet. This usually takes a few minutes, depending on the network.'],['What does locking the rate do?','The rate you see is held for 1 minute. Pay within that time and you get exactly the amount shown.'],['I paid but nothing arrived','Open the swap in Activity and check its status. If it says Failed, we retry it for you and you do not pay again. If it has been stuck for 30 minutes, <button class="lnk" data-act="report" data-v="">report it to us</button> and we will check it by hand.'],['Can I send to any wallet?','Pick the network that matches your wallet: Ethereum, Tron (TRC20) or BNB Smart Chain (BEP20), where offered. Crypto sent to the wrong network cannot be recovered, and transfers cannot be reversed.'],['Why is there a limit?','New accounts can swap up to ₦100,000 at a time. Verify your identity in Profile to raise it to ₦5,000,000.'],['I forgot my password','Use Forgot password on the log in page. We email you a link that works for one hour.']];
const STL={processing:'Processing',completed:'Completed',failed:'Failed'};
const CATL={late:'Paid, nothing arrived',amount:'Amount looks wrong',failed:'Swap failed',other:'Something else'};
function supportStatus(){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Lagos',weekday:'short',hour:'numeric',hour12:false}).formatToParts(new Date());const wd=p.find(x=>x.type==='weekday').value,h=+p.find(x=>x.type==='hour').value%24;
 if(wd!=='Sun'&&h>=9&&h<18)return{on:true,t:'Support is online now'};
 return{on:false,t:'Offline now. Back '+((wd==='Sun'||(wd==='Sat'&&h>=18))?'Monday 9am':h<9?'today 9am':'tomorrow 9am')}}
const CI={mail:'<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>',wa:'<path d="M3 21l1.6-4.8A8.5 8.5 0 1112 20.5a8.5 8.5 0 01-4-1zM9 9c0 3 3 6 6 6l1.2-1.4-2-1-1 .6c-1-.4-1.8-1.2-2.2-2.2l.6-1-1-2z"/>',tel:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',fb:'<path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5a.5.5 0 01.5-.5z"/>'};
const CH=[['mail','Email','bullgatesgroup@gmail.com','mailto:bullgatesgroup@gmail.com'],['wa','WhatsApp','+234 702 528 5501','https://wa.me/2347025285501'],['tel','Call','+234 702 528 5501','tel:+2347025285501'],['fb','Facebook','Bullgates on Facebook','https://www.facebook.com/share/1ASiGgn7dT/']];
const CHAN='<div class="chan">'+CH.map(c=>'<a href="'+c[3]+'"'+(c[3].startsWith('http')?' target="_blank" rel="noopener noreferrer"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true">'+CI[c[0]]+'</svg><span><span class="cl">'+c[1]+'</span><span class="cv">'+c[2]+'</span></span></a>').join('')+'</div>';
V.help=()=>{
 const ss=supportStatus(),need=SWAPS.filter(x=>x.st!=='completed');
 const attn=need.length?'<div class="sect"><h2>Recent swaps that need a look</h2><div class="box list">'+need.map(x=>'<div class="hrow"><span class="coin">'+COINS[x.t].g+'</span><span><span class="t1">'+x.got+' '+x.t+'</span> <span class="pill '+x.st+'">'+STL[x.st]+'</span><span class="xs mut" style="display:block">'+ngn(x.fiat)+' · '+x.when+'</span></span><button class="btn sec sm" data-act="report" data-v="'+x.id+'">Get help</button></div>').join('')+'</div></div>':'';
 const rep=st.reports.length?'<div class="sect"><h2>Your reports</h2><div class="box list">'+st.reports.map(rptRow).join('')+'</div></div>':'';
 const faq='<div class="sect"><h2>Common questions</h2><div class="hsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input class="inp" id="fq" type="search" placeholder="Search questions" aria-label="Search questions" autocomplete="off"></div><div class="faq box pad" id="fl">'+FAQ.map(q=>'<details><summary>'+q[0]+'</summary><p>'+q[1]+'</p></details>').join('')+'<p class="sm mut" id="fqe" hidden style="padding:6px 0">No answers match. Use Report a problem and ask us directly.</p></div></div>';
 const contact='<div class="sect"><h2>Need a person?</h2><div class="box cc"><span class="status'+(ss.on?'':' off')+'"><i></i>'+ss.t+'</span><p class="sm mut">Report a problem with a swap, or reach us directly. Reports get an email reply, usually within one business day.</p><button class="btn full" data-act="report" data-v="">Report a problem</button>'+CHAN+'<p class="xs mut">Mon to Sat, 9am to 6pm (Lagos time)</p></div></div>';
 return shell('help','<div class="helpgrid"><div style="display:grid;gap:24px;min-width:0">'+attn+faq+'</div><aside class="aside" style="display:grid;gap:24px;min-width:0">'+contact+rep+'</aside></div>','Help')};

/* ---- report dialog ---- */
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function reportHTML(id){
 const x=SWAPS.find(q=>q.id===id),def=x?(x.st==='failed'?'failed':x.st==='processing'?'late':'other'):'other';
 const swaps='<option value="">Not about a specific swap</option>'+SWAPS.map(q=>'<option value="'+q.id+'"'+(q.id===id?' selected':'')+'>'+q.ref+' · '+ngn(q.fiat)+' · '+q.t+' · '+STL[q.st]+'</option>').join('');
 return '<header><div><h2 id="rt">Report a problem</h2><p class="sm mut">We reply by email, usually within one business day.</p></div><button class="x" data-act="x" aria-label="Close">'+X+'</button></header>'+
 '<div class="fld"><label for="rs">Which swap?</label><select class="inp" id="rs">'+swaps+'</select></div>'+
 '<fieldset style="border:0;padding:0;display:grid;gap:5px"><legend class="lab" style="padding:0;margin-bottom:5px">What happened?</legend><div class="opts">'+Object.keys(CATL).map(k=>'<label class="opt"><input type="radio" name="rcat" value="'+k+'"'+(k===def?' checked':'')+'><span>'+CATL[k]+'</span></label>').join('')+'</div></fieldset>'+
 '<div class="fld"><label for="rm">Details</label><textarea class="inp" id="rm" maxlength="500" rows="4" placeholder="What did you see? Include anything that helps, like the time you paid." aria-describedby="re rn"></textarea><div class="cnt"><span class="err" id="re" role="alert" hidden>Add a few more details (at least 10 characters).</span><span id="rn" style="margin-left:auto">0/500</span></div></div>'+
 '<p class="xs mut">Our reply goes to <b style="color:rgb(var(--fg))">'+(st.userEmail||'')+'</b>.</p>'+
 '<div class="acts"><button class="btn sec" data-act="x">Cancel</button><button class="btn" data-act="send">Send report</button></div>'}
function doneHTML(ref,x){return '<header><span class="ok-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><button class="x" data-act="x" aria-label="Close">'+X+'</button></header><div><h2 id="rt">Report sent</h2><p class="sm mut" style="margin-top:4px">Your reference is</p><div class="ref">'+ref+'</div></div><p class="sm mut">We will reply to <b style="color:rgb(var(--fg))">'+(st.userEmail||'')+'</b>. If you do not see us within a day, check your spam folder.</p><div class="acts">'+(x?'<button class="btn sec" data-go="activity">View swap</button>':'')+'<button class="btn" data-act="x">Done</button></div>'}

V.profile=()=>shell('profile','<div style="display:grid;gap:28px;max-width:560px"><section class="sect"><h2>Personal details</h2><div class="grid2"><div class="fld"><label for="pn">Full name</label><input class="inp" id="pn" value=""></div><div class="fld"><label for="pd">Date of birth</label><input class="inp" id="pd" type="date" value=""></div></div><div class="grid2"><div class="fld"><label for="pp">Phone</label><input class="inp" id="pp" type="tel" value=""></div><div class="fld"><label for="ps">State</label><select class="inp" id="ps">'+STATES.map(s=>'<option'+(s==='Lagos'?' selected':'')+'>'+s+'</option>').join('')+'</select></div></div><div class="fld"><label for="pa">Address</label><input class="inp" id="pa" placeholder="Street, city"></div><p class="xs mut">Your name and date of birth lock once your identity is verified.</p><button class="btn" data-act="saved" style="justify-self:start">Save changes</button></section>'+
 '<section class="sect"><h2>Sign in</h2><div class="kv list"><div><span>Email</span><span>'+(st.userEmail||'')+'</span><span class="pill verified">Confirmed</span></div><div><span>Google</span><span>'+(st.google?'Connected':'Not connected')+'</span></div><div><span>Password</span><span></span><button class="lnk sm" data-go="forgot">Reset password</button></div></div></section>'+
 '<section class="sect"><h2>Identity verification</h2><div class="row"><span class="mut">Status</span><span class="pill pending">In review</span></div><div class="bar2"><i style="width:50%"></i></div><p class="sm mut">Swap limit is ₦100,000 now. It becomes ₦5,000,000 after approval.</p></section>'+
 notifSec()+'<section class="sect"><h2>Saved wallets</h2><div class="list"><div class="row" style="padding:8px 0"><span class="num" style="font-family:ui-monospace,Menlo,monospace;font-size:13px">0x71C7…8976F</span><span class="mut xs">Ethereum</span></div></div><button class="btn sec sm" style="justify-self:start">Add wallet</button></section></div>','Profile');

V.admin=()=>{const m=st.margin;return shell('admin','<div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:16px"><div><span class="mut">Orders, last 24h</span><b class="num" style="font-size:22px">38</b></div><div><span class="mut">Completed volume</span><b class="num" style="font-size:22px">₦4.2M</b></div><div><span class="mut">Waiting to send</span><b class="num" style="font-size:22px">2</b></div><div><span class="mut">Profit today</span><b class="num" style="font-size:22px">₦102,400</b></div></div>'+
 rateCard()+'<div class="split" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><div class="sect"><h2>Profit margin</h2><div class="row"><span class="mut sm">Added on top of the market price</span><b class="num slab" style="font-size:22px" id="mv">'+m.toFixed(1)+'%</b></div><input type="range" id="mr" min="0" max="10" step="0.1" value="'+m+'" aria-label="Margin"><p class="sm mut" id="me">On a ₦100,000 swap you earn about <b class="num" style="color:rgb(var(--fg))">'+ngn(Math.round(100000*m/(100+m)))+'</b>.</p><button class="btn sm" data-act="saved" style="justify-self:start">Save margin</button><h2 style="margin-top:14px">Gas fee</h2><div class="row"><span class="mut sm">Added to the amount the customer pays</span><b class="num slab" style="font-size:22px" id="gv">'+st.gas.toFixed(1)+'%</b></div><input type="range" id="gr" min="0" max="10" step="0.1" value="'+st.gas+'" aria-label="Gas fee percent"><button class="btn sm" data-act="saved" style="justify-self:start">Save gas fee</button></div>'+
 '<div class="sect"><h2>Crypto ready to send</h2>'+[['USDT','48,200.00',80],['USDC','31,750.00',55],['ETH','6.4200',30]].map(x=>'<div style="display:grid;gap:4px"><div class="row sm"><span>'+x[0]+'</span><b class="num">'+x[1]+'</b></div><div class="bar2"><i style="width:'+x[2]+'%"></i></div></div>').join('')+'</div></div>'+
 '<div class="sect"><h2>Recent orders</h2><div class="scroll"><table><thead><tr><th>Time</th><th>Customer</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>'+[['4 min','Ada Obi','₦50,000 → 31.4465 USDT','processing'],['5 hr','Tunde Bello','₦1,200,000 → 0.229095 ETH','completed'],['7 hr','Ibrahim Musa','₦45,000 → 28.3197 USDC','failed']].map(r=>'<tr><td class="mut">'+r[0]+'</td><td>'+r[1]+'</td><td class="num">'+r[2]+'</td><td><span class="pill '+r[3]+'">'+r[3][0].toUpperCase()+r[3].slice(1)+'</span></td><td>'+(r[3]==='failed'?'<button class="btn sec sm" data-act="saved">Retry payout</button>':'')+'</td></tr>').join('')+'</tbody></table></div></div>'+
 '<div class="sect"><h2>What changed in this account</h2><div class="list">'+[['Margin changed from 2.0% to 2.5%','Admin · 2 hr ago'],['Identity approved for Tunde Bello','Admin · 5 hr ago'],['Payout retried for bgx_c40a7712fe','Admin · yesterday']].map(x=>'<div class="row sm" style="padding:8px 0"><span>'+x[0]+'</span><span class="mut xs">'+x[1]+'</span></div>').join('')+'</div></div>','Admin overview',true)};


/* ===== Preview 3: definitions ===== */
const LEGAL=['terms','privacy','fees'];
const usd=n=>String(Math.round(n/COINS.USDT.r*10)/10);
IC.inbox='M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13l3.5 7v6a2 2 0 01-2 2H4a2 2 0 01-2-2v-6z';
IC.users='M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8';
IC.cog='M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z';
const WARNI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0zM12 9v4M12 17h.01"/></svg>';

Object.assign(st,{minSwap:3200,kyc:'pending',sus:false,pause:false,maint:false,maintMsg:'',net:'ethereum',alerts:[],tfa:false,install:true,refReward:0,
 nets:{ethereum:true,tron:true,bsc:true},lims:{none:[100000,300000],pending:[100000,300000],verified:[5000000,20000000]},used:50000,sel:null,usel:null,uflt:'All',uq:'',rfl:'All',push:false,
 pub:{terms:false,privacy:false,fees:false},recs:false,setupDone:false,notesBy:{u5:[{b:'Suspended: ID photo did not match the name. Asked to send a new one.',w:'2 days ago'}]},log:[{x:'Margin changed from 2.0% to 2.5%',w:'Admin · 2 hr ago'},{x:'Identity approved for Tunde Bello',w:'Admin · 5 hr ago'},{x:'Payout retried for bgx_c40a7712fe',w:'Admin · yesterday'}]});
st.prefs.support=true;
PREFS.push(['support','Support replies','When we reply to a report you sent.']);
NK['Money returned']='failed';NK['We replied to your report']='support';
STL.refunded='Refunded';
SWAPS.push({id:'e',t:'USDT',fiat:20000,got:'12.5786',when:'4 days ago',st:'completed',ref:'bgx_55aa31c9e0',addr:'0x71C7…8976F',hash:'0x9a1c…52be'});
NOTES.splice(2,0,{k:'Rate alert: USDT',b:'USDT is now ₦1,612, above your ₦1,600 alert.',w:'3 hr ago',r:1});
function addNote(k,b){NOTES.unshift({k:k,b:b,w:'Just now'});st.unread=true}
function logit(x){st.log.unshift({x:x,w:'Admin · just now'})}

/* networks */
const NETS={
 ethereum:{n:'Ethereum',s:'Ethereum',t:['USDT','USDC','ETH'],re:/^0x[0-9a-fA-F]{40}$/,hint:'It starts with 0x and has 42 characters.',warn:'Send only to a wallet on the Ethereum network.',ph:'0x…',sample:'0x71C7656EC7ab88b098defB751B7401B5f6d8976F'},
 tron:{n:'Tron (TRC20)',s:'Tron',t:['USDT'],re:/^T[1-9A-HJ-NP-Za-km-z]{33}$/,hint:'It starts with T and has 34 characters.',warn:'Send only to a Tron (TRC20) address.',ph:'T…',sample:'TQrY8tryqsYVCYS3MFbtffiPp2ccyn4STm'},
 bsc:{n:'BNB Smart Chain (BEP20)',s:'BNB Chain',t:['USDT','USDC'],re:/^0x[0-9a-fA-F]{40}$/,hint:'It starts with 0x and has 42 characters.',warn:'Send only to a BNB Smart Chain (BEP20) address. It looks the same as an Ethereum address, so check your wallet network.',ph:'0x…',sample:'0x9a3B5c1D2e4F60718293a4B5c6D7e8F901a2B3c4'}};
const netsFor=tok=>Object.keys(NETS).filter(k=>st.nets[k]&&NETS[k].t.includes(tok));
function fixNet(){const l=netsFor(st.tok);if(!l.includes(st.net)){st.net=l[0]||'ethereum';st.addr=''}}
const addrOk=a=>NETS[st.net].re.test(a);
const addrBad=()=>'That does not look like a '+NETS[st.net].n+' address. '+NETS[st.net].hint;
function netTabs(){return '<div class="tabs" role="tablist" aria-label="Network">'+netsFor(st.tok).map(k=>'<button role="tab" data-act="net" data-v="'+k+'" aria-selected="'+(st.net===k)+'">'+NETS[k].s+'</button>').join('')+'</div>'}

/* service state and limits */
function rateStale(){return st.rate.mode==='auto'&&Math.floor((Date.now()-st.rate.updated)/60000)>=15}
function svcState(){return st.maint?'maintenance':(st.pause||rateStale())?'paused':'ok'}
function svcBanner(){const s=svcState();if(s==='ok')return '';const t=s==='maintenance'?(st.maintMsg||'We are doing maintenance. Back shortly.'):'Rates are updating. Try again in a few minutes.';return '<div class="banner" role="status">'+WARNI+'<span><b>'+(s==='maintenance'?'Maintenance. ':'Swaps are paused. ')+'</b>'+esc(t)+'</span></div>'}
function lim(){return st.lims[st.kyc==='rejected'?'none':st.kyc]}
function limitMsg(){if(st.sus)return 'This account is on hold. Contact support to find out why.';const l=lim(),p=l[0],d=l[1],rem=Math.max(d-st.used,0);
 if(st.amt>0&&st.amt<st.minSwap)return 'The smallest swap is '+ngn(st.minSwap)+'.';
 if(st.amt>p)return 'The most you can swap at once is '+ngn(p)+(st.kyc==='verified'?'.':'. Verify your identity to raise it.');
 if(st.amt>rem)return 'You can swap '+ngn(rem)+' more today. The limit resets at midnight, Lagos time.';return ''}
function navBdg(k){if(k==='leads'){const n=LEADS.filter(l=>l.status==='new').length;return n?'<span class="bdg">'+n+'</span>':''}if(k==='reports'){const n=allReports().filter(r=>r.status==='open').length;return n?'<span class="bdg">'+n+'</span>':''}return ''}

/* reports */
const SEEDREP=[
 {ref:'BGX-3C1A-90DE',who:'Tunde Bello',cat:'Amount looks wrong',when:'2 hr ago',msg:'I paid ₦1,200,000 but the ETH I received is less than the quote showed.',tx:'bgx_2b8e55a14c',status:'open',replies:[]},
 {ref:'BGX-71F2-AA06',who:'Chioma Eze',cat:'Paid, nothing arrived',when:'Yesterday',msg:'I paid yesterday evening and my USDT has not arrived yet.',tx:'bgx_88c1d0e7a2',status:'in_progress',replies:[{from:'admin',body:'Thanks Chioma. We are checking the payout now.',when:'Yesterday'}]},
 {ref:'BGX-0B9D-4E13',who:'Ibrahim Musa',cat:'Swap failed',when:'3 days ago',msg:'My swap failed. Where is my money?',tx:'bgx_3fa9b412c6',status:'resolved',replies:[{from:'admin',body:'We retried your swap and it went through. Your USDC is in your wallet.',when:'3 days ago'}]}];
function allReports(){return st.reports.concat(SEEDREP)}
const RSTAT={open:'Open',in_progress:'In progress',resolved:'Resolved'};
function rptRow(r){const S={open:'Received',in_progress:'In progress',resolved:'Resolved'},last=r.replies&&r.replies.length?r.replies[r.replies.length-1]:null;
 return '<div style="padding:12px 14px;display:grid;gap:8px"><div class="row"><span><b class="num">'+r.ref+'</b><span class="xs mut" style="display:block">'+esc(r.cat)+' · '+r.when+'</span></span><span class="pill '+r.status+'">'+S[r.status]+'</span></div>'+(last?'<div class="bub" style="max-width:none"><small>Bullgates support · '+last.when+'</small>'+esc(last.body)+'</div>':'')+'</div>'}

/* orders (admin) */
const ORDERS=[
 {id:'o1',t:'4 min',who:'Ada Obi',amt:'₦50,000 → 31.4465 USDT',fiat:50000,st:'processing',sw:'a'},
 {id:'o2',t:'5 hr',who:'Tunde Bello',amt:'₦1,200,000 → 0.229095 ETH',fiat:1200000,st:'completed'},
 {id:'o3',t:'7 hr',who:'Ibrahim Musa',amt:'₦45,000 → 28.3197 USDC',fiat:45000,st:'failed'},
 {id:'o4',t:'2 days',who:'Ada Obi',amt:'₦45,000 → 28.3197 USDC',fiat:45000,st:'failed',sw:'d'}];
function refundHTML(o){return '<header><div><h2 id="rt">Refund '+ngn(o.fiat)+'?</h2><p class="sm mut">Customer: '+esc(o.who)+'</p></div><button class="x" data-act="x" aria-label="Close">'+X+'</button></header>'+
 '<div class="fld"><label for="rfr">Reason</label><select class="inp" id="rfr"><option>Network fee spiked</option><option>Payout could not be sent</option><option>Customer asked</option><option>Other</option></select></div>'+
 '<p class="sm mut">The money goes back to the card or bank the customer paid with, through Paystack. They get a notification and an email.</p>'+
 '<div class="acts"><button class="btn sec" data-act="x">Cancel</button><button class="btn" data-act="refgo" data-v="'+o.id+'">Refund '+ngn(o.fiat)+'</button></div>'}

/* users (admin) */
const USERS=[
 {id:'u1',n:'Ada Obi',e:'ada@gmail.com',ph:'+234 803 123 4567',st:'Lagos',j:'12 Dec 2026',kyc:'pending',sus:false,sw:5,vol:'₦1.5M',rp:1},
 {id:'u2',n:'Tunde Bello',e:'tunde.bello@yahoo.com',ph:'+234 908 555 0142',st:'Oyo',j:'3 Dec 2026',kyc:'verified',sus:false,sw:9,vol:'₦6.8M',rp:1},
 {id:'u3',n:'Chioma Eze',e:'chioma.eze@gmail.com',ph:'+234 701 222 0381',st:'Enugu',j:'8 Dec 2026',kyc:'pending',sus:false,sw:2,vol:'₦210,000',rp:1},
 {id:'u4',n:'Ibrahim Musa',e:'ibrahim.musa@gmail.com',ph:'+234 812 777 0950',st:'Kano',j:'1 Dec 2026',kyc:'none',sus:false,sw:3,vol:'₦155,000',rp:1},
 {id:'u5',n:'Femi Adebayo',e:'femi.a@outlook.com',ph:'+234 805 310 7764',st:'Ogun',j:'28 Nov 2026',kyc:'rejected',sus:true,sw:1,vol:'₦90,000',rp:0}];
const ukyc=u=>u.id==='u1'?st.kyc:u.kyc,usus=u=>u.id==='u1'?st.sus:u.sus;
const KL={verified:'Verified',pending:'In review',none:'Not verified',rejected:'Rejected'};
function upill(u){return usus(u)?'<span class="pill hold">On hold</span>':'<span class="pill '+ukyc(u)+'">'+KL[ukyc(u)]+'</span>'}
function ulist(){const q=st.uq.trim().toLowerCase();return USERS.filter(u=>(st.uflt==='All'||(st.uflt==='Needs review'&&ukyc(u)==='pending')||(st.uflt==='On hold'&&usus(u)))&&(!q||(u.n+' '+u.e).toLowerCase().includes(q)))}
function susHTML(u){return '<header><div><h2 id="rt">Put '+esc(u.n)+' on hold?</h2><p class="sm mut">They cannot lock rates or swap until you restore the account.</p></div><button class="x" data-act="x" aria-label="Close">'+X+'</button></header><div class="fld"><label for="sr">Reason (private, only admins see it)</label><textarea class="inp" id="sr" rows="3" maxlength="300"></textarea><span class="err" id="sre" role="alert" hidden style="color:var(--bad);font-size:12px">Add a reason so the next admin knows why.</span></div><div class="acts"><button class="btn sec" data-act="x">Cancel</button><button class="btn" data-act="susgo" data-v="'+u.id+'">Put on hold</button></div>'}

/* misc ui */
function qr(seed){let s=seed,n=21,cells='';const r=()=>{s=(s*16807+11)%2147483647;return s/2147483647};
 const fin=(x,y)=>'<rect x="'+x+'" y="'+y+'" width="7" height="7" fill="#140D07"/><rect x="'+(x+1)+'" y="'+(y+1)+'" width="5" height="5" fill="#fff"/><rect x="'+(x+2)+'" y="'+(y+2)+'" width="3" height="3" fill="#140D07"/>';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){if((x<8&&y<8)||(x>12&&y<8)||(x<8&&y>12))continue;if(r()>.5)cells+='<rect x="'+x+'" y="'+y+'" width="1" height="1"/>'}
 return '<svg viewBox="0 0 21 21" role="img" aria-label="Authenticator QR code" shape-rendering="crispEdges"><g fill="#140D07">'+cells+'</g>'+fin(0,0)+fin(14,0)+fin(0,14)+'</svg>'}
function dl(name,rows){const csv=rows.map(r=>r.map(c=>{c=String(c);if(/^[=+\-@]/.test(c))c="'"+c;return '"'+c.replace(/"/g,'""')+'"'}).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
function swt(act,v,on,label,dis){return '<button class="tgl" role="switch" aria-checked="'+on+'" aria-label="'+label+'" data-act="'+act+'" data-v="'+v+'"'+(dis?' disabled':'')+'><i></i></button>'}
function legalLinks(){return '<div class="legalf"><button class="lnk" data-go="terms">Terms</button><button class="lnk" data-go="privacy">Privacy</button><button class="lnk" data-go="fees">Fees</button></div>'}
const rateFor=s=>ngn(Math.round(s.fiat/parseFloat(s.got)));
function receiptHTML(s){const no=s.rno||('BGX-R-'+String(1000+s.id.charCodeAt(0)*7).slice(-6).padStart(6,'0'));
 return '<header><div><h2 id="rt">Receipt</h2><p class="sm mut num">'+no+'</p></div><button class="x" data-act="x" aria-label="Close">'+X+'</button></header>'+
 '<div class="ledger"><div><span>Status</span><span class="pill completed">Completed</span></div><div><span>You paid</span><b class="num">'+ngn(s.fiat)+'</b></div><div><span>You received</span><b class="num">'+s.got+' '+s.t+'</b></div><div><span>Rate</span><span class="num">'+rateFor(s)+' / '+s.t+'</span></div><div><span>Network</span><span>Ethereum</span></div><div><span>Wallet</span><span class="num">'+s.addr+'</span></div><div><span>Transaction</span><span class="num">'+(s.hash||'')+'</span></div><div><span>Reference</span><span class="num">'+s.ref+'</span></div><div><span>Date</span><span>'+s.when+'</span></div></div>'+
 '<div class="acts"><button class="btn sec" data-act="x">Close</button><button class="btn" data-act="rcpdl">Print or save PDF</button></div>'}

/* legal pages */
const LG={
 terms:{t:'Terms of Service',s:[
  ['Who we are','Bullgates Exchange is run by Bullgates. These terms are the agreement between you and us when you use the site or app.'],
  ['Your account','You must be 18 or older. Give us true details, keep your password and codes private, and use one account only. You are responsible for what happens on your account.'],
  ['How a swap works','You pay in Naira. We send crypto to the wallet address and network you choose. The rate you lock is held for 1 minute. Crypto transfers cannot be reversed, so check the address and the network before you pay.'],
  ['Limits and identity checks','Your limits are shown on the Fees page and in your Profile. We may ask you to verify your identity, and we may pause or refuse a swap to follow the law or protect customers.'],
  ['If a swap fails','If we cannot send your crypto, we return your Naira through Paystack. Your bank decides how long it takes to show.'],
  ['What you must not do','Do not use Bullgates Exchange for fraud, money laundering, or with money that is not yours. Do not try to break or misuse the service.'],
  ['Our responsibility','We are not responsible for crypto you send to a wrong address or network that you gave us. Other limits on our responsibility follow Nigerian law.'],
  ['Changes and contact','We may update these terms and will tell you in the app before big changes start. Questions: bullgatesgroup@gmail.com or WhatsApp +234 702 528 5501.']]},
 privacy:{t:'Privacy Policy',s:[
  ['What we collect','Your name, email, phone number, date of birth, state and address. Your wallet addresses and swap history. Sign-in and device details that help us spot misuse.'],
  ['Why we collect it','To run your swaps, check your identity, keep your account safe, help you recover it, answer your reports, and meet legal duties.'],
  ['Who we share it with','Paystack, to take your payment and return money. Our database and hosting providers, who store it for us. Our email provider, to send you messages. Authorities, when the law requires it. We do not sell your data.'],
  ['How long we keep it','As long as your account is open and for the time the law requires after that.'],
  ['Your choices','Change your details in Profile. Turn email and push notifications on or off. Ask us to delete your account. Some records must stay for legal reasons.'],
  ['How we protect it','Connections are encrypted. Only staff who need it can see customer data, and admin sign-in needs a second code.'],
  ['Contact','bullgatesgroup@gmail.com or WhatsApp +234 702 528 5501.']]},
 fees:{t:'Fees and limits',s:[
  ['Our fee is in the rate','The rate you see on the swap screen already includes our fee. The total you see before you pay is everything you pay.'],
  ['Network fees','A gas fee, shown as a percentage, is added to your amount. It is already in the total you pay.'],
  ['Failed swaps','If a swap fails, we retry it. You do not pay again.'],
  ['Your limits','These depend on your verification status. They reset at midnight, Lagos time.']]}};
function feeTable(){const L=st.lims;return '<div class="box pad"><div class="lims"><span class="h"></span><span class="h">Per swap</span><span class="h">Per day</span>'+[['Not verified','none'],['In review','pending'],['Verified','verified']].map(x=>'<b>'+x[0]+'</b><span class="num">'+ngn(L[x[1]][0])+'</span><span class="num">'+ngn(L[x[1]][1])+'</span>').join('')+'</div><p class="sm mut" style="margin-top:10px">The smallest swap is '+ngn(st.minSwap)+'.</p></div>'}
function legal(slug){const d=LG[slug];
 return '<div class="legal"><header class="lh"><button class="lnk" data-act="back">Back</button>'+brand()+'</header><article>'+(st.pub[slug]?'':'<div class="msg">Draft. Not live yet. A Nigerian lawyer must review this text before launch.</div>')+'<h1>'+d.t+'</h1><p class="xs mut">Version 1</p>'+d.s.map(x=>'<h2>'+x[0]+'</h2><p>'+x[1]+'</p>'+(slug==='fees'&&x[0]==='Your limits'?feeTable():'')).join('')+
 '<nav class="legalnav" aria-label="Legal pages">'+LEGAL.filter(k=>k!==slug).map(k=>'<button class="lnk" data-go="'+k+'">'+LG[k].t+'</button>').join('')+'</nav></article></div>'}
V.terms=()=>legal('terms');V.privacy=()=>legal('privacy');V.fees=()=>legal('fees');

/* alerts */
function alertsBox(){const c=COINS[st.tok],def=Math.round(c.r*1.02/(st.tok==='ETH'?1000:10))*(st.tok==='ETH'?1000:10);
 return '<div class="sect"><h2>Rate alerts</h2><div class="box pad" style="display:grid;gap:12px"><div class="grid2"><div class="fld"><label for="ad">Tell me when '+st.tok+'</label><select class="inp" id="ad"><option value="above">Goes above</option><option value="below">Drops below</option></select></div><div class="fld"><label for="at">Price (₦)</label><input class="inp" id="at" inputmode="decimal" value="'+def.toLocaleString('en-NG')+'"></div></div><button class="btn sec sm" data-act="aadd" style="justify-self:start">Set alert</button>'+
 (st.alerts.length?'<div class="list">'+st.alerts.map(a=>'<div class="row sm" style="padding:8px 0"><span>'+a.tok+' '+(a.dir==='above'?'goes above':'drops below')+' <b class="num">'+ngn(a.target)+'</b></span><button class="lnk xs" data-act="adel" data-v="'+a.id+'">Delete</button></div>').join('')+'</div>':'<p class="xs mut">No alerts yet.</p>')+
 '<p class="xs mut">We tell you in the app, and by push if it is on. You can have 5 alerts at most.</p></div></div>'}

/* customer screens */
function installBox(){return '<div class="inst box"><span class="crest-s" aria-hidden="true"></span><div><b>Install Bullgates Exchange</b><div class="xs mut">Add it to your home screen to open it in one tap and get alerts.</div></div><div class="acts"><button class="btn sm" data-act="inst">Install</button><button class="btn sec sm" data-act="instx">Not now</button></div></div>'}
function limitCard(){const l=lim(),p=l[0],d=l[1],rem=Math.max(d-st.used,0),pct=Math.min(100,Math.round(st.used/d*100)),k=st.kyc;
 return '<div class="sect"><h2>Your limits</h2><div class="box pad" style="display:grid;gap:10px"><div class="row"><span class="mut sm">Per swap</span><b class="num">'+ngn(p)+'</b></div><div class="row"><span class="mut sm">Per day</span><b class="num">'+ngn(d)+'</b></div><div class="bar2"><i style="width:'+pct+'%"></i></div><p class="xs mut">Used today '+ngn(st.used)+'. You can swap '+ngn(rem)+' more. Resets at midnight, Lagos time.</p>'+
 (k==='verified'?'':'<p class="xs mut">'+(k==='pending'?'Your identity check is in review. After approval the limits rise to '+ngn(st.lims.verified[0])+' per swap and '+ngn(st.lims.verified[1])+' per day.':'Verify your identity to raise your limits.')+'</p>')+
 '<button class="btn sec sm" data-go="profile" style="justify-self:start">'+(k==='verified'?'View profile':'View verification')+'</button></div></div>'}
V.home=()=>shell('home','<div class="sect"><div class="row"><h2>Live rates</h2>'+liveBadge()+'</div>'+rates()+'</div>'+
 '<div class="split" style="grid-template-columns:minmax(0,1fr) minmax(0,300px)"><div class="sect"><div class="row"><h2>Recent swaps</h2><button class="lnk sm" data-go="activity">See all</button></div><div class="list">'+swapRows(SWAPS.slice(0,3))+'</div></div>'+limitCard()+'</div>','Home');

V.swap=()=>{const c0=COINS[st.tok],c=st.locked?Object.assign({},c0,{r:st.lockRate||c0.r}):c0,d=st.tok==='ETH'?6:4,rcv=(st.locked&&st.quote)?Number(st.quote.cryptoAmount):Math.floor(st.amt/c.r*Math.pow(10,d))/Math.pow(10,d),N=NETS[st.net],ok=addrOk(st.addr),lm=limitMsg(),blocked=!!lm||svcState()!=='ok';
 const form=st.locked?'<div class="msg ok" id="lockmsg">Rate locked at <b class="num">'+ngn(c.r)+'</b> per '+st.tok+'. Pay within <b class="num" id="cd">1:00</b>.</div><div class="ledger box pad"><div><span>Gas fee</span><span>'+st.gas+'%</span></div><div><span>Total to pay</span><b class="num">'+ngn(payTotal(st.amt))+'</b></div><div><span>You receive</span><b class="num">'+rcv.toLocaleString('en-US',{maximumFractionDigits:6})+' '+st.tok+'</b></div><div><span>Network</span><span>'+N.n+'</span></div><div><span>To wallet</span><span class="num" style="font-family:ui-monospace,Menlo,monospace;font-size:12px;color:rgb(var(--fg))">'+esc(st.addr.slice(0,8)+'…'+st.addr.slice(-6))+'</span></div></div><button class="btn full" data-act="pay">Pay '+ngn(payTotal(st.amt))+'</button><button class="btn sec full" data-act="unlock">Change amount</button>'
 :'<div class="fld"><label for="amt">Amount</label><div class="amt"><span>₦</span><input id="amt" inputmode="numeric" autocomplete="off" value="'+st.amt.toLocaleString('en-NG')+'"></div><div class="chips">'+[10000,50000,100000].map(n=>'<button data-act="chip" data-v="'+n+'">₦'+n/1000+'k</button>').join('')+'</div></div>'+
  '<div class="fld"><span class="lab">You receive</span>'+coinTabs()+'<div class="recv"><span class="mut">Estimated</span><b class="num" id="rcv">'+rcv.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:d})+' '+st.tok+'</b></div></div>'+
  '<div class="fld"><span class="lab">Network</span>'+netTabs()+'</div>'+
  '<div class="fld"><label for="addr">Wallet address</label><div class="addr"><input class="inp" id="addr" spellcheck="false" autocomplete="off" placeholder="'+N.ph+'" value="'+esc(st.addr)+'"><button type="button" data-act="paste" aria-label="Paste address">'+ico('paste')+'</button></div><div class="msg'+(st.addr&&ok?' ok':'')+'" id="am" '+(st.addr?'':'hidden')+'>'+(ok?'Valid '+N.n+' address. '+N.warn:addrBad())+'</div><span class="hint" id="nw">'+N.warn+'</span></div>'+
  '<div class="msg bad" id="lim" role="alert"'+(lm?'':' hidden')+'>'+esc(lm)+'</div>'+
  '<div class="ledger"><div><span>Rate<span class="live sm"><i></i>Live</span></span><span class="num" id="rt">1 '+st.tok+' = '+ngn(c.r)+'</span></div><div><span>Gas fee</span><span>'+st.gas+'%</span></div><div><span>Total to pay</span><b class="num" id="tot">'+ngn(payTotal(st.amt))+'</b></div><div><span>Rate held for</span><span>'+Math.round(((st.quote&&st.quote.ttlSeconds)||st.ttl||120)/60*10)/10+' min</span></div></div>'+
  '<button class="btn full" data-act="lock" id="lockbtn"'+(blocked?' disabled':'')+'>Lock rate</button>'+(svcState()!=='ok'?'<p class="xs mut">Locking is paused until rates are back.</p>':'')+'<p class="xs mut">Crypto transfers cannot be reversed. Check the address and the network before you pay.</p>';
 return shell('swap','<div class="split"><div class="sect" style="gap:14px">'+form+'</div><div class="sect" style="gap:24px"><div class="sect"><div class="row"><h2>'+st.tok+' price</h2>'+rangeTabs()+'</div><div class="box pad">'+chart(st.tok,st.range)+'</div>'+mkt()+'</div>'+alertsBox()+'</div></div>','Swap')};

V.activity=()=>{const f=st.flt,list=SWAPS.filter(s=>f==='All'||(f==='Completed'&&s.st==='completed')||(f==='Pending'&&s.st==='processing')||(f==='Failed'&&(s.st==='failed'||s.st==='refunded')));
 return shell('activity','<div class="fl" style="justify-content:space-between;max-width:640px"><div class="tabs" role="tablist" aria-label="Filter">'+['All','Completed','Pending','Failed'].map(x=>'<button role="tab" data-act="flt" data-v="'+x+'" aria-selected="'+(f===x)+'">'+x+'</button>').join('')+'</div><button class="btn sec sm" data-act="csv">Export CSV</button></div><div class="list" style="max-width:640px">'+(list.length?swapRows(list):'<p class="mut" style="padding:24px 0">No swaps here yet.</p>')+'</div>','Activity')};

function pushRow(){return ''}
function kycSec(){const k=st.kyc,P={pending:['pending','In review','Swap limit is '+ngn(st.lims.pending[0])+' now. It becomes '+ngn(st.lims.verified[0])+' after approval.'],verified:['verified','Verified','Your limits are '+ngn(st.lims.verified[0])+' per swap and '+ngn(st.lims.verified[1])+' per day.'],rejected:['rejected','Needs attention','We could not verify your details. Contact support and we will help.'],none:['none','Not verified','Verify your identity to raise your limits.']}[k];
 return '<section class="sect"><h2>Identity verification</h2><div class="row"><span class="mut">Status</span><span class="pill '+P[0]+'">'+P[1]+'</span></div><div class="bar2"><i style="width:'+(k==='verified'?100:k==='pending'?50:10)+'%"></i></div><p class="sm mut">'+P[2]+'</p></section>'}
function secSec(){return '<section class="sect"><h2>Security</h2><div class="box list"><div class="prow2"><span><b>Other devices</b><span class="xs mut" style="display:block">Log out everywhere except here if you lost a phone or used a shared one.</span></span><button class="btn sec sm" data-act="others">Log out others</button></div></div></section>'}
function refSec(){const code=st.refCode||'…',rw=st.refReward;return '<section class="sect"><h2>Invite friends</h2><div class="box pad" style="display:grid;gap:12px"><p class="sm">'+(rw>0?'You earn <b class="num">'+ngn(rw)+'</b> when a friend you invite completes their first swap.':'Share your code with friends who want to swap.')+'</p><div class="row"><span class="num" style="font:600 18px ui-monospace,Menlo,monospace;letter-spacing:.08em">'+code+'</span><button class="btn sec sm" data-act="copyref">Copy link</button></div><div class="ledger"><div><span>Friends joined</span><b class="num">'+(st.refJoined||0)+'</b></div><div><span>Friends who swapped</span><b class="num">'+(st.refSwapped||0)+'</b></div>'+(rw>0?'<div><span>Earned so far</span><b class="num">'+ngn(rw)+'</b></div>':'')+'</div></div></section>'}
V.profile=()=>shell('profile','<div style="display:grid;gap:28px;max-width:560px"><section class="sect"><h2>Personal details</h2><div class="grid2"><div class="fld"><label for="pn">Full name</label><input class="inp" id="pn" value=""></div><div class="fld"><label for="pd">Date of birth</label><input class="inp" id="pd" type="date" value=""></div></div><div class="grid2"><div class="fld"><label for="pp">Phone</label><input class="inp" id="pp" type="tel" value=""></div><div class="fld"><label for="ps">State</label><select class="inp" id="ps">'+STATES.map(s=>'<option'+(s==='Lagos'?' selected':'')+'>'+s+'</option>').join('')+'</select></div></div><div class="fld"><label for="pa">Address</label><input class="inp" id="pa" placeholder="Street, city"></div><p class="xs mut">Your name and date of birth lock once your identity is verified.</p><button class="btn" data-act="saved" style="justify-self:start">Save changes</button></section>'+
 '<section class="sect"><h2>Sign in</h2><div class="kv list"><div><span>Email</span><span>'+(st.userEmail||'')+'</span><span class="pill verified">Confirmed</span></div><div><span>Google</span><span>'+(st.google?'Connected':'Not connected')+'</span></div><div><span>Password</span><span></span><button class="lnk sm" data-go="forgot">Reset password</button></div></div></section>'+
 secSec()+kycSec()+
 '<section class="sect"><h2>Notifications</h2><p class="sm mut">Everything shows in the app. Turn on email or push to get it elsewhere too.</p>'+pushRow()+'</section>'+notifSec().replace('<section class="sect"><h2>Notifications</h2><p class="sm mut">Everything shows in the app. Turn on email to get it in your inbox too.</p>','<section class="sect"><h2 style="font-size:14px">Email</h2>')+
 refSec()+
 '<section class="sect"><h2>Recent wallets</h2><div class="list">'+(st.wallets&&st.wallets.length?st.wallets.map(w=>'<div class="row" style="padding:8px 0"><span class="num" style="font-family:ui-monospace,Menlo,monospace;font-size:13px">'+esc(w.a)+'</span><span class="mut xs">'+esc(w.n)+'</span></div>').join(''):'<p class="xs mut">Wallets you swap to will show here.</p>')+'</div></section>'+
 '<section class="sect"><h2>About</h2>'+legalLinks().replace('legalf','chrow')+'</section></div>','Profile');

/* admin 2FA screens */
V.alogin=()=>authShell('<div><h1>Admin sign in</h1><p class="mut" style="margin-top:4px">Staff only. You will need a code from your authenticator app.</p></div><div class="fld"><label for="ae">Email</label><input class="inp" id="ae" type="email" autocomplete="username" value="admin@bullgates.ng"></div>'+pwf('ap','Password')+btn('Continue','a2fa')+'<p class="foot"><button class="lnk" data-go="login">Back to customer log in</button></p>',true);
V.a2fa=()=>authShell('<div><h1>Enter your code</h1><p class="mut" style="margin-top:4px">'+(st.recs?'Type one of your 8-character recovery codes. Each works once.':'Open your authenticator app and type the 6 digits it shows for Bullgates Exchange.')+'</p></div><div class="fld"><label for="otp">'+(st.recs?'Recovery code':'6-digit code')+'</label><input class="inp'+(st.recs?'':' otp')+'" id="otp" '+(st.recs?'autocomplete="off" maxlength="9" placeholder="XXXX-XXXX"':'inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"')+'><span class="hint" id="oh" role="alert">After 5 wrong tries, sign-in locks for 15 minutes.</span></div><button class="btn full" data-act="otp" id="otpb">Verify and sign in</button><p class="foot"><button class="lnk" data-act="recs">'+(st.recs?'Use my authenticator app':'Use a recovery code')+'</button></p><p class="foot"><button class="lnk" data-go="alogin">Back</button></p>',true);
V.a2setup=()=>authShell(st.setupDone?'<div><h1>Save your recovery codes</h1><p class="mut" style="margin-top:4px">If you lose your phone, each code lets you in once. We show them only now. Keep them somewhere safe, not on this device.</p></div><div class="codes">'+['K7QM-2XPD','9TLA-VC4R','H3ZN-8WYB','M5EF-Q6UJ','X2DS-7GKT','R8CP-4NHA','W6YV-J3BE','T4UB-9MZL'].map(c=>'<span>'+c+'</span>').join('')+'</div><div class="chrow"><button class="btn sec sm" data-act="copycodes">Copy codes</button></div><label class="chk"><input type="checkbox" id="sv"> <span>I saved these codes.</span></label>'+btn('Finish','admin','sdone')
 :'<div><h1>Set up two-step login</h1><p class="mut" style="margin-top:4px">Admin accounts need this. It stops someone with your password from getting in.</p></div><div class="steps"><div><div class="numh"><i>1</i>Scan this code with an authenticator app</div><div class="qr">'+qr(42)+'</div><div class="secret">JBSW Y3DP EHPK 3PXP</div></div><div><div class="numh"><i>2</i>Type the 6 digits the app shows</div><div class="fld"><label for="otp">6-digit code</label><input class="inp otp" id="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"><span class="hint" id="oh" role="alert"></span></div></div></div><button class="btn full" data-act="setup2" id="otpb">Turn on</button>',true);

/* admin screens */
V.reports=()=>{const all=allReports(),f=st.rfl,L=all.filter(r=>f==='All'||RSTAT[r.status]===f),cur=all.find(r=>r.ref===st.sel);
 const list='<div class="sect ilist"><div class="tabs" role="tablist" aria-label="Filter" style="justify-self:start">'+['All','Open','In progress','Resolved'].map(x=>'<button role="tab" data-act="rfl" data-v="'+x+'" aria-selected="'+(f===x)+'">'+x+'</button>').join('')+'</div><div class="box">'+(L.length?L.map(r=>'<button class="irow" data-act="rsel" data-v="'+r.ref+'" aria-current="'+(st.sel===r.ref)+'"><span class="t">'+esc(r.who)+' · '+esc(r.cat)+'</span><span class="pill '+r.status+'">'+RSTAT[r.status]+'</span><span class="xs mut num">'+r.ref+'</span><span class="xs mut">'+r.when+'</span></button>').join(''):'<p class="mut sm" style="padding:16px">Nothing here. New reports show up in this list.</p>')+'</div></div>';
 let th;if(!cur)th='<div class="ithread box pad mut sm">Pick a report to read it and reply.</div>';else{
  th='<div class="ithread sect"><button class="lnk sm back-m" data-act="rback">Back to reports</button><div class="box pad" style="display:grid;gap:14px"><div class="row"><div><h2 class="num">'+cur.ref+'</h2><span class="xs mut">'+esc(cur.who)+' · '+cur.when+'</span></div><span class="pill '+cur.status+'">'+RSTAT[cur.status]+'</span></div><div class="ledger"><div><span>Category</span><span>'+esc(cur.cat)+'</span></div><div><span>Swap</span><span class="num">'+(cur.tx||(cur.sw?(SWAPS.find(q=>q.id===cur.sw)||{}).ref:'')||'Not about a swap')+'</span></div></div><div class="thread"><div class="bub"><small>'+esc(cur.who)+'</small>'+esc(cur.msg)+'</div>'+cur.replies.map(m=>'<div class="bub me"><small>Bullgates support · '+m.when+'</small>'+esc(m.body)+'</div>').join('')+'</div>'+
  (cur.status==='resolved'?'<div class="chrow"><button class="btn sec sm" data-act="rstat" data-v="open">Reopen</button></div>':'<div class="fld"><label for="rr">Your reply</label><textarea class="inp" id="rr" rows="3" maxlength="2000"></textarea></div><div class="chrow"><button class="btn sm" data-act="rsend" id="rsb">Send reply</button>'+(cur.status==='open'?'<button class="btn sec sm" data-act="rstat" data-v="in_progress">Mark in progress</button>':'')+'<button class="btn sec sm" data-act="rstat" data-v="resolved">Resolve</button></div><p class="xs mut">The customer gets a notification and an email with your reply.</p>')+'</div></div>'}
 return shell('reports','<div class="inbox'+(cur?' has':'')+'">'+list+th+'</div>','Reports',true)};

V.users=()=>{const L=ulist(),u=USERS.find(x=>x.id===st.usel);
 const list='<div class="sect ilist"><div class="hsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input class="inp" id="uq" type="search" placeholder="Search name or email" aria-label="Search users" autocomplete="off" value="'+esc(st.uq)+'"></div><div class="tabs" role="tablist" aria-label="Filter" style="justify-self:start">'+['All','Needs review','On hold'].map(x=>'<button role="tab" data-act="ufl" data-v="'+x+'" aria-selected="'+(st.uflt===x)+'">'+x+'</button>').join('')+'</div><div class="box" id="ul">'+ulrows(L)+'</div></div>';
 let th;if(!u)th='<div class="ithread box pad mut sm">Pick a customer to see their details.</div>';else{
  const k=ukyc(u),sw=u.id==='u1'?'<div class="list">'+SWAPS.slice(0,3).map(s=>'<div class="row sm" style="padding:8px 0"><span>'+s.got+' '+s.t+' <span class="mut xs">'+ngn(s.fiat)+'</span></span><span class="pill '+s.st+'">'+STL[s.st]+'</span></div>').join('')+'</div>':'<p class="sm mut">'+u.sw+' swaps, '+u.vol+' in total.</p>',nb=(st.notesBy[u.id]||[]);
  th='<div class="ithread sect"><button class="lnk sm back-m" data-act="uback">Back to customers</button><div class="box pad" style="display:grid;gap:16px"><div class="row"><div class="ph"><span class="av">'+u.n.split(' ').map(x=>x[0]).join('')+'</span><div><h2>'+esc(u.n)+'</h2><span class="xs mut">'+esc(u.e)+'</span></div></div>'+upill(u)+'</div>'+
  '<div class="ledger"><div><span>Phone</span><span class="num">'+u.ph+'</span></div><div><span>State</span><span>'+u.st+'</span></div><div><span>Joined</span><span>'+u.j+'</span></div><div><span>Swaps</span><span class="num">'+u.sw+' · '+u.vol+'</span></div><div><span>Reports</span><span class="num">'+u.rp+'</span></div></div>'+
  '<div class="chrow">'+(k==='pending'?'<button class="btn sm" data-act="kycok" data-v="'+u.id+'">Approve identity</button><button class="btn sec sm" data-act="kycno" data-v="'+u.id+'">Reject</button>':'')+(usus(u)?'<button class="btn sec sm" data-act="unsus" data-v="'+u.id+'">Restore account</button>':'<button class="btn sec sm" data-act="sus" data-v="'+u.id+'">Put on hold</button>')+'</div>'+
  '<div class="sect"><h2 style="font-size:14px">Recent swaps</h2>'+sw+'</div>'+
  '<div class="sect"><h2 style="font-size:14px">Private notes</h2>'+(nb.length?'<div class="list">'+nb.map(n=>'<div class="sm" style="padding:8px 0">'+esc(n.b)+'<div class="xs mut">Admin · '+n.w+'</div></div>').join('')+'</div>':'<p class="xs mut">No notes yet.</p>')+'<div class="fld"><label for="nt">Add a note</label><textarea class="inp" id="nt" rows="2" maxlength="1000"></textarea></div><button class="btn sec sm" data-act="nadd" data-v="'+u.id+'" style="justify-self:start">Save note</button><p class="xs mut">Customers never see notes.</p></div></div></div>'}
 return shell('users','<div class="inbox'+(u?' has':'')+'">'+list+th+'</div>','Customers',true)};
function ulrows(L){return L.length?L.map(u=>'<button class="irow" data-act="usel" data-v="'+u.id+'" aria-current="'+(st.usel===u.id)+'"><span class="t">'+esc(u.n)+'</span>'+upill(u)+'<span class="xs mut" style="grid-column:1/-1;overflow:hidden;text-overflow:ellipsis">'+esc(u.e)+'</span></button>').join(''):'<p class="mut sm" style="padding:16px">No customers match.</p>'}

V.asettings=()=>{const sv=svcState(),L=st.lims;
 const svcSec='<section class="sect"><h2>Service status</h2><div class="box list"><div class="prow2"><span><b>Pause new swaps</b><span class="xs mut" style="display:block">Customers see a notice and cannot lock rates.</span></span>'+swt('svc','pause',st.pause,'Pause new swaps')+'</div><div class="prow2"><span><b>Maintenance mode</b><span class="xs mut" style="display:block">Use this while you update the site.</span></span>'+swt('svc','maint',st.maint,'Maintenance mode')+'</div><div class="prow2" style="display:grid"><div class="fld"><label for="mmsg">Message for customers</label><input class="inp" id="mmsg" maxlength="140" placeholder="We are doing maintenance. Back shortly." value="'+esc(st.maintMsg)+'"></div></div></div><p class="sm">Right now: <span class="pill '+(sv==='ok'?'completed':'failed')+'">'+(sv==='ok'?'Taking swaps':sv==='maintenance'?'Maintenance':rateStale()?'Paused, rate is stale':'Paused by you')+'</span></p></section>';
 const limSec='<section class="sect"><h2>Swap limits</h2><div class="box pad" style="display:grid;gap:12px"><div class="lims"><span class="h"></span><span class="h">Per swap (₦)</span><span class="h">Per day (₦)</span>'+[['Not verified','none'],['In review','pending'],['Verified','verified']].map(x=>'<b>'+x[0]+'</b><input class="inp" id="l_'+x[1]+'_0" inputmode="numeric" value="'+L[x[1]][0].toLocaleString('en-NG')+'" aria-label="'+x[0]+' per swap"><input class="inp" id="l_'+x[1]+'_1" inputmode="numeric" value="'+L[x[1]][1].toLocaleString('en-NG')+'" aria-label="'+x[0]+' per day">').join('')+'</div><div class="fld"><label for="l_min">Smallest swap (₦)</label><input class="inp" id="l_min" inputmode="numeric" value="'+st.minSwap.toLocaleString('en-NG')+'"><span class="hint">About $'+usd(st.minSwap)+' at today\u2019s rate. Tiny swaps can cost more in payment fees than you earn on them.</span></div><span class="hint xs mut">The daily limit counts paid swaps from midnight to midnight, Lagos time.</span><button class="btn sm" data-act="lsave" style="justify-self:start">Save limits</button></div></section>';
 const netSec='<section class="sect"><h2>Networks</h2><div class="box list">'+Object.keys(NETS).map(k=>'<div class="prow2"><span><b>'+NETS[k].n+'</b><span class="xs mut" style="display:block">'+NETS[k].t.join(', ')+'</span></span>'+swt('nsw',k,st.nets[k],NETS[k].n,k==='ethereum')+'</div>').join('')+'</div><p class="xs mut">Turn a network on only when the payout wallet and worker for it are ready.</p></section>';
 const refSet='<section class="sect"><h2>Referral reward</h2><div class="box pad" style="display:grid;gap:10px"><div class="fld"><label for="rrw">Reward per friend (₦)</label><input class="inp" id="rrw" inputmode="numeric" value="'+st.refReward+'"><span class="hint">Paid to the person who invited them after the friend completes a first swap. Use 0 to turn referrals off.</span></div><button class="btn sm" data-act="rrsave" style="justify-self:start">Save reward</button></div></section>';
 const secAdm='<section class="sect"><h2>Your sign-in security</h2><div class="box list"><div class="prow2"><span><b>Two-step login</b><span class="xs mut" style="display:block">On since 12 Dec 2026</span></span><span class="pill verified">On</span></div><div class="prow2"><span><b>Recovery codes</b><span class="xs mut" style="display:block">'+st.codesLeft+' of 8 left</span></span><button class="btn sec sm" data-act="newcodes">Make new codes</button></div><div class="prow2"><span><b>Signed-in devices</b><span class="xs mut" style="display:block">This device · Chrome · Lagos</span></span><button class="btn sec sm" data-act="signall">Sign out all</button></div></div></section>';
 const lgSec='<section class="sect"><h2>Legal pages</h2><div class="box list">'+LEGAL.map(k=>'<div class="prow2"><span><b>'+LG[k].t+'</b><span class="xs mut" style="display:block">Version 1</span></span><span style="display:flex;gap:8px;align-items:center"><span class="pill '+(st.pub[k]?'completed':'pending')+'">'+(st.pub[k]?'Live':'Draft')+'</span><button class="btn sec sm" data-act="pub" data-v="'+k+'">'+(st.pub[k]?'Unpublish':'Publish')+'</button></span></div>').join('')+'</div><p class="xs mut">Publish only after a lawyer has reviewed the text.</p></section>';
 return shell('asettings','<div style="display:grid;gap:28px;max-width:600px">'+svcSec+limSec+netSec+refSet+secAdm+lgSec+'</div>','Settings',true)};
st.codesLeft=6;

V.admin=()=>{const m=st.margin,openR=allReports().filter(r=>r.status==='open').length;
 return shell('admin','<div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:16px"><div><span class="mut">Orders, last 24h</span><b class="num" style="font-size:22px">38</b></div><div><span class="mut">Completed volume</span><b class="num" style="font-size:22px">₦4.2M</b></div><div><span class="mut">Waiting to send</span><b class="num" style="font-size:22px">2</b></div><div><span class="mut">Profit today</span><b class="num" style="font-size:22px">₦102,400</b></div><div><span class="mut">Open reports</span><b class="num" style="font-size:22px">'+openR+'</b></div><div><span class="mut">New leads</span><b class="num" style="font-size:22px">'+LEADS.filter(l=>l.status==='new').length+'</b></div></div>'+
 rateCard()+'<div class="split" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)"><div class="sect"><h2>Profit margin</h2><div class="row"><span class="mut sm">Added on top of the market price</span><b class="num slab" style="font-size:22px" id="mv">'+m.toFixed(1)+'%</b></div><input type="range" id="mr" min="0" max="10" step="0.1" value="'+m+'" aria-label="Margin"><p class="sm mut" id="me">On a ₦100,000 swap you earn about <b class="num" style="color:rgb(var(--fg))">'+ngn(Math.round(100000*m/(100+m)))+'</b>.</p><button class="btn sm" data-act="saved" style="justify-self:start">Save margin</button><h2 style="margin-top:14px">Gas fee</h2><div class="row"><span class="mut sm">Added to the amount the customer pays</span><b class="num slab" style="font-size:22px" id="gv">'+st.gas.toFixed(1)+'%</b></div><input type="range" id="gr" min="0" max="10" step="0.1" value="'+st.gas+'" aria-label="Gas fee percent"><button class="btn sm" data-act="saved" style="justify-self:start">Save gas fee</button></div>'+
 '<div class="sect"><h2>Crypto ready to send</h2>'+[['USDT','48,200.00',80],['USDC','31,750.00',55],['ETH','6.4200',30]].map(x=>'<div style="display:grid;gap:4px"><div class="row sm"><span>'+x[0]+'</span><b class="num">'+x[1]+'</b></div><div class="bar2"><i style="width:'+x[2]+'%"></i></div></div>').join('')+'</div></div>'+
 '<div class="sect"><div class="row"><h2>Recent orders</h2><button class="btn sec sm" data-act="acsv">Export CSV</button></div><div class="scroll"><table><thead><tr><th>Time</th><th>Customer</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>'+ORDERS.map(r=>'<tr><td class="mut">'+r.t+'</td><td>'+r.who+'</td><td class="num">'+r.amt+'</td><td><span class="pill '+r.st+'">'+r.st[0].toUpperCase()+r.st.slice(1)+'</span></td><td>'+(r.st==='failed'?'<span style="display:flex;gap:6px"><button class="btn sec sm" data-act="saved">Retry payout</button></span>':'')+'</td></tr>').join('')+'</tbody></table></div></div>'+
 '<div class="sect"><h2>What changed in this account</h2><div class="list">'+st.log.slice(0,6).map(x=>'<div class="row sm" style="padding:8px 0"><span>'+esc(x.x)+'</span><span class="mut xs">'+x.w+'</span></div>').join('')+'</div></div>','Admin overview',true)};

/* ===== Landing page and leads ===== */
Object.assign(st,{lamt:50000,lfl:'All'});
const LEADS=[
 {id:'l1',kind:'classes',who:'Chika Obi',phone:'+234 803 555 0101',detail:'Forex · Online',msg:'',when:'1 hr ago',status:'new'},
 {id:'l2',kind:'logistics',who:'Kunle Ade',phone:'+234 805 555 0102',detail:'Lagos to Abuja',msg:'Move 20 boxes of fabric next week.',when:'Yesterday',status:'contacted'},
 {id:'l3',kind:'classes',who:'Mercy Okoro',phone:'+234 902 555 0103',detail:'Crypto · In person',msg:'',when:'3 days ago',status:'closed'}];
const LST={new:'New',contacted:'Contacted',closed:'Closed'},LPILL={new:'open',contacted:'in_progress',closed:'resolved'},LKIND={classes:'Classes',logistics:'Logistics'};
const kfmt=n=>n>=1000?'₦'+(n/1000)+'k':'₦'+n;
const waNum=p=>p.replace(/\D/g,'');

function lcalc(){const c=COINS[st.tok],d=st.tok==='ETH'?6:4,rcv=Math.floor(st.lamt/c.r*Math.pow(10,d))/Math.pow(10,d),low=st.lamt>0&&st.lamt<st.minSwap;
 return '<div class="lcalc box"><div class="row"><h2 style="font-size:15px">Bullgates Exchange</h2>'+liveBadge()+'</div><div class="fld"><label for="lamt">Amount</label><div class="amt"><span>₦</span><input id="lamt" inputmode="numeric" autocomplete="off" value="'+(st.lamt?st.lamt.toLocaleString('en-NG'):'')+'"></div><div class="chips">'+[st.minSwap,10000,50000,100000].map(n=>'<button data-act="lchip" data-v="'+n+'">'+kfmt(n)+'</button>').join('')+'</div></div>'+
 '<div class="fld"><span class="lab">You receive</span>'+coinTabs()+'<div class="recv"><span class="mut">About</span><b class="num" id="lrcv">'+rcv.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:d})+' '+st.tok+'</b></div></div>'+
 '<div class="msg bad" id="llow" role="alert"'+(low?'':' hidden')+'>The smallest swap is '+ngn(st.minSwap)+'.</div>'+
 '<div class="ledger"><div><span>Rate</span><span class="num" id="lrt">1 '+st.tok+' = '+ngn(c.r)+'</span></div><div><span>Gas fee</span><span>'+st.gas+'%</span></div><div><span>Total to pay</span><b class="num" id="ltot">'+ngn(payTotal(st.lamt))+'</b></div><div><span>Rate held for</span><span>'+Math.round(((st.quote&&st.quote.ttlSeconds)||st.ttl||120)/60*10)/10+' min</span></div></div>'+
 '<button class="btn full" data-go="signup">Lock my rate</button><p class="xs mut">You make a free account first. It takes a minute.</p></div>'}

function landFaq(){const it=[FAQ[0],FAQ[1],FAQ[3],['What is the smallest swap?','The smallest swap is '+ngn(st.minSwap)+', which is about $'+usd(st.minSwap)+' at today’s rate.'],FAQ[4]];
 return '<div class="faq box pad">'+it.map(q=>'<details><summary>'+q[0]+'</summary><p>'+q[1]+'</p></details>').join('')+'</div>'}

V.landing=()=>{const L=st.lims,c=COINS[st.tok],d=st.tok==='ETH'?6:4,ex=(Math.floor(50000/c.r*Math.pow(10,d))/Math.pow(10,d)).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:d});
 const LOCK='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';
 const NAV=[['exchange','Exchange'],['classes','Classes'],['logistics','Logistics'],['faq','Questions']],nb=NAV.map(n=>'<button data-act="lscroll" data-v="'+n[0]+'">'+n[1]+'</button>').join('');
 const IDX=[['01','Exchange','Buy crypto with Naira','exchange'],['02','Trading classes','Learn forex and crypto','classes'],['03','Logistics','Get something moved','logistics']].map(x=>'<button data-act="lscroll" data-v="'+x[3]+'"><i>'+x[0]+'</i><b>'+x[1]+'</b><span>'+x[2]+'</span></button>').join('');
 const WA='<a class="btn sec" href="https://wa.me/2347025285501" target="_blank" rel="noopener noreferrer">WhatsApp us</a>';
 return '<div class="land lx'+(st.menu?' menu-open':'')+'"><div class="scrim" data-act="menu"></div><header class="lh2"><div class="wrap"><button class="brandb" data-act="ltop" aria-label="Bullgates Group, back to top">'+brand('GROUP')+'</button><nav class="lnav" aria-label="Sections">'+nb+'</nav><div class="lauth"><button class="lnk" data-go="login">Log in</button><button class="btn sm" data-go="signup">Sign up</button></div>'+burger()+'</div><nav class="lchips" aria-label="Sections">'+nb+'</nav><nav class="lmenu" aria-label="Menu">'+nb+'<button class="btn" data-go="signup">Sign up</button><button class="btn sec" data-go="login">Log in</button></nav></header>'+
 '<main><div class="wrap"><section class="gate" id="top"><div class="gate-in"><div class="gcopy"><p class="eyebrow">Buy crypto with Naira · from $2</p><h1 class="ghead"><span class="ln">Naira in.</span><span class="ln">Crypto out.</span></h1><div class="orn2" aria-hidden="true"><i></i><b></b><i></i></div><p class="lead">Pay in Naira and get USDT, USDC or ETH in your own wallet. Look around and check today’s rates. Swapping opens when you log in.</p><div class="gcta"><button class="btn" data-go="login">Log in to swap</button><button class="btn sec" data-go="signup">Create a free account</button></div><ul class="facts"><li>Your rate is held for 1 minute after you lock it</li><li>A failed swap is retried. You do not pay again</li><li>Real people on WhatsApp, Monday to Saturday</li></ul></div>'+
 '<div><button class="gdoor" data-act="enter" aria-label="Enter the exchange. You will be asked to log in."><span class="gcrest crest" aria-hidden="true"></span><span class="gplate">'+LOCK+'<b>Enter the exchange</b><span>Log in to start swapping</span></span></button><p class="xs mut gcap">Tap the crest. Swapping opens when you log in.</p></div></div>'+
 '<div class="idx" role="group" aria-label="What Bullgates offers">'+IDX+'</div></section>'+
 '<section class="lsec svs" id="exchange"><div class="scol"><span class="num2">01</span><h2>Exchange</h2><p>Buy USDT, USDC or ETH with Naira. Look first. Swap once you are logged in.</p></div><div class="sbody rv"><div class="shot meet" role="img" aria-label="A presenter explaining a price chart to a team"></div><div><div class="row" style="margin-bottom:6px"><h3>Today’s rates</h3>'+liveBadge()+'</div><p class="sm mut" style="margin-bottom:12px">The price of one coin in Naira. You can look without an account.</p>'+rates()+'</div>'+
 '<div><h3 style="margin-bottom:14px">How it works</h3><div class="path"><div class="stn"><span class="no">1</span><h3>Sign up or log in</h3><p class="sm mut">Make an account and fill in your details. This keeps your swaps and your account safe.</p></div><div class="stn"><span class="no">2</span><h3>Lock your rate and pay</h3><p class="sm mut">Enter your wallet address, lock the rate, then pay in Naira with Paystack.</p></div><div class="stn"><span class="no">3</span><h3>Receive your crypto</h3><p class="sm mut">We send it to your wallet and tell you when it is on its way.</p></div></div><p class="sm mut" style="margin-top:14px">New accounts can swap up to '+ngn(L.none[0])+' at a time. Verify your identity to raise it to '+ngn(L.verified[0])+'. <button class="lnk" data-go="fees">See fees and limits</button></p></div>'+
 '<div class="chrow"><button class="btn" data-go="login">Log in to swap</button><button class="btn sec" data-go="signup">Sign up</button></div></div></section>'+
 '<section class="lsec svs" id="classes"><div class="scol"><span class="num2">02</span><h2>Trading classes</h2><p>Learn forex and crypto trading with Bullgates, from the basics up.</p></div><div class="sbody rv"><div class="shot lab" role="img" aria-label="Students learning at computers with an instructor"></div><ul class="svc" style="padding:0"><li>Forex and crypto courses</li><li>Online or in person</li><li>Ask us for prices and start dates</li></ul><p class="xs mut">Trading carries risk. Classes teach skills. They do not promise profit.</p><div class="chrow"><button class="btn" data-act="lead" data-v="classes">Register interest</button>'+WA+'</div></div></section>'+
 '<section class="lsec svs" id="logistics"><div class="scol"><span class="num2">03</span><h2>Logistics</h2><p>Need something moved? Tell us what it is and where it is going. We reply with a quote.</p></div><div class="sbody rv"><ul class="svc" style="padding:0"><li>Send us the details</li><li>We contact you by phone or WhatsApp</li></ul><div class="chrow"><button class="btn" data-act="lead" data-v="logistics">Request a quote</button>'+WA+'</div></div></section>'+
 '<section class="lsec svs" id="faq"><div class="scol"><span class="num2">?</span><h2>Questions</h2><p>Short answers. For anything else, message us.</p></div><div class="sbody rv">'+landFaq()+'</div></section></div></main>'+
 '<footer class="lfoot"><div class="wrap"><div style="display:grid;gap:10px">'+brand('GROUP')+'<p class="sm mut" style="max-width:34ch">Bullgates Group runs Bullgates Exchange, trading classes and logistics.</p></div>'+CHAN+'<div>'+legalLinks().replace('legalf','chrow')+'</div></div><div class="wrap"><p class="xs mut" style="margin-top:22px">© 2026 Bullgates Group. Crypto prices move. Only swap what you understand.</p></div></footer><div class="lbar"><button class="btn" data-go="login">Log in to swap</button><button class="btn sec" data-go="signup">Sign up</button></div></div>'};
function landFx(){const L=$('.land');if(!L)return;const els=[...L.querySelectorAll('.rv')],show=e=>e.classList.add('in');
 if(!('IntersectionObserver' in window)){els.forEach(show);return}
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){show(x.target);io.unobserve(x.target)}}),{rootMargin:'0px 0px -8% 0px'});
 els.forEach(e=>{if(e.getBoundingClientRect().top<innerHeight*.92)show(e);else io.observe(e)});
 const g=L.querySelector('.gcta');if(g)new IntersectionObserver(es=>{L.classList.toggle('past',!es[0].isIntersecting&&es[0].boundingClientRect.bottom<0)}).observe(g)}

function leadHTML(kind){const cl=kind==='classes',er='style="color:var(--bad);font-size:12px"';
 return '<header><div><h2 id="rt">'+(cl?'Register interest':'Request a quote')+'</h2><p class="sm mut">'+(cl?'Tell us what you want to learn. We will contact you with prices and start dates.':'Tell us what you need to move and where. We will reply with a quote.')+'</p></div><button class="x" data-act="x" aria-label="Close">'+X+'</button></header>'+
 '<div class="fld"><label for="ln">Your name</label><input class="inp" id="ln" autocomplete="name"><span class="err" id="lne" role="alert" hidden '+er+'>Enter your name.</span></div>'+
 '<div class="fld"><label for="lp">Phone</label><input class="inp" id="lp" type="tel" autocomplete="tel"><span class="hint">We call or message you on WhatsApp.</span><span class="err" id="lpe" role="alert" hidden '+er+'>Enter a Nigerian number like 0803 123 4567.</span></div>'+
 (cl?'<div class="grid2"><div class="fld"><label for="lc">Course</label><select class="inp" id="lc"><option value="forex">Forex</option><option value="crypto">Crypto</option><option value="both">Both</option></select></div><div class="fld"><label for="lf">How</label><select class="inp" id="lf"><option>Online</option><option>In person</option><option>Not sure yet</option></select></div></div>'
  :'<div class="grid2"><div class="fld"><label for="lfrom">From</label><input class="inp" id="lfrom"></div><div class="fld"><label for="lto">To</label><input class="inp" id="lto"></div></div><div class="fld"><label for="lm">What do you need to move?</label><textarea class="inp" id="lm" rows="3" maxlength="500"></textarea><span class="err" id="lme" role="alert" hidden '+er+'>Add a few details (at least 10 characters).</span></div>')+
 '<div class="acts"><button class="btn sec" data-act="x">Cancel</button><button class="btn" data-act="lsend" data-v="'+kind+'">Send request</button></div>'}
function leadDone(phone){return '<header><span class="ok-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><button class="x" data-act="x" aria-label="Close">'+X+'</button></header><div><h2 id="rt">Request sent</h2><p class="sm mut" style="margin-top:4px">We will contact you on <b style="color:rgb(var(--fg))">'+esc(phone)+'</b>. You can also message us on WhatsApp.</p></div><div class="acts"><a class="btn sec" href="https://wa.me/2347025285501" target="_blank" rel="noopener noreferrer">WhatsApp</a><button class="btn" data-act="x">Done</button></div>'}

function leadRow(l){const nx={new:['contacted','Mark contacted'],contacted:['closed','Close'],closed:['new','Reopen']}[l.status];
 return '<div class="lrow"><div class="row"><span><b>'+esc(l.who)+'</b> <span class="xs mut">· '+LKIND[l.kind]+' · '+l.when+'</span></span><span class="pill '+LPILL[l.status]+'">'+LST[l.status]+'</span></div><div class="sm">'+esc(l.detail)+(l.msg?' <span class="mut">· '+esc(l.msg)+'</span>':'')+'</div><div class="chrow"><a class="btn sec sm" href="tel:+'+waNum(l.phone)+'">Call '+l.phone+'</a><a class="btn sec sm" href="https://wa.me/'+waNum(l.phone)+'" target="_blank" rel="noopener noreferrer">WhatsApp</a><button class="btn sm" data-act="lstat" data-v="'+l.id+'|'+nx[0]+'">'+nx[1]+'</button></div></div>'}
V.leads=()=>{const f=st.lfl,L=LEADS.filter(l=>f==='All'||LST[l.status]===f);
 return shell('leads','<div class="fl"><div class="tabs" role="tablist" aria-label="Filter">'+['All','New','Contacted','Closed'].map(x=>'<button role="tab" data-act="lfl" data-v="'+x+'" aria-selected="'+(f===x)+'">'+x+'</button>').join('')+'</div></div><div class="box list" style="max-width:720px">'+(L.length?L.map(leadRow).join(''):'<p class="mut sm" style="padding:16px">No requests here. New ones from the landing page show up in this list.</p>')+'</div>','Leads',true)};
function landDom(){if(st.screen!=='landing')return;const c=COINS[st.tok],d=st.tok==='ETH'?6:4,r=$('#lrcv'),rt=$('#lrt');
 if(r)r.textContent=(Math.floor(st.lamt/c.r*Math.pow(10,d))/Math.pow(10,d)).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:d})+' '+st.tok;
 if(rt)rt.textContent='1 '+st.tok+' = '+ngn(c.r);
 const rs=document.querySelectorAll('.rates>button');Object.keys(COINS).forEach((k,i)=>{const q=COINS[k],b=rs[i];if(!b)return;const v=b.querySelector('.v'),ch=b.lastElementChild,nv=ngn(q.r);if(v.textContent!==nv){v.textContent=nv;pulse(v,q.r>=q.prev)}ch.textContent=(q.ch>=0?'+':'')+q.ch.toFixed(1)+'% 24h';ch.className='xs num '+(q.ch>=0?'up':'dn')})}

/* ---- app ---- */
const TABS=[['landing','Landing'],['login','Log in'],['signup','Sign up'],['forgot','Forgot password'],['reset','Reset password'],['finish','Finish setup (Google)'],['|'],['home','Home'],['swap','Swap'],['activity','Activity'],['help','Help'],['profile','Profile'],['email','Email'],['terms','Terms'],['privacy','Privacy'],['fees','Fees'],['|'],['alogin','Admin sign-in'],['a2fa','2FA code'],['a2setup','2FA setup'],['admin','Overview'],['reports','Reports'],['users','Customers'],['leads','Leads'],['asettings','Settings']];
function pv(){if(!$('#pv'))return;$('#pv').innerHTML='<b>Preview 12</b>'+TABS.map(t=>t[0]==='|'?'<span class="gap"></span>':'<button data-go="'+t[0]+'"'+(st.screen===t[0]?' class="on"':'')+'>'+t[1]+'</button>').join('')+'<span class="sp"></span><button data-act="notes">Notifications</button><button data-act="theme">☾ Theme</button><button data-act="splash">Splash</button>'}
let cd=null;
function render(){queueMicrotask(queuePrompt);const a=document.activeElement&&document.activeElement.id;const R=$('#root');R.classList.toggle('enter',!!st.enter);if(st.enter)st.enterAt=Date.now();st.enter=false;st.hover=false;R.innerHTML=V[st.screen]();ffInit();document.querySelectorAll('.chart .ln').forEach(p=>p.setAttribute('pathLength','1'));pv();agoPaint();if(st.screen==='landing')landFx();if(a){const e=document.getElementById(a);if(e&&e.focus&&e.tagName!=='BUTTON')try{e.focus();const l=e.value.length;e.setSelectionRange&&e.setSelectionRange(l,l)}catch(x){}}
 const gr=$('#gr');if(gr)gr.oninput=()=>{st.gas=+gr.value;$('#gv').textContent=st.gas.toFixed(1)+'%'};
  const mr=$('#mr');if(mr)mr.oninput=()=>{st.margin=+mr.value;$('#mv').textContent=st.margin.toFixed(1)+'%';$('#me').innerHTML='On a ₦100,000 swap you earn about <b class="num" style="color:rgb(var(--fg))">'+ngn(Math.round(100000*st.margin/(100+st.margin)))+'</b>.'};
 clearInterval(cd);if(st.locked){let s=st.quote?Math.max(0,Math.round((new Date(st.quote.expiresAt)-Date.now())/1000)):60;cd=setInterval(()=>{s--;const e=$('#cd');if(!e){clearInterval(cd);return}if(s<0){clearInterval(cd);st.locked=false;st.quote=null;render();toast('That rate expired. Lock a new one.');return}e.textContent=Math.floor(s/60)+':'+('0'+s%60).slice(-2)},1000)}}
function go(s){const welcome=s==='home'&&['login','signup','finish'].includes(st.screen);closeModal();if(!LEGAL.includes(s)&&st.screen!==s)st.prev=st.screen;if(s==='a2setup'&&st.screen!=='a2setup')st.setupDone=false;st.enter=true;st.screen=s;st.menu=false;st.noteOpen=false;st.open=null;if(s!=='swap')st.locked=false;render();window.scrollTo(0,0);try{history.replaceState(null,'','#'+s)}catch(e){}if(welcome)splash()}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)}
function modal(html){const o=$('#ov');clearTimeout(closeModal.t);o.classList.remove('out');modal.prev=document.activeElement;o.innerHTML='<div class="dlg" tabindex="-1">'+html+'</div>';ffInit();o.classList.add('on');document.body.style.overflow='hidden';o.firstChild.focus()}
function closeModal(){const o=$('#ov');if(!o.classList.contains('on')||o.classList.contains('out'))return;o.classList.add('out');document.body.style.overflow='';const p=modal.prev;if(p&&document.contains(p)&&p.focus)p.focus();closeModal.t=setTimeout(()=>o.classList.remove('on','out'),200)}
function strength(v){let s=0;if(v.length>=10)s++;if(/[a-z]/.test(v)&&/[A-Z]/.test(v))s++;if(/\d/.test(v))s++;if(/[^A-Za-z0-9]/.test(v))s++;return s}
function busy(b,label,done){const was=b.getAttribute('aria-label');b.style.minWidth=b.offsetWidth+'px';b.style.minHeight=b.offsetHeight+'px';b.classList.add('busy');b.setAttribute('aria-busy','true');b.setAttribute('aria-label',label);b.dataset.l=b.innerHTML;b.innerHTML='<span class="cradle" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';setTimeout(()=>{b.classList.remove('busy');b.removeAttribute('aria-busy');was===null?b.removeAttribute('aria-label'):b.setAttribute('aria-label',was);b.style.minWidth=b.style.minHeight='';b.innerHTML=b.dataset.l;done()},1200)}

document.addEventListener('click',e=>{
 const t=e.target.closest('[data-go],[data-act]');
 if(!e.target.closest('.np')&&!e.target.closest('[data-act=bell]')&&!e.target.closest('[data-act=notes]')&&st.noteOpen){st.noteOpen=false;const n=$('.np');n&&n.classList.remove('on')}
 if(e.target.id==='ov'){closeModal();return}
 if(!t)return;
 if(t.dataset.busy&&t.dataset.go){const g=t.dataset.go;busy(t,t.dataset.go==='home'&&st.screen==='login'?'Logging in…':'Please wait…',()=>go(g));return}
 if(t.dataset.go){go(t.dataset.go);return}
 const a=t.dataset.act,v=t.dataset.v;
 if(a==='theme'){document.documentElement.classList.toggle('dark')}
 else if(a==='splash')splash();
 else if(a==='showpw'){const i=t.parentElement.querySelector('input');i.type=i.type==='password'?'text':'password';t.textContent=i.type==='password'?'Show':'Hide'}
 else if(a==='bell'||a==='notes'){if(a==='notes'&&!$('.top')){go('home')}st.noteOpen=!st.noteOpen;render()}
 else if(a==='readall'){st.unread=false;render();toast('All notifications marked as read')}
 else if(a==='tok'){st.tok=v;fixNet();st.locked=false;if(st.screen==='home'){go('swap');return}render()}
 else if(a==='range'){st.range=v;render()}
 else if(a==='chip'){st.amt=+v;render()}
 else if(a==='paste'){st.addr=NETS[st.net].sample;render();toast('Address pasted')}
 else if(a==='lock'){if(svcState()!=='ok'||limitMsg())return;const ok=addrOk(st.addr);if(!ok){st.addr=($('#addr')||{}).value||'';render();const m=$('#am');m.hidden=false;m.className='msg bad';m.textContent=st.addr?addrBad():'Enter the wallet address that should receive the crypto.';return}busy(t,'Locking rate…',()=>{st.lockRate=COINS[st.tok].r;st.locked=true;render()})}
 else if(a==='unlock'){st.locked=false;render()}
 else if(a==='pay'){busy(t,'Opening payment…',()=>{toast('Paystack opens here in the live app');t.innerHTML='Pay '+ngn(payTotal(st.amt))})}
 else if(a==='open'){st.open=st.open===v?null:v;render()}
 else if(a==='flt'){st.flt=v;st.open=null;render()}
 else if(a==='saved')toast('Saved');
 else if(a==='report'){modal(reportHTML(v))}
 else if(a==='pref'){if(t.disabled)return;const on=t.getAttribute('aria-checked')!=='true';t.setAttribute('aria-checked',on);st.prefs[v]=on;
  if(v==='master'){const l=$('#plist');l.classList.toggle('off',!on);l.querySelectorAll('.tgl').forEach(x=>{if(x.dataset.v!=='sec')x.disabled=!on})}
  toast((v==='master'?'Email notifications':(PREFS.find(p=>p[0]===v)||[0,v])[1]+' emails')+(on?' on':' off'))}
 else if(a==='testmail'){busy(t,'Sending…',()=>toast('Test email sent to '+(st.userEmail||'')+''))}
 else if(a==='mail'){st.mail=v;render()}
 else if(a==='rmode'){st.rate.mode=v;render()}
 else if(a==='rrefresh'){busy(t,'Fetching…',()=>{st.rate.updated=Date.now();render();toast('Rate refreshed from CoinGecko')})}
 else if(a==='rpin'){const n=Number(String($('#rman').value).replace(/,/g,''));if(!(n>=500&&n<=5000)){shake($('#rman'));toast('Enter a rate between ₦500 and ₦5,000');return}st.rate.manual=n;st.rate.updated=Date.now();render();toast('Manual rate saved')}
 else if(a==='x')closeModal();
 else if(a==='send'){const m=$('#rm'),txt=m.value.trim();if(txt.length<10){shake(m);$('#re').hidden=false;m.setAttribute('aria-invalid','true');m.focus();return}
  const sid=$('#rs').value,x=SWAPS.find(q=>q.id===sid),cat=(document.querySelector('input[name=rcat]:checked')||{}).value||'other',hx=()=>Math.random().toString(16).slice(2,6).toUpperCase(),ref='BGX-'+hx()+'-'+hx();
  busy(t,'Sending…',()=>{st.reports.unshift({ref,cat:CATL[cat],when:'Just now',msg:txt,tx:x?x.ref:'',status:'open',replies:[],who:'Ada Obi'});$('#ov .dlg').innerHTML=doneHTML(ref,x);$('#ov .dlg').focus();render()})}
});
document.addEventListener('input',e=>{
 const i=e.target;
 if(i.id==='amt'){const raw=i.value.replace(/\D/g,'');st.amt=+raw||0;const tt=$('#tot');if(tt)tt.textContent=ngn(payTotal(st.amt));i.value=raw?Number(raw).toLocaleString('en-NG'):'';const c=COINS[st.tok],d=st.tok==='ETH'?6:4,r=Math.floor(st.amt/c.r*Math.pow(10,d))/Math.pow(10,d);$('#rcv').textContent=r.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:d})+' '+st.tok}
 else if(i.id==='addr'){st.addr=i.value.trim();const m=$('#am'),ok=/^0x[a-fA-F0-9]{40}$/.test(st.addr);m.hidden=!st.addr;m.className='msg'+(ok?' ok':'');m.textContent=ok?'Valid Ethereum-style address. Make sure your wallet is on the Ethereum network.':'That does not look like an address. It starts with 0x and has 42 characters.'}
 else if(i.dataset.meter){const s=strength(i.value);document.querySelectorAll('#mt i').forEach((b,k)=>b.classList.toggle('on',k<s));$('#mh').textContent=i.value.length<10?'At least 10 characters.':['','Weak. Add capitals, numbers or symbols.','Fair.','Good.','Strong.'][s]}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();if(st.noteOpen){st.noteOpen=false;render()}}});
document.addEventListener('input',e=>{const i=e.target;
 if(i.id==='fq'){const q=i.value.trim().toLowerCase();let n=0;document.querySelectorAll('#fl details').forEach(d=>{const h=!d.textContent.toLowerCase().includes(q);d.hidden=h;d.open=q?!h:false;if(!h)n++});$('#fqe').hidden=n>0}
 else if(i.id==='rm'){$('#rn').textContent=i.value.length+'/500';if(i.value.trim().length>=10){$('#re').hidden=true;i.removeAttribute('aria-invalid')}}});
document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const o=$('#ov');if(!o.classList.contains('on'))return;const f=[...o.querySelectorAll('button,select,textarea,input,a[href]')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;const first=f[0],last=f[f.length-1];
 if(e.shiftKey&&(document.activeElement===first||document.activeElement===o.firstChild)){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
document.addEventListener('input',e=>{const i=e.target;if(i.id==='p4'||i.id==='p4c'){const a=$('#p4').value,b=$('#p4c').value,m=$('#p4e');m.textContent=b&&a!==b?'The two passwords do not match.':'';m.style.color=b&&a!==b?'var(--bad)':''}});
document.addEventListener('click',e=>{const b=e.target.closest('#upd');if(!b)return;const a=$('#p4').value,c=$('#p4c').value,m=$('#p4e');
 if(a.length<10){e.stopPropagation();shake($('#p4'));$('#mh').textContent='Use at least 10 characters.';$('#mh').style.color='var(--bad)';$('#p4').focus();return}
 if(a!==c){e.stopPropagation();shake($('#p4c'));m.textContent='The two passwords do not match.';m.style.color='var(--bad)';$('#p4c').focus();return}
 setTimeout(()=>toast('Password updated. Log in with your new password.'),1400)},true);
document.addEventListener('input',e=>{if(e.target.id==='amt'){const r=$('#rcv');if(r){r.classList.remove('flash');void r.offsetWidth;r.classList.add('flash')}}});
/* ---- live market engine (preview simulates a feed; the app polls /api/rates and uses realtime) ---- */
Object.values(COINS).forEach(c=>{c.base=c.r;c.open=c.r/(1+c.ch/100);c.prev=c.r});st.lastTick=Date.now();
const HIST={};
function hist(tok,range){const k=tok+range;if(!HIST[k]){const n={'1D':24,'1W':28,'1M':30}[range],c=COINS[tok],d=series(c.seed+(range==='1W'?1:range==='1M'?2:0),n,c.base,c.vol),f=c.r/d[n-1];HIST[k]=d.map(v=>v*f)}return HIST[k]}
function liveBadge(){return '<span class="live" id="lv"><i></i><span id="ago">Live · updated just now</span></span>'}
function agoPaint(){const lv=$('#lv');if(!lv)return;const off=!navigator.onLine,sec=Math.floor((Date.now()-st.lastTick)/1000);lv.classList.toggle('off',off);$('#ago').textContent=off?'Offline · showing last prices':'Live · updated '+(sec<4?'just now':sec+'s ago')}
function liveStep(){if(window.BG&&window.BG.realRates)return;for(const k in COINS){const c=COINS[k],dev=(c.r-c.base)/c.base;c.prev=c.r;let n=c.r*(1+(Math.random()-.5)*c.vol*.22-dev*.08);n=k==='ETH'?Math.round(n/10)*10:Math.round(n*100)/100;c.r=Math.max(1,n);c.ch=(c.r/c.open-1)*100;['1D','1W','1M'].forEach(g=>{const h=HIST[k+g];if(h)h[h.length-1]=c.r})}
 st.tickN=(st.tickN||0)+1;if(st.tickN%6===0)for(const k in COINS){const h=HIST[k+'1D'];if(h){h.shift();h.push(COINS[k].r)}}st.lastTick=Date.now()}
function pulse(el,up){el.classList.remove('tu','td');void el.offsetWidth;el.classList.add(up?'tu':'td')}
function liveDom(){const R=$('#root');if(R.classList.contains('enter')){if(Date.now()-(st.enterAt||0)<1800)return;R.classList.remove('enter')}
 const c=COINS[st.tok];
 if(st.screen==='home'){
  const rs=document.querySelectorAll('.rates>button');Object.keys(COINS).forEach((k,i)=>{const q=COINS[k],b=rs[i];if(!b)return;const v=b.querySelector('.v'),ch=b.lastElementChild,nv=ngn(q.r);if(v.textContent!==nv){v.textContent=nv;pulse(v,q.r>=q.prev)}ch.textContent=(q.ch>=0?'+':'')+q.ch.toFixed(1)+'% 24h';ch.className='xs num '+(q.ch>=0?'up':'dn')});
  const px=$('#px');if(px){const nv=ngn(c.r);if(px.textContent!==nv){px.textContent=nv;pulse(px,c.r>=c.prev)}const pc=$('#pch');pc.textContent=(c.ch>=0?'+':'')+c.ch.toFixed(2)+'%';pc.className='num '+(c.ch>=0?'up':'dn')}
  const svg=$('.chart');if(svg&&!st.hover){const vb=svg.viewBox.baseVal;svg.outerHTML=chart(st.tok,st.range,vb.width,vb.height)}
  const sb=$('.stats');if(sb)sb.outerHTML=mkt();
 }else if(st.screen==='swap'&&!st.locked){
  const rt=$('#rt');if(rt){const nv='1 '+st.tok+' = '+ngn(c.r);if(rt.textContent!==nv){rt.textContent=nv;pulse(rt,c.r>=c.prev)}}
  const r=$('#rcv');if(r){const d=st.tok==='ETH'?6:4,v=Math.floor(st.amt/c.r*Math.pow(10,d))/Math.pow(10,d);r.textContent=v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:d})+' '+st.tok}}}
function liveTick(){if(document.hidden||!navigator.onLine)return;liveStep();liveDom();landDom();agoPaint()}
setInterval(liveTick,30000);setInterval(agoPaint,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)liveTick()});
addEventListener('online',()=>{toast('Back online');liveTick()});addEventListener('offline',()=>{toast('You are offline. Showing last prices.');agoPaint()});
/* chart scrubbing: hover on desktop, drag on touch */
function chClear(){st.hover=false;document.querySelectorAll('.chart .xh').forEach(e=>e.remove());const t=$('#ct');if(t)t.hidden=true}
document.addEventListener('pointermove',e=>{const s=e.target.closest&&e.target.closest('.chart');if(!s){if(st.hover)chClear();return}
 const r=s.getBoundingClientRect(),vb=s.viewBox.baseVal,d=hist(st.tok,st.range),n=d.length,fx=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),i=Math.round(fx*(n-1)),W=vb.width,H=vb.height,B=22,T=16,lo=+s.dataset.lo,hi=+s.dataset.hi,x=i*(W-8)/(n-1),y=H-B-(d[i]-lo)/(hi-lo)*(H-B-T);
 st.hover=true;s.querySelectorAll('.xh').forEach(q=>q.remove());
 s.insertAdjacentHTML('beforeend','<g class="xh"><line x1="'+x+'" x2="'+x+'" y1="'+T+'" y2="'+(H-B)+'" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 3"/><circle cx="'+x+'" cy="'+y+'" r="4.5" fill="rgb(var(--bg))" stroke="#FF6A00" stroke-width="2"/></g>');
 const box=s.parentElement;box.style.position='relative';let t=$('#ct');if(!t){t=document.createElement('div');t.id='ct';box.appendChild(t)}
 const hrs=(n-1-i)*({'1D':1,'1W':6,'1M':24}[st.range]);t.innerHTML='<b class="num">'+ngn(d[i])+'</b><span>'+(hrs===0?'Now':hrs<24?hrs+'h ago':Math.round(hrs/24)+'d ago')+'</span>';t.hidden=false;
 const px=(r.left-box.getBoundingClientRect().left)+x/W*r.width;t.style.left=Math.min(Math.max(px,52),box.clientWidth-52)+'px'});
['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,e=>{if(e.pointerType==='touch')setTimeout(chClear,1200)}));
document.documentElement.addEventListener('mouseleave',chClear);
document.addEventListener('input',e=>{if(e.target.id==='rman'){const n=Number(e.target.value.replace(/,/g,'')),b=$('#reff b');if(b)b.textContent=n>0?ngn(Math.round(n*(1+st.margin/100)*100)/100):'—'}});
function splash(){const p=$('#splash'),w=st.screen==='landing'?'Group':'Exchange';p.querySelector('.sub').textContent=w.toUpperCase();p.querySelector('.w').setAttribute('aria-label','Bullgates '+w);p.classList.remove('out','go');p.style.display='flex';void p.offsetWidth;p.classList.add('go');clearTimeout(splash.t);splash.t=setTimeout(()=>{p.classList.add('out');setTimeout(()=>p.style.display='none',450)},3600)}
$('#skip').onclick=()=>{$('#splash').classList.add('out');setTimeout(()=>$('#splash').style.display='none',450)};
document.addEventListener('click',e=>{if(e.target.id==='sendreset'||e.target.closest('#sendreset')){const b=$('#sendreset');if(b&&!b.dataset.busy){}}});
/* hamburger menus: toggle classes in place so the animation plays */
function setMenu(o){st.menu=o;const r=document.querySelector('#root .app,#root .land');if(!r)return;r.classList.toggle('menu-open',o);r.querySelectorAll('.burger').forEach(b=>{b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Close menu':'Open menu')})}
document.addEventListener('click',e=>{if(e.target.closest('[data-act=menu]'))setMenu(!st.menu);else if(st.menu&&(e.target.closest('.lmenu button,.side button')||!e.target.closest('.lmenu,.side')))setMenu(false)},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&st.menu)setMenu(false)});
/* install prompt: slides in on Home once the splash has gone */
function queuePrompt(){const el=$('#iprompt');if(st.screen!=='home'||!st.install){clearTimeout(queuePrompt.t);queuePrompt.t=0;el.classList.remove('on');return}
 if(queuePrompt.t||el.classList.contains('on'))return;
 queuePrompt.t=setTimeout(()=>{queuePrompt.t=0;if($('#splash').style.display!=='none'){queuePrompt();return}el.classList.add('on');el.firstChild.focus({preventScroll:true})},1200)}
const noPrompt=()=>{st.install=false;queuePrompt()};
$('#iprompt').addEventListener('click',e=>{if(e.target.id==='iprompt')noPrompt()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#iprompt').classList.contains('on'))noPrompt()});
/* forgot: show the confirmation instead of navigating */
document.addEventListener('click',e=>{const b=e.target.closest('#sendreset');if(!b)return;busy(b,'Sending…',()=>{const s=$('#sent');if(s)s.hidden=false;b.textContent='Send the link again'})},true);

/* ===== Preview 3: events ===== */
const findRep=ref=>allReports().find(r=>r.ref===ref);
const setKyc=(u,v)=>{if(u.id==='u1')st.kyc=v;else u.kyc=v};
const setSus=(u,b)=>{if(u.id==='u1')st.sus=b;else u.sus=b};
const addUNote=(id,b)=>{(st.notesBy[id]=st.notesBy[id]||[]).unshift({b:b,w:'just now'})};
function tfaHTML(){return '<header><div><h2 id="rt">Turn on two-step login</h2><p class="sm mut">Use an authenticator app such as Google Authenticator.</p></div><button class="x" data-act="x" aria-label="Close">'+X+'</button></header><div class="qr">'+qr(7)+'</div><div class="secret">JBSW Y3DP EHPK 3PXP</div><div class="fld"><label for="tc">6-digit code</label><input class="inp otp" id="tc" inputmode="numeric" autocomplete="one-time-code" maxlength="6"><span class="err" id="tce" role="alert" hidden style="color:var(--bad);font-size:12px">Enter the 6 digits from your app.</span></div><div class="acts"><button class="btn sec" data-act="x">Cancel</button><button class="btn" data-act="tfago">Turn on</button></div>'}

document.addEventListener('click',e=>{
 const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act,v=t.dataset.v;
 switch(a){
 case 'back':go(st.prev||'login');break;
 case 'net':st.net=v;st.addr='';st.locked=false;render();break;
 case 'adel':st.alerts=st.alerts.filter(x=>x.id!==+v);render();toast('Alert deleted');break;
 case 'aadd':{const n=Number(String($('#at').value).replace(/,/g,''));if(!(n>0)){shake($('#at'));toast('Enter a price in Naira');return}
  if(st.alerts.length>=5){toast('You can have 5 alerts. Delete one to add another.');return}
  st.alerts.push({id:Date.now(),tok:st.tok,dir:$('#ad').value,target:n});render();toast('Alert set');break}
 case 'inst':st.install=false;render();toast('On iPhone: tap Share, then Add to Home Screen. On Android: open the browser menu and tap Install app.');break;
 case 'instx':st.install=false;render();break;
 case 'csv':dl('bullgates-swaps.csv',[['Reference','When','Coin','Naira','Crypto','Status','Wallet']].concat(SWAPS.map(s=>[s.ref,s.when,s.t,s.fiat,s.got,STL[s.st],s.addr])));toast('CSV downloaded');break;
 case 'acsv':dl('bullgates-orders.csv',[['Time','Customer','Naira','Order','Status']].concat(ORDERS.map(o=>[o.t,o.who,o.fiat,o.amt,o.st])));toast('CSV downloaded');break;
 case 'receipt':modal(receiptHTML(SWAPS.find(q=>q.id===v)));break;
 case 'rcpdl':toast('Receipt saved as PDF');break;
 case 'tfaon':modal(tfaHTML());break;
 case 'tfago':{const i=$('#tc');if(!/^\d{6}$/.test(i.value)){shake(i);$('#tce').hidden=false;i.focus();return}busy(t,'Checking…',()=>{st.tfa=true;closeModal();render();toast('Two-step login is on')});break}
 case 'tfaoff':st.tfa=false;render();toast('Two-step login is off');break;
 case 'others':busy(t,'Logging out…',()=>toast('Logged out of all other devices'));break;
 case 'copyref':toast('Invite link copied');break;
 case 'ptoggle':st.push=!st.push;t.setAttribute('aria-checked',st.push);toast(st.push?'Push notifications on. Allow them when your browser asks.':'Push notifications off');break;
 /* admin sign-in */
 case 'otp':{const i=$('#otp'),h=$('#oh'),ok=st.recs?/^[A-Za-z0-9]{4}-?[A-Za-z0-9]{4}$/.test(i.value.trim()):/^\d{6}$/.test(i.value);
  if(!ok){shake(i);h.textContent=st.recs?'Enter a recovery code like K7QM-2XPD.':'Enter the 6 digits from your app.';h.style.color='var(--bad)';i.focus();return}
  busy(t,'Checking…',()=>{st.recs=false;go('admin')});break}
 case 'recs':st.recs=!st.recs;render();break;
 case 'setup2':{const i=$('#otp'),h=$('#oh');if(!/^\d{6}$/.test(i.value)){shake(i);h.textContent='Enter the 6 digits from your app.';h.style.color='var(--bad)';i.focus();return}
  busy(t,'Checking…',()=>{st.setupDone=true;render()});break}
 case 'copycodes':toast('Recovery codes copied');break;
 /* reports inbox */
 case 'rfl':st.rfl=v;render();break;
 case 'rsel':st.sel=v;render();window.scrollTo(0,0);break;
 case 'rback':st.sel=null;render();break;
 case 'rstat':{const r=findRep(st.sel);r.status=v;logit((v==='resolved'?'Resolved ':v==='open'?'Reopened ':'Started work on ')+r.ref);render();toast(v==='resolved'?'Report resolved':'Report updated');break}
 case 'rsend':{const r=findRep(st.sel),ta=$('#rr'),body=ta.value.trim();if(body.length<2){shake(ta);ta.focus();return}
  busy(t,'Sending…',()=>{r.replies.push({from:'admin',body:body,when:'Just now'});if(r.status==='open')r.status='in_progress';
   if(r.who==='Ada Obi')addNote('We replied to your report','Open Help to read our reply to '+r.ref+'.');logit('Replied to '+r.ref);render();toast('Reply sent')});break}
 /* users */
 case 'ufl':st.uflt=v;render();break;
 case 'usel':st.usel=v;render();window.scrollTo(0,0);break;
 case 'uback':st.usel=null;render();break;
 case 'kycok':{const u=USERS.find(x=>x.id===v);setKyc(u,'verified');if(u.id==='u1')addNote('Identity approved','Your limits are now '+ngn(st.lims.verified[0])+' per swap.');logit('Identity approved for '+u.n);render();toast('Identity approved');break}
 case 'kycno':{const u=USERS.find(x=>x.id===v);setKyc(u,'rejected');if(u.id==='u1')addNote('Identity needs attention','We could not verify your details. Contact support and we will help.');logit('Identity rejected for '+u.n);render();toast('Identity rejected');break}
 case 'sus':modal(susHTML(USERS.find(x=>x.id===v)));break;
 case 'susgo':{const ta=$('#sr'),txt=ta.value.trim();if(txt.length<3){shake(ta);$('#sre').hidden=false;ta.focus();return}
  const u=USERS.find(x=>x.id===v);setSus(u,true);addUNote(u.id,'Put on hold: '+txt);logit('Put '+u.n+' on hold');closeModal();render();toast('Account on hold');break}
 case 'unsus':{const u=USERS.find(x=>x.id===v);setSus(u,false);addUNote(u.id,'Account restored');logit('Restored '+u.n);render();toast('Account restored');break}
 case 'nadd':{const ta=$('#nt'),txt=ta.value.trim();if(!txt){shake(ta);return}addUNote(v,txt);render();toast('Note saved');break}
 /* refunds */
 case 'refund':modal(refundHTML(ORDERS.find(o=>o.id===v)));break;
 case 'refgo':{const o=ORDERS.find(x=>x.id===v),why=$('#rfr').value;
  busy(t,'Refunding…',()=>{o.st='refunded';if(o.sw){const s=SWAPS.find(q=>q.id===o.sw);s.st='refunded';s.why='Your '+ngn(o.fiat)+' was returned to your bank today.';addNote('Money returned','We returned '+ngn(o.fiat)+' to you. Your bank can take a few days to show it.')}
   logit('Refunded '+ngn(o.fiat)+' ('+why+')');closeModal();render();toast('Refund sent')});break}
 /* settings */
 case 'svc':st[v]=!st[v];render();toast(v==='pause'?(st.pause?'New swaps paused':'New swaps resumed'):(st.maint?'Maintenance mode on':'Maintenance mode off'));break;
 case 'nsw':st.nets[v]=!st.nets[v];fixNet();render();toast(NETS[v].n+(st.nets[v]?' on':' off'));break;
 case 'lsave':{const g=id=>Number(String($('#'+id).value).replace(/,/g,''));const n={};let bad=false;
  ['none','pending','verified'].forEach(k=>{const p=g('l_'+k+'_0'),d=g('l_'+k+'_1');if(!(p>0)||!(d>=p))bad=true;n[k]=[p,d]});
  const mn=g('l_min');if(!(mn>0)){bad=true}if(bad){toast('Check the limits. Each daily limit must be at least the per-swap limit.');return}st.lims=n;st.minSwap=mn;logit('Swap limits changed');render();toast('Limits saved');break}
 case 'rrsave':{const n=Number(String($('#rrw').value).replace(/,/g,''));if(!(n>=0)){shake($('#rrw'));return}st.refReward=n;logit('Referral reward set to '+ngn(n));toast(n>0?'Reward saved':'Referrals turned off');break}
 case 'newcodes':st.codesLeft=8;render();toast('New codes made. The old ones no longer work.');break;
 case 'signall':busy(t,'Signing out…',()=>toast('Other admin devices signed out'));break;
 case 'pub':st.pub[v]=!st.pub[v];render();toast(LG[v].t+(st.pub[v]?' is live':' is a draft again'));break;
 }
});
document.addEventListener('click',e=>{const b=e.target.closest('#sdone');if(!b)return;
 if(!$('#sv').checked){e.stopPropagation();toast('Tick the box once you have saved your codes');return}st.setupDone=false},true);
document.addEventListener('input',e=>{const i=e.target;
 if(i.id==='amt'){const m=limitMsg(),l=$('#lim'),b=$('#lockbtn');if(l){l.hidden=!m;l.textContent=m}if(b)b.disabled=!!m||svcState()!=='ok'}
 else if(i.id==='addr'){const N=NETS[st.net],ok=addrOk(st.addr),m=$('#am');if(m){m.hidden=!st.addr;m.className='msg'+(ok?' ok':'');m.textContent=ok?'Valid '+N.n+' address. '+N.warn:addrBad()}}
 else if(i.id==='mmsg')st.maintMsg=i.value;
 else if(i.id==='uq'){st.uq=i.value;const u=$('#ul');if(u)u.innerHTML=ulrows(ulist())}
});

/* ===== Landing events ===== */
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act,v=t.dataset.v;
 switch(a){
 case 'ltop':window.scrollTo({top:0,behavior:'smooth'});break;
 case 'lscroll':{const el=document.getElementById(v);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});break}
 case 'enter':{const d=document.querySelector('.gdoor');if(d)d.classList.add('open');setTimeout(()=>go('login'),matchMedia('(prefers-reduced-motion: reduce)').matches?0:560);break}
 case 'lchip':st.lamt=+v;render();break;
 case 'lead':modal(leadHTML(v));break;
 case 'lfl':st.lfl=v;render();break;
 case 'lstat':{const p=v.split('|'),l=LEADS.find(x=>x.id===p[0]);l.status=p[1];logit((p[1]==='contacted'?'Contacted ':p[1]==='closed'?'Closed request from ':'Reopened request from ')+l.who);render();toast('Request updated');break}
 case 'lsend':{const nm=$('#ln'),ph=$('#lp'),cl=v==='classes',msgEl=$('#lm');let bad=false;
  const n=nm.value.trim(),p=ph.value.replace(/[\s\-()]/g,'');
  $('#lne').hidden=n.length>=2;if(n.length<2){shake(nm);bad=true}
  const pok=/^(0\d{10}|\+?234\d{10})$/.test(p);$('#lpe').hidden=pok;if(!pok){shake(ph);bad=true}
  if(!cl&&msgEl.value.trim().length<10){$('#lme').hidden=false;shake(msgEl);bad=true}else if(!cl)$('#lme').hidden=true;
  if(bad){(n.length<2?nm:!pok?ph:msgEl).focus();return}
  busy(t,'Sending…',()=>{const pretty=p.startsWith('0')?'+234 '+p.slice(1,4)+' '+p.slice(4,7)+' '+p.slice(7):'+'+p.replace(/^\+/,'').replace(/^(\d{3})(\d{3})(\d{3})(\d{4})$/,'$1 $2 $3 $4');
   LEADS.unshift({id:'l'+Date.now(),kind:v,who:n,phone:pretty,detail:cl?($('#lc').selectedOptions[0].text+' · '+$('#lf').value):(($('#lfrom').value.trim()||'?')+' to '+($('#lto').value.trim()||'?')),msg:cl?'':msgEl.value.trim(),when:'Just now',status:'new'});
   const d=$('#ov .dlg');d.innerHTML=leadDone(pretty);d.focus();render();toast('Request sent')});break}
 }
});
document.addEventListener('input',e=>{const i=e.target;
 if(i.id==='lamt'){const raw=i.value.replace(/\D/g,'');st.lamt=+raw||0;const lt=$('#ltot');if(lt)lt.textContent=ngn(payTotal(st.lamt));i.value=raw?Number(raw).toLocaleString('en-NG'):'';
  const low=st.lamt>0&&st.lamt<st.minSwap,m=$('#llow');if(m)m.hidden=!low;landDom()}
});

window.BG={V,shell,authShell,pwf,btn,esc,ngn,st,SWAPS,NOTES,COINS,HIST,NETS,go:s=>go(s),render:()=>render(),tick:()=>liveTick(),toast:t=>toast(t),modal:h=>modal(h),closeModal:()=>closeModal(),doneHTML:(r,x)=>doneHTML(r,x),leadDone:p=>leadDone(p),svcState:()=>svcState(),limitMsg:()=>limitMsg(),addrOk:a=>addrOk(a),addrBad:()=>addrBad()};
if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.add('dark');
const h=location.hash.slice(1);if(V[h])st.screen=h;
addEventListener('hashchange',()=>{const x=location.hash.slice(1);if(V[x]&&x!==st.screen){st.screen=x;st.noteOpen=false;st.enter=true;render()}});
render();
if(!h)splash();else{$('#splash').style.display='none'}
})();
