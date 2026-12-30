// The setup questions: all in order the first time, then one section at a time from Profile.
// First-time answers are kept as a draft until the last step, so closing the app loses nothing.
import{dayOf}from'./days.js'
import{eventList,putEvent}from'./events.js'
import{HOW,metricsFor,numberProblem,toNumber}from'./metrics.js'
import{fieldingFor,perWeekFor}from'./planner.js'
import{METRICS}from'./records.js'
import{NAME}from'./store.js'
import{$,button,closeSheet,esc,icon,note,sheet}from'./ui.js'

const DRAFT=NAME+'-setup-3',SHORT=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const WORKDAY=90
const EMPTY={name:'',positions:[],days:[90,90,0,90,90,180,0],perWeek:perWeekFor({}),gear:[],hard:1,numbers:{},events:[]}
const withDefaults=profile=>({...EMPTY,...profile,perWeek:perWeekFor(profile)})
const read=()=>{try{return JSON.parse(localStorage.getItem(DRAFT))}catch{return null}}
let a,step,editing

export const setupStarted=()=>!!read()
export function openSetup(){
  const kept=read()
  editing=false;a={...structuredClone(EMPTY),...kept?.a};step=kept?.step||0
}
export function openSection(profile,section){editing=true;a=structuredClone(withDefaults(profile));step=section}
const keep=()=>{if(!editing)try{localStorage.setItem(DRAFT,JSON.stringify({a,step}))}catch{/* only the draft is lost */}}
/** Where the event sheet reads and saves during setup. */
export const setupEvents={list:()=>a.events,athlete:()=>a,save:(key,e)=>{a.events=putEvent(a.events,key,e);keep();return true}}
export const dropDraft=()=>localStorage.removeItem(DRAFT)

// ---------- Pieces ----------
const pick=(key,v,label)=>button('answer',key+':'+v,label,{on:String(a[key])===String(v)})
const row=(key,options)=>`<div class="seg">${options.map(([v,l])=>pick(key,v,l)).join('')}</div>`
const named=(options,v)=>options.find(o=>o[0]===v)?.[1]
const YESNO=[[true,'Yes'],[false,'No']]
const GEAR=[['gym','Full gym'],['dumbbells','Dumbbells'],['tee','Tee'],['net','Net or cage'],['feeder','Auto feeder'],['field','Field'],['wall','Wall to throw at'],['ladder','Ladder'],['cones','Cones'],['medball','Med ball'],['box','Box']]
const SIDES=[['R','Right'],['L','Left']]
// How often he can do each: [kind, name, hint, most].
const TIMES=[
  ['strength','Strength','Most players do 2 or 3',3],['speed','Speed and agility','Most players do 1 or 2',3],['throwing','Throwing','Easy and hard days together',7],
  ['hitting','Full hitting','Cage or tee, 30 min',6],['daily','Daily hitting','A quick 15 min to stay sharp',7],['fielding','Position skills','Catching or infield, 45 min',6]
]
const timesFor=p=>TIMES.filter(([k])=>k!=='fielding'||fieldingFor(p).length)
const SPOTS={CF:[180,38],LF:[72,72],RF:[288,72],SS:[134,128],'2B':[226,128],'3B':[84,176],P:[180,182],'1B':[276,176],C:[180,272]},LATER=['LF','CF','RF','P']
const field=()=>`<svg class="field" viewBox="0 0 360 304" role="group" aria-label="Pick your positions"><path d="M180 262 28 110Q180-70 332 110Z" fill="none" stroke="var(--line)" stroke-width="2"/><path d="M180 262 104 186 180 110 256 186Z" fill="none" stroke="var(--soft)" stroke-width="2"/>${Object.entries(SPOTS).map(([p,[x,y]])=>{const n=a.positions.indexOf(p);return`<g class="pos ${['p1','p2'][n]||''}" data-act="spot" data-v="${p}" role="button" tabindex="0" aria-label="${p}${['', ', main',', second'][n+1]}"><circle cx="${x}" cy="${y}" r="24"/><text x="${x}" y="${y}">${p}</text></g>`}).join('')}</svg>`
const noThrow=()=>a.feel==='pain'||a.injured&&a.cleared===false

