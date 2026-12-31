// Everything the app shows about the past, worked out from sessions. Nothing here is stored.
import{addDays}from'./days.js'
import{SLEEP}from'./records.js'
const STEP_UP=5
const working=sets=>(sets||[]).filter(q=>q&&q!==true&&!q.warm)
export const timesDone=(sessions,drill)=>sessions.flatMap(s=>s.did.filter(d=>d.drill===drill).map(d=>({day:s.day,...d})))
export const lastSets=(sessions,drill)=>timesDone(sessions,drill).filter(d=>d.sets?.length).at(-1)
/** Every working set reached the top of the range, so it's time to add weight. */
export const readyForMore=(entry,dose)=>!!dose.hi&&working(entry?.sets).length>=dose.sets&&working(entry.sets).every(q=>q.r>=dose.hi)
/** The sets to start from: last time's, or one step up. */
export function nextSets(sessions,drill,dose){
  const last=lastSets(sessions,drill),had=working(last?.sets),up=readyForMore(last,dose)
  return[...(last?.sets||[]).filter(q=>q?.warm),...Array.from({length:dose.sets},(_,i)=>{
    const q=had[i]||had.at(-1)
    return{w:q?.w?q.w+(up?STEP_UP:0):null,r:!dose.lo?1:q&&!up?q.r:dose.lo}
  })]
}
/** How each lift's top set, and each thing he counts, has gone. The most recently done comes first. */
export function trained({sessions,drills}){
  const out={}
  for(const s of sessions)for(const d of s.did){
    const lift=working(d.sets).some(q=>q.w),v=lift?Math.max(...working(d.sets).map(q=>q.w||0)):d.count
    if(!Number.isFinite(v))continue
    const row=out[d.drill]??={id:d.drill,n:d.n,u:lift?'lb':(drills[d.drill]?.label||'').toLowerCase(),list:[]}
    row.list.push({day:s.day,v})
  }
  return Object.values(out).sort((a,b)=>a.list.at(-1).day<b.list.at(-1).day?1:-1)
}
/** Test numbers from both places they come from: readings, and drills that measure them. Oldest first, and by time within a day. */
export function numbers({sessions,readings,drills},metric){
  const own=sessions.flatMap(s=>s.did.filter(d=>d.num&&drills[d.drill]?.metric===metric).map(d=>({day:s.day,at:s.at,v:d.num,how:'practice'})))
  return[...readings.filter(r=>r.metric===metric).map(({key,day,at=0,v,how,where})=>({key,day,at,v,how,where})),...own].sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:a.at-b.at)
}
/** One week added up, from its first day. */
export function weekOf({sessions,checkIns},first){
  const last=addDays(first,6),list=sessions.filter(s=>s.day>=first&&s.day<=last),days=ok=>new Set(list.filter(ok).map(s=>s.day)).size
  const checks=Object.values(checkIns).filter(c=>c.day>=first&&c.day<=last),felt=checks.filter(c=>c.feel).map(c=>+c.feel)
  return{list,min:list.reduce((t,s)=>t+(s.min||0),0),days:days(()=>true),throwing:days(s=>s.skill==='throwing'),hard:days(s=>s.arm===2),hitting:days(s=>s.skill==='hitting'),slept:checks.filter(c=>c.sleep===SLEEP[2]).length,protein:checks.filter(c=>c.protein).length,feel:felt.length?+(felt.reduce((a,b)=>a+b)/felt.length).toFixed(1):undefined}
}
