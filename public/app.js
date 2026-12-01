import {analytics,demoView} from './analytics.js';
import {creatorForm,wizard,campaignActions,submissionActions,participation,overview,creatorLists,adminTools,download,infoPage} from './workspace-ui.js';
import {guide,setAudience} from './experience.js';
import {editorialHome} from './showcase.js';
import {setCalcMode,updateCalc} from './calculators.js';
const $=s=>document.querySelector(s);
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const symbols={cut:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16 21 3"/>',brand:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V4h8v3M3 12c6 4 12 4 18 0"/>',play:'<path d="m8 4 12 8-12 8Z"/>',yt:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',ig:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.1"/>',fb:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M14 21v-9h3m-6 0h3V9c0-2 1-3 4-3"/>',check:'<path d="m3 12 6 6L21 6"/>',film:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 4v16m12-16v16M2 9h4m-4 6h4m12-6h4m-4 6h4"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-9 16-9 16 0"/>',layers:'<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>'};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${symbols[k]||''}</svg>`;
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const count=n=>Number(n||0).toLocaleString('en-IN');
const btn=(url,label,cls='primary',i='')=>`<a class="btn ${cls}" href="${url}">${i?icon(i):''}${label}</a>`;
const logo='<a class="logo" href="/" aria-label="clippaisa home">clippaisa</a>';
const platforms=['YouTube Shorts','Instagram Reels','Facebook Reels'];
const roles={clipper:'Clipper',brand:'Brand',admin:'Admin'};
const samples=[
{id:'s1',title:'Wireless Earbuds Launch',brand:'NOVA AUDIO',platform:platforms[0],category:'Technology',rate:40,budget:500000,allocated:32500000,brief:'Cut a 15-second product reveal. Open on the earbuds, show the case and end on the product name.',sample:true,art:'nova',cover:'NOVA AUDIO'},
{id:'s2',title:'New Collection Amplification',brand:'AURA STREETWEAR',platform:platforms[1],category:'Fashion',rate:40,budget:500000,allocated:19000000,brief:'Make a vertical outfit transition using the collection footage. Keep the garment details in frame.',sample:true,art:'aura',cover:'AURA'},
{id:'s3',title:'Energy Drink Awareness',brand:'ZEST ENERGY',platform:platforms[2],category:'Lifestyle',rate:40,budget:500000,allocated:42000000,brief:'Edit the launch footage into a fast product spot. Keep the can visible and finish with the campaign end frame.',sample:true,art:'zest',cover:'ZEST ENERGY'}];
let state={user:null,campaigns:[],clips:[],accounts:[]},loaded=false,serviceError='',filter='All',setup='',notifyTimer,loadNumber=0;
const path=()=>location.pathname.replace(/\/$/,'')||'/';
const artFor=c=>c.art||({Music:'stage',Sport:'skate',Lifestyle:'studio',Other:'studio'}[c.category]);
const live=()=>state.campaigns.filter(c=>c.status==='Open');
async function api(action,data={}){
  const res=await fetch('/api/workspace',action==='state'?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,action})});
  const result=await res.json().catch(()=>({error:'The workspace could not be reached.'}));if(!res.ok||result.error)throw Error(result.error||'Please try again.');return result;
}
async function refresh(){const n=++loadNumber;try{const s=await api('state');if(n!==loadNumber)return;state=s;serviceError=''}catch(e){if(n!==loadNumber)return;serviceError=e.message}loaded=true}
function notice(msg){$('#notice').textContent=msg;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>$('#notice').textContent='',4600)}
function go(url){if(url.startsWith('/how-it-works?for='))setAudience(new URL(url,location.origin).searchParams.get('for'));history.pushState({},'',url);render();if(location.hash==='#calculators')document.getElementById('calculators')?.scrollIntoView();else scrollTo(0,0);$('#main').focus({preventScroll:true})}
function shell(){
  $('#header').innerHTML=`<div class="wrap nav">${logo}<nav class="navlinks" aria-label="Main"><a href="/campaigns">Campaigns</a><a href="/how-it-works">How it works</a><a href="/clippers">For clippers</a><a href="/brands">For brands</a></nav><div class="actions">${state.user?btn('/workspace','My workspace','small'):btn('/login/clipper','Log in','small light')}${state.user?'':btn('/join/clipper','Get started','small')}</div></div>`;
  $('#footer').innerHTML=`<div class="wrap footrow">${logo}<nav class="footnav" aria-label="Footer"><a href="/how-it-works">How it works</a><a href="/help">Help</a><a href="/contact">Contact</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a></nav><span class="footer-note">© ${new Date().getFullYear()} clippaisa</span></div>`;
}
function band(){return `<div class="band"><div class="wrap bandinner"><span class="mono">Made for short-form</span>${platforms.map((p,i)=>`<span class="platform">${icon(['yt','ig','fb'][i])}${p}</span>`).join('')}</div></div>`}
function budgetMeter(c){
  const total=c.budget*100,spent=c.allocated??(c.sample?({s1:420000,s2:480000,s3:200000}[c.id]||0):0);
  const left=Math.max(0,total-spent),percent=total?Math.min(100,spent*100/total):0;
  const shown=percent>0&&percent<.1?'<0.1':percent<100&&percent>99.9?'>99.9':Number(percent.toFixed(1)).toString();
  return `<div class="budgetmeter" title="Budget used is the value of approved clip earnings"><div><b>${escape(shown)}% used</b><span>${money(left/100)} left</span></div><progress aria-label="Campaign budget used" max="100" value="${percent}"></progress><small>${money(spent/100)} allocated of ${money(c.budget)}</small></div>`;
}
function card(c){return `<article class="card"><div class="poster"><img src="${escape(c.thumbnail||('/media/'+(artFor(c)||'source')+'.webp'))}" loading="lazy" alt=""><span class="tag">${c.sample?'Demo campaign':escape(c.status)}</span><strong>${escape(c.cover||c.category.toUpperCase())}</strong></div><div class="cardbody"><span class="mini">${escape(c.brand)} &nbsp; / &nbsp; ${escape(c.platform)}</span><h3>${escape(c.title)}</h3>${budgetMeter(c)}<div class="cardbottom"><div><b>${money(c.rate)}</b><span class="mini">per 1K verified views</span></div><button class="iconbtn" data-detail="${escape(c.id)}">View brief</button></div></div></article>`}
function board(full=false){
  const demos=state.settings?.showDemos===false?[]:samples;const all=full?[...live(),...demos]:demos.length?demos:live(),items=all.filter(c=>filter==='All'||c.category===filter);
  return `<section class="wrap section"><div class="kicker"><span class="dot"></span> ${full?'CAMPAIGN DIRECTORY':'FEATURED CAMPAIGNS'}</div><div class="headingrow"><h2>${full?'Explore campaigns.':'On the board.'}</h2><div class="filters" aria-label="Filter by category">${['All',...new Set(all.map(c=>c.category))].map(f=>`<button class="chip ${filter===f?'active':''}" aria-pressed="${filter===f}" data-filter="${escape(f)}">${escape(f)}</button>`).join('')}</div></div>${!live().length?'<p class="muted boardhint">Explore the reward pool, rate and brief for each demo campaign.</p>':''}${full?'<label class="board-search">Find a campaign<input type="search" data-search placeholder="Brand or campaign name"></label><p data-no-results hidden>No matching campaigns.</p>':''}<div class="grid3">${(full?items:items.slice(0,3)).map(card).join('')}</div>${items.length?'':'<div class="empty">No open briefs in this category.</div>'}${!full&&live().length>3?btn('/campaigns','See all campaigns','light'):''}</section>`
}
function auth(role,join){
  if(!roles[role])role='clipper';
  const admin=role==='admin',signup=admin?Boolean(setup)&&!state.ownerReady:join;
  if(state.user?.role===role)return dashboard();
  const title=admin?(signup?'Set up your admin account':'Admin login'):signup?'Join as a '+role:roles[role]+' login';
  return `<section class="wrap authwrap"><div class="authart"><img src="/media/${role==='clipper'?'studio':'stage'}.webp" alt=""><strong>${role==='brand'?'Launch your<br>next brief.':role==='admin'?'Campaign<br>control room.':'Make<br>your cut.'}</strong></div><div class="authcard"><div class="kicker"><span class="dot"></span>${roles[role]} workspace</div><h1>${title}</h1>${admin?'':`<div class="filters">${['clipper','brand'].map(r=>`<a class="chip ${r===role?'active':''}" href="/${signup?'join':'login'}/${r}">${roles[r]}</a>`).join('')}</div>`}<form data-form="${signup?'signup':'login'}"><input type="hidden" name="role" value="${role}">${signup?field('name',role==='brand'?'Brand or team name':'Your name','text','required minlength="2" maxlength="70" autocomplete="name"'):''}${field('email','Email address','email','required autocomplete="email" maxlength="254"')}${field('password',signup?'Password (12 or more characters)':'Password','password',`required maxlength="128" autocomplete="${signup?'new':'current'}-password" ${signup?'minlength="12"':''}`)}<p class="error" role="alert"></p><button class="btn primary">${signup?'Create account':'Log in'}</button></form>${admin?'':`<p class="formfoot">${signup?'Already have an account?':'New here?'} <a href="/${signup?'login':'join'}/${role}">${signup?'Log in':'Create an account'}</a></p>`}</div></section>`;
}
function field(name,label,type='text',attrs='required'){return `<label>${label}<input name="${name}" type="${type}" ${attrs}></label>`}
function select(name,label,values){return `<label>${label}<select name="${name}">${values.map(v=>`<option>${v}</option>`).join('')}</select></label>`}
const tag=s=>`<span class="tag ${['Approved','Open'].includes(s)?'good':''}">${escape(s)}</span>`;
const note=m=>`<div class="empty">${escape(m)}</div>`;
const ext=(href,label)=>`<a class="iconbtn" href="${escape(href)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
const formEnd=t=>`<p class="error" role="alert"></p><button class="btn primary">${t}</button>`;
function campaignRow(c,admin){
  const clips=state.clips.filter(x=>x.campaign===c.id);return `<div class="item">${tag(c.status)}<strong>${escape(c.title)}</strong><p>${escape(c.platform)} · ${money(c.rate)} / 1K · ${money(c.budget)} budget</p>${budgetMeter(c)}<span class="mini">${clips.length} clips · ${count(clips.reduce((a,x)=>a+x.views,0))} verified views</span>${campaignActions(c,state.user)}<div class="actions"><button class="iconbtn" data-detail="${c.id}">Read brief</button>${admin&&c.status==='Pending'?decision(c.id,'Open','Approve brief')+decision(c.id,'Declined','Decline'):''}${c.status==='Open'?decision(c.id,'Closed','Close campaign'):''}</div></div>`
}
function decision(id,status,label){return `<button class="iconbtn" data-campaign="${id}" data-status="${status}">${label}</button>`}
function clipRow(s,admin){
  const c=state.campaigns.find(x=>x.id===s.campaign);
  return `<div class="item">${tag(s.status)}<strong>${escape(c?.title||'Campaign')}</strong><p>${escape(s.clipper)} · ${escape(s.platform)} · ${count(s.views)} verified views · ${money(s.earned/100)} recorded</p>${submissionActions(s,state.user)}${s.note?`<p>Review note · ${escape(s.note)}</p>`:''}<div class="actions">${ext(s.url,'Open post')}</div>${admin&&['In review','Disputed'].includes(s.status)?`<details class="panel"><summary>Review this post</summary><form data-form="review"><input type="hidden" name="id" value="${s.id}"><div class="note">Check the caption for <b>${escape(s.code)}</b>, compare the edit with the brief and confirm eligible views on the public post or creator insights.</div>${s.videoId?`<button class="iconbtn" type="button" data-lookup="${s.id}">Look up YouTube post</button><p class="lookup" aria-live="polite"></p>`:''}${select('status','Decision',['Approved','Declined'])}${field('views','Verified views','number','min="0" max="1000000000" value="0"')}<label class="check"><input type="checkbox" name="confirmed"> I checked ownership, the brief and the view count.</label><label>Review note<textarea name="note" minlength="3" maxlength="600" required></textarea></label>${formEnd('Save review')}</form></details>`:''}</div>`
}
function dashboard(){
  const u=state.user;if(!loaded)return `<section class="wrap section">Loading workspace…</section>`;if(!u)return auth('clipper',false);
  const admin=u.role==='admin',brand=u.role==='brand',cs=state.campaigns.filter(c=>admin||c.owner===u.id),clips=state.clips;
  const metrics=[[u.role==='clipper'?'Submitted clips':'Campaigns',u.role==='clipper'?clips.length:cs.length],['Verified views',count(clips.reduce((a,s)=>a+s.views,0))],['Recorded earnings',money(clips.reduce((a,s)=>a+s.earned,0)/100)]];
  return `<section class="wrap dashboard"><div class="kicker"><span class="dot"></span>${roles[u.role]} workspace</div><div class="headingline"><h1>${admin?'Admin panel':escape(u.name)+'’s workspace'}</h1><div class="actions"><button class="iconbtn" data-retry>Refresh</button><button class="iconbtn" data-logout>Log out</button></div></div><div class="metrics">${metrics.map(([a,b])=>`<div class="metric"><span class="mini">${a}</span><strong>${b}</strong></div>`).join('')}</div>${overview(state)+creatorLists(state,card)+(brand?creatorForm(state):'')}${brand||admin?`<section class="panel"><h2>${admin?'Campaign moderation':'Your campaigns'}</h2>${cs.map(c=>campaignRow(c,admin)).join('')||note('Campaigns submitted for review will appear here.')}</section>`:`<div class="panel"><h2>Your creator code</h2><p>Add <b>${escape(u.code)}</b> to your post caption so the reviewer can confirm it belongs to you.</p></div><section class="panel"><h2>Open campaigns</h2>${live().length?`<div class="grid3">${live().map(card).join('')}</div>`:note('Your first brief will appear here when a brand campaign opens.')}</section>`}<section class="panel"><h2>${admin?'Clip review queue':brand?'Campaign submissions':'Your submissions'}</h2>${clips.map(s=>clipRow(s,admin)).join('')||note('Submitted posts and their review status will appear here.')}</section>${analytics(state)}${adminTools(state)}${admin?`<section class="panel"><details><summary>Support messages</summary>${(state.messages||[]).map(m=>'<p><b>'+escape(m.name)+'</b> · '+escape(m.text)+'</p>').join('')||'<p>No messages.</p>'}</details></section>`:''}<section class="panel"><span class="mini">Future integration</span><h3>Payments</h3><p>Approved earnings are recorded in rupees. Deposits, withdrawals and transfers are currently unavailable.</p></section></section>`
}
function detail(id){
  const c=[...state.campaigns,...samples].find(c=>c.id===id);if(!c)return;
  const d=$('#detail');d.innerHTML=`<div class="headingline">${tag(c.sample?'Example brief':c.status)}<button class="iconbtn" data-dismiss>Close</button></div><h2>${escape(c.title)}</h2><span class="mini">${escape(c.brand)} · ${escape(c.platform)}</span><p>${escape(c.brief)}</p><div class="cols"><div><span class="mini">Rate / 1K views</span><h3>${money(c.rate)}</h3></div><div><span class="mini">Budget cap</span><h3>${money(c.budget)}</h3></div></div>${budgetMeter(c)}${participation(c,state)}${c.thumbnail||c.sample?`<img class="detail-cover" src="${escape(c.thumbnail||'/media/'+c.art+'.webp')}" alt="Campaign artwork">`:''}${c.source&&(/\.mp4(\?|$)/i.test(c.source)||new URL(c.source).pathname==='/api/media')?`<video controls preload="metadata" class="detail-video" src="${escape(c.source)}"></video>`:''}${c.start||c.end?`<p>Submission window · ${escape(c.start||'Open')} to ${escape(c.end||'No end date')}</p>`:''}${c.assets&&state.user?ext(c.assets,'Supporting assets'):''}${c.sample?'<p class="note">This sample shows how a campaign brief works. Submissions open on live campaigns.</p>':`${c.source?ext(c.source,'Open source footage'):''}${!state.user?btn('/login/clipper','Log in to view footage','primary'):''}${state.user?.role==='clipper'&&c.status==='Open'&&c.allocated<c.budget*100?`<hr><form data-form="submit"><input type="hidden" name="id" value="${c.id}"><p class="note">Publish your edit on ${escape(c.platform)} with <b>${escape(state.user.code)}</b> in the caption.</p>${field('url','Public post link','url','required placeholder="https://…"')}${formEnd('Submit clip')}</form>`:''}`}`;
  d.showModal();
}
function render(){
  if($('#detail').open)$('#detail').close();shell();const p=path();let html;
  if(p==='/')html=editorialHome(false,band,board);else if(p==='/brands')html=editorialHome(true,band,board);else if(p==='/demo')html=state.settings?.showDemos===false?board(true):demoView(samples);else if(p==='/campaigns')html=board(true);else if(p==='/how-it-works')html=guide();else if(p==='/calculators'){history.replaceState({},'', '/how-it-works#calculators');html=guide();requestAnimationFrame(()=>document.getElementById('calculators')?.scrollIntoView())}else if(p==='/clippers')html=editorialHome(false,band,board,true);else if(['/help','contact','privacy','terms','settings','profile'].map(x=>x.startsWith('/')?x:'/'+x).includes(p))html=infoPage(p,state);else if(['/reset','/verify','/forgot'].includes(p))html=emailForm(p);else if(p==='/workspace')html=dashboard();else if(p==='/admin')html=auth('admin',false);else if(/^\/(join|login)\/(clipper|brand)$/.test(p)){const [,mode,r]=p.split('/');html=auth(r,mode==='join')}else html=`<section class="wrap section"><h1>Page not found</h1>${btn('/','Back to home')}</section>`;
  $('#main').innerHTML=(state.settings?.announcement?'<aside class="wrap note">'+escape(state.settings.announcement)+'</aside>':'')+(serviceError?`<div class="wrap note" role="alert">Live workspace data is unavailable. <button class="linkbutton" data-retry>Retry connection</button></div>`:'')+html;
  if(p==='/'&&state.settings?.heroCopy){const copy=$('.hero-type p');if(copy)copy.textContent=state.settings.heroCopy}
  if(p==='/settings'&&state.user&&state.emailReady){$('.simple-page').insertAdjacentHTML('beforeend',state.user.emailVerified?'<p>Email verified</p>':'<form data-form="requestVerification"><p class="error"></p><button class="btn light">Verify email</button></form>')}
  if(p.startsWith('/login/')&&state.emailReady){$('.authcard')?.insertAdjacentHTML('beforeend','<a href="/forgot?role='+p.split('/').pop()+'">Forgot password?</a>')}
  document.title=(p==='/ '||p==='/'?'Creator campaigns':p==='/admin'?'Admin panel':p==='/workspace'?'Your workspace':p.slice(1).replaceAll('/',' · ').replaceAll('-',' '))+' | clippaisa';
}
document.addEventListener('click',async e=>{
  const a=e.target.closest('a[href^="/"]');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();go(a.getAttribute('href'));return}
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.step){wizard(b);return}if(b.hasAttribute('data-export')){download(state);return}if(b.dataset.operation){if(b.dataset.operation==='accountStatus'&&b.dataset.value==='Suspended'&&!confirm('Suspend this account and sign out its active sessions?'))return;b.disabled=true;try{await api(b.dataset.operation,{id:b.dataset.id,status:b.dataset.value});await refresh();render();notice('Saved.')}catch(err){notice(err.message);b.disabled=false}return}
  if(b.dataset.filter){filter=b.dataset.filter;render();document.querySelector('.headingrow')?.scrollIntoView({block:'center'})}else if(b.dataset.journey){setAudience(b.dataset.journey);render();document.querySelector('[data-journey="'+b.dataset.journey+'"]').focus({preventScroll:true})}else if(b.dataset.calcmode){setCalcMode(b.dataset.calcmode);render();document.querySelector('[data-calcmode="'+b.dataset.calcmode+'"]').focus({preventScroll:true})}else if(b.dataset.detail){detail(b.dataset.detail)}else if('dismiss'in b.dataset)$('#detail').close();
  else if('retry'in b.dataset){await refresh();render()}
  else if(b.dataset.lookup){b.disabled=true;const out=b.parentElement.querySelector('.lookup');try{const r=await api('lookup',{id:b.dataset.lookup});out.textContent=r.title+' · '+r.author+' · '+(r.views===null?'Check the view count on the original post.':count(r.views)+' public views. Confirm eligibility before approval.');if(r.views!==null)b.form.elements.views.value=r.views}catch(err){out.textContent=err.message}finally{b.disabled=false}}
  else if(b.dataset.campaign||'logout'in b.dataset){
    if(b.dataset.status==='Closed'&&!confirm('Close this campaign to new submissions?'))return;
    b.disabled=true;try{if(b.dataset.campaign)await api('campaign',{id:b.dataset.campaign,status:b.dataset.status});else await api('logout');await refresh();if('logout'in b.dataset)go('/');else render();notice('Saved.')}catch(err){notice(err.message);b.disabled=false}
  }
});
document.addEventListener('input',e=>{if(e.target.matches('[data-calcfield]'))updateCalc(e.target)});
document.addEventListener('submit',async e=>{const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();const data=Object.fromEntries(new FormData(f)),action=f.dataset.form;const error=f.querySelector('.error'),button=e.submitter||f.querySelector('button:not([type="button"])');error.textContent='';button.disabled=true;if(action==='signup'&&data.role==='admin')data.setup=setup;if(action==='review')data.confirmed=f.elements.confirmed.checked;if(action==='settings')data.showDemos=f.elements.showDemos.checked;if(action==='create')data.draft=!!e.submitter?.dataset.draft;
try{await api(action,data);if(action==='signup'&&data.role==='admin')setup='';await refresh();if(['finishReset','finishVerification'].includes(action))go('/login/clipper');else if(['login','signup','submit'].includes(action))go('/workspace');else render();notice(({create:data.draft?'Draft saved.':'Campaign sent for review.',requestReset:'If an account matches, a reset link will be sent.',requestVerification:'Check your inbox for the verification link.',contact:'Message sent to the platform team.',review:'Review saved.',submit:'Your clip is in review.',signup:'Account created.',login:'Signed in.'})[action]||'Saved.')}catch(err){error.textContent=err.message;button.disabled=false}});
window.addEventListener('popstate',render);
if(path()==='/admin'&&location.hash.startsWith('#activate=')){setup=location.hash.slice(10);history.replaceState({},'',location.pathname)}
if(location.search)setAudience(new URLSearchParams(location.search).get("for"));
render();refresh().then(()=>{if(document.activeElement?.matches('input,textarea,select')||$('#detail').open){shell();return}render()});


