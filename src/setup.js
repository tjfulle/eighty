// The setup questions: all in order the first time, then one section at a time from Profile.
// First-time answers are kept as a draft until the last step, so closing the app loses nothing.
import{dayOf}from'./days.js'
import{eventList,putEvent}from'./events.js'
import{HOW,metricsFor,numberProblem,toNumber}from'./metrics.js'
import{METRICS}from'./records.js'
import{NAME}from'./store.js'
import{$,button,closeSheet,esc,face,icon,note,sheet,shortDay}from'./ui.js'

const DRAFT=NAME+'-setup-6'
const EMPTY={name:'',positions:[],hard:1,numbers:{},events:[]}
const read=()=>{try{return JSON.parse(localStorage.getItem(DRAFT))}catch{return null}}
let a,step,editing

export const setupStarted=()=>!!read()
export function openSetup(){
  const kept=read()
  editing=false;a={...structuredClone(EMPTY),...kept?.a};step=kept?.step||0
}
export function openSection(profile,section){editing=true;a=structuredClone({...EMPTY,...profile});step=section}
const keep=()=>{if(!editing)try{localStorage.setItem(DRAFT,JSON.stringify({a,step}))}catch{/* only the draft is lost */}}
/** Where the event sheet reads and saves during setup. */
export const setupEvents={list:()=>a.events,save:(key,e)=>{a.events=putEvent(a.events,key,e);keep();return true}}
export const dropDraft=()=>localStorage.removeItem(DRAFT)

// ---------- Pieces ----------
const pick=(key,v,label)=>button('answer',key+':'+v,label,{on:String(a[key])===String(v)})
/** Full years since a birthday. */
const age=born=>{const now=dayOf();return now.slice(0,4)-born.slice(0,4)-(now.slice(5)<born.slice(5))}
const tall=n=>n&&`${Math.floor(n/12)}′${n%12}″`
const text=(key,label,max,hint='',keys='text')=>`<h2>${label}</h2><input id="${key}" data-text="${key}" value="${esc(a[key])}" maxlength="${max}" placeholder="${hint}" inputmode="${keys}" autocomplete="off" aria-label="${label}">`
const row=(key,options)=>`<div class="seg">${options.map(([v,l])=>pick(key,v,l)).join('')}</div>`
const named=(options,v)=>options.find(o=>o[0]===v)?.[1]
const YESNO=[[true,'Yes'],[false,'No']]
const SIDES=[['R','Right'],['L','Left']]
const SPOTS={CF:[180,38],LF:[72,72],RF:[288,72],SS:[134,128],'2B':[226,128],'3B':[84,176],P:[180,182],'1B':[276,176],C:[180,272]},LATER=['1B','LF','CF','RF','P']
const field=()=>`<svg class="field" viewBox="0 0 360 304" role="group" aria-label="Pick your positions"><path d="M180 262 28 110Q180-70 332 110Z" fill="none" stroke="var(--line)" stroke-width="2"/><path d="M180 262 104 186 180 110 256 186Z" fill="none" stroke="var(--soft)" stroke-width="2"/>${Object.entries(SPOTS).map(([p,[x,y]])=>{const n=a.positions.indexOf(p);return`<g class="pos ${['p1','p2'][n]||''}" data-act="spot" data-v="${p}" role="button" tabindex="0" aria-label="${p}${['', ', main',', second'][n+1]}"><circle cx="${x}" cy="${y}" r="24"/><text x="${x}" y="${y}">${p}</text></g>`}).join('')}</svg>`
const noThrow=()=>a.feel==='pain'||a.injured&&a.cleared===false

/** What's wrong with a typed number that has to be in a range, or nothing. */
const outside=(key,min,max,name)=>{const v=toNumber(a[key]);return a[key]&&!(v>=min&&v<=max)?`${name} should be ${min} to ${max}.`:''}

