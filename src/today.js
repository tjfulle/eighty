// The front page: what to do next, everything else he could do, and what he's done today.
import{art}from'./art.js'
import{addDays,dayOf,daysBetween,weekStart,weekday}from'./days.js'
import{eventRow,eventsOn,weekEvents}from'./events.js'
import{KINDS,POSITION_WORK,armFeel,easierThan,kindOf,overLimit,planDay,positionWork}from'./planner.js'
import{FEELS,METRICS,SLEEP}from'./records.js'
import{NAME}from'./store.js'
import{button,comingSoon,esc,icon,note,sheet,shortDay,tabs,topBar}from'./ui.js'
import{current,setsText}from'./workout.js'

const SKILLS=[['warmup','Pregame','sun'],['throwing','Throwing','ball'],['speed','Speed & agility','bolt'],['strength','Strength','lift'],['hitting','Hitting','bat'],['hands','Daily hands','hand'],['pitching','Pitching','ball'],['catching','Catching','mitt'],['firstbase','First base','diamond'],['infield','Infield','diamond'],['outfield','Outfield','mitt'],['recovery','Recovery','moon']]
// Soreness often shows up the next day, so ask once in the two days after hard throwing.
function askArm({sessions,checks},day){
  const hard=sessions.filter(s=>s.arm===2&&s.day<day).at(-1)
  return hard&&daysBetween(hard.day,day)<=2&&![...checks,...sessions.filter(s=>s.feel)].some(c=>c.day>hard.day)
}
const about=r=>[r.focus&&r.focus.replace(/\.$/,''),r.min&&`about ${r.min} min`].filter(Boolean).map(esc).join(', ')
const skillOf=q=>q.skill==='agility'?'speed':q.skill,nameOf=skill=>SKILLS.find(k=>k[0]===skill)?.[1]

// ---------- Today's workouts, with the ones he swapped, added or took off ----------
const KEPT=NAME+'-today'
let kept={}
try{kept=JSON.parse(localStorage.getItem(KEPT))||{}}catch{/* start clean */}
const changes=day=>({by:{},added:[],off:[],...(kept.day===day&&kept)})
function keep(change){
  kept={...changes(dayOf()),day:dayOf(),...change}
  try{localStorage.setItem(KEPT,JSON.stringify(kept))}catch{/* still on screen */}
}
/** Does this workout instead of the planned one of its skill, just for today. */
export const swapToday=r=>keep({by:{...changes(dayOf()).by,[r.skill]:r.id}})
/** Puts one more workout on today. It leaves the list once he's done one of its skill. */
export function addToday(r){
  const{by:{[r.skill]:_,...by},added}=changes(dayOf());keep({by,added:[...added,{id:r.id,at:Date.now()}]})
}
const offKey=r=>r.mine?r.id:r.skill
/** Takes a workout off today. One he added is just forgotten. The plan for the week stays as it was. */
export function takeOffToday(v){
  const{added,off}=changes(dayOf()),mine=added.some(a=>a.id===v)
  keep(mine?{added:added.filter(a=>a.id!==v)}:{off:[...off,v]})
}
const usable=r=>r&&r.items.length&&!r.hidden
function planToday(s,day){
  const plan=planDay(s,day),{by,added,off}=changes(day)
  const extra=added.map(a=>({routine:s.routines[a.id],why:'Added today',added:a})).filter(({routine:r,added:a})=>usable(r)&&!overLimit(s,day,r)&&!s.sessions.some(d=>d.at>=a.at&&(r.mine?d.routine===r.id:skillOf(d)===r.skill)))
  const items=[...plan.items.filter(q=>!off.includes(offKey(q.routine))),...extra].map(q=>{const r=!q.routine.mine&&s.routines[by[q.routine.skill]];return usable(r)&&!overLimit(s,day,r)?{...q,routine:r,why:'Your pick'}:q})
  return{...plan,items}
}
const versions=(s,skill)=>Object.values(s.routines).filter(r=>r.skill===skill&&!r.checklist&&usable(r))

