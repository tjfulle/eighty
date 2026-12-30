// The setup questions: all in order the first time, then one section at a time from Profile.
// First-time answers are kept as a draft until the last step, so closing the app loses nothing.
import{addDays,dayOf,daysBetween}from'./days.js'
import{METRICS}from'./records.js'
import{NAME}from'./store.js'
import{$,button,closeSheet,esc,icon,note,sheet,shortDay}from'./ui.js'

const DRAFT=NAME+'-setup',SHORT=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const EMPTY={name:'',positions:[],days:[60,60,60,60,60,60,0],daily:true,goals:[],gear:[],hard:1,numbers:{},events:[]}
const read=()=>{try{return JSON.parse(localStorage.getItem(DRAFT))}catch{return null}}
let a,step,editing

export const setupStarted=()=>!!read()
export function openSetup(){
  const kept=read()
  editing=false;a={...structuredClone(EMPTY),...kept?.a};step=kept?.step||0
}
export function openSection(profile,section){editing=true;a=structuredClone({...EMPTY,...profile});step=section}
const keep=()=>{if(!editing)try{localStorage.setItem(DRAFT,JSON.stringify({a,step}))}catch{/* only the draft is lost */}}
export const dropDraft=()=>localStorage.removeItem(DRAFT)

// ---------- Pieces ----------
const pick=(key,v,label)=>button('answer',key+':'+v,label,{on:String(a[key])===String(v)})
const row=(key,options)=>`<div class="seg">${options.map(([v,l])=>pick(key,v,l)).join('')}</div>`
const big=(key,options)=>`<div class="big">${options.map(([v,l,s])=>button(Array.isArray(a[key])?'toggle':'answer',key+':'+v,`${l}<small>${s}</small>`,{on:Array.isArray(a[key])?a[key].includes(v):a[key]===v})).join('')}</div>`
const named=(options,v)=>options.find(o=>o[0]===v)?.[1]
const YESNO=[[true,'Yes'],[false,'No']]
const GEAR=[['gym','Full gym'],['dumbbells','Dumbbells'],['tee','Tee'],['net','Net or cage'],['feeder','Auto feeder'],['field','Field'],['wall','Wall to throw at'],['ladder','Ladder'],['cones','Cones'],['medball','Med ball'],['box','Box']]
const SIDES=[['R','Right'],['L','Left']]
const SEASONS=[['off','Off-season','No games. Time to build.'],['pre','Preseason','Tryouts or practice coming up.'],['in','In season','Playing games most weeks.']]
const GOALS=[['speed','Speed','First step, steals, a faster 60'],['strength','Strength','Squat, hinge, press, pull'],['hitting','Hitting','More swings, tougher rounds'],['arm','Arm','Throw harder, safely'],['defense','Defense','Hands, feet and transfers']]
const SPOTS={CF:[180,38],LF:[72,72],RF:[288,72],SS:[134,128],'2B':[226,128],'3B':[84,176],P:[180,182],'1B':[276,176],C:[180,272]},LATER=['LF','CF','RF','P']
const field=()=>`<svg class="field" viewBox="0 0 360 304" role="group" aria-label="Pick your positions"><path d="M180 262 28 110Q180-70 332 110Z" fill="none" stroke="var(--line)" stroke-width="2"/><path d="M180 262 104 186 180 110 256 186Z" fill="none" stroke="var(--soft)" stroke-width="2"/>${Object.entries(SPOTS).map(([p,[x,y]])=>{const n=a.positions.indexOf(p);return`<g class="pos ${['p1','p2'][n]||''}" data-act="spot" data-v="${p}" role="button" tabindex="0" aria-label="${p}${['', ', main',', second'][n+1]}"><circle cx="${x}" cy="${y}" r="24"/><text x="${x}" y="${y}">${p}</text></g>`}).join('')}</svg>`
const noThrow=()=>a.feel==='pain'||a.injured&&a.cleared===false

/** The numbers worth asking this athlete for. */
export const metricsFor=({positions,pitches})=>Object.keys(METRICS).filter(k=>{
  const plays=list=>positions.some(p=>list.includes(p))
  return k==='infield'?plays(['1B','2B','3B','SS']):k==='outfield'?plays(['LF','CF','RF']):k==='catcher'||k==='pop'?plays(['C']):k==='pitch'?pitches:true
})
const HOW={exit:'Best off a tee',bat:'From a bat sensor',hand:'From a bat sensor',infield:'Across the diamond',outfield:'With a crow hop',catcher:'Throw to second',pitch:'Fastball off the mound',broad:'Best of three'}