// `bad` says what's wrong with a step's answers. A step with a `label` is also a section of the profile, and `sum` is its line there.
const STEPS=[
  {label:'About you',sum:p=>[p.born&&'born '+shortDay(p.born,{month:'short',day:'numeric',year:'numeric'}),tall(p.height),p.weight&&p.weight+' lb',p.bats&&'bats '+named([...SIDES,['S','switch']],p.bats).toLowerCase(),p.throws&&'throws '+named(SIDES,p.throws).toLowerCase(),p.grad&&'Class of '+p.grad],title:'About you',bad:()=>outside('weight',60,400,'Weight'),ok:()=>a.grad&&a.throws,
    body:()=>{const y=+dayOf().slice(0,4)+(+dayOf().slice(5,7)>6?1:0);return`<div class="photo"><label>${face(a.photo)}<span>${a.photo?'Change picture':'Add a picture'}</span><input id="photo" type="file" accept="image/*"></label>${a.photo?button('noPhoto','','Remove',{cls:'plain'}):''}</div>${text('name','First name',20)}
    <h2>Birthday</h2><input type="date" data-text="born" value="${esc(a.born)}" max="${dayOf()}" aria-label="Birthday">
    <div class="two"><div><h2>Height</h2><select data-text="height" aria-label="Height"><option value="">–</option>${Array.from({length:31},(_,n)=>n+54).map(n=>`<option value="${n}" ${+a.height===n?'selected':''}>${tall(n)}</option>`).join('')}</select></div><div>${text('weight','Weight, lb',5,'','numeric')}</div></div>${badNote()}
    <h2>Graduation year</h2>${row('grad',[0,1,2,3,4].map(n=>[y+n,y+n]))}<h2>Bats</h2>${row('bats',[...SIDES,['S','Switch']])}<h2>Throws</h2>${row('throws',SIDES)}`}},
  {label:'School and teams',sum:p=>[p.school,p.gpa&&p.gpa+' GPA',p.teams,p.colleges],title:'School and teams',text:'Skip anything you don’t want to add.',bad:()=>outside('gpa',0,6,'GPA'),ok:()=>true,
    body:()=>`${text('school','High school',50)}${text('gpa','GPA',4,'','decimal')}${badNote()}${text('teams','Teams',80,'Summer, travel, fall ball')}<h2>Colleges you’d like to play for</h2><textarea data-text="colleges" rows="3" maxlength="300" placeholder="Put a comma between them" aria-label="Colleges you’d like to play for">${esc(a.colleges)}</textarea>`},
  {label:'Positions',sum:p=>p.positions,title:'Where do you play?',text:'Tap your main spot, then your second one. Tap again to clear.',ok:()=>a.positions.length,
    body:()=>`${field()}<p class="soft" style="text-align:center">${a.positions.length?`Main: <b style="color:var(--accent)">${a.positions[0]}</b>${a.positions[1]?`, second: <b>${a.positions[1]}</b>`:''}`:'Nothing picked yet'}</p>${a.positions.some(p=>LATER.includes(p))?note('Pitching, first base and outfield workouts are coming soon. You’ll get everything else.'):''}${a.positions.includes('P')&&a.positions.includes('C')?note('Pitching and catching are both hard on your arm. Talk to your coach about how much of each you should do.'):''}`},
  {label:'Arm',sum:p=>[p.injured&&p.cleared===false?'Not cleared to throw':`Hard throwing ${p.hard} day${p.hard===1?'':'s'} a week`],title:'How’s your arm?',ok:()=>(editing||a.feel)&&a.injured!==undefined&&(!a.injured||a.cleared!==undefined)&&(noThrow()||a.throwDays!==undefined),
    body:()=>`${editing?'':`<h2 style="margin-top:12px">Right now</h2>${row('feel',[['good','Good'],['tired','Tired'],['sore','Sore'],['pain','Pain']])}`}<h2>Hurt it in the last six months?</h2>${row('injured',YESNO)}${a.injured?`<h2>Are you cleared to throw?</h2>${row('cleared',[[true,'Yes'],[false,'Not yet']])}`:''}${noThrow()?note('No throwing in your plan for now. Talk to your parents or trainer first.'):`<h2>Days a week you throw now</h2>${row('throwDays',[[0,'0–1'],[2,'2–3'],[4,'4–5'],[6,'6–7']])}<h2>Hard throwing days a week</h2>${row('hard',[[0,0],[1,1],[2,2]])}`}`},
  {title:'Know any of your numbers?',text:'Leave blank what you don’t know. You can add them later.',bad:()=>badNumber(),ok:()=>true,
    body:()=>metricsFor(a).map(k=>{const m=METRICS[k];return`<div class="numrow"><label for="n-${k}">${m.n}<small>${HOW[k]||'Lower is better'}</small></label><input id="n-${k}" data-number="${k}" inputmode="decimal" placeholder="–" value="${esc(a.numbers[k])}"><span class="soft">${m.u}</span></div>`}).join('')+badNote()},
  {title:'Anything coming up?',text:'Showcases, tryouts, camps, big games. They show up on your front page.',ok:()=>true,
    body:()=>eventList(a.events)}
]
const filled=()=>metricsFor(a).filter(k=>String(a.numbers[k]??'').trim())
const badNote=()=>`<p class="note warn" id="bad" ${bad()?'':'hidden'}>${bad()}</p>`
const bad=()=>STEPS[step].bad?.()||'',ready=()=>STEPS[step].ok()&&!bad()
const badNumber=()=>filled().map(k=>numberProblem(k,a.numbers[k])).find(Boolean)

