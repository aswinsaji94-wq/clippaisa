const link=(href,text,style='primary')=>`<a class="btn ${style}" href="${href}">${text}</a>`;
const heroText={
  home:['ATTENTION IS','THE NEW','CURRENCY.','Brands bring the footage. Clippers edit, publish and earn for verified views.'],
  brand:['ONE VIDEO.','MORE','PERSPECTIVES.','Give creators a brief, set your reward pool and track the views their edits earn.'],
  clipper:['YOUR EDIT.','YOUR','AUDIENCE.','Find a brief, make the cut and submit your post for review.']
};
function masthead(audience){
 const [a,b,c,desc]=heroText[audience];
 return `<section class="attention-hero"><picture><source media="(max-width:700px)" srcset="/media/clippaisa-hero-mobile.jpg"><img src="/media/clippaisa-hero.jpg" alt="Young woman creator sharing a short video through a red glass attention ring" fetchpriority="high"></picture><div class="wrap hero-layout"><div class="hero-type"><h1>${a} <br>${b} <br><em>${c}</em></h1><p>${desc}</p><div class="actions">${link(audience==='brand'?'/join/brand':'/join/clipper',audience==='brand'?'Launch a campaign':'Start earning','hero-solid')}${link(audience==='home'?'/join/brand':'/how-it-works?for='+audience,audience==='home'?'Launch a campaign':'How it works','hero-clear')}</div></div><div class="hero-readout" aria-label="Illustrative reward at ₹40 per 1,000 verified views"><span>Every view has value</span><strong>625,000 <small>verified views</small></strong><i></i><strong>₹25,000 <small>creator reward</small></strong></div></div></section>`;
}
function story(){
 return `<section class="wrap story-section"><div class="story-heading"><div><span class="kicker">HOW IT WORKS</span><h2>One shoot.<br><em>Many edits.</em></h2></div><div><p>Follow a campaign from the brand’s original footage to a creator’s published clip.</p>${link('/how-it-works','Explore the walkthrough','light')}</div></div><div class="contact-strip">${[['source','Brand footage','Source'],['edit','Creator edit','Cut'],['publish','Published clip','Post']].map(([im,label,step])=>`<figure><img loading="lazy" src="/media/${im}.webp" alt="${label} from a headphone campaign"><figcaption><span>${label}</span><i>${step}</i></figcaption></figure>`).join('')}</div></section>`;
}
function preview(){return `<section class="preview-zone"><div class="wrap preview-grid"><div><span class="kicker">WORKSPACE PREVIEW</span><h2>See what each<br>view earns.</h2><p>Brands track the reward pool. Clippers see their approved earnings after a post is reviewed.</p>${link('/how-it-works#calculators','Try the calculators','hero-clear')} <a class="demo-link" href="/demo">Preview workspace</a></div><div class="preview-ledger"><div class="ledger-head"><b>NOVA Audio</b><span>Demo campaign</span></div><small>Reward pool remaining</small><strong>₹1,75,000</strong><progress max="100" value="65" aria-label="65% budget used"></progress><div class="ledger-line"><span>Approved rewards</span><b>₹3,25,000</b></div><div class="ledger-line"><span>Total reward pool</span><b>₹5,00,000</b></div></div></div></section>`;}
export function editorialHome(brand,band,board,clipper=false){
  const audience=brand?'brand':clipper?'clipper':'home';
  return masthead(audience)+band()+board()+story()+preview()+`<section class="final-cta wrap"><div class="final-cta-content"><h2>Your content. More attention.<br>More possibilities.</h2><div class="actions">${link('/join/clipper','Start earning')}${link('/join/brand','Launch a campaign','light')}</div></div></section>`;
}