function emailForm(p){
 const action=p==='/forgot'?'requestReset':p==='/reset'?'finishReset':'finishVerification',role=new URLSearchParams(location.search).get('role')==='brand'?'brand':'clipper';
 return '<section class="wrap section simple-page"><h1>'+(p==='/verify'?'Verify email':'Reset password')+'</h1>'+(state.emailReady?'<form data-form="'+action+'"><input type="hidden" name="role" value="'+role+'"><input type="hidden" name="token" value="'+escape(location.hash.slice(1))+'">'+(p==='/forgot'?field('email','Account email','email'):p==='/reset'?field('password','New password','password','required minlength="12" maxlength="128"'):'')+'<p class="error" role="alert"></p><button class="btn primary">'+(p==='/forgot'?'Send reset link':'Confirm')+'</button></form>':'<p>Account email is awaiting configuration.</p>')+'</section>';
}
document.addEventListener('input',e=>{
 const input=e.target;if(input.matches('[data-search],[data-account-filter]')){
 const selector=input.matches('[data-search]')?'.grid3 .card':'[data-account-row]';let visible=0;
 document.querySelectorAll(selector).forEach(row=>{const match=row.textContent.toLowerCase().includes(input.value.trim().toLowerCase());row.hidden=!match;if(match)visible++});
 const msg=document.querySelector('[data-no-results]');if(msg)msg.hidden=visible>0;
 }
});
document.addEventListener('change',async e=>{
 const field=e.target;if(!field.dataset.upload||!field.files?.length)return;
 const file=field.files[0],f=field.form,out=f.querySelector('.error'),buttons=[...f.querySelectorAll('button')];out.textContent='';
 if(file.size>3*1024*1024){out.textContent='Select a file of up to 3 MB or paste a hosted link.';field.value='';return;}
 buttons.forEach(b=>b.disabled=true);
 try{const encoded=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file)});
 const res=await fetch('/api/media?kind='+field.dataset.upload,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({file:encoded})});const data=await res.json();if(!res.ok)throw Error(data.error||'Upload failed.');f.elements[field.dataset.upload].value=new URL(data.path,location.origin).href;notice('Upload complete.');}catch(err){out.textContent=err.message||'Upload failed.'}finally{buttons.forEach(b=>b.disabled=false)}
});

