// Picks a day's workouts from everything the app knows. Pure: same state and day in, same answer out.
// The steps run in order, and the arm rules run last, so nothing after them can bring a hard throw back.
import{addDays,daysBetween,weekStart,weekday}from'./days.js'
import{load,usable}from'./routines.js'

export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const TAPER={noHardThrows:4,lightLegs:4,noLegs:2,practiceTests:14}
const ARM_SKILLS=['throwing','catching','infield']

// ---------- The arm ----------
const eventEnd=e=>addDays(e.day,e.len-1)
// 0 during an event, days until it before, and days since it, negative, after.
const awayFrom=(e,day)=>day<e.day?daysBetween(day,e.day):day<=eventEnd(e)?0:-daysBetween(eventEnd(e),day)
/** How it felt last. Pain stands until he says it's good. Tired or sore fades after three days. */
export function armFeel({sessions,checks},day){
  const last=[...sessions.filter(s=>s.feel).map(s=>({at:s.at,day:s.day,v:s.feel})),...checks].filter(c=>c.day<=day).sort((a,b)=>a.at-b.at).at(-1)
  if(!last||last.v==='good')return''
  return last.v==='pain'||daysBetween(last.day,day)<=3?last.v:''
}
// A day of every event counts, and two hard sessions in one day count twice.
const hardDays=({sessions,events},day)=>{
  const played=events.flatMap(e=>Array.from({length:e.len},(_,i)=>addDays(e.day,i)))
  const thrown=sessions.filter(s=>s.arm===2).map(s=>s.day)
  return[...thrown,...new Set(played.filter(d=>!thrown.includes(d)))].filter(d=>d<=day).sort()
}
/** The most he should throw today: 0 nothing, 1 easy, 2 hard. With the reason when it isn't 2. */
export function armLimit(state,day){
  const{profile,limits,sessions,events}=state,feel=armFeel(state,day),easy=why=>({max:1,why})
  if(feel==='pain')return{max:0,why:'You logged arm pain. Stop throwing and tell your parents or coach.'}
  if(profile.cleared===false)return{max:0,why:'No throwing until you’re cleared.'}
  if(feel)return easy(`Your arm was ${feel} last time. Keep it easy.`)
  if(events.some(e=>{const n=awayFrom(e,day);return n===1||n===-1||e.big&&n>1&&n<=TAPER.noHardThrows}))return easy('Saving your arm for the event.')
  // Before the first full logged week, go by what he said he was throwing.
  const began=sessions[0]?.day??day,base=[2,1].map(back=>{
    const from=addDays(weekStart(day),-7*back)
    return from<began?profile.throwDays??0:new Set(sessions.filter(s=>s.skill==='throwing'&&s.day>=from&&s.day<addDays(from,7)).map(s=>s.day)).size
  })
  if(base.some(n=>n<limits.baseDays))return easy(`Build up first: ${limits.baseDays} throwing days a week for two weeks.`)
  const hard=hardDays(state,day),most=Math.min(limits.hardPerWeek,profile.hard??limits.hardPerWeek)
  if(hard.length&&daysBetween(hard.at(-1),day)<2)return easy('You threw hard in the last day. Leave a day between.')
  if(hard.filter(d=>d>=weekStart(day)).length>=most)return easy(most?`That’s ${most} hard throwing day${most===1?'':'s'} this week. Keep the rest easy.`:'Your plan has no hard throwing.')
  return{max:2,why:''}
}

// ---------- The steps ----------
function context(state,day){
  const loads={},of=r=>loads[r.id]??=load(r,state.drills),lastDone=id=>state.sessions.filter(s=>s.routine===id).at(-1)?.at||0
  // Routines he built are only used where he put them.
  // The routine asked for if he can do it, else the one of that skill he's gone longest without. Solo ones are the last resort.
  const choose=(entry,maxArm=2)=>{
    const fits=r=>r&&usable(r,state.profile,state.drills)&&of(r).arm<=maxArm,asked=state.routines[entry.routine]
    if(fits(asked))return asked
    const skill=entry.skill||asked?.skill
    return Object.values(state.routines).filter(r=>r.skill===skill&&!r.event&&!r.mine&&fits(r)).sort((a,b)=>!!a.solo-!!b.solo||(entry.easy===b.id)-(entry.easy===a.id)||lastDone(a.id)-lastDone(b.id))[0]
  }
  return{...state,day,of,choose,today:state.sessions.filter(s=>s.day===day),thisWeek:state.sessions.filter(s=>s.day>=weekStart(day)&&s.day<=day),notes:[]}
}
/** The easiest way to do this skill within the arm limit, for when a routine asks too much. */
export const easierThan=(state,day,routine)=>context(state,day).choose({skill:routine.skill},armLimit(state,day).max)
/** True if any of it stops completely when his arm hurts. */
export const usesArm=(routine,drills)=>[routine.skill,...routine.items.flatMap(i=>i.drills).map(id=>drills[id]?.skill)].some(s=>ARM_SKILLS.includes(s))
/** The arm limit, if this routine is over it today. */
export function overLimit(state,day,routine){
  const limit=armLimit(state,day)
  return load(routine,state.drills).arm>limit.max||!limit.max&&usesArm(routine,state.drills)?limit:null
}
const suggest=(entry,routine,why='')=>({entry,routine,why})