// A step with a `label` is also a section of the profile, and `sum` is its line there.
const STEPS=[
  {label:'About you',sum:p=>[p.name,p.grad&&'Class of '+p.grad,p.throws&&'throws '+named(SIDES,p.throws).toLowerCase()],title:'About you',ok:()=>a.grad&&a.throws,
    body:()=>{const y=+dayOf().slice(0,4)+(+dayOf().slice(5,7)>6?1:0);return`<h2>First name</h2><input id="name" value="${esc(a.name)}" maxlength="20" autocomplete="off" aria-label="First name"><h2>Graduation year</h2>${row('grad',[0,1,2,3,4].map(n=>[y+n,y+n]))}<h2>Bats</h2>${row('bats',[...SIDES,['S','Switch']])}<h2>Throws</h2>${row('throws',SIDES)}`}},
  {label:'Positions',sum:p=>[...p.positions,p.pitches&&!p.positions.includes('P')&&'also pitches'],title:'Where do you play?',text:'Tap your main spot, then your second one. Tap again to clear.',ok:()=>a.positions.length&&a.pitches!==undefined,
    body:()=>`${field()}<p class="soft" style="text-align:center">${a.positions.length?`Main: <b style="color:var(--accent)">${a.positions[0]}</b>${a.positions[1]?`, second: <b>${a.positions[1]}</b>`:''}`:'Nothing picked yet'}</p>${a.positions.some(p=>LATER.includes(p))?note('Outfield and pitching drills aren’t ready yet. You’ll get everything else.'):''}<h2>Do you pitch?</h2>${row('pitches',YESNO)}${a.pitches&&a.positions.includes('C')?note('Pitching and catching are both hard on your arm. Talk to your coach about how much of each you should do.'):''}`},
  {label:'Training days',sum:p=>[SHORT.filter((d,i)=>p.days[i]).join(' ')],title:'Days off, and time each day?',text:'Your own work, away from the team. In the off-season, plan on about 90 minutes, and more on a weekend day.',ok:()=>a.days.some(Boolean),
    body:()=>`<div class="days">${SHORT.map((d,i)=>`<div class="dayrow"><span>${d}</span>${button('dayOff',i,'Off',{on:!a.days[i],aria:d+' off'})}<input data-minutes="${i}" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="–" value="${a.days[i]||''}" aria-label="${d}, minutes"><span class="soft">min</span></div>`).join('')}</div>`},
  {label:'Times a week',sum:p=>timesFor(p).map(([k,n])=>`${n} ${p.perWeek[k]}`),title:'How many times a week?',text:'We’ll lay it out over your week, and you can move things around.',ok:()=>timesFor(a).some(([k])=>a.perWeek[k]),
    body:()=>timesFor(a).map(([k,n,hint,most])=>`<div class="count times"><div><b>${n}</b><p class="soft">${hint}</p></div><div class="stepper">${button('times',k+':-1','−',{off:!a.perWeek[k],aria:`Less ${n}`})}<output>${a.perWeek[k]}</output>${button('times',k+':1','+',{off:a.perWeek[k]>=most,aria:`More ${n}`})}</div></div>`).join('')},
  {label:'Gear and partner',sum:p=>[...p.gear.map(g=>named(GEAR,g)),p.partner&&'partner '+p.partner],title:'What do you have to work with?',text:'You’ll only get drills you can actually do.',ok:()=>a.partner&&a.lifting,
    body:()=>`<div class="chips">${GEAR.map(([v,l])=>button('toggle','gear:'+v,l,{on:a.gear.includes(v)})).join('')}</div><h2>Got a partner?</h2>${row('partner',[['usually','Usually'],['sometimes','Sometimes'],['never','Never']])}<h2>How long have you been lifting?</h2>${row('lifting',[['new','New'],['some','Under a year'],['yes','Over a year']])}`},
  {label:'Arm',sum:p=>[p.injured&&p.cleared===false?'Not cleared to throw':`Hard throwing ${p.hard} day${p.hard===1?'':'s'} a week`],title:'How’s your arm?',text:'This decides how much hard throwing you get.',ok:()=>(editing||a.feel)&&a.injured!==undefined&&(!a.injured||a.cleared!==undefined)&&(noThrow()||a.throwDays!==undefined),
    body:()=>`${editing?'':`<h2 style="margin-top:12px">Right now</h2>${row('feel',[['good','Good'],['tired','Tired'],['sore','Sore'],['pain','Pain']])}`}<h2>Hurt it in the last six months?</h2>${row('injured',YESNO)}${a.injured?`<h2>Are you cleared to throw?</h2>${row('cleared',[[true,'Yes'],[false,'Not yet']])}`:''}${noThrow()?note('No throwing in your plan for now. Talk to your parents or trainer first.'):`<h2>Days a week you throw now</h2>${row('throwDays',[[0,'0–1'],[2,'2–3'],[4,'4–5'],[6,'6–7']])}${a.throwDays<4?note('Hard throwing starts after two weeks of throwing at least four days.'):''}<h2>Hard throwing days a week</h2>${row('hard',[[0,0],[1,1],[2,2]])}<p class="soft small" style="margin-top:8px">Two is the limit, with at least a day between them.</p>`}`},
  {title:'Know any of your numbers?',text:'Leave blank what you don’t know. You can add them later.',ok:()=>!badNumber(),
    body:()=>metricsFor(a).map(k=>{const m=METRICS[k];return`<div class="numrow"><label for="n-${k}">${m.n}<small>${HOW[k]||'Lower is better'}</small></label><input id="n-${k}" data-number="${k}" inputmode="decimal" placeholder="–" value="${esc(a.numbers[k])}"><span class="soft">${m.u}</span></div>`}).join('')+'<p class="note warn" id="bad" hidden></p>'},
  {title:'Anything coming up?',text:'Showcases, tryouts, camps, big games. Your plan gets you ready and fresh for them.',ok:()=>true,
    body:()=>eventList(a.events)}
]
const filled=()=>metricsFor(a).filter(k=>String(a.numbers[k]??'').trim())
const badNumber=()=>filled().map(k=>numberProblem(k,a.numbers[k])).find(Boolean)

