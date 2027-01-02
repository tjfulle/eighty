// Showcases, tryouts and games: the list, and the sheet that adds or changes one. Setup uses the same sheet.
import{addDays,dayOf,daysBetween}from'./days.js'
import{byDay}from'./records.js'
import{$,button,clock,closeSheet,esc,note,pickField,sheet,shortDay}from'./ui.js'

const TYPES=['Showcase','Tryout','College camp','Tournament','Game']
const lastDay=e=>addDays(e.day,e.len-1),over=e=>lastDay(e)<dayOf()
let ev,key,isNew,source

export const putEvent=(events,key,e)=>[...events.filter(q=>q.key!==key),...(e?[{key,...e}]:[])].sort(byDay)
// A game's name is the opponent.
export const title=e=>e.type==='Game'&&e.n!==e.type&&!/^(vs|at|@)\b/i.test(e.n)?'vs. '+e.n:e.n
const LENGTHS=[30,60,90,120,150,180,240,300,360,480],hours=m=>m<60?m+' min':`${m/60} hour${m===60?'':'s'}`
const later=(time,mins)=>{const[h,m]=time.split(':'),t=+h*60+ +m+mins;return[t/60%24|0,t%60].map(n=>String(n).padStart(2,'0')).join(':')}
const times=({time,mins})=>time?clock(time)+(mins?' to '+clock(later(time,mins)):''):mins?hours(mins):''
const small=t=>t?`<small>${esc(t)}</small>`:''
const eventCard=e=>button('event',e.key,`<b><small>${shortDay(e.day,{month:'short'})}</small>${+e.day.slice(8)}</b><span>${esc(title(e))}${small([e.n!==e.type&&e.type,e.len>1?'through '+shortDay(lastDay(e)):shortDay(e.day,{weekday:'long'})].filter(Boolean).join(', '))}${small(times(e))}${small(e.where)}</span>`,{cls:'ev'})
export const eventsOn=(events,day)=>events.filter(e=>e.day<=day&&lastDay(e)>=day)
/** Under the week on the front page: the next three, or a week's own when he looks at another week. */
export function weekEvents(events,first){
  const next=events.filter(e=>!over(e)),list=first?events.filter(e=>e.day<=addDays(first,6)&&lastDay(e)>=first):next.slice(0,3)
  return`${list.map(eventCard).join('')||`<p class="soft">${first?'No events this week.':'No events yet.'}</p>`}${!first&&next.length>3?button('go','events',`See all ${next.length}`,{cls:'plain wide'}):''}`
}
export const eventRow=e=>button('event',e.key,`${esc(title(e))}${small([e.n!==e.type&&e.type,times(e),e.where].filter(Boolean).join(', '))}`)
export const eventList=events=>`${events.map(eventCard).join('')}${button('event','','Add an event',{cls:'alt wide'})}`
export function eventsPage({events}){
  const past=events.filter(over)
  return{
    view:`<h1>Events</h1>${eventList(events.filter(e=>!over(e)))}${past.length?`<h2>Past</h2>${past.toReversed().map(e=>button('event',e.key,`<b>${esc(title(e))}<small>${shortDay(e.day,{month:'short',day:'numeric',year:'numeric'})}</small></b>`,{cls:'today'})).join('')}`:''}`,
    foot:button('go','home','Back',{cls:'alt'})
  }
}
const longDay=day=>shortDay(day,{weekday:'long',month:'long',day:'numeric'})
function infoSheet(e){
  const rows=[['Type',e.n!==e.type&&esc(e.type)],['Date',longDay(e.day)],['Ends',e.len>1&&longDay(lastDay(e))],['Time',times(e)],['Location',e.where&&`${esc(e.where)}<br><a href="https://www.google.com/maps/search/?api=1&query=${esc(encodeURIComponent(e.where))}" target="_blank" rel="noopener">Open in Maps</a>`]].filter(q=>q[1])
  sheet(`<h1>${esc(title(e))}</h1><dl class="info">${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><div class="stk">${button('evEdit',e.key,'Edit',{cls:'alt'})}${button('close','','Close')}</div>`)
}
const manyDays=()=>!!ev.end&&ev.end>ev.day
function eventSheet(problem=''){
  sheet(`<h1>${isNew?'Add an event':'Edit event'}</h1><h2>Type</h2><select id="ev-type" aria-label="Type">${TYPES.map(t=>`<option ${ev.type===t?'selected':''}>${t}</option>`).join('')}</select><h2>${ev.type==='Game'?'Opponent':'Name'}</h2><input id="ev-n" value="${esc(ev.n)}" placeholder="Optional" maxlength="40" autocomplete="off" aria-label="${ev.type==='Game'?'Opponent':'Name'}"><h2>Location</h2><input id="ev-where" value="${esc(ev.where)}" placeholder="Optional" maxlength="60" autocomplete="off" aria-label="Location"><div class="two"><div><h2>Date</h2>${pickField('date',ev.day,'Date',`id="ev-day" min="${dayOf()}"`)}</div><div><h2>End date</h2>${pickField('date',ev.end,'End date',`id="ev-end" min="${ev.day||dayOf()}"`,'Optional')}</div></div>
  <div class="two" id="ev-one" ${manyDays()?'hidden':''}><div><h2>Start time</h2>${pickField('time',ev.time,'Start time','id="ev-time"')}</div><div><h2>How long?</h2><select id="ev-mins" aria-label="How long?"><option value="">–</option>${LENGTHS.map(m=>`<option value="${m}" ${ev.mins===m?'selected':''}>${hours(m)}</option>`).join('')}</select></div></div>${problem?note(problem,true):''}<div class="stk">${button('evSave','','Save',{cls:'go'})}${isNew?'':button('evDrop','','Delete',{cls:'alt'})}${button('close','','Cancel')}</div>`)
}
/** `from()` gives where events are kept right now: {list, save(key, event or null)}. */
export const eventActions=({redraw,from})=>{
  const done=e=>{if(source.save(key,e)){closeSheet();redraw()}}
  const actions={
    event:v=>v?infoSheet(from().list().find(e=>e.key===v)):actions.evEdit(),
    evEdit:v=>{
      source=from();isNew=!v;key=v||'e-'+Date.now()
      const{key:_,big,tests,...old}=isNew?{type:'Showcase',n:'',day:'',len:1}:source.list().find(e=>e.key===v)
      ev={...old,type:TYPES.includes(old.type)?old.type:'Game',end:old.len>1?lastDay(old):''};eventSheet()
    },
    evSave:()=>{
      const{end,time,mins,where,...e}=ev,at=where?.trim(),many=manyDays()
      e.len=many?daysBetween(e.day,end)+1:1
      if(!e.day||isNew&&over(e))return eventSheet('Pick today or a later day.')
      if(end&&end<e.day||e.len>31)return eventSheet('Check the end date.')
      done({...e,n:e.n.trim()||e.type,...(at&&{where:at}),...(!many&&time&&{time}),...(!many&&mins&&{mins})})
    },
    evDrop:()=>done(null)
  }
  return actions
}
export function eventInput(el){
  if(el.id==='ev-n')ev.n=el.value
  if(el.id==='ev-where')ev.where=el.value
  if(el.id==='ev-type'){ev.type=el.value;eventSheet()}
  if(el.id==='ev-time')ev.time=el.value
  if(el.id==='ev-mins')ev.mins=+el.value
  if(el.id==='ev-day'){ev.day=el.value;$('#ev-end').min=ev.day||dayOf()}
  if(el.id==='ev-end')ev.end=el.value
  if(el.id==='ev-day'||el.id==='ev-end')$('#ev-one').hidden=manyDays()
}