export const startPage=()=>({
  view:`<h1>Let’s build your plan</h1><div class="stk">${button('go','import','Existing user',{cls:'alt'})}${button('go','setup','New user',{cls:'go'})}</div>`,
  foot:''
})
export function setupPage(){
  const s=STEPS[step]
  if(editing)return{
    view:`<h1>${s.label}</h1>${s.text?`<p class="soft">${s.text}</p>`:''}<div style="margin-top:18px">${s.body()}</div>`,
    foot:`${button('step',-1,'Cancel',{cls:'alt'})}${button('step',1,'Save',{cls:'go',off:!ready()})}`
  }
  return{
    head:`<div class="top"><div class="bar" role="progressbar" aria-label="Setup" aria-valuemin="1" aria-valuenow="${step+1}" aria-valuemax="${STEPS.length}"><i style="width:${100*(step+1)/STEPS.length}%"></i></div>${button('startOver','','Start over',{cls:'plain'})}</div>`,
    view:`<h1>${s.title}</h1>${s.text?`<p class="soft">${s.text}</p>`:''}<div style="margin-top:18px">${s.body()}</div>`,
    foot:`${button('step',-1,'Back',{cls:'alt'})}${button('step',1,step===STEPS.length-1?'Plan my week':'Next',{cls:'go',off:!ready()})}`
  }
}

export const profilePage=profile=>{
  const p={...EMPTY,...profile}
  return{
    view:`<div class="who">${face(p.photo)}<div><h1>${esc(p.name)||'Profile'}</h1>${[[p.born&&`${age(p.born)} years old`,tall(p.height),p.weight&&p.weight+' lb'].filter(Boolean).join(', '),p.school,p.teams].filter(Boolean).map(t=>`<p class="soft">${esc(t)}</p>`).join('')}</div></div>${STEPS.map((s,i)=>s.label?button('section',i,`<b>${s.label}<small>${esc(s.sum(p).filter(Boolean).join(', ')||'Not set')}</small></b>${icon('next')}`,{cls:'today'}):'').join('')}`,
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
    spot:change(p=>{const i=a.positions.indexOf(p);i>=0?a.positions.splice(i,1):a.positions.length<2?a.positions.push(p):a.positions[1]=p}),
    noPhoto:change(()=>{delete a.photo}),
    startOver:()=>sheet(`<h1>Start over?</h1><p class="soft">This clears all your answers.</p><div class="stk">${button('startOverYes','','Start over',{cls:'alt'})}${button('close','','Keep going',{cls:'go'})}</div>`),
    startOverYes:()=>{dropDraft();closeSheet();cancel()},
    step:v=>{
      if(+v>0&&(editing||step===STEPS.length-1)){finish(answers());return}
      if(editing||+v<0&&!step)return cancel()
      step+=+v;keep();redraw(true)
    },
  }
}
/** The middle of a picture as a small square, so it takes little room in his data. */
async function square(file,size=256){
  const url=URL.createObjectURL(file),img=new Image()
  try{
    img.src=url;await img.decode()
    const side=Math.min(img.naturalWidth,img.naturalHeight),c=Object.assign(document.createElement('canvas'),{width:size,height:size})
    c.getContext('2d').drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,size,size)
    return c.toDataURL('image/jpeg',.8)
  }finally{URL.revokeObjectURL(url)}
}
async function setPhoto(file,redraw){
  const mine=a
  try{mine.photo=await square(file)}catch{return sheet(`<h1>That picture didn’t open</h1><p class="soft">Try a different one.</p><div class="stk">${button('close','','OK',{cls:'go'})}</div>`)}
  if(a===mine){keep();redraw()}
}
// Typing never redraws, which would close the keyboard.
export function setupInput(el,redraw){
  if(el.id==='photo'){if(el.files[0])setPhoto(el.files[0],redraw);return}
  if(el.dataset.text)a[el.dataset.text]=el.value.trim()
  else if(el.dataset.number)a.numbers[el.dataset.number]=el.value
  else return
  $('#foot .go').disabled=!ready()
  if(!bad()&&$('#bad'))$('#bad').hidden=true
  keep()
}
// Waits a moment, or the page would move under a tap that's still going.
export function setupLeftField(el){if(el.dataset.number||el.dataset.text)setTimeout(()=>{const p=$('#bad');if(p){p.textContent=bad();p.hidden=!bad()}},250)}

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
