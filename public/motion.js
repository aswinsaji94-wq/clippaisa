const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target)}
},{threshold:.08,rootMargin:'0px 0px 35px 0px'}):null;
function reveal(){
 if(reduced.matches||!observer)return;
 document.querySelectorAll('#main .card,#main .story-heading,#main .contact-strip figure,#main .preview-grid>div,#main .guide-grid article,#main .math-box,#main .receipt,#main .final-cta,#main .panel,#main .metric').forEach(el=>{
  if(el.dataset.motion)return;el.dataset.motion='1';el.classList.add('reveal');observer.observe(el);
 });
}
const root=document.getElementById('main');
new MutationObserver(()=>requestAnimationFrame(reveal)).observe(root,{childList:true,subtree:true});
requestAnimationFrame(reveal);