// A step with a `label` is also a section of the profile, and `sum` is its line there.
const STEPS=[
  {label:'About you',sum:p=>[p.name,p.grad&&'Class of '+p.grad,p.throws&&'throws '+named(SIDES,p.throws).toLowerCase()],title:'Let’s build your plan',text:'A few quick questions. You can change any of it later.',ok:()=>a.grad&&a.throws,
    body:()=>{const y=+dayOf().slice(0,4)+(+dayOf().slice(5,7)>6?1:0);return`${editing?'':button('go','import','I already have an account',{cls:'alt wide'})}<h2>First name</h2><input id="name" value="${esc(a.name)}" maxlength="20" autocomplete="off" aria-label="First name"><h2>Graduation year</h2>${row('grad',[0,1,2,3,4].map(n=>[y+n,y+n]))}<h2>Bats</h2>${row('bats',[...SIDES,['S','Switch']])}<h2>Throws</h2>${row('throws',SIDES)}${editing?'':button('go','drills','I’m a coach. Take me to the drills.',{cls:'plain wide'})}`}},
  {label:'Positions',sum:p=>[...p.positions,p.pitches&&!p.positions.includes('P')&&'also pitches'],title:'Where do you play?',text:'Tap your main spot, then your second one. Tap again to clear.',ok:()=>a.positions.length&&a.pitches!==undefined,
    body:()=>`${field()}<p class="soft" style="text-align:center">${a.positions.length?`Main: <b style="color:var(--accent)">${a.positions[0]}</b>${a.positions[1]?`, second: <b>${a.positions[1]}</b>`:''}`:'Nothing picked yet'}</p>${a.positions.some(p=>LATER.includes(p))?note('Outfield and pitching drills aren’t ready yet. You’ll get everything else.'):''}<h2>Do you pitch?</h2>${row('pitches',YESNO)}${a.pitches&&a.positions.includes('C')?note('Pitching and catching are both hard on your arm. Talk to your coach about how much of each you should do.'):''}`},
  {label:'Season',sum:p=>[named(SEASONS,p.season)],title:'What time of year is it for you?',text:'More building in the off-season, more staying fresh once games start.',ok:()=>a.season,
    body:()=>big('season',SEASONS)},
  {label:'Training days',sum:p=>[SHORT.filter((d,i)=>p.days[i]).join(' ')],title:'When can you train?',text:'Minutes for your main workout each day.',ok:()=>a.days.some(Boolean),
    body:()=>`<div class="days">${SHORT.map((d,i)=>`<div class="dayrow"><span>${d}</span><div class="seg">${[0,30,60,90].map(m=>button('day',i+':'+m,m||'Off',{on:a.days[i]===m,aria:`${d}, ${m?m+' minutes':'off'}`})).join('')}</div></div>`).join('')}</div><h2>Throw and hit a little every day?</h2><p class="soft" style="margin-bottom:10px">10–15 minutes each, on top of your main workout.</p>${row('daily',YESNO)}`},
  {label:'Goals',sum:p=>p.goals.map(g=>named(GOALS,g)),title:'What do you want most?',text:'Pick two. They get the most time.',ok:()=>a.goals.length===2,
    body:()=>big('goals',GOALS)},
  {label:'Gear and partner',sum:p=>[...p.gear.map(g=>named(GEAR,g)),p.partner&&'partner '+p.partner],title:'What do you have to work with?',text:'You’ll only get drills you can actually do.',ok:()=>a.partner&&a.lifting,
    body:()=>`<div class="chips">${GEAR.map(([v,l])=>button('toggle','gear:'+v,l,{on:a.gear.includes(v)})).join('')}</div><h2>Got a partner?</h2>${row('partner',[['usually','Usually'],['sometimes','Sometimes'],['never','Never']])}<h2>How long have you been lifting?</h2>${row('lifting',[['new','New'],['some','Under a year'],['yes','Over a year']])}`},
  {label:'Arm',sum:p=>[p.injured&&p.cleared===false?'Not cleared to throw':`Hard throwing ${p.hard} day${p.hard===1?'':'s'} a week`],title:'How’s your arm?',text:'This decides how much hard throwing you get.',ok:()=>(editing||a.feel)&&a.injured!==undefined&&(!a.injured||a.cleared!==undefined)&&(noThrow()||a.throwDays!==undefined),
    body:()=>`${editing?'':`<h2 style="margin-top:12px">Right now</h2>${row('feel',[['good','Good'],['tired','Tired'],['sore','Sore'],['pain','Pain']])}`}<h2>Hurt it in the last six months?</h2>${row('injured',YESNO)}${a.injured?`<h2>Are you cleared to throw?</h2>${row('cleared',[[true,'Yes'],[false,'Not yet']])}`:''}${noThrow()?note('No throwing in your plan for now. Talk to your parents or trainer first.'):`<h2>Days a week you throw now</h2>${row('throwDays',[[0,'0–1'],[2,'2–3'],[4,'4–5'],[6,'6–7']])}${a.throwDays<4?note('Hard throwing starts after two weeks of throwing at least four days.'):''}<h2>Hard throwing days a week</h2>${row('hard',[[0,0],[1,1],[2,2]])}<p class="soft small" style="margin-top:8px">Two is the limit, with at least a day between them.</p>`}`},
  {title:'Know any of your numbers?',text:'Leave blank what you don’t know. You can add them later.',ok:()=>!badNumber(),
    body:()=>metricsFor(a).map(k=>{const m=METRICS[k];return`<div class="numrow"><label for="n-${k}">${m.n}<small>${HOW[k]||'Lower is better'}</small></label><input id="n-${k}" data-number="${k}" inputmode="decimal" placeholder="–" value="${esc(a.numbers[k])}"><span class="soft">${m.u}</span></div>`}).join('')+'<p class="note warn" id="bad" hidden></p>'},
  {title:'Anything coming up?',text:'Showcases, tryouts, camps, big games. Your plan gets you ready and fresh for them.',ok:()=>true,
    body:()=>`${a.events.map((e,i)=>eventCard(e,i)).join('')}${button('event','new','Add an event',{cls:'alt wide'})}`}
]
const number=k=>parseFloat(String(a.numbers[k]).replace(',','.'))
const filled=()=>metricsFor(a).filter(k=>String(a.numbers[k]??'').trim())
const badNumber=()=>{const k=filled().find(k=>!(number(k)>=METRICS[k].min&&number(k)<=METRICS[k].max));return k&&`${METRICS[k].n} should be ${METRICS[k].min} to ${METRICS[k].max} ${METRICS[k].u}.`}