export const startPage=()=>({
  view:`<h1>Let’s build your plan</h1><div class="stk">${button('go','import','Existing user',{cls:'alt'})}${button('go','setup','New user',{cls:'go'})}</div>`,
  foot:''
})
export function setupPage(){
  const s=STEPS[step]
  if(editing)return{
    view:`<h1>${s.label}</h1>${s.text?`<p class="soft">${s.text}</p>`:''}<div style="margin-top:18px">${s.body()}</div>`,
    foot:`${button('step',-1,'Cancel',{cls:'alt'})}${button('step',1,'Save',{cls:'go',off:!s.ok()})}`
  }
  return{
    head:`<div class="top"><div class="bar" role="progressbar" aria-label="Setup" aria-valuemin="1" aria-valuenow="${step+1}" aria-valuemax="${STEPS.length}"><i style="width:${100*(step+1)/STEPS.length}%"></i></div>${button('startOver','','Start over',{cls:'plain'})}</div>`,
    view:`<h1>${s.title}</h1>${s.text?`<p class="soft">${s.text}</p>`:''}<div style="margin-top:18px">${s.body()}</div>`,
    foot:`${button('step',-1,'Back',{cls:'alt'})}${button('step',1,step===STEPS.length-1?'Build my week':'Next',{cls:'go',off:!s.ok()})}`
  }
}

export const profilePage=profile=>{
  const p=withDefaults(profile)
  return{
    view:`<h1>Profile</h1>${STEPS.map((s,i)=>s.label?button('section',i,`<b>${s.label}<small>${esc(s.sum(p).filter(Boolean).join(', ')||'Not set')}</small></b>${icon('next')}`,{cls:'today'}):'').join('')}
    <p class="soft small" style="margin-top:18px">A week you’ve saved stays as it is when you change these. To redo it, build a new one from Week.</p>`,
    foot:button('go','home','Back',{cls:'alt'})
  }
}

// ---------- What the buttons do ----------
const value=v=>v==='true'?true:v==='false'?false:/^\d+$/.test(v)?+v:v
const split=v=>{const i=v.indexOf(':');return[v.slice(0,i),v.slice(i+1)]}
/** `redraw(fresh)` shows the page again. `finish(records)` saves and leaves. */
export const setupActions=({redraw,finish,cancel})=>{
  const change=fn=>v=>{fn(v);keep();redraw()}
  return{
    answer:change(v=>{const[k,x]=split(v);a[k]=value(x);if(k==='injured'&&!a.injured)delete a.cleared}),
    toggle:change(v=>{const[k,x]=split(v),list=a[k],i=list.indexOf(x);i>=0?list.splice(i,1):list.push(x)}),
    times:change(v=>{const[k,by]=split(v);a.perWeek[k]+=+by}),
    dayOff:change(i=>{a.days[i]=a.days[i]?0:WORKDAY}),
    spot:change(p=>{const i=a.positions.indexOf(p);i>=0?a.positions.splice(i,1):a.positions.length<2?a.positions.push(p):a.positions[1]=p;if(a.positions.includes('P'))a.pitches=true}),
    startOver:()=>sheet(`<h1>Start over?</h1><p class="soft">This clears all your answers.</p><div class="stk">${button('startOverYes','','Start over',{cls:'alt'})}${button('close','','Keep going',{cls:'go'})}</div>`),
    startOverYes:()=>{dropDraft();closeSheet();cancel()},
    step:v=>{
      if(+v>0&&(editing||step===STEPS.length-1)){finish(answers());return}
      if(editing||+v<0&&!step)return cancel()
      step+=+v;keep();redraw(true)
    },
  }
}
// Typing never redraws, which would close the keyboard.
export function setupInput(el){
  if(el.id==='name')a.name=el.value.trim()
  else if(el.dataset.minutes){
    if(!/^[1-9]\d*$/.test(el.value))return
    a.days[el.dataset.minutes]=+el.value
    const off=el.previousElementSibling;off.classList.remove('on');off.setAttribute('aria-pressed',false)
    $('#foot .go').disabled=false
  }
  else if(el.dataset.number){
    a.numbers[el.dataset.number]=el.value
    const bad=badNumber();$('#foot .go').disabled=!!bad
    if(!bad)$('#bad').hidden=true
  }
  else return
  keep()
}
export function setupLeftField(el){
  if(el.dataset.minutes)el.value=a.days[el.dataset.minutes]||''
  if(el.dataset.number){const bad=badNumber();$('#bad').textContent=bad||'';$('#bad').hidden=!bad}
}

/** Sorts the answers into the records they're stored as. */
function answers(){
  const{feel,numbers,events,...profile}=a,day=dayOf(),records={profile}
  if(noThrow()||profile.throwDays===undefined)profile.throwDays??=0
  if(!editing){
    if(feel)records['a-'+Date.now()]={at:Date.now(),day,v:feel}
    for(const k of filled())records[`m-setup-${k}`]={metric:k,v:toNumber(a.numbers[k]),day,how:'setup'}
    for(const{key,...e}of events)records[key]=e
  }
  return records
}
