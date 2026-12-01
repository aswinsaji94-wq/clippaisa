const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cash=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const qty=n=>Number(n||0).toLocaleString('en-IN');
const date=v=>v?new Date(v).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—';
const tag=(label,attr)=>`<button type="button" class="iconbtn" ${attr}>${label}</button>`;
const button=(action,id,label)=>tag(label,`data-operation="${action}" data-id="${esc(id)}"`);
const hidden=(name,value)=>`<input type="hidden" name="${name}" value="${esc(value)}">`;
const input=(name,label,value='',type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const area=(name,label,value='',extra='')=>`<label>${label}<textarea name="${name}" ${extra}>${esc(value)}</textarea></label>`;
const select=(name,label,options)=>`<label>${label}<select name="${name}">${options.map(v=>`<option>${esc(v)}</option>`).join('')}</select></label>`;
const save=label=>`<p class="error" role="alert"></p><button class="btn primary">${label}</button>`;
export function creatorForm(s){
 const settings=s.settings||{defaultRate:40,fee:15},cats=settings.categories||['Other'];
 return `<section class="panel"><details ${s.campaigns.some(c=>c.owner===s.user.id)?'':'open'}><summary>Create a campaign</summary><form data-form="create" id="campaign-wizard"><p class="mini" data-step-label>Step 1 of 3</p><fieldset class="wizard-step"><legend>Campaign brief</legend>${input('title','Campaign name','','text','required minlength="4" maxlength="85"')}${select('category','Category',cats)}${area('brief','Editing instructions and eligibility rules','','required minlength="12" maxlength="1800"')}${input('audience','Target audience (optional)','','text','maxlength="140"')}</fieldset><fieldset class="wizard-step" hidden><legend>Source material</legend>${input('source','Source video link','','url','required maxlength="1500" placeholder="https://"')}<label>Or upload a video (MP4, up to 3 MB)<input type="file" data-upload="source" accept="video/mp4"></label>${input('thumbnail','Cover image link (optional)','','url','maxlength="1500"')}<label>Or upload a cover (JPEG, PNG or WebP, up to 3 MB)<input type="file" data-upload="thumbnail" accept="image/jpeg,image/png,image/webp"></label>${input('assets','Supporting assets link (optional)','','url','maxlength="1500"')}${select('platform','Publishing platform',['YouTube Shorts','Instagram Reels','Facebook Reels'])}</fieldset><fieldset class="wizard-step" hidden><legend>Budget and schedule</legend>${input('budget','Creator reward pool (₹)','','number','required min="1" max="10000000"')}${input('rate','Reward per 1,000 eligible views (₹)',settings.defaultRate,'number','required min="1" max="100000"')}<div class="cols">${input('start','Start date (optional)','','date')}${input('end','End date (optional)','','date')}</div><p class="note">The service fee is ${esc(settings.fee)}% on approved rewards. The reward pool excludes this fee. Payment collection is unavailable.</p></fieldset><div class="wizard-nav">${tag('Back','data-step="-1" hidden')}${tag('Continue','data-step="1"')}<button class="iconbtn" data-draft="1" hidden>Save draft</button><button class="btn primary" data-publish hidden>Submit for review</button></div><p class="error" role="alert"></p></form></details></section>`;
}
export function wizard(button){
 const f=button.form,steps=[...f.querySelectorAll('fieldset')],i=steps.findIndex(x=>!x.hidden),next=i+Number(button.dataset.step);
 if(next<0||next>=steps.length)return;
 if(next>i)for(const field of steps[i].elements)if(!field.reportValidity())return;
 steps.forEach((step,n)=>step.hidden=n!==next);f.querySelector('[data-step-label]').textContent='Step '+(next+1)+' of 3';
 f.querySelector('[data-step="-1"]').hidden=next===0;f.querySelector('[data-step="1"]').hidden=next===steps.length-1;
 f.querySelector('[data-draft]').hidden=next!==steps.length-1;f.querySelector('[data-publish]').hidden=next!==steps.length-1;
 steps[next].querySelector('input,textarea,select')?.focus();
}
export function campaignActions(c,user){
 if(user.role!=='admin'&&c.owner!==user.id)return '';
 let html='';
 if(['Open','Paused'].includes(c.status))html+=button(c.status==='Open'?'pauseCampaign':'resumeCampaign',c.id,c.status==='Open'?'Pause campaign':'Resume campaign');
 if(c.owner===user.id&&['Draft','Declined'].includes(c.status))html+=`<details><summary>Edit draft</summary><form data-form="editCampaign">${hidden('id',c.id)}${input('title','Campaign name',c.title,'text','required minlength="4" maxlength="85"')}${area('brief','Instructions',c.brief,'required minlength="12" maxlength="1800"')}${input('source','Source video',c.source,'url','required')}${input('budget','Reward pool (₹)',c.budget,'number','required min="1"')}${input('rate','Reward per 1K (₹)',c.rate,'number','required min="1"')}${save('Save changes')}</form></details>`+button('publishDraft',c.id,'Submit for review');
 return '<div class="status-tools">'+html+'</div>';
}
export function submissionActions(s,u){
 const admin=u.role==='admin';
 if(!admin&&s.owner!==u.id)return '';
 const action=admin&&['In review','Disputed'].includes(s.status)?['requestEvidence','Request evidence','reason','What evidence is needed?']:!admin&&s.status==='Declined'?['dispute','Dispute decision','reason','Reason for dispute']:!admin&&s.status==='Evidence requested'?['provideEvidence','Provide evidence','evidence','Link to supporting evidence']:null;
 let out=`<small>Submitted ${date(s.created)}${s.reviewed?' · Reviewed '+date(s.reviewed):''}</small>`;
 if(s.dispute)out+=`<p>Dispute · ${esc(s.dispute)}</p>`;
 if(s.evidence)out+=`<a href="${esc(s.evidence)}" target="_blank" rel="noopener noreferrer">View evidence</a>`;
 if(action)out+=`<details><summary>${action[1]}</summary><form data-form="${action[0]}">${hidden('id',s.id)}${input(action[2],action[3],'',action[2]==='evidence'?'url':'text','required')}${action[2]==='evidence'?'<label>Upload a screenshot (up to 3 MB)<input type="file" data-upload="evidence" accept="image/png,image/jpeg,image/webp"></label>':''}${save(action[1])}</form></details>`;
 return out;
}
export function participation(c,s){
 if(c.sample||s.user?.role!=='clipper'||c.status!=='Open')return '';
 return `<div class="status-tools">${(s.joined||[]).includes(c.id)?'<b>Joined campaign</b>':button('joinCampaign',c.id,'Join campaign')}${button('bookmark',c.id,(s.saved||[]).includes(c.id)?'Remove bookmark':'Save campaign')}</div>`;
}
export function overview(s){
 const u=s.user,cl=s.clips,cs=s.campaigns.filter(c=>u.role==='admin'||c.owner===u.id),paid=cl.reduce((a,x)=>a+x.earned,0)/100,pool=cs.reduce((a,c)=>a+c.budget,0),used=cs.reduce((a,c)=>a+c.allocated/100,0);
 const metrics=u.role==='clipper'?[['Joined campaigns',s.joined?.length||0],['Saved campaigns',s.saved?.length||0],['Pending review',cl.filter(c=>['In review','Disputed','Evidence requested'].includes(c.status)).length]]:[['Reward pools',cash(pool)],['Approved rewards',cash(used)],['Uncommitted balance',cash(pool-used)],['Open campaigns',cs.filter(c=>c.status==='Open').length],['Service fees on approved rewards',cash(cs.reduce((a,c)=>a+(c.allocated/100)*(c.fee??0)/100,0))],['Approved clips',cl.filter(x=>x.status==='Approved').length]];
 return `<div class="metrics">${metrics.map(([k,v])=>`<div class="metric"><span class="mini">${k}</span><strong>${esc(v)}</strong></div>`).join('')}</div><div class="status-tools"><a href="/settings" class="iconbtn">Account settings</a>${tag('Download report','data-export')}</div>`;
}
export function creatorLists(s,card){
 if(s.user.role!=='clipper')return '';
 return ['joined','saved'].map(key=>{const entries=s.campaigns.filter(c=>(s[key]||[]).includes(c.id));return entries.length?`<section class="panel"><h2>${key==='joined'?'Joined':'Saved'} campaigns</h2><div class="grid3">${entries.map(card).join('')}</div></section>`:''}).join('');
}
export function adminTools(s){
 if(s.user.role!=='admin')return '';const p=s.settings;
 return `<section class="panel"><details><summary>Account management</summary><label>Find an account<input data-account-filter type="search" placeholder="Name or role"></label>${s.accounts.map(a=>`<div class="item" data-account-row><strong>${esc(a.name)}</strong><span>${esc(a.role)} · ${a.suspended?'Suspended':'Active'}</span> ${a.role==='admin'?'':tag(a.suspended?'Restore account':'Suspend account',`data-operation="accountStatus" data-id="${esc(a.id)}" data-value="${a.suspended?'Active':'Suspended'}"`)}</div>`).join('')}</details></section><section class="panel"><details><summary>Platform settings</summary><form data-form="settings">${input('fee','Service fee on top of rewards (%)',p.fee,'number','required min="0" max="100"')}${input('rate','Default rate per 1K views (₹)',p.defaultRate,'number','required min="1"')}${input('categories','Campaign categories, comma-separated',p.categories.join(', '))}${area('heroCopy','Homepage introduction',p.heroCopy||'')}${area('announcement','Announcement',p.announcement||'')}${area('faq','Help page notice',p.faq||'')}<label class="check"><input type="checkbox" name="showDemos" ${p.showDemos?'checked':''}> Show fictional demo campaigns</label>${save('Save settings')}</form></details></section><section class="panel"><details><summary>Activity log</summary>${(s.audit||[]).map(a=>`<p>${date(a.at)} · ${esc(a.name)} · ${esc(a.action)} ${esc(a.reason)}</p>`).join('')||'<p>New actions appear here.</p>'}</details></section>`;
}
export function download(s){
 const cells=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
 const rows=[['Campaign','Clipper','Platform','Status','Verified views','Approved rewards (INR)','Submitted','Reviewed'],...s.clips.map(x=>[s.campaigns.find(c=>c.id===x.campaign)?.title||'',x.clipper,x.platform,x.status,x.views,x.earned/100,date(x.created),date(x.reviewed)])];
 const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.map(cells).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='clippaisa-report.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
export function infoPage(p,s){
 const faq=[['How do I earn?','Choose an open brief, publish an eligible clip and submit its public link. Approved views are valued at the campaign rate, subject to the remaining reward pool.'],['How is the service fee calculated?','Each new brief stores its service fee. The illustrative pilot fee is 15% on top of approved creator rewards, before tax.'],['When are payments transferred?','The pilot records eligible earnings. Deposits and payout transfers are unavailable.'],['How are posts verified?','Reviewers check the creator code, the published post, campaign rules and view evidence. The workspace records the decision.']];
 let title='',body='';
 if(p==='/settings'||p==='/profile'){title='Account settings';body=s.user?`<form data-form="profile">${input('name','Display name',s.user.name,'text','required minlength="2" maxlength="70"')}<p>${esc(s.user.email)} · ${esc(s.user.role)}</p>${save('Save profile')}</form>`:'<a class="btn primary" href="/login/clipper">Log in</a>';}
 if(p==='/help'){title='Help & FAQ';body=(s.settings?.faq?'<p>'+esc(s.settings.faq)+'</p>':'')+faq.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('');}
 if(p==='/contact'){title='Contact the team';body='<p>Send the platform team a question about an account, campaign or submission.</p>'+(s.user?`<form data-form="contact">${area('message','Message','','required minlength="5" maxlength="1500"')}${save('Send message')}</form>`:'<a class="btn primary" href="/login/clipper">Log in to contact support</a>');}
 if(p==='/terms'){title='Platform terms';body='<h2>Campaign participation</h2><p>Use footage you have permission to edit and publish. Follow the platform named in the brief and submit your own public post. Reviewers may ask you to show ownership and eligible views.</p><h2>Rewards and payments</h2><p>The live brief sets the rate and reward pool. Approved views use the remaining budget. Demonstration campaigns are examples. Payment transfers are unavailable during this pilot.</p>';}
 if(p==='/privacy'){title='Privacy';body='<h2>Account and campaign data</h2><p>clippaisa stores your account email, display name, password hash, session records, campaign details, submitted post links and review history. A secure cookie keeps you signed in.</p><h2>Who sees your data</h2><p>Published campaign briefs are visible to visitors. Creators, campaign owners and authorised reviewers can see submissions relevant to their work. YouTube lookups use the submitted video ID.</p><a href="/contact">Contact the team about your account</a>';}
 return `<section class="wrap section simple-page"><h1>${title}</h1>${body}</section>`;
}