// ---------- The daily check-in ----------
const armToday=({sessions,checks},day)=>[...checks,...sessions.filter(q=>q.feel).map(q=>({at:q.at,day:q.day,v:q.feel}))].filter(q=>q.day===day).sort((a,b)=>a.at-b.at).at(-1)?.v
function checkInCard(s,day){
  const mine=s.checkIns[day]||{},arm=armToday(s,day),row=(label,act,list,on,name=v=>v)=>`<p>${label}</p><div class="seg">${list.map(([v,to])=>button(act,to,name(v),{on:v===on})).join('')}</div>`
  return`<section class="card checkin"><h2>Check in</h2>${row('How do you feel? 1 is worn out, 5 is great.','checkIn',[1,2,3,4,5].map(v=>[''+v,'feel:'+v]),mine.feel)}
  ${row('Hours of sleep','checkIn',SLEEP.map(v=>[v,'sleep:'+v]),mine.sleep)}
  ${row(askArm(s,day)?'Arm. You threw hard recently, and soreness can show up late.':'Arm','arm',FEELS.map(v=>[v,v]),arm,v=>v[0].toUpperCase()+v.slice(1))}
  ${button('checkIn','protein',`<span class="tick ${mine.protein?'on':''}" aria-hidden="true">${mine.protein?'✓':''}</span><span class="n">Hit my protein target</span>`,{on:!!mine.protein,cls:'check'}).replace('check on','check')}</section>`
}
/** The day's check-in with one answer changed. Tapping the same one again clears it. */
export function checkedIn({checkIns},v){
  const day=dayOf(),{key,...was}=checkIns[day]||{day},[k,to]=v.split(':'),now=to||true
  if(was[k]===now)delete was[k];else was[k]=now
  return{['c-'+day]:was}
}

