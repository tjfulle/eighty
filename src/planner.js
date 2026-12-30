// Picks a day's workouts from everything the app knows. Pure: same state and day in, same answer out.
// The steps run in order, and the arm rules run last, so nothing after them can bring a hard throw back.
import{addDays,daysBetween,weekStart,weekday}from'./days.js'
import{load}from'./routines.js'

export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const TAPER={noHardThrows:4,lightLegs:4,noLegs:2,practiceTests:14}
const POSITION_SKILLS={P:'pitching',C:'catching','1B':'firstbase','2B':'infield','3B':'infield',SS:'infield',LF:'outfield',CF:'outfield',RF:'outfield'}
/** The work that depends on position. Pitching, first base and outfield have no workouts yet. */
export const POSITION_WORK=[...new Set(Object.values(POSITION_SKILLS))]
const ARM_SKILLS=['throwing',...POSITION_WORK]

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
/** The most he should throw today: 0 nothing, 1 easy, 1.5 long toss, 2 hard. With the reason when it isn't 2. */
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
  if(sessions.some(s=>s.day===day&&s.arm>1))return easy('You’ve already thrown today. Keep the rest easy.')
  const hard=hardDays(state,day),most=Math.min(limits.hardPerWeek,profile.hard??limits.hardPerWeek)
  if(hard.length&&daysBetween(hard.at(-1),day)<2)return easy('You threw hard in the last day. Leave a day between.')
  if(hard.filter(d=>d>=weekStart(day)).length>=most)return{max:1.5,why:most?`That’s ${most} hard throwing day${most===1?'':'s'} this week. No more hard ones.`:'Your plan has no hard throwing.'}
  return{max:2,why:''}
}

