const indian=n=>Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const money=n=>'₹'+indian(n);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=ts=>new Date(ts).toLocaleDateString('en-IN',{day:'numeric',month:'short'});
export function analytics(s){
 const user=s.user,clips=s.clips,approved=clips.filter(c=>c.status==='Approved'),rewards=approved.reduce((v,c)=>v+c.earned,0)/100,views=approved.reduce((v,c)=>v+c.views,0);
 const platformRows=['YouTube Shorts','Instagram Reels','Facebook Reels'].map(p=>{const rows=approved.filter(c=>c.platform===p);return [p,rows.length,rows.reduce((n,c)=>n+c.views,0),rows.reduce((n,c)=>n+c.earned,0)/100]});
 const series=Array.from({length:7},(_,i)=>{const d=new Date();d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-6+i);return {label:date(d),n:clips.filter(c=>c.created>=d.getTime()&&c.created<d.getTime()+86400000).length}});
 const peak=Math.max(1,...series.map(d=>d.n));
 const chart=series.map(d=>`<div title="${d.label}: ${d.n} submissions"><b>${d.n}</b><i style="height:${Math.max(3,d.n/peak*72)}px"></i><small>${d.label}</small></div>`).join('');
 const events=clips.slice().sort((a,b)=>(b.reviewed||b.created)-(a.reviewed||a.created)).slice(0,5);
 return `<section class="panel"><details open><summary>${user.role==='clipper'?'Earnings statement':'Campaign performance'}</summary><div class="report-summary"><div><span>Verified views</span><b>${indian(views)}</b></div><div><span>Approved rewards</span><b>${money(rewards)}</b></div><div><span>${user.role==='clipper'?'Transferred':'Reward cost per view'}</span><b>${user.role==='clipper'?money(0):views?money(rewards/views):'—'}</b></div></div><div class="report-split"><div><h3>Submissions this week</h3><div class="activity-chart">${chart}</div></div><div class="ledger-table"><table><caption>Approved performance by platform</caption><thead><tr><th>Platform</th><th>Clips</th><th>Views</th><th>Rewards</th></tr></thead><tbody>${platformRows.map(([p,n,v,r])=>`<tr><td>${p}</td><td>${indian(n)}</td><td>${indian(v)}</td><td>${money(r)}</td></tr>`).join('')}</tbody></table></div></div><p class="note">Rewards are recorded against the campaign pool. Funding and payout transfers are unavailable.</p></details></section><section class="panel"><details><summary>Recent activity</summary>${events.map(c=>`<p>${date(c.reviewed||c.created)} · ${escape(c.status)} · ${escape(s.campaigns.find(x=>x.id===c.campaign)?.title||'Campaign')}</p>`).join('')||'<p>Your campaign and review activity will appear here.</p>'}</details></section>`;
}
export function demoView(campaigns){
 const clips=[['Mira V.','NOVA AUDIO','Approved','625,000','₹25,000'],['Neil R.','AURA STREETWEAR','In review','Awaiting review','-'],['Anya K.','ZEST ENERGY','Evidence requested','Awaiting evidence','-']];
 return `<section class="wrap section"><span class="kicker">FICTIONAL WORKSPACE PREVIEW</span><h1 class="display">Inside a campaign.</h1><div class="metrics">${campaigns.map(c=>`<div class="metric"><span>${c.brand}</span><strong>${money((c.budget*100-c.allocated)/100)}</strong><small>Reward pool remaining</small></div>`).join('')}</div><section class="panel"><h2>Example submissions</h2><div class="ledger-table"><table><thead><tr>${['Clipper','Campaign','Review status','Eligible views','Recorded earnings'].map(k=>'<th>'+k+'</th>').join('')}</tr></thead><tbody>${clips.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div></section><a class="btn primary" href="/campaigns">Explore briefs</a></section>`;
}


