import {calculatorSection} from './calculators.js';

const routeButton=(href,label)=>`<a class="btn primary" href="${href}">${label}</a>`;

const paths={
  brand:[
    {title:'Share your video',copy:'Upload or link the original footage. Give clippers a clear brief with the message and product to keep.',detail:'One source can become many original edits.'},
    {title:'Set the campaign rules',copy:'Choose the platform, reward pool, rate per 1,000 verified views and dates. The team reviews your brief.',detail:'You control the budget and eligibility rules.'},
    {title:'Clippers make the edits',copy:'Once approved, your campaign opens. Clippers create short videos and publish from their own accounts.',detail:'Your campaign reaches different creator audiences.'},
    {title:'Track every result',copy:'See submitted posts, approved views, rewards, the percentage spent and your remaining campaign balance.',detail:'The workspace keeps the budget visible.'}
  ],
  clipper:[
    {title:'Find a campaign',copy:'Explore open briefs and choose one that fits your style. Check the platform, reward rate and posting rules.',detail:'Start with a brief you can make your own.'},
    {title:'Create your clip',copy:'Turn the brand footage into a short, original edit that follows the brief and keeps the message clear.',detail:'Your creativity shapes the story.'},
    {title:'Post it on your account',copy:'Publish on the campaign platform and add your creator code to the caption so the team can confirm the post is yours.',detail:'Your audience sees the video in your voice.'},
    {title:'Submit and earn',copy:'Paste the public post link into your workspace. The team checks ownership, the brief and eligible views.',detail:'Approved views draw from the reward pool.'}
  ]
};
const visuals={
  brand:[
    {label:'VIDEO',kind:'video',caption:'Your source footage'},
    {label:'BRIEF',kind:'rules',caption:'Rules + reward pool'},
    {label:'CREATORS',kind:'creators',caption:'Clips on their accounts'},
    {label:'RESULTS',kind:'results',caption:'Views + budget tracked'}
  ],
  clipper:[
    {label:'CAMPAIGN',kind:'campaign',caption:'Choose an open brief'},
    {label:'EDIT',kind:'edit',caption:'Make your version'},
    {label:'POST',kind:'post',caption:'Share with your audience'},
    {label:'REWARD',kind:'reward',caption:'Earn for approved views'}
  ]
};
function infographic(a){
 const labels=a==='brand'
  ?['SHARE VIDEO','SET BRIEF + BUDGET','CREATORS POST','TRACK RESULTS']
  :['FIND A CAMPAIGN','CREATE YOUR CLIP','POST TO YOUR AUDIENCE','APPROVED REWARD'];
 return `<div class="journey-infographic journey-${a}" role="img" aria-label="${a==='brand'?'Brand campaign: share video, set rules and budget, creators post, track verified views':'Clipper journey: find campaign, create clip, post it, earn for approved views'}"><div class="journey-labels">${labels.map((label,i)=>`<div class="journey-stage"><strong>${label}</strong>${i<3?'<span aria-hidden="true">&rarr;</span>':''}</div>`).join('')}</div><img src="/media/${a}flow.jpg" alt="" loading="lazy" decoding="async"></div>`;
}
let currentAudience='clipper';
function setAudience(a){if(Object.hasOwn(paths,a))currentAudience=a}
function guide(){
 const a=currentAudience;
 return `<section class="wrap guide-intro"><span class="kicker">HOW CLIPPAISA WORKS</span><div class="guide-title"><h1>One video.<br><em>Many new views.</em></h1><p>Brands share the footage and set the reward. Clippers make short videos for their own audiences. Approved views determine recorded rewards.</p></div></section><section class="wrap guide-steps"><div class="guide-bar"><h2>See the four steps</h2><div class="filters" role="group" aria-label="Choose a walkthrough">${['brand','clipper'].map(k=>`<button class="chip ${a===k?'active':''}" data-journey="${k}" aria-pressed="${a===k}">For ${k==='brand'?'brands':'clippers'}</button>`).join('')}</div></div>${infographic(a)}<div class="guide-grid">${paths[a].map((step,i)=>`<article class="guide-info-card"><span class="guide-step-number">${String(i+1).padStart(2,'0')}</span><div class="guide-step-copy"><h3>${step.title}</h3><p>${step.copy}</p><div class="guide-detail">${step.detail}</div></div></article>`).join('')}</div></section><section class="review-section"><div class="wrap review-grid"><div><span class="mono">VIEW VERIFICATION</span><h2>When does a view count?</h2><p>After a clipper submits a link, the team checks the creator code, the campaign rules and the eligible views. Approved rewards reduce the campaign balance.</p></div><div class="receipt"><div class="receipt-heading"><b>How rewards add up</b><span class="tag good">Illustrative</span></div><dl><div><dt>Verified views</dt><dd>625,000</dd></div><div><dt>Rate per 1,000</dt><dd>₹40</dd></div><div><dt>Calculation</dt><dd>625 × ₹40</dd></div></dl><div class="receipt-total"><span>Recorded reward</span><strong>₹25,000</strong></div></div></div></section>${calculatorSection(false)}<div class="wrap guide-cta">${routeButton('/join/'+a,a==='brand'?'Create a brand account':'Create a clipper account')}</div>`;
}
export {guide,setAudience};





