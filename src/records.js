// The database: one flat map of records. The first letter of a key says what the record is.
//
// s-  session     {at, day, routine, n, skill, min, arm, legs, feel, cue, did:[{drill, n, as, sets, count, num, parts}]}
//                 A copy of what was done. It never needs the routine again.
//                 sets are {w weight, r reps, warm} for lifts, or true for a finished set.
// d-  drill       added, or changes to a shipped one. Hidden instead of deleted, because sessions point to it.
// r-  routine     same. A shipped one can have `on`, the pickKeys that are turned on, and `added`, the drills he put in.
// e-  event       {n, type, day, len, where, time, mins}, a game’s n is the opponent
// m-  reading     {metric, v, day, at, how, where}
// a-  arm check   {at, day, v}
// c-  check-in    {day, feel 1-5, sleep, protein}, one for each day
// plan        {week: seven lists of {routine} or {skill}}, repeated every week
// profile, limits, meta
import{DRILLS}from'./drills.js'
import{ROUTINES,addedItem,dayItems,pickedItems,picksOf}from'./routines.js'

export const VERSION=1
export const METRICS={
  exit:{n:'Exit velocity',u:'mph',min:30,max:125},bat:{n:'Bat speed',u:'mph',min:30,max:100},hand:{n:'Hand speed',u:'mph',min:8,max:40},
  sixty:{n:'60-yard dash',u:'s',min:5,max:12,low:true},shuttle:{n:'5-10-5',u:'s',min:3,max:9,low:true},broad:{n:'Broad jump',u:'in',min:40,max:150},
  infield:{n:'Infield velocity',u:'mph',min:35,max:105,arm:true},outfield:{n:'Outfield velocity',u:'mph',min:35,max:110,arm:true},catcher:{n:'Catcher velocity',u:'mph',min:35,max:100,arm:true},pop:{n:'Pop time',u:'s',min:1.6,max:4,low:true,arm:true},pitch:{n:'Pitching velocity',u:'mph',min:35,max:108,arm:true}
}
export const LIMITS={hardPerWeek:2,baseDays:4}
/** Events in order, and by start time on the same day. */
export const byDay=(a,b)=>(a.day+(a.time||'')).localeCompare(b.day+(b.time||''))
export const SLEEP=['Under 7','7–8','8+']
export const FEELS=['good','tired','sore','pain']

const isDay=v=>/^\d{4}-\d\d-\d\d$/.test(v)&&!isNaN(Date.parse(v)),isText=v=>typeof v==='string'&&v.length>0
const CHECKS={
  s:v=>Number.isFinite(v.at)&&isDay(v.day)&&isText(v.n)&&Array.isArray(v.did)&&v.did.every(d=>isText(d.drill)),
  d:v=>isText(v.id),r:v=>isText(v.id),
  e:v=>isDay(v.day)&&v.len>=1,
  m:v=>METRICS[v.metric]&&v.v>=METRICS[v.metric].min&&v.v<=METRICS[v.metric].max&&isDay(v.day),
  a:v=>Number.isFinite(v.at)&&isDay(v.day)&&FEELS.includes(v.v),
  c:v=>isDay(v.day)&&(v.sleep===undefined||SLEEP.includes(v.sleep))&&(v.feel===undefined||/^[1-5]$/.test(v.feel)),
  profile:v=>Array.isArray(v.positions),plan:v=>Array.isArray(v.week)&&v.week.length===7,
  limits:v=>v.hardPerWeek>=0&&v.hardPerWeek<=LIMITS.hardPerWeek&&v.baseDays>=0,meta:v=>v.v>=1&&isText(v.athlete)
}
const KEEP=['d','r']
const kind=key=>/^[sdremac]-[\w.-]+$/.test(key)?key[0]:key
/** Throws if the record isn't one the app could read back. */
export function check(key,value){
  const ok=CHECKS[kind(key)]
  if(!ok)throw new Error('Unknown kind of record: '+key)
  if(value===null){if(KEEP.includes(kind(key))||!/^.-/.test(key))throw new Error('Hide it instead of deleting it: '+key);return}
  if(!value||typeof value!=='object'||!ok(value))throw new Error('Not a valid record: '+key)
}

/** Sorts the flat map into what the rest of the app works with. */
export function readAll(records){
  const of=p=>Object.entries(records).filter(([k])=>k.startsWith(p+'-')).map(([key,v])=>({key,...v}))
  const over=(shipped,p)=>{const out={...shipped};for(const{key,...v}of of(p))out[v.id]={...(shipped[v.id]||{arm:0,legs:0,items:[]}),...v};return out}
  const drills=over(DRILLS,'d'),routines=over(ROUTINES,'r')
  for(const id in ROUTINES){const r=routines[id],on=picksOf(r),added=(r.added||[]).filter(d=>drills[d]);routines[id]={...r,on,added,items:[...pickedItems(ROUTINES[id],on).map(i=>({...i,drills:i.drills.filter(d=>!drills[d]?.hidden)})).filter(i=>i.drills.length),...added.filter(d=>!drills[d].hidden).map(d=>addedItem(drills[d]))]}}
  for(const r of Object.values(routines))if(r.from)routines[r.id]={...r,items:dayItems(routines[r.from].items,r.day)}
  return{
    profile:records.profile,plan:records.plan,limits:{...LIMITS,...records.limits},
    sessions:of('s').sort((a,b)=>a.at-b.at),checks:of('a').sort((a,b)=>a.at-b.at),readings:of('m').sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:0),events:of('e').sort(byDay),
    checkIns:Object.fromEntries(of('c').map(c=>[c.day,c])),drills,routines
  }
}