// Main workouts: today's from the plan. If today is open, the first one missed this week.
function fromPlan(c){
  const{plan,profile,routines,thisWeek,today,day,choose}=c,i=weekday(day)
  const owed=plan.week.flatMap((list,d)=>list.map(entry=>({entry,d,skill:entry.skill||routines[entry.routine]?.skill}))),dailySkills=plan.daily.map(d=>d.skill)
  for(const s of thisWeek){
    const at=[q=>q.entry.routine===s.routine,q=>q.skill===s.skill&&!dailySkills.includes(s.skill)].map(f=>owed.findIndex(f)).find(n=>n>=0)
    if(at!==undefined)owed.splice(at,1)
  }
  const pick=(q,why)=>{const r=choose(q.entry);return r&&!today.some(s=>s.skill===r.skill)?[suggest(q.entry,r,why)]:[]}
  const now=owed.filter(q=>q.d===i).flatMap(q=>pick(q))
  if(now.length||!profile.days[i]||today.some(s=>!dailySkills.includes(s.skill)))return now
  for(const q of owed.filter(q=>q.d<i)){const late=pick(q,`Missed on ${DAYS[q.d]}`);if(late.length&&legsReady(c,late[0].routine))return late}
  return[]
}
// Short throwing and hitting most days. A full one now and then, on a day with room for it, and only one a day.
const FULL_DAY=80
function daily(items,c){
  const{plan,profile,sessions,thisWeek,today,routines,day,of}=c,easy=plan.daily.map(d=>d.easy)
  const planned=[...items.map(q=>q.routine),...today.filter(s=>!easy.includes(s.routine)).map(s=>routines[s.routine]).filter(Boolean)]
  let room=profile.days[weekday(day)]?FULL_DAY-planned.reduce((t,r)=>t+r.min,0):0
  const extra=plan.daily.filter(d=>!today.some(s=>s.skill===d.skill)&&!items.some(q=>q.routine.skill===d.skill)).flatMap(d=>{
    const full=s=>s.skill===d.skill&&s.routine!==d.easy,last=sessions.filter(full).at(-1)
    const thrown=d.skill==='throwing'&&(items.some(q=>of(q.routine).arm)||today.some(s=>s.arm))
    const due=thisWeek.filter(full).length<d.perWeek&&(!last||daysBetween(last.day,day)>=2)&&!thrown&&room>=Math.max(...d.full.map(id=>routines[id]?.min||0))
    if(due)room=0
    const r=c.choose(due?{skill:d.skill,routine:d.full.map(id=>routines[id]).filter(Boolean).sort((a,b)=>lastAt(sessions,a.id)-lastAt(sessions,b.id))[0]?.id}:{skill:d.skill,routine:d.easy})
    return r?[suggest({skill:d.skill,easy:d.easy},r)]:[]
  })
  return[...items,...extra]
}
const lastAt=(sessions,id)=>sessions.filter(s=>s.routine===id).at(-1)?.at||0

function aroundEvents(items,c){
  const near=c.events.map(e=>({e,n:awayFrom(e,c.day)})),at=n=>near.find(q=>q.n===n)
  if(at(0))return[{event:at(0).e,why:'Go play.'}]
  if(at(1))return[suggest({},c.routines['tune-up'],`Day before ${at(1).e.n}`)]
  if(at(-1))return[suggest({},c.routines.recovery,`Day after ${at(-1).e.n}`)]
  const big=near.filter(q=>q.e.big&&q.n>1&&q.n<=TAPER.practiceTests).sort((a,b)=>a.n-b.n)[0]
  if(!big)return items
  if(big.n>TAPER.lightLegs){if(big.e.tests.length)c.notes.push({tests:big.e.tests,days:big.n});return items}
  return items.filter(q=>big.n>TAPER.noLegs||c.of(q.routine).legs<2).map(q=>c.of(q.routine).legs===2?{...q,light:true,why:'Lighter, to be fresh'}:q)
}
// Heavy legs: never the same workout two days in a row, never three days in a row.
function legsReady({sessions,day,of},routine){
  if(of(routine).legs<2)return true
  const on=n=>sessions.filter(s=>s.legs===2&&s.day===addDays(day,-n))
  return!on(1).some(s=>s.skill===routine.skill)&&!(on(1).length&&on(2).length)
}
function protectLegs(items,c){
  return items.filter(q=>{
    if(q.event||legsReady(c,q.routine))return true
    c.notes.push({text:`${q.routine.n} can wait. Your legs need a day.`})
    return false
  })
}
function protectArm(items,c){
  const limit=armLimit(c,c.day)
  let left=c.today.some(s=>s.arm===2)?Math.min(1,limit.max):limit.max,held=false
  const out=items.flatMap(q=>{
    if(q.event)return[q]
    const arm=c.of(q.routine).arm
    if(limit.max===0&&(arm||usesArm(q.routine,c.drills))){held=true;return[]}
    if(arm<=left){if(arm===2)left=1;return[q]}
    held=true
    const softer=c.choose({...q.entry,routine:q.entry.easy,skill:q.routine.skill},left)
    return softer?[{...q,routine:softer}]:[]
  })
  if(held&&limit.why)c.notes.push({text:limit.why})
  return out
}