// ---------- The steps ----------
function context(state,day){
  const loads={},of=r=>loads[r.id]??=load(r,state.drills),lastDone=id=>state.sessions.filter(s=>s.routine===id).at(-1)?.at||0
  // Routines he built are only used where he put them.
  // The routine asked for if his arm allows it (for throwing, the recovery day unless told otherwise), else the one of that skill he's gone longest without.
  const choose=(entry,maxArm=2)=>{
    const fits=r=>r&&!r.hidden&&r.items.length&&of(r).arm<=maxArm,asked=state.routines[entry.routine||entry.skill==='throwing'&&'easy-throw']
    if(fits(asked))return asked
    const skill=entry.skill||asked?.skill
    return Object.values(state.routines).filter(r=>r.skill===skill&&!r.event&&!r.mine&&!r.solo&&!r.checklist&&fits(r)).sort((a,b)=>lastDone(a.id)-lastDone(b.id))[0]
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

/** Daily work: throwing and quick hitting. It's skipped when missed, and doesn't count as the day's big work. */
const isDaily=({routine,skill})=>skill==='throwing'||routine==='quick-tee'

const THROWS=['distance-throw','full-throw','easy-throw']
/** The next day of the throwing cycle. It follows what he last did, not the calendar. */
export const nextThrow=sessions=>THROWS[(THROWS.indexOf(sessions.findLast(s=>THROWS.includes(s.routine))?.routine)+1)%3]

// Today's workouts from the week. On a day with nothing big planned or done, the first one missed this week comes too.
function fromPlan(c){
  const{plan,routines,thisWeek,today,day,choose}=c,i=weekday(day)
  const owed=plan.week.flatMap((list,d)=>list.map(entry=>({entry,d,routine:entry.routine,skill:entry.skill||routines[entry.routine]?.skill})))
  // What he did clears the closest match in the plan. Daily work only clears its own day.
  for(const s of thisWeek){
    const thatDay=q=>q.d===weekday(s.day),same=q=>q.routine===s.routine,skill=q=>!isDaily(q)&&q.skill===s.skill
    const matches=isDaily(s)?[q=>thatDay(q)&&same(q),q=>thatDay(q)&&isDaily(q)&&q.skill===s.skill]:[q=>thatDay(q)&&same(q),q=>thatDay(q)&&skill(q),same,skill]
    const at=matches.map(f=>owed.findIndex(f)).find(n=>n>=0)
    if(at!==undefined)owed.splice(at,1)
  }
  const pitches=positionSkills(c.profile).includes('pitching'),shippedThrow=r=>r?.skill==='throwing'&&!r.mine
  const pick=(q,why)=>{
    // A pitcher's hard throws go to pitching, so he only gets the easy day.
    const cycles=q.skill==='throwing'&&(!q.routine||THROWS.includes(q.routine)),r=cycles?choose({routine:pitches?'easy-throw':nextThrow(c.sessions)},pitches?1:2):choose(q.entry)
    const done=s=>s.skill===r.skill&&(shippedThrow(r)?shippedThrow(routines[s.routine]):!isDaily(q)&&!isDaily(s))
    return r&&!today.some(done)?[suggest(q.entry,r,why)]:[]
  }
  const planned=owed.filter(q=>q.d===i),now=planned.flatMap(q=>pick(q)).filter((q,k,all)=>all.findIndex(x=>x.routine===q.routine||shippedThrow(x.routine)&&shippedThrow(q.routine))===k)
  if(!plan.week[i].length||planned.some(q=>!isDaily(q)&&choose(q.entry))||today.some(s=>!isDaily(s)))return now
  for(const q of owed.filter(q=>q.d<i&&!isDaily(q))){const late=pick(q,`Missed on ${DAYS[q.d]}`);if(late.length&&!overLimit(c,day,late[0].routine)&&legsReady(c,late[0].routine))return[...late,...now]}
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
  // A bullpen is hard throwing the app doesn't see, so nothing else that day is.
  const bullpen=c.plan.week[weekday(c.day)].some(e=>e.skill==='pitching')
  let left=bullpen||c.today.some(s=>s.arm>1)?Math.min(1,limit.max):limit.max,held=false
  const taken=new Set([...c.today.map(s=>s.routine),...items.map(q=>q.routine?.id)])
  const out=items.flatMap(q=>{
    if(q.event)return[q]
    const arm=c.of(q.routine).arm
    if(limit.max===0&&(arm||usesArm(q.routine,c.drills))){held=true;return[]}
    if(arm<=left){if(arm>1)left=1;return[q]}
    if(!isDaily(q.routine))held=true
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
/** The position work he does, main position first. */
export const positionSkills=profile=>[...new Set(profile.positions.map(p=>POSITION_SKILLS[p]))]
const routineFor=(entry,routines)=>routines[entry.routine]||Object.values(routines).find(r=>r.skill===entry.skill&&!r.solo&&!r.checklist)

/** What can go in a day, in the order he does it, and the skills each covers. */
const SKILLS={speed:['speed','agility'],strength:['strength'],throwing:['throwing'],pitching:['pitching'],catching:['catching'],firstbase:['firstbase'],infield:['infield'],outfield:['outfield'],hitting:['hitting'],daily:[]}
export const KINDS=Object.keys(SKILLS)
/** The kind an entry belongs to. Routines he built, and things like recovery, have none. */
export const kindOf=(entry,routines)=>routines[entry.routine]?.mine?undefined:entry.routine==='quick-tee'?'daily':KINDS.find(k=>SKILLS[k].includes(entry.skill||routines[entry.routine]?.skill))
export const hasKind=(day,kind,routines)=>day.some(e=>kindOf(e,routines)===kind)
/** The week with one kind on one day turned on or off, and everything else left alone. Versions take turns through the week, unless `id` says which one goes there. */
export function toggleKind(week,i,kind,{routines},id){
  const used=id=>week.flat().filter(e=>(e.routine||e.skill)===id).length,least=(...ids)=>ids.sort((a,b)=>used(a)-used(b))[0]
  const entries=id?[{routine:id}]:hasKind(week[i],kind,routines)?[]:{
    speed:()=>[{routine:least('speed-a','speed-b')},{routine:'agility'}],
    strength:()=>[{routine:least('strength-a','strength-b')}],
    hitting:()=>[{routine:least('hitting-a','hitting-c','hitting-b','hitting-d')}],
    daily:()=>[{routine:'quick-tee'}]
  }[kind]?.()||[{skill:kind}]
  const place=e=>(KINDS.indexOf(kindOf(e,routines))+1)||KINDS.length+1
  return week.map((d,k)=>k===i?[...d.filter(e=>kindOf(e,routines)!==kind),...entries].sort((a,b)=>place(a)-place(b)):d)
}

// The last day of one week runs into the first of the next.
const next=i=>(i+1)%7
/** What's too much for his legs, from the hard leg skills of each day. */
const legProblems=legs=>legs.flatMap((skills,i)=>[
  ...[...new Set(skills)].filter(s=>legs[next(i)].includes(s)).map(s=>`${s==='speed'?'Speed':'Strength'} is on ${DAYS[i]} and ${DAYS[next(i)]}. Leave a day between.`),
  ...(skills.length&&legs[next(i)].length&&legs[next(next(i))].length?[`${DAYS[i]}, ${DAYS[next(i)]} and ${DAYS[next(next(i))]} are all hard on your legs.`]:[])
])
/** What's wrong with a week, in words. */
export function weekProblems(plan,{routines,drills}){
  const week=plan.week.map(d=>d.map(e=>routineFor(e,routines)).filter(Boolean))
  return[
    ...legProblems(week.map(d=>d.filter(r=>load(r,drills).legs===2).map(r=>r.skill))),
    ...(week.every(d=>d.some(r=>!isDaily({routine:r.id,skill:r.skill})))?['Keep one day easy.']:[])
  ]
}

// `main` and `second` are the work for his two positions.
const TYPICAL_WEEK=[
  ['speed','throwing','daily'],
  ['strength','throwing','daily'],
  [],
  ['speed','throwing','daily'],
  ['throwing','main','hitting','daily'],
  ['strength','throwing','main','second','hitting','daily'],
  []
]
/** The off-season week he starts from. A main pitcher's Friday position work goes to Tuesday, to space his bullpens. */
export function typicalWeek(state){
  const[main,second]=positionSkills(state.profile)
  let week=TYPICAL_WEEK.map(()=>[])
  TYPICAL_WEEK.forEach((kinds,i)=>{for(const k of kinds){const kind={main,second}[k]||k;if(KINDS.includes(kind))week=toggleKind(week,kind==='pitching'&&i===4?1:i,kind,state)}})
  return{week}
}
