// The front page: what to do next, everything else he could do, and what he's done today.
import{art}from'./art.js'
import{addDays,dayOf,daysBetween,weekStart}from'./days.js'
import{comingUp}from'./events.js'
import{KINDS,POSITION_WORK,armFeel,easierThan,kindOf,overLimit,planDay,positionSkills}from'./planner.js'
import{FEELS,METRICS,SLEEP}from'./records.js'
import{NAME}from'./store.js'
import{button,comingSoon,esc,icon,note,sheet,shortDay,tabs,topBar}from'./ui.js'
import{current,setsText}from'./workout.js'

const SKILLS=[['warmup','Warm-up','sun'],['throwing','Throwing','ball'],['speed','Speed & agility','bolt'],['strength','Strength','lift'],['hitting','Hitting','bat'],['pitching','Pitching','ball'],['catching','Catching','mitt'],['firstbase','First base','diamond'],['infield','Infield','diamond'],['outfield','Outfield','mitt'],['recovery','Recovery','moon']]
// Soreness often shows up the next day, so ask once in the two days after hard throwing.
function askArm({sessions,checks},day){
  const hard=sessions.filter(s=>s.arm===2&&s.day<day).at(-1)
  return hard&&daysBetween(hard.day,day)<=2&&![...checks,...sessions.filter(s=>s.feel)].some(c=>c.day>hard.day)
}
const about=r=>[r.focus&&r.focus.replace(/\.$/,''),r.min&&`about ${r.min} min`].filter(Boolean).map(esc).join(', ')
const skillOf=q=>q.skill==='agility'?'speed':q.skill,nameOf=skill=>SKILLS.find(k=>k[0]===skill)?.[1]

// ---------- Today's workouts, with the ones he swapped ----------
const KEPT=NAME+'-today'
let swaps={}
try{swaps=JSON.parse(localStorage.getItem(KEPT))||{}}catch{/* start clean */}
/** Does this workout instead of the planned one of its skill, just for today. */
export function swapToday(routine){
  swaps={day:dayOf(),by:{...(swaps.day===dayOf()&&swaps.by),[routine.skill]:routine.id}}
  try{localStorage.setItem(KEPT,JSON.stringify(swaps))}catch{/* still on screen */}
}
const usable=r=>r&&r.items.length&&!r.hidden
function planToday(s,day){
  const plan=planDay(s,day),by=swaps.day===day?swaps.by:{}
  return{...plan,items:plan.items.map(q=>{const r=!q.routine.mine&&s.routines[by[q.routine.skill]];return usable(r)&&!overLimit(s,day,r)?{...q,routine:r,why:'Your pick'}:q})}
}
const versions=(s,skill)=>Object.values(s.routines).filter(r=>r.skill===skill&&!r.checklist&&usable(r))

// ---------- The daily check-in ----------
const armToday=({sessions,checks},day)=>[...checks,...sessions.filter(q=>q.feel).map(q=>({at:q.at,day:q.day,v:q.feel}))].filter(q=>q.day===day).sort((a,b)=>a.at-b.at).at(-1)?.v
function checkInCard(s,day){
  const mine=s.checkIns[day]||{},arm=armToday(s,day),row=(label,act,list,on,name=v=>v)=>`<p>${label}</p><div class="seg">${list.map(([v,to])=>button(act,to,name(v),{on:v===on})).join('')}</div>`
  return`<section class="card checkin"><h2>Check in</h2>${row('Hours of sleep','checkIn',SLEEP.map(v=>[v,'sleep:'+v]),mine.sleep)}
  ${row(askArm(s,day)?'Arm. You threw hard recently, and soreness can show up late.':'Arm','arm',FEELS.map(v=>[v,v]),arm,v=>v[0].toUpperCase()+v.slice(1))}
  ${button('checkIn','protein',`<span class="tick ${mine.protein?'on':''}" aria-hidden="true">${mine.protein?'✓':''}</span><span class="n">Protein with every meal</span>`,{on:!!mine.protein,cls:'check'}).replace('check on','check')}</section>`
}
/** The day's check-in with one answer changed. Tapping the same one again clears it. */
export function checkedIn({checkIns},v){
  const day=dayOf(),{key,...was}=checkIns[day]||{day},[k,to]=v.split(':'),now=to||true
  if(was[k]===now)delete was[k];else was[k]=now
  return{['c-'+day]:was}
}