export function setupPage(){
  const s=STEPS[step]
  if(editing)return{
    view:`<h1>${s.label}</h1>${step?`<p class="soft">${s.text}</p>`:''}<div style="margin-top:18px">${s.body()}</div>`,
    foot:`${button('step',-1,'Cancel',{cls:'alt'})}${button('step',1,'Save',{cls:'go',off:!s.ok()})}`
  }
  return{
    head:`<div class="bar" role="progressbar" aria-label="Setup" aria-valuemin="1" aria-valuenow="${step+1}" aria-valuemax="${STEPS.length}"><i style="width:${100*(step+1)/STEPS.length}%"></i></div>`,
    view:`<h1>${s.title}</h1><p class="soft">${s.text}</p><div style="margin-top:18px">${s.body()}</div>`,
    foot:`${step?button('step',-1,'Back',{cls:'alt'}):''}${button('step',1,step===STEPS.length-1?'Build my week':'Next',{cls:'go',off:!s.ok()})}`
  }
}

export const profilePage=profile=>{
  const p={...EMPTY,...profile}
  return{
    view:`<h1>Profile</h1>${STEPS.map((s,i)=>s.label?button('section',i,`<b>${s.label}<small>${esc(s.sum(p).filter(Boolean).join(', ')||'Not set')}</small></b>${icon('next')}`,{cls:'today'}):'').join('')}
    <p class="soft small" style="margin-top:18px">A week you’ve saved stays as it is when you change these. To redo it, build a new one from Week.</p>`,
    foot:button('go','home','Back',{cls:'alt'})
  }
}

// ---------- Events ----------
const TYPES=['Showcase','Tryout','College camp','Tournament','Big game'],TESTS=[['sixty','60'],['exit','Exit velo'],['infield','Infield velo'],['outfield','Outfield velo'],['pop','Pop time'],['pitch','Pitching']]
let ev,evAt
const eventCard=(e,i)=>{const n=daysBetween(dayOf(),e.day);return button('event',i,`<b>${n>0?n:'Now'}<small>${n>0?n===1?'day':'days':''}</small></b><span>${esc(e.n)}<small>${shortDay(e.day)}${e.len>1?' to '+shortDay(addDays(e.day,e.len-1)):''}${e.big?', a big one':''}</small>${e.tests.length?`<small>Tested: ${e.tests.map(k=>TESTS.find(t=>t[0]===k)[1]).join(', ')}</small>`:''}</span>`,{cls:'ev'})}
function eventSheet(problem=''){
  const mine=metricsFor(a)
  sheet(`<h1>${evAt===undefined?'Add an event':'Edit event'}</h1><div class="chips" style="margin-top:14px">${TYPES.map(t=>button('evType',t,t,{on:ev.type===t})).join('')}</div><h2>Name</h2><input id="ev-n" value="${esc(ev.n)}" placeholder="Optional" maxlength="40" autocomplete="off" aria-label="Name"><h2>First day</h2><input id="ev-day" type="date" value="${ev.day}" min="${dayOf()}" aria-label="First day"><h2>How many days?</h2><div class="seg">${[1,2,3,4].map(n=>button('evLen',n,n,{on:ev.len===n})).join('')}</div><h2>How important?</h2><div class="seg">${button('evBig','1','Be at my best',{on:ev.big})}${button('evBig','','Just another one',{on:!ev.big})}</div><h2>What will they test?</h2><div class="chips">${TESTS.filter(([k])=>mine.includes(k)).map(([k,l])=>button('evTest',k,l,{on:ev.tests.includes(k)})).join('')}</div>${problem?note(problem,true):''}<div class="stk">${button('evSave','','Save',{cls:'go'})}${evAt===undefined?'':button('evDrop','','Delete',{cls:'alt'})}${button('close','','Cancel')}</div>`)
}

