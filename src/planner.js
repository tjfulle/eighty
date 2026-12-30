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
    return Object.values(state.routines).filter(r=>r.skill===skill&&!r.event&&!r.mine&&fits(r)).sort((a,b)=>!!a.solo-!!b.solo||isDaily(a.id)-isDaily(b.id)||lastDone(a.id)-lastDone(b.id))[0]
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

/** The short daily sessions. They're skipped when missed, and don't count as the day's real work. */
const DAILY=['quick-tee','easy-throw']
const isDaily=routine=>DAILY.includes(routine)

// Today's workouts from the week. On a day with nothing big planned or done, the first one missed this week comes too.
function fromPlan(c){
  const{plan,profile,routines,thisWeek,today,day,choose}=c,i=weekday(day)
  const owed=plan.week.flatMap((list,d)=>list.map(entry=>({entry,d,skill:entry.skill||routines[entry.routine]?.skill})))
  // What he did clears the closest match in the plan. A short daily one only clears itself, and only that day.
  for(const s of thisWeek){
    const thatDay=q=>q.d===weekday(s.day),same=q=>q.entry.routine===s.routine,big=q=>!isDaily(q.entry.routine)
    const at=[q=>thatDay(q)&&same(q),...(isDaily(s.routine)?[]:[q=>thatDay(q)&&big(q)&&q.skill===s.skill,q=>big(q)&&same(q),q=>big(q)&&q.skill===s.skill])].map(f=>owed.findIndex(f)).find(n=>n>=0)
    if(at!==undefined)owed.splice(at,1)
  }
  const pick=(q,why)=>{const r=choose(q.entry);return r&&!today.some(s=>s.routine===r.id)&&(q.entry.routine==='quick-tee'||!today.some(s=>s.skill===r.skill&&!isDaily(s.routine)))?[suggest(q.entry,r,why)]:[]}
  const now=owed.filter(q=>q.d===i).flatMap(q=>pick(q)).filter((q,k,all)=>all.findIndex(x=>x.routine===q.routine)===k)
  if(now.some(q=>!isDaily(q.entry.routine))||!profile.days[i]||today.some(s=>!isDaily(s.routine)))return now
  for(const q of owed.filter(q=>q.d<i&&!isDaily(q.entry.routine))){const late=pick(q,`Missed on ${DAYS[q.d]}`);if(late.length&&!now.some(n=>n.routine===late[0].routine)&&!overLimit(c,day,late[0].routine)&&legsReady(c,late[0].routine))
    return[...late,...now.filter(q=>q.routine.skill!=='throwing'||late[0].routine.skill!=='throwing')]
  }
  return now
}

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
  const taken=new Set([...c.today.map(s=>s.routine),...items.map(q=>q.routine?.id)])
  const out=items.flatMap(q=>{
    if(q.event)return[q]
    const arm=c.of(q.routine).arm
    if(limit.max===0&&(arm||usesArm(q.routine,c.drills))){held=true;return[]}
    if(arm<=left){if(arm===2)left=1;return[q]}
    held=true
    const softer=c.choose({skill:q.routine.skill},left)
    if(!softer||taken.has(softer.id))return[]
    taken.add(softer.id)
    return[{...q,routine:softer}]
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
  const items=[i=>aroundEvents(i,c),i=>protectLegs(i,c),i=>protectArm(i,c)].reduce((i,step)=>step(i),fromPlan(c))
  return{items:items.map(({entry,...q})=>q),done:c.today,notes:c.notes}
}

// ---------- The week ----------
const INFIELD=['1B','2B','3B','SS']
const positionSkill=p=>p==='C'?'catching':INFIELD.includes(p)?'infield':null
/** The fielding he trains for, main position first. */
export const fieldingFor=profile=>[...new Set((profile.positions||[]).map(positionSkill).filter(Boolean))]
const routineFor=(entry,routines)=>routines[entry.routine]||Object.values(routines).find(r=>r.skill===entry.skill&&!r.solo)

/** What can go in a day, in the order he does it, and the skills each covers. */
const SKILLS={speed:['speed','agility'],strength:['strength'],throwing:['throwing'],fielding:['catching','infield'],hitting:['hitting'],daily:[]}
export const KINDS=Object.keys(SKILLS)
/** The kind an entry belongs to. Routines he built, and things like recovery, have none. */
export const kindOf=(entry,routines)=>routines[entry.routine]?.mine?undefined:entry.routine==='quick-tee'?'daily':KINDS.find(k=>SKILLS[k].includes(entry.skill||routines[entry.routine]?.skill))
export const minutesOf=(entries,routines)=>entries.reduce((t,e)=>t+(routineFor(e,routines)?.min||0),0)
/** How far a kind goes in a day. Throwing is 1 for easy and 2 for full. Fielding is 1 for each position. */
export const mostOf=(kind,profile)=>({speed:1,strength:1,throwing:2,fielding:fieldingFor(profile).length,hitting:1,daily:1})[kind]
export function amountOf(day,kind,routines){
  const has=day.filter(e=>kindOf(e,routines)===kind)
  return kind==='fielding'?has.length:!has.length?0:kind==='throwing'&&has.some(e=>!isDaily(e.routine))?2:1
}
/** The week with one kind on one day set to `n`, and everything else left alone. Versions take turns through the week. */
export function setAmount(week,i,kind,n,{profile,routines}){
  const others=week.map((d,k)=>k===i?d.filter(e=>kindOf(e,routines)!==kind):d),used=id=>others.flat().filter(e=>(e.routine||e.skill)===id).length
  const least=(count,...ids)=>ids.sort((a,b)=>used(a)-used(b)).slice(0,count),does=(...ids)=>ids.map(routine=>({routine}))
  const entries=!n?[]:{
    speed:()=>does(...least(1,'speed-a','speed-b'),'agility'),strength:()=>does(...least(1,'strength-a','strength-b')),
    throwing:()=>does(n>1?'full-throw':'easy-throw'),hitting:()=>does(...least(1,'hitting-a','hitting-c','hitting-b','hitting-d')),daily:()=>does('quick-tee'),
    fielding:()=>least(n,...fieldingFor(profile)).map(skill=>({skill}))
  }[kind]()
  const place=e=>{const at=KINDS.indexOf(kindOf(e,routines));return at<0?KINDS.length:at}
  return others.map((d,k)=>k===i?[...d,...entries].sort((a,b)=>place(a)-place(b)):d)
}

// The last day of one week runs into the first of the next.
const next=i=>(i+1)%7
/** What's too much for his legs, from the hard leg skills of each day. */
const legProblems=legs=>legs.flatMap((skills,i)=>[
  ...[...new Set(skills)].filter(s=>legs[next(i)].includes(s)).map(s=>`${s==='speed'?'Speed':'Strength'} is on ${DAYS[i]} and ${DAYS[next(i)]}. Leave a day between.`),
  ...(skills.length&&legs[next(i)].length&&legs[next(next(i))].length?[`${DAYS[i]}, ${DAYS[next(i)]} and ${DAYS[next(next(i))]} are all hard on your legs.`]:[])
])
// Minutes are a guide, so a day can run this far over.
const OVER=15
/** What's wrong with a week, in words. */
export function weekProblems(plan,state){
  const{routines,drills,profile}=state,week=plan.week.map(d=>d.map(e=>routineFor(e,routines)).filter(Boolean)),throws=week.map(d=>d.some(r=>(r.id==='full-throw'||r.mine)&&load(r,drills).arm===2))
  return[
    ...legProblems(week.map(d=>d.filter(r=>load(r,drills).legs===2).map(r=>r.skill))),
    ...throws.flatMap((hard,i)=>hard&&throws[next(i)]?[`Hard throwing is on ${DAYS[i]} and ${DAYS[next(i)]}. The second one will turn into an easy one.`]:[]),
    ...(week.every(d=>d.some(r=>!isDaily(r.id)))?['Keep one day easy.']:[]),
    ...plan.week.flatMap((d,i)=>{const over=minutesOf(d,routines)-profile.days[i];return profile.days[i]&&over>OVER?[`${DAYS[i]} is about ${over} minutes over your time.`]:[]})
  ]
}

/** Times a week of each, until he picks his own. */
const PER_WEEK={strength:2,speed:2,throwing:5,hitting:2,daily:5,fielding:2}
export const perWeekFor=profile=>({...PER_WEEK,...profile.perWeek})
const picks=(list,n)=>n?list.flatMap((x,i)=>picks(list.slice(i+1),n-1).map(rest=>[x,...rest])):[[]]
/**
 * Lays out what he asked for on the days he has. Strength and speed go on the days easiest on his legs, apart if they can be.
 * Everything else goes where the most time is left.
 */
export function designWeek(state){
  const{profile,routines}=state,time=profile.days,want=perWeekFor(profile),open=time.flatMap((m,i)=>m?[i]:[])
  // With no day off, the shortest day only gets the easy things.
  const work=open.length<7?open:open.filter(i=>i!==time.lastIndexOf(Math.min(...time)))
  let week=time.map(()=>[])
  const amount=(i,kind)=>amountOf(week[i],kind,routines),room=i=>time[i]-minutesOf(week[i],routines)
  const add=(i,kind)=>{week=setAmount(week,i,kind,amount(i,kind)+1,state)}
  const spread=(kind,times,days,most=mostOf(kind,profile))=>{for(;times;times--){
    const i=days.filter(i=>amount(i,kind)<most).sort((a,b)=>room(b)-room(a))[0]
    if(i!==undefined)add(i,kind)
  }}

  const gym=minutesOf([{routine:'strength-a'}],routines)
  let best={cost:Infinity,speed:[],strength:[]}
  for(const speed of picks(work,Math.min(want.speed,work.length)))for(const strength of picks(work,Math.min(want.strength,work.length))){
    const legs=time.map((_,i)=>[...(speed.includes(i)?['speed']:[]),...(strength.includes(i)?['strength']:[])])
    const crowding=work.reduce((t,i)=>t+(legs[i].length>1?10:0)+(legs[i].length*gym/time[i])**2,0)
    const cost=legProblems(legs).length*1000+crowding
    if(cost<best.cost)best={cost,speed,strength}
  }
  for(const i of best.speed)add(i,'speed')
  for(const i of best.strength)add(i,'strength')
  spread('throwing',want.throwing,open,1)
  spread('daily',want.daily,open)
  spread('fielding',want.fielding,work)
  spread('hitting',want.hitting,work)
  if(profile.hard!==0)spread('throwing',1,work.filter(i=>amount(i,'throwing')))
  return{week}
}
