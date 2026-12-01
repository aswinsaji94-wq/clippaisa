import {randomBytes, randomUUID, createHash, timingSafeEqual, scrypt} from 'node:crypto';
import {promisify} from 'node:util';
import {read,save} from '../lib/store.js';
const derive=promisify(scrypt);
const digest=s=>createHash('sha256').update(s).digest('hex');
const fail=(msg,code=400)=>{throw Object.assign(new Error(msg),{status:code})};
const check=(v,m,c)=>{if(!v)fail(m,c)};
const text=(v,min,max)=>{check(typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max,'Check the length of the highlighted fields.');return v.trim()};
const number=(v,max,min=0)=>{const n=Number(v);check(v!==''&&Number.isSafeInteger(n)&&n>=min&&n<=max,'Enter a valid whole number.');return n};
const allocated=(db,id)=>db.clips.filter(s=>s.campaign===id&&s.status==='Approved').reduce((sum,s)=>sum+s.earned,0);
const publicUser=u=>({id:u.id,name:u.name,email:u.email,role:u.role,code:u.code,emailVerified:u.emailVerified!==false,suspended:!!u.suspended});
const platforms=['YouTube Shorts','Instagram Reels','Facebook Reels'];
const kinds=['Music','Lifestyle','Sport','Other'];
const defaults={defaultRate:40,fee:15,categories:['Technology','Fashion','Lifestyle','Music','Sport','Other'],showDemos:true,heroCopy:'',announcement:'',faq:''};
const audit=(db,user,action,reason='')=>{db.audit??=[];db.audit.unshift({at:Date.now(),name:user.name,action,reason});db.audit=db.audit.slice(0,100)};
const optionalLink=v=>v? safeLink(v).href:'';
const validDate=v=>{if(!v)return '';check(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v)),'Enter a valid date.');return v};
function safeLink(value){
  let url;try{url=new URL(value)}catch{fail('Enter a complete https link.')}
  check(url.protocol==='https:'&&!url.username&&!url.password&&url.href.length<1500,'Use a secure https link.');return url;
}
function identify(value){
  const u=safeLink(value),host=u.hostname.replace(/^(www\.|m\.)/,''),parts=u.pathname.split('/').filter(Boolean);
  let id;
  if(host==='youtu.be'||host==='youtube.com'){
    id=host==='youtu.be'?parts[0]:parts[0]==='watch'?u.searchParams.get('v'):['shorts','live'].includes(parts[0])?parts[1]:null;
    check(/^[\w-]{11}$/.test(id||''),'Enter a YouTube video or Shorts link.');
    return {platform:platforms[0],url:'https://www.youtube.com/watch?v='+id,videoId:id};
  }
  if(host==='instagram.com'&&['reel','reels'].includes(parts[0])&&/^[\w-]+$/.test(parts[1]||''))return {platform:platforms[1],url:'https://www.instagram.com/reel/'+parts[1]+'/'};
  if(host==='facebook.com'&&parts[0]==='reel'&&/^\d+$/.test(parts[1]||''))return {platform:platforms[2],url:'https://www.facebook.com/reel/'+parts[1]+'/'};
  fail('Use a direct YouTube, Instagram Reel or Facebook Reel link.');
}
const rateLimits=new Map();
function throttle(req){
  const ip=String(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'').split(',')[0];
  const now=Date.now();if(rateLimits.size>10000)for(const [k,v] of rateLimits)if(v.until<now)rateLimits.delete(k);
  let r=rateLimits.get(ip);if(!r||r.until<now){r={n:0,until:now+600000};rateLimits.set(ip,r)}
  check(++r.n<=45,'Please wait before trying again.',429);
}
async function lookup(clip){
  check(clip.videoId,'Open the original post to review this platform.');
  const meta=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(clip.url),{signal:AbortSignal.timeout(6500)});
  check(meta.ok,'YouTube could not read this public post. Check the original link.',422);
  const {title,author_name}=await meta.json();let views=null;
  if(process.env.YOUTUBE_API_KEY){
    const url=new URL('https://www.googleapis.com/youtube/v3/videos');url.search=new URLSearchParams({part:'statistics',id:clip.videoId,key:process.env.YOUTUBE_API_KEY});
    const r=await fetch(url,{signal:AbortSignal.timeout(6500)});if(r.ok){const count=(await r.json()).items?.[0]?.statistics?.viewCount;if(count!==undefined)views=Number(count)}
  }
  return {title,author:author_name,views};
}
async function operate(req,db,body,token){
  db.settings={...defaults,...db.settings};db.audit??=[];db.messages??=[];
  const {action}=body,session=db.sessions.find(s=>s.hash===digest(token)&&s.until>Date.now());
  const user=session&&db.users.find(u=>u.id===session.uid);
  const role=(r)=>check(user?.role===r,'Sign in with the correct workspace account.',403);
  if(action==='state'){
    const cs=db.campaigns.filter(c=>c.status==='Open'||user?.role==='admin'||c.owner===user?.id||db.clips.some(i=>i.owner===user?.id&&i.campaign===c.id));
    const clips=db.clips.filter(s=>user&&(user.role==='admin'||s.owner===user.id||cs.some(c=>c.id===s.campaign&&c.owner===user.id)));
    return {data:{user:user?publicUser(user):null,campaigns:cs.map(c=>({...c,allocated:allocated(db,c.id),source:user?c.source:null})),clips,accounts:user?.role==='admin'?db.users.map(publicUser):[],ownerReady:db.users.some(u=>u.role==='admin'),settings:db.settings,joined:user?.joined||[],saved:user?.saved||[],audit:user?.role==='admin'?db.audit:[],messages:user?.role==='admin'?db.messages:[],emailReady:!!(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM)}};
  }
  if(action==='logout'){db.sessions=db.sessions.filter(s=>s.hash!==digest(token));return {write:true,cookie:''}}
  if(action==='signup'||action==='login'){
    const email=text(body.email,3,254).toLowerCase();check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid email.');
    const pw=text(body.password,action==='signup'?12:1,128);
    let account=db.users.find(u=>u.email===email&&u.role===body.role);
    if(action==='signup'){
      if(body.role==='admin'){
        check(!db.users.some(u=>u.role==='admin')&&process.env.OWNER_SETUP_HASH&&digest(String(body.setup||''))===process.env.OWNER_SETUP_HASH,'Owner invitation is invalid or has been used.',403);
      }else check(['clipper','brand'].includes(body.role),'Choose your account type.');
      check(!account,'An account exists for this email. Sign in instead.',409);
      const salt=randomBytes(16).toString('hex'),hash=(await derive(pw,salt,64)).toString('hex');
      account={id:randomUUID(),email,name:text(body.name,2,70),role:body.role,salt,hash,code:'CLP-'+randomBytes(5).toString('hex').toUpperCase(),joined:[],saved:[],emailVerified:!process.env.RESEND_API_KEY};
      db.users.push(account);
    }else{
      const hash=await derive(pw,account?.salt||'not-an-account',64);
      check(account&&timingSafeEqual(hash,Buffer.from(account.hash,'hex'))&&!account.suspended,'Email or password is incorrect for this workspace.',401);
    }
    const cookie=randomBytes(32).toString('hex');
    db.sessions=db.sessions.filter(s=>s.until>Date.now()&&s.hash!==digest(token));
    db.sessions.push({uid:account.id,hash:digest(cookie),until:Date.now()+7*86400000});return {cookie,write:true};
  }
  check(user,'Please sign in to continue.',401);
  if(action==='create'){
    role('brand');const rate=number(body.rate,100000,1),budget=number(body.budget,10000000,1);
    check(platforms.includes(body.platform)&&db.settings.categories.includes(body.category),'Select a category and platform.');
    const start=validDate(body.start),end=validDate(body.end);check(!start||!end||start<=end,'The end date must follow the start date.');
    db.campaigns.unshift({id:randomUUID(),owner:user.id,brand:user.name,title:text(body.title,4,85),brief:text(body.brief,12,1800),source:safeLink(body.source).href,thumbnail:optionalLink(body.thumbnail),assets:optionalLink(body.assets),audience:body.audience?text(body.audience,1,140):'',start,end,platform:body.platform,category:body.category,rate,budget,fee:db.settings.fee,status:body.draft?'Draft':'Pending',created:Date.now()});
    audit(db,user,body.draft?'Saved draft':'Submitted campaign');return {write:true};
  }
  if(action==='editCampaign'){
    role('brand');const c=db.campaigns.find(c=>c.id===body.id&&c.owner===user.id&&['Draft','Declined'].includes(c.status));check(c,'This draft cannot be edited.',403);
    Object.assign(c,{title:text(body.title,4,85),brief:text(body.brief,12,1800),source:safeLink(body.source).href,budget:number(body.budget,10000000,1),rate:number(body.rate,100000,1)});audit(db,user,'Edited campaign',c.title);return {write:true};
  }
  if(action==='publishDraft'){
    role('brand');const c=db.campaigns.find(c=>c.id===body.id&&c.owner===user.id&&['Draft','Declined'].includes(c.status));check(c,'This draft cannot be submitted.',403);c.status='Pending';audit(db,user,'Submitted draft',c.title);return {write:true};
  }
  if(['pauseCampaign','resumeCampaign'].includes(action)){
    const c=db.campaigns.find(c=>c.id===body.id);check(c&&(user.role==='admin'||c.owner===user.id),'Campaign unavailable.',403);
    check(c.status===(action==='pauseCampaign'?'Open':'Paused'),'Campaign status has changed.',409);c.status=action==='pauseCampaign'?'Paused':'Open';audit(db,user,action,c.title);return {write:true};
  }
  if(action==='campaign'){
    const c=db.campaigns.find(c=>c.id===body.id);check(c,'Campaign unavailable.',404);
    if(body.status==='Closed')check((user.id===c.owner||user.role==='admin')&&c.status==='Open','Campaign cannot be closed.',403);
    else {role('admin');check(c.status==='Pending'&&['Open','Declined'].includes(body.status),'Campaign already reviewed.',409)}
    c.status=body.status;audit(db,user,'Campaign '+body.status,c.title);return {write:true};
  }
  if(['joinCampaign','bookmark'].includes(action)){
    role('clipper');const c=db.campaigns.find(c=>c.id===body.id&&c.status==='Open');check(c,'Campaign unavailable.',404);
    const key=action==='bookmark'?'saved':'joined';user[key]??=[];const pos=user[key].indexOf(c.id);
    if(action==='joinCampaign'&&pos<0)user[key].push(c.id);else if(action==='bookmark'){if(pos<0)user[key].push(c.id);else user[key].splice(pos,1)}
    return {write:true};
  }
  if(action==='submit'){
    role('clipper');const c=db.campaigns.find(c=>c.id===body.id&&c.status==='Open');check(c,'This campaign is closed.');
    check(allocated(db,c.id)<c.budget*100,'This campaign has used its full budget.');
    const info=identify(body.url);check(info.platform===c.platform,'This link must match the campaign platform.');
    check(!db.clips.some(s=>s.url===info.url),'This post has already been submitted.',409);
    db.clips.unshift({id:randomUUID(),campaign:c.id,owner:user.id,clipper:user.name,code:user.code,...info,status:'In review',views:0,earned:0,created:Date.now()});audit(db,user,'Submitted clip',c.title);return {write:true};
  }
  if(action==='review'||action==='lookup'){
    role('admin');const clip=db.clips.find(s=>s.id===body.id);check(clip,'Post unavailable.',404);
    if(action==='lookup')return {data:await lookup(clip)};
    check(['In review','Disputed','Evidence requested'].includes(clip.status),'This post was already reviewed.',409);
    const c=db.campaigns.find(c=>c.id===clip.campaign);
    check(['Approved','Declined'].includes(body.status),'Select a decision.');
    const note=text(body.note,3,600);let views=0,earned=0;
    if(body.status==='Approved'){
      check(body.confirmed===true,'Confirm the owner code, brief and views first.');
      views=number(body.views,1000000000);const used=allocated(db,c.id);
      earned=Math.min(Math.round(views*c.rate/10),Math.max(0,c.budget*100-used));
    }
    Object.assign(clip,{status:body.status,note,views,earned,reviewed:Date.now()});audit(db,user,'Reviewed clip',body.status);return {write:true};
  }
  if(['dispute','provideEvidence','requestEvidence'].includes(action)){
    const clip=db.clips.find(c=>c.id===body.id);check(clip,'Post unavailable.',404);
    if(action==='dispute'){role('clipper');check(clip.owner===user.id&&clip.status==='Declined','This decision cannot be disputed.',403);clip.dispute=text(body.reason,3,600);clip.status='Disputed'}
    if(action==='provideEvidence'){role('clipper');check(clip.owner===user.id&&clip.status==='Evidence requested','Evidence is not requested.',403);clip.evidence=safeLink(body.evidence).href;clip.status='In review'}
    if(action==='requestEvidence'){role('admin');check(['In review','Disputed'].includes(clip.status),'Evidence cannot be requested.',409);clip.note=text(body.reason,3,600);clip.status='Evidence requested'}
    audit(db,user,action);return {write:true};
  }
  if(action==='profile'){user.name=text(body.name,2,70);audit(db,user,'Updated profile');return {write:true}}
  if(action==='contact'){db.messages.unshift({name:user.name,email:user.email,text:text(body.message,5,1500),at:Date.now()});audit(db,user,'Contacted support');return {write:true}}
  if(action==='settings'){
    role('admin');const fee=number(body.fee,100),defaultRate=number(body.rate,100000,1);
    const categories=text(body.categories,3,500).split(',').map(s=>s.trim()).filter(Boolean).slice(0,20);
    check(categories.length>0,'Add at least one campaign category.');
    db.settings={...db.settings,fee,defaultRate,categories,heroCopy:body.heroCopy?text(body.heroCopy,1,500):'',announcement:body.announcement?text(body.announcement,1,500):'',faq:body.faq?text(body.faq,1,1000):'',showDemos:body.showDemos===true};
    audit(db,user,'Updated platform settings');return {write:true};
  }
  if(action==='accountStatus'){
    role('admin');const target=db.users.find(u=>u.id===body.id&&u.role!=='admin');check(target,'Account unavailable.',404);
    check(['Active','Suspended'].includes(body.status),'Invalid status.');target.suspended=body.status==='Suspended';
    if(target.suspended)db.sessions=db.sessions.filter(s=>s.uid!==target.id);
    audit(db,user,'Account '+body.status,target.name);return {write:true};
  }
  fail('Unknown action.',404);
}
export function makeHandler(storage){
  return async function handler(req,res){
    res.setHeader('Cache-Control','private, no-store');
    try{
      check(['POST','GET'].includes(req.method),'Method unavailable.',405);
      if(req.method==='POST'){
        check(String(req.headers['content-type']).startsWith('application/json'),'JSON required.',415);
        if(req.headers.origin)check(new URL(req.headers.origin).host===req.headers.host,'Invalid request origin.',403);
      }
      const body=req.method==='GET'?{action:'state'}:req.body||{};
      check(JSON.stringify(body).length<8000,'Request too large.',413);
      if(['signup','login'].includes(body.action))throttle(req);
      const token=(req.headers.cookie||'').match(/(?:^|;\s*)v2e=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
      for(let i=0;i<4;i++){
        const {state,etag}=await storage.read();const out=await operate(req,state,body,token);
        if(out.write)try{await storage.save(state,etag)}catch(e){if(/precondition|already exists|conflict/i.test(e.name+' '+e.message)&&i<3)continue;throw e}
        if(out.cookie!==undefined)res.setHeader('Set-Cookie','v2e='+out.cookie+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+(out.cookie?604800:0));
        return res.status(200).json(out.data||{ok:true});
      }
    }catch(e){if(!e.status)console.error('Workspace request error:',e.name,String(e.message).replace(/https?:\/\/\S+/g,'[service]').slice(0,160));return res.status(e.status||503).json({error:e.status?e.message:'Workspace temporarily unavailable. Please retry.'})}
  };
}
export default makeHandler({read,save});