// ---------- The week, and what he did on one day ----------
let back=0
function weekPanel({sessions,plan,routines,checkIns},today){
  const first=addDays(weekStart(today),-7*back),days=Array.from({length:7},(_,i)=>addDays(first,i)),on=day=>[...new Set(sessions.filter(q=>q.day===day).map(skillOf))]
  const rows=KINDS.map(k=>[k,days.filter(d=>on(d).includes(k)).length,plan.week.filter(d=>d.some(e=>kindOf(e,routines)===k)).length]).filter(([,done,goal])=>done||goal)
  const count=ok=>days.filter(d=>checkIns[d]&&ok(checkIns[d])).length,habits=[['Slept 8+ hours',count(c=>c.sleep===SLEEP[2]),7],['Protein',count(c=>c.protein),7]].filter(([,n])=>n)
  return`<div class="weekhead"><h2>${back?'Week of '+shortDay(first,{month:'short',day:'numeric'}):'This week'}</h2>${button('weekBack',1,'‹',{aria:'Week before'})}${button('weekBack',-1,'›',{aria:'Week after',off:!back})}</div>
  <div class="strip">${days.map((d,i)=>button('day',d,`<span>${'MTWTFSS'[i]}<b>${+d.slice(8)}</b></span><div>${on(d).map(k=>icon(SKILLS.find(q=>q[0]===k)?.[2])).join('')}</div>`,{off:d>today,cls:d===today?'now':'',aria:`${shortDay(d)}: ${on(d).map(nameOf).join(', ')||'nothing logged'}`})).join('')}</div>
  <ul class="wk">${[...rows.map(([k,...q])=>[nameOf(k),...q]),...habits].map(([name,done,goal])=>`<li><span>${name}</span><span class="track"><i style="width:${Math.min(100,100*done/(goal||1))}%"></i></span><span>${done} of ${goal}</span></li>`).join('')}</ul>`
}
export const weekBack=by=>{back=Math.max(0,back+by)}
export function daySheet(s,day){
  const list=s.sessions.filter(q=>q.day===day)
  sheet(`<h1>${shortDay(day,{weekday:'long',month:'long',day:'numeric'})}</h1>${list.length?`<div class="big" style="margin-top:14px">${list.map(q=>button('session',q.key,`${esc(q.n)}<small>${[q.min&&q.min+' min',q.did.length&&`${q.did.length} drill${q.did.length===1?'':'s'}`].filter(Boolean).join(', ')}</small>`)).join('')}</div>`:'<p class="soft">Nothing logged.</p>'}<div class="stk">${button('close','','Close',{cls:'alt'})}</div>`)
}

export function todayPage(s,backup){
  const day=dayOf(),{items,done,notes}=planToday(s,day),going=current(),[first,...rest]=going?[null,...items.filter(q=>q.routine.skill!==going.skill)]:items,hurt=armFeel(s,day)==='pain',r=first?.routine
  const mins=done.reduce((t,d)=>t+(d.min||0),0),then=rest.map(q=>q.routine.mine?q.routine.n:(nameOf(q.routine.skill)||q.routine.n).toLowerCase())
  const hero=going?`<div><p class="soft">In progress</p><h1>${esc(going.n)}</h1></div>${art(going.skill,going.routine)}${button('resume','','Resume workout',{cls:'go'})}`
    :!first?`<div><h1>${done.length?'Done for today':'Rest day'}</h1><p class="soft">${done.length?`${done.length} workout${done.length===1?'':'s'}${mins?`, ${mins} min`:''}`:'Nothing planned.'}</p></div>${done.length?art('done'):''}`
    :`<div><p class="soft">${esc(first.why||'Suggested')}</p><h1>${esc(r.n)}</h1><p class="soft">${about(r)}</p></div>${art(r.skill,r.id)}${r.choice?button('swapDay',r.skill,'Choose a workout',{cls:'go'})
      :`${button('start',r.id,'Start workout',{cls:'go'})}<div class="two">${button('look',r.id,'See what’s in it',{cls:'plain'})}${!r.mine&&versions(s,r.skill).length>1?button('swapDay',r.skill,'Swap',{cls:'plain'}):''}</div>`}`
  return{
    head:topBar(day,s.profile.photo),
    view:`${hurt?note(`You logged arm pain, so there’s no throwing. Tell your parents or coach.<br>${button('arm','good','It feels good now',{cls:'alt'})}`,true):''}
    ${comingUp(s.events)}
    <section class="hero">${hero}</section>
    ${then.length?`<p class="soft then">Still to do today: ${esc(new Intl.ListFormat('en').format(then))}</p>`:''}
    ${notes.filter(()=>!hurt).map(n=>note(esc(n.text))).join('')}
    ${checkInCard(s,day)}
    <h2>Or pick one</h2><div class="tiles">${SKILLS.filter(([k])=>!POSITION_WORK.includes(k)||positionSkills(s.profile).includes(k)).map(([k,n,i])=>button('skill',k,`${icon(i)}<span>${n}</span>${done.some(d=>skillOf(d)===k)?`<i class="did">${icon('check')}</i>`:''}`)).join('')}</div>
    ${weekPanel(s,day)}
    <p class="soft small" style="margin-top:26px">Prototype. ${esc(backup)}</p>`,
    foot:tabs('today')
  }
}

