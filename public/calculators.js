const indian = new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});
const rupees = n => '₹'+indian.format(n);
const views = n => indian.format(n);
const percent = n => n+'%';
const modes = {
  earnings: {label:'Clipper earnings',title:'What could my clips earn?',result:'Estimated earnings',fields:[
    ['views','Eligible views per clip',10000,0,250000,1000,views],['clips','Number of clips',3,1,50,1,views],['rate','Reward per 1,000 views',40,1,500,1,rupees]
  ],calc:({views:v,clips,rate})=>({total:rupees(v*clips*rate/1000),rows:[['Total eligible views',views(v*clips)],['Gross creator earnings',rupees(v*clips*rate/1000)],['Creator fee deduction',rupees(0)]],note:'Illustrative rate. The live brief, eligibility review and available budget determine approved earnings.'})},
  plan: {label:'Brand budget',title:'How far could my budget go?',result:'Estimated view capacity',fields:[
    ['budget','Creator reward pool',500000,5000,2000000,5000,rupees],['target','Target eligible views',1000000,0,10000000,10000,views],['rate','Reward per 1,000 views',40,1,500,1,rupees]
  ],calc:({budget,target,rate})=>{const cost=target*rate/1000;return {total:views(Math.floor(budget*1000/rate)),rows:[['Creator rewards at target',rupees(cost)],['15% example brand fee',rupees(cost*.15)],['Total at target before tax',rupees(cost*1.15)],[cost>budget?'Additional budget needed':'Budget left at target',rupees(Math.abs(budget-cost))]],progress:Math.min(100,100*cost/budget),note:'Capacity at the selected rate. Actual eligible views depend on published clips and verification.'}}},
  balance:{label:'Campaign progress',title:'See where the budget goes.',result:'Budget remaining',fields:[
    ['budget','Campaign budget',500000,5000,2000000,5000,rupees],['used','Budget used',65,0,100,1,percent]
  ],calc:({budget,used})=>({total:rupees(budget*(100-used)/100),rows:[['Budget used',rupees(budget*used/100)],['Utilisation',percent(used)]],progress:used,note:'Drag the percentage to simulate approved campaign spend.'})}
};
const scenarios=Object.fromEntries(Object.entries(modes).map(([key,mode])=>[key,Object.fromEntries(mode.fields.map(([field,,initial])=>[field,initial]))]));
let selected='earnings';
export function setCalcMode(mode){if(Object.hasOwn(modes,mode))selected=mode}
function result(){
  const mode=modes[selected], value=mode.calc(scenarios[selected]);
  return `<span class="mono">${mode.result}</span><strong>${value.total}</strong><dl>${value.rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${Number.isFinite(value.progress)?`<progress aria-label="Budget utilisation" max="100" value="${value.progress}"></progress>`:''}<small>${value.note}</small>`;
}
export function calculatorSection(){
  const mode=modes[selected];
  return `<section class="wrap math-section" id="calculators"><span class="kicker">CAMPAIGN CALCULATORS</span><h2>Run the numbers.</h2><div class="math-box"><div class="calc-tabs">${Object.entries(modes).map(([key,m])=>`<button type="button" data-calcmode="${key}" aria-pressed="${key===selected}" class="${key===selected?'selected':''}">${m.label}</button>`).join('')}</div><div class="calc-layout"><div><h3>${mode.title}</h3><div class="sliders">${mode.fields.map(([key,label,,min,max,step,format])=>{const val=scenarios[selected][key];return `<label><span>${label}<output for="range-${key}">${format(val)}</output></span><input id="range-${key}" data-calcfield="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${val}" aria-valuetext="${format(val)}" style="--fill:${(val-min)*100/(max-min)}%"></label>`}).join('')}</div></div><div class="math-result" aria-live="polite">${result()}</div></div></div></section>`;
}
export function updateCalc(input){
  const field=modes[selected].fields.find(([key])=>key===input.dataset.calcfield);
  if(!field)return;
  const value=Number(input.value), formatted=field[6](value);
  scenarios[selected][field[0]]=value;
  input.closest('label').querySelector('output').value=formatted;
  input.setAttribute('aria-valuetext',formatted);
  input.style.setProperty('--fill',(value-field[3])*100/(field[4]-field[3])+'%');
  document.querySelector('.math-result').innerHTML=result();
}