// ---------- What the buttons do ----------
const value=v=>v==='true'?true:v==='false'?false:/^\d+$/.test(v)?+v:v
const split=v=>{const i=v.indexOf(':');return[v.slice(0,i),v.slice(i+1)]}
/** `redraw(fresh)` shows the page again. `finish(records)` saves and leaves. */
export const setupActions=({redraw,finish,cancel})=>{
  const change=fn=>v=>{fn(v);keep();redraw()}
  return{
    answer:change(v=>{const[k,x]=split(v);a[k]=value(x);if(k==='injured'&&!a.injured)delete a.cleared}),
    toggle:change(v=>{const[k,x]=split(v),list=a[k],i=list.indexOf(x);i>=0?list.splice(i,1):list.push(x);if(k==='goals'&&list.length>2)list.shift()}),
    day:change(v=>{const[i,m]=split(v);a.days[i]=+m}),
    spot:change(p=>{const i=a.positions.indexOf(p);i>=0?a.positions.splice(i,1):a.positions.length<2?a.positions.push(p):a.positions[1]=p;if(a.positions.includes('P'))a.pitches=true}),
    step:v=>{
      if(+v>0&&(editing||step===STEPS.length-1)){finish(answers());return}
      if(editing)return cancel()
      step+=+v;keep();redraw(true)
    },
    event:v=>{evAt=v==='new'?undefined:+v;ev=v==='new'?{type:'Showcase',n:'',day:'',len:1,big:true,tests:[]}:structuredClone(a.events[v]);eventSheet()},
    evType:v=>{ev.type=v;eventSheet()},evLen:v=>{ev.len=+v;eventSheet()},evBig:v=>{ev.big=!!v;eventSheet()},
    evTest:v=>{const i=ev.tests.indexOf(v);i>=0?ev.tests.splice(i,1):ev.tests.push(v);eventSheet()},
    evSave:change(()=>{
      if(!ev.day||ev.day<dayOf())return eventSheet('Pick today or a later day.')
      ev.n=ev.n.trim()||ev.type
      evAt===undefined?a.events.push(ev):a.events[evAt]=ev
      a.events.sort((x,y)=>x.day<y.day?-1:1);closeSheet()
    }),
    evDrop:change(()=>{a.events.splice(evAt,1);closeSheet()})
  }
}
// Typing never redraws, which would close the keyboard.
export function setupInput(el){
  if(el.id==='name')a.name=el.value.trim()
  else if(el.dataset.number){
    a.numbers[el.dataset.number]=el.value
    const bad=badNumber();$('#foot .go').disabled=!!bad
    if(!bad)$('#bad').hidden=true
  }
  else if(el.id==='ev-n'){ev.n=el.value;return}
  else if(el.id==='ev-day'){ev.day=el.value;return}
  else return
  keep()
}
export function setupLeftField(el){if(el.dataset.number){const bad=badNumber();$('#bad').textContent=bad||'';$('#bad').hidden=!bad}}

/** Sorts the answers into the records they're stored as. */
function answers(){
  const{feel,numbers,events,...profile}=a,day=dayOf(),records={profile}
  if(noThrow()||profile.throwDays===undefined)profile.throwDays??=0
  if(!editing){
    if(feel)records['a-'+Date.now()]={at:Date.now(),day,v:feel}
    for(const k of filled())records[`m-setup-${k}`]={metric:k,v:number(k),day,how:'setup'}
    events.forEach((e,i)=>{records[`e-${Date.now()}-${i}`]=e})
  }
  return records
}