// ---------- Sheets ----------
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
  sheet(`<h1>${now===skill?'Choose a workout':'Swap today’s workout'}</h1><p class="soft">Just for today.</p><div class="big" style="margin-top:14px">${list.map(r=>{const last=lastDone(s,r);return button('swapTodayTo',r.id,`${esc(r.n)}<small>${esc(r.focus||'')}${last?`. Last done ${shortDay(last.day)}`:''}</small>`,{on:r.id===now})}).join('')}${ownButton(s,skill)}</div>${stopped?note(esc(stopped.why)):''}<div class="stk">${button('close','','Cancel')}</div>`)
}
/** What's in a routine, with the button to start it, or why he can't today. The others of its skill are tabs. */
export function lookSheet(s,v){
  const r=s.routines[v],stopped=overLimit(s,dayOf(),r),easier=stopped?.max&&easierThan(s,dayOf(),r),list=r.mine?[]:versions(s,r.skill)
  const row=(i,k)=>{const one=i.use==='one',drill=s.drills[i.drills[0]]?.n;return`<li><i>${k+1}</i><span>${esc(i.n||drill)}${one?i.n?`<small>${esc(drill)}</small>`:'':`<small>${i.drills.map(d=>esc(s.drills[d]?.n)).join(', ')}</small>`}</span><b class="soft">${esc(i.text)}</b></li>`}
  sheet(`<h1>${esc(r.n)}</h1><p class="soft">${about(r)}</p>${list.length>1?`<div class="chips versions">${list.map(q=>button('look',q.id,`${esc(q.n)}<small>${esc(q.focus||'')}</small>`,{on:q===r})).join('')}${ownButton(s,r.skill)}</div>`:''}<ol class="rows">${r.items.map(row).join('')}</ol>${stopped?note(esc(stopped.why),true):''}
  <div class="stk">${stopped?easier?button('start',easier.id,'Do '+esc(easier.n)+' instead',{cls:'go'}):'':button('start',v,'Start workout',{cls:'go'})}${button('close','','Close')}</div>`)
}
export function sessionSheet(s,key){
  const d=s.sessions.find(q=>q.key===key)
  const text=e=>[e.sets?.some(q=>q!==true)?setsText(e.sets):e.sets?e.sets.length+' sets':'',e.count!==undefined?`${s.drills[e.drill]?.label||'Count'} ${e.count}`:'',e.num?`${e.num} ${METRICS[s.drills[e.drill]?.metric]?.u||''}`:''].filter(Boolean).join(', ')||'Done'
  sheet(`<h1>${esc(d.n)}</h1><p class="soft">${shortDay(d.day)}${d.min?`, ${d.min} min`:''}${d.feel?`, arm ${d.feel}`:''}</p><dl>${d.did.map(e=>`<dt>${esc(e.n)}</dt><dd>${esc(text(e))}</dd>`).join('')}</dl><div class="stk">${button('close','','Close',{cls:'alt'})}${button('drop',key,'Delete this workout')}</div>`)
}
