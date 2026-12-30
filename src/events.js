// Showcases, tryouts and games: the list, and the sheet that adds or changes one. Setup uses the same sheet.
import{addDays,dayOf,daysBetween}from'./days.js'
import{metricsFor}from'./metrics.js'
import{button,closeSheet,esc,note,sheet,shortDay}from'./ui.js'

const TYPES=['Showcase','Tryout','College camp','Tournament','Big game'],TESTS=[['sixty','60'],['exit','Exit velo'],['infield','Infield velo'],['outfield','Outfield velo'],['pop','Pop time'],['pitch','Pitching']]
const lastDay=e=>addDays(e.day,e.len-1),over=e=>lastDay(e)<dayOf()
let ev,key,isNew,source

export const putEvent=(events,key,e)=>[...events.filter(q=>q.key!==key),...(e?[{key,...e}]:[])].sort((x,y)=>x.day<y.day?-1:1)
const eventCard=e=>{const n=daysBetween(dayOf(),e.day);return button('event',e.key,`<b>${n>0?n:'Now'}<small>${n>0?n===1?'day':'days':''}</small></b><span>${esc(e.n)}<small>${shortDay(e.day)}${e.len>1?' to '+shortDay(lastDay(e)):''}${e.big?', a big one':''}</small>${e.tests.length?`<small>Tested: ${e.tests.map(k=>TESTS.find(t=>t[0]===k)[1]).join(', ')}</small>`:''}</span>`,{cls:'ev'})}
export const eventList=events=>`${events.map(eventCard).join('')}${button('event','','Add an event',{cls:'alt wide'})}`
export function eventsPage({events}){
  const past=events.filter(over)
  return{
    view:`<h1>Events</h1><p class="soft">Your plan eases off before these, so you’re fresh.</p>${eventList(events.filter(e=>!over(e)))}${past.length?`<h2>Past</h2>${past.toReversed().map(e=>button('event',e.key,`<b>${esc(e.n)}<small>${shortDay(e.day,{month:'short',day:'numeric',year:'numeric'})}</small></b>`,{cls:'today'})).join('')}`:''}`,
    foot:button('go','home','Back',{cls:'alt'})
  }
}
function eventSheet(problem=''){
  const mine=metricsFor(source.athlete())
  sheet(`<h1>${isNew?'Add an event':'Edit event'}</h1><div class="chips" style="margin-top:14px">${TYPES.map(t=>button('evType',t,t,{on:ev.type===t})).join('')}</div><h2>Name</h2><input id="ev-n" value="${esc(ev.n)}" placeholder="Optional" maxlength="40" autocomplete="off" aria-label="Name"><h2>First day</h2><input id="ev-day" type="date" value="${ev.day}" min="${dayOf()}" aria-label="First day"><h2>How many days?</h2><div class="seg">${[1,2,3,4].map(n=>button('evLen',n,n,{on:ev.len===n})).join('')}</div><h2>How important?</h2><div class="seg">${button('evBig','1','Be at my best',{on:ev.big})}${button('evBig','','Just another one',{on:!ev.big})}</div><h2>What will they test?</h2><div class="chips">${TESTS.filter(([k])=>mine.includes(k)).map(([k,l])=>button('evTest',k,l,{on:ev.tests.includes(k)})).join('')}</div>${problem?note(problem,true):''}<div class="stk">${button('evSave','','Save',{cls:'go'})}${isNew?'':button('evDrop','','Delete',{cls:'alt'})}${button('close','','Cancel')}</div>`)
}
/** `from()` gives where events are kept right now: {list, athlete, save(key, event or null)}. */
export const eventActions=({redraw,from})=>{
  const done=e=>{if(source.save(key,e)){closeSheet();redraw()}}
  return{
    event:v=>{
      source=from();isNew=!v;key=v||'e-'+Date.now()
      const{key:_,...old}=isNew?{type:'Showcase',n:'',day:'',len:1,big:true,tests:[]}:source.list().find(e=>e.key===v)
      ev=structuredClone(old);eventSheet()
    },
    evType:v=>{ev.type=v;eventSheet()},evLen:v=>{ev.len=+v;eventSheet()},evBig:v=>{ev.big=!!v;eventSheet()},
    evTest:v=>{const i=ev.tests.indexOf(v);i>=0?ev.tests.splice(i,1):ev.tests.push(v);eventSheet()},
    evSave:()=>{
      if(!/^\d{4}-/.test(ev.day)||isNew&&over(ev))return eventSheet('Pick today or a later day.')
      done({...ev,n:ev.n.trim()||ev.type})
    },
    evDrop:()=>done(null)
  }
}
export function eventInput(el){
  if(el.id==='ev-n')ev.n=el.value
  if(el.id==='ev-day')ev.day=el.value
}