// ---------- The week: what he did, what's planned, and events ----------
// Weeks from this one: -1 is last week, 1 is next week.
let week=0
const doneOn=(s,day)=>[...new Set(s.sessions.filter(q=>q.day===day).map(skillOf))]
/** What the plan has on a day that's still coming, or what's left of today. */
function plannedOn(s,day){
  const today=dayOf()
  return day<today?[]:day===today?planToday(s,day).items.map(q=>q.routine):s.plan.week[weekday(day)].map(e=>s.routines[e.routine]||{n:nameOf(e.skill),skill:e.skill})
}
function weekPanel(s,today){
  const{plan,routines,checkIns,events}=s,from=by=>addDays(weekStart(today),7*by),sevenFrom=first=>Array.from({length:7},(_,i)=>addDays(first,i))
  const first=from(week),past=Math.min(week,0),days=sevenFrom(from(past)),named=day=>shortDay(day,{month:'short',day:'numeric'})
  const rows=KINDS.map(k=>[k,days.filter(d=>doneOn(s,d).includes(k)).length,plan.week.filter(d=>d.some(e=>kindOf(e,routines)===k)).length]).filter(([,done,goal])=>done||goal)
  const count=ok=>days.filter(d=>checkIns[d]&&ok(checkIns[d])).length,habits=[['Slept 8+ hours',count(c=>c.sleep===SLEEP[2]),7],['Protein target',count(c=>c.protein),7]].filter(([,n])=>n)
  const marks=(skills,cls)=>skills.map(k=>`<i class="${cls}">${icon(SKILLS.find(q=>q[0]===k)?.[2])}</i>`).join('')
  const cell=(d,i)=>{
    const done=doneOn(s,d),left=[...new Set(plannedOn(s,d).map(skillOf))].filter(k=>!done.includes(k)),on=eventsOn(events,d)
    return button('day',d,`<span>${'MTWTFSS'[i]}<b>${+d.slice(8)}</b></span><div>${on.length?`<i class="flag">${icon('flag')}</i>`:''}${marks(done,'')}${marks(left,'left')}</div>`,{cls:d===today?'now':'',aria:[shortDay(d),on.length&&'event',done.length&&'done: '+done.map(nameOf).join(', '),left.length&&'planned: '+left.map(nameOf).join(', ')].filter(Boolean).join('. ')})
  }
  return`<div class="weekhead"><h2>Upcoming events</h2>${button('event','','Add event',{cls:'small'})}</div>
  <div class="weekhead of"><span class="soft">${week?`${named(first)} to ${named(addDays(first,6))}`:'This week'}</span>${button('weekMove',-1,'‹',{aria:'Week before'})}${button('weekMove',1,'›',{aria:'Week after'})}</div>
  <div class="strip">${sevenFrom(first).map(cell).join('')}</div>
  ${weekEvents(events,week&&first)}
  <h2>${past?'Progress, week of '+named(from(past)):'Progress this week'}</h2><ul class="wk">${[...rows.map(([k,...q])=>[nameOf(k),...q]),...habits].map(([name,done,goal])=>`<li><span>${name}</span><span class="track"><i style="width:${Math.min(100,100*done/(goal||1))}%"></i></span><span>${done} of ${goal}</span></li>`).join('')}</ul>`
}
export const weekMove=by=>{week+=by}
export function daySheet(s,day){
  const list=s.sessions.filter(q=>q.day===day),on=eventsOn(s.events,day),left=plannedOn(s,day)
  const c=s.checkIns[day]||{},arm=armToday(s,day),answers=[['Feeling',c.feel&&c.feel+' of 5'],['Sleep',c.sleep&&c.sleep+' hours'],['Arm',arm&&arm[0].toUpperCase()+arm.slice(1)],['Protein',c.protein&&'Hit target']].filter(q=>q[1])
  const part=(name,rows)=>rows.length?`<h2>${name}</h2><div class="big">${rows.join('')}</div>`:''
  sheet(`<h1>${shortDay(day,{weekday:'long',month:'long',day:'numeric'})}</h1>${part('Events',on.map(eventRow))}${part('Done',list.map(q=>button('session',q.key,`${esc(q.n)}<small>${[q.min&&q.min+' min',q.did.length&&`${q.did.length} drill${q.did.length===1?'':'s'}`].filter(Boolean).join(', ')}</small>`)))}${left.length?`<h2>Planned</h2><p>${left.map(r=>esc(r.n)).join('<br>')}</p>`:''}${answers.length?`<h2>Check in</h2><dl class="info">${answers.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`:''}${on.length||list.length||left.length||answers.length?'':`<p class="soft">${day<dayOf()?'Nothing logged.':'Nothing planned.'}</p>`}<div class="stk">${button('close','','Close',{cls:'alt'})}</div>`)
}

export function todayPage(s,backup){
  const day=dayOf(),{items,done,notes}=planToday(s,day),going=current(),hurt=armFeel(s,day)==='pain',tookOff=changes(day).off.length
  const job=(press,name,small,buttons='')=>`<div class="job">${press(`<span>${esc(name)}<small>${small}</small></span>`)}${buttons}</div>`,opens=(act,v,mark)=>label=>button(act,v,mark+label)
  const iconOf=skill=>icon(SKILLS.find(k=>k[0]===skill)?.[2])
  const trash=({routine:r,added:a})=>button('takeOffToday',a?a.id:offKey(r),icon('trash'),{aria:`Take ${r.n} off today`})
  const planned=q=>{const r=q.routine;return r.choice?job(opens('swapDay',r.skill,iconOf(r.skill)),r.n,'You choose',trash(q)+button('swapDay',r.skill,'Choose',{cls:'go'}))
    :job(opens('look',r.id,iconOf(r.skill)),r.n,about(r),trash(q)+button('start',r.id,'Start',{cls:'go',aria:'Start '+r.n}))}
  const jobs=[
    ...(going?[job(opens('resume','',iconOf(going.skill)),going.n,'In progress',button('resume','','Resume',{cls:'go'}))]:[]),
    ...items.filter(q=>q.routine.skill!==going?.skill).map(planned),
    ...done.map(d=>job(opens('session',d.key,`<i class="did">${icon('check')}</i>`),d.n,d.min?`Done, ${d.min} min`:'Done'))
  ]
  return{
    head:topBar(day,s.profile.photo),
    view:`${hurt?note(`You logged arm pain, so there’s no throwing. Tell your parents or coach.<br>${button('arm','good','It feels good now',{cls:'alt'})}`,true):''}
    <section class="jobs"><h1>${jobs.length||tookOff?'Today’s workouts':'Rest day'}</h1>${jobs.join('')||`<p class="soft">${tookOff?'Nothing left for today.':'Nothing planned today.'}</p>`}${button('addWorkout','','Add a workout',{cls:'alt wide'})}</section>
    ${notes.filter(()=>!hurt).map(n=>note(esc(n.text))).join('')}
    ${checkInCard(s,day)}
    ${weekPanel(s,day)}
    <p class="soft small" style="margin-top:26px">Prototype. ${esc(backup)}</p>`,
    foot:tabs('today')
  }
}

// ---------- Sheets ----------
export function addSheet(s){
  const own=Object.values(s.routines).filter(r=>r.mine&&usable(r))
  sheet(`<h1>Add a workout</h1><div class="tiles">${SKILLS.filter(([k])=>!POSITION_WORK.includes(k)||positionWork(s.profile).includes(k)).map(([k,n,i])=>button('skill',k,`${icon(i)}<span>${n}</span>`)).join('')}</div>${own.length?`<h2>Routines</h2><div class="big">${own.map(r=>button('look',r.id,`${esc(r.n)}<small>${r.by==='coach'?'From your coach, ':''}${about(r)}</small>`)).join('')}</div>`:''}<div class="stk">${button('close','','Cancel')}</div>`)
}
const lastDone=(s,r)=>s.sessions.filter(q=>q.routine===r.id).at(-1)
/** Opens a skill on today's workout, or else the one he's gone longest without. */
export function skillSheet(s,skill){
  const list=versions(s,skill),today=planToday(s,dayOf()).items.find(q=>q.routine.skill===skill&&!q.routine.choice)
  if(!list.length)return comingSoon()
  lookSheet(s,today?today.routine.id:list.sort((a,b)=>(lastDone(s,a)?.at||0)-(lastDone(s,b)?.at||0))[0].id)
}
const ownButton=(s,skill)=>{const own=Object.values(s.routines).find(r=>r.skill===skill&&r.own);return own?button('buildOwn',skill,`${own.items.length?'Change your own':'Build your own'}<small>Choose the exercises</small>`):''}
/** Everything of one skill he can do today, to put in place of what was planned. */
export function swapSheet(s,skill){
  const day=dayOf(),all=versions(s,skill),list=all.filter(r=>!overLimit(s,day,r)),now=planToday(s,day).items.find(q=>q.routine.skill===skill)?.routine.id,stopped=all.map(r=>overLimit(s,day,r)).find(Boolean)
  sheet(`<h1>Choose a workout</h1><div class="big" style="margin-top:14px">${list.map(r=>{const last=lastDone(s,r);return button('swapTodayTo',r.id,`${esc(r.n)}<small>${esc(r.focus||'')}${last?`. Last done ${shortDay(last.day)}`:''}</small>`,{on:r.id===now})}).join('')}${ownButton(s,skill)}</div>${stopped?note(esc(stopped.why)):''}<div class="stk">${button('close','','Cancel')}</div>`)
}
/** What's in a routine, with the button to start it, or why he can't today. The others of its skill are tabs. */
export function lookSheet(s,v){
  const r=s.routines[v],stopped=overLimit(s,dayOf(),r),easier=stopped?.max&&easierThan(s,dayOf(),r),planned=planToday(s,dayOf()).items.filter(q=>r.mine?q.routine===r:q.routine.skill===r.skill),mine=planned.find(q=>q.routine===r),list=r.mine?[]:versions(s,r.skill)
  const row=(i,k)=>{const one=i.use==='one',drill=s.drills[i.drills[0]]?.n;return`<li><i>${k+1}</i><span>${esc(i.n||drill)}${one?i.n?`<small>${esc(drill)}</small>`:'':`<small>${i.drills.map(d=>esc(s.drills[d]?.n)).join(', ')}</small>`}</span><b class="soft">${esc(i.text)}</b></li>`}
  sheet(`<div class="lookhead"><div><h1>${esc(r.n)}</h1><p class="soft">${about(r)}</p></div>${art(r.skill,r.id)}</div>${list.length>1?`<div class="chips versions">${list.map(q=>button('look',q.id,`${esc(q.n)}<small>${esc(q.focus||'')}</small>`,{on:q===r})).join('')}${ownButton(s,r.skill)}</div>`:''}<ol class="rows">${r.items.map(row).join('')}</ol>${stopped?note(esc(stopped.why),true):''}
  <div class="stk">${stopped?easier?button('start',easier.id,'Do '+esc(easier.n)+' instead',{cls:'go'}):'':button('start',v,'Start workout',{cls:'go'})+(!mine?planned.length?button('swapTodayTo',v,'Swap it into today',{cls:'alt'}):button('addToday',v,'Add to today',{cls:'alt'}):'')}${button('close','','Close')}</div>`)
}
/** What was done in a session, drill by drill. */
export function didList(s,d){
  const text=e=>[e.sets?.some(q=>q!==true)?setsText(e.sets):e.sets?e.sets.length+' sets':'',e.count!==undefined?`${s.drills[e.drill]?.label||'Count'} ${e.count}`:'',e.num?`${e.num} ${METRICS[s.drills[e.drill]?.metric]?.u||''}`:''].filter(Boolean).join(', ')||'Done'
  return`<dl>${d.did.map(e=>`<dt>${esc(e.n)}</dt><dd>${esc(text(e))}</dd>`).join('')}</dl>`
}
export function sessionSheet(s,key){
  const d=s.sessions.find(q=>q.key===key)
  sheet(`<h1>${esc(d.n)}</h1><p class="soft">${shortDay(d.day)}${d.min?`, ${d.min} min`:''}${d.feel?`, arm ${d.feel}`:''}</p>${didList(s,d)}<div class="stk">${button('logEdit',key,'Edit',{cls:'alt'})}${button('close','','Close')}</div>`)
}