/**
 * What to do on a day.
 * Returns {items:[{routine, why, light}|{event, why}], done:[session], notes:[{text}|{tests, days}]}.
 */
export function planDay(state,day){
  const c=context(state,day)
  const items=[i=>daily(i,c),i=>aroundEvents(i,c),i=>protectLegs(i,c),i=>protectArm(i,c)].reduce((i,step)=>step(i),fromPlan(c))
  return{items:items.map(({entry,...q})=>q),done:c.today,notes:c.notes}
}

// ---------- Designing a week from the setup answers ----------
const INFIELD=['1B','2B','3B','SS']
const positionSkill=p=>p==='C'?'catching':INFIELD.includes(p)?'infield':null
const order=list=>list.length<2?[list]:list.flatMap((x,i)=>order([...list.slice(0,i),...list.slice(i+1)]).map(r=>[x,...r]))
/** What's wrong with a week, in words. The last day of one week runs into the first of the next. */
export function weekProblems(plan,state){
  const{routines,drills,profile}=state,out=[],info=e=>routines[e.routine]||Object.values(routines).find(r=>r.skill===e.skill&&!r.solo)
  const legs=plan.week.map(d=>d.map(info).filter(r=>r&&load(r,drills).legs===2).map(r=>r.skill)),next=i=>(i+1)%7
  legs.forEach((skills,i)=>{
    for(const s of new Set(skills))if(legs[next(i)].includes(s))out.push(`${s==='speed'?'Speed':'Strength'} is on ${DAYS[i]} and ${DAYS[next(i)]}. Leave a day between.`)
    if(skills.length&&legs[next(i)].length&&legs[next(next(i))].length)out.push(`${DAYS[i]}, ${DAYS[next(i)]} and ${DAYS[next(next(i))]} are all hard on your legs.`)
  })
  const throws=plan.week.map(d=>d.some(e=>routines[e.routine]&&load(routines[e.routine],drills).arm===2))
  throws.forEach((hard,i)=>{if(hard&&throws[next(i)])out.push(`Hard throwing is on ${DAYS[i]} and ${DAYS[next(i)]}. The second one will turn into an easy one.`)})
  if(plan.week.every(d=>d.length))out.push('Keep one day easy.')
  plan.week.forEach((d,i)=>{const over=d.reduce((t,e)=>t+(info(e)?.min||0),0)-profile.days[i];if(d.length>1&&over>0)out.push(`${DAYS[i]} runs about ${over} minutes long.`)})
  return out
}
export function designWeek(state){
  const{profile}=state,wants=g=>(profile.goals||[]).includes(g),open=profile.days.flatMap((m,i)=>m?[i]:[])
  const[first,second]=(profile.positions||[]).map(positionSkill).filter(Boolean),field=first?{skill:first}:{routine:'hitting-a'},other=second?{skill:second}:field
  const speed=n=>({routine:'speed-'+n}),strength=n=>({routine:'strength-'+n})
  const fourth=wants('speed')&&!wants('strength')?speed('b'):strength('a')
  const mains=[[],[strength('a')],[speed('a'),strength('b')],[speed('a'),strength('b'),field],[speed('a'),strength('b'),field,fourth],[speed('a'),strength('b'),field,speed('b'),strength('a')],[speed('a'),strength('b'),field,speed('b'),strength('a'),other]][Math.min(open.length,6)]
  if(profile.season==='in'&&mains.length>3)mains[3]={routine:'agility'}
  const place=list=>{const week=Array.from({length:7},()=>[]);list.forEach((e,n)=>week[open[n]].push(e));return{week,daily:[]}}
  const best=order(mains).map(place).find(p=>!weekProblems(p,state).some(q=>/between|legs/.test(q)))||place(mains)
  // Use the time left for what he asked for.
  const extra=[...(wants('hitting')?[{routine:'hitting-a'},{routine:'hitting-c'}]:[]),...(wants('defense')?[field,other]:[]),{routine:'agility'},{routine:'agility'}]
  const min=e=>state.routines[e.routine]?.min||Object.values(state.routines).find(r=>r.skill===e.skill).min,same=(a,b)=>(a.routine||a.skill)===(b.routine||b.skill)
  for(const e of extra){const i=open.find(i=>best.week[i].length&&!best.week[i].some(q=>same(q,e))&&best.week[i].reduce((t,q)=>t+min(q),0)+min(e)<=profile.days[i]);if(i!==undefined)best.week[i].push(e)}
  best.daily=[
    ...(profile.dailyThrowing!==false?[{skill:'throwing',easy:'easy-throw',full:['full-throw'],perWeek:1}]:[]),
    ...(profile.dailyHitting!==false?[{skill:'hitting',easy:'quick-tee',full:['hitting-a','hitting-b','hitting-c','hitting-d'],perWeek:2}]:[])
  ]
  return best
}
