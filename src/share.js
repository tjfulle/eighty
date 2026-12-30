// A routine as a link. It holds the drills and nothing about the person sending it.
// What comes out of a link was written by someone else, so everything in it is checked before it's used.
import{slug}from'./drills.js'

const TAG='#routine=',SKILLS=['warmup','armcare','throwing','speed','agility','strength','hitting','catching','infield','recovery'],GEAR=['gym','dumbbells','tee','net','feeder','field','wall','ladder','cones','medball','box']
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'',whole=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max?v:undefined
const some=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined&&v!==''&&v!==false))
export const safeUrl=v=>{try{const u=new URL(v);return u.protocol==='https:'?u.href.slice(0,300):''}catch{return''}}

/** A drill of someone's own, with only the fields the app knows. */
export const cleanDrill=d=>({id:slug(text(d?.id||d?.n,60)),n:text(d?.n,60),skill:SKILLS.includes(d?.skill)?d.skill:'infield',arm:whole(d?.arm,0,2)??0,legs:whole(d?.legs,0,2)??0,needs:Array.isArray(d?.needs)?d.needs.filter(g=>GEAR.includes(g)):[],...some({partner:d?.partner===true,log:d?.log==='weight'?'weight':'',video:safeUrl(d?.video),note:text(d?.note,300)})})
const cleanDose=d=>some({sets:whole(d?.sets,1,12),lo:whole(d?.lo,1,100),hi:whole(d?.hi,1,100),secs:whole(d?.secs,5,3600),rest:whole(d?.rest,10,600),rounds:Array.isArray(d?.rounds)&&d.rounds.length<9?d.rounds.map(r=>text(r,40)):undefined})
const cleanItem=(i,known)=>({drills:(Array.isArray(i?.drills)?i.drills:[]).filter(id=>typeof id==='string'&&known(id)).slice(0,20),use:['one','some','all'].includes(i?.use)?i.use:'one',text:text(i?.text,40),dose:cleanDose(i?.dose),...some({n:text(i?.n,40),note:text(i?.note,300),call:['go','cones'].includes(i?.call)?i.call:''})})

export function toLink(routine,drills,shipped,base){
  const own=[...new Set(routine.items.flatMap(i=>i.drills))].filter(id=>!shipped[id]&&drills[id]).map(id=>cleanDrill(drills[id]))
  const bytes=new TextEncoder().encode(JSON.stringify({v:1,n:routine.n,arm:routine.arm,items:routine.items.map(i=>cleanItem(i,()=>true)),drills:own}))
  return base+TAG+btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
/** {n, items, drills} from the end of a link, or null if it isn't a routine. */
export function fromLink(hash,drills){
  if(!hash.startsWith(TAG)||hash.length>20000)return null
  try{
    const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash.slice(TAG.length).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))
    // A drill he already has stays the way he has it.
    const extra=(Array.isArray(o.drills)?o.drills:[]).slice(0,40).map(cleanDrill).filter(d=>d.id&&d.n&&!drills[d.id]),ids=new Set(extra.map(d=>d.id))
    const items=(Array.isArray(o.items)?o.items:[]).slice(0,40).map(i=>cleanItem(i,id=>Object.hasOwn(drills,id)||ids.has(id))).filter(i=>i.drills.length)
    return items.length?{n:text(o.n,40)||'Shared routine',...some({arm:whole(o.arm,1,2)}),items,drills:extra}:null
  }catch{return null}
}
