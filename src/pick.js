// What's in each workout: every exercise it can have, each turned on or off.
import{kindOf}from'./planner.js'
import{ROUTINES,pickKey,picksOf}from'./routines.js'
import{button,esc,note}from'./ui.js'

const DAYS=['distance day','velocity day','recovery day']
let state,list,id,picks,was

/** Opens the workouts behind one row of the week. False if it has none yet. */
export function openPicks(from,kind){
  state=from
  list=Object.values(ROUTINES).filter(r=>!r.solo&&!r.event&&!r.from&&kindOf({routine:r.id},ROUTINES)===kind)
  if(!list.length)return false
  picks=Object.fromEntries(list.map(r=>[r.id,picksOf(state.routines[r.id])]));was={...picks};id=list[0].id
  return true
}
const empty=()=>list.find(r=>!picks[r.id].length)

export function picksPage(){
  const routine=ROUTINES[id],row=(item,d,text)=>{
    const amount=[text,routine.checklist&&(item.days||[]).map(n=>DAYS[n-1]).join(' and ')].filter(Boolean).join(', ')
    return button('pick',pickKey(item,d),`<i></i><span>${esc(state.drills[d].n)}${amount?`<small>${esc(amount)}</small>`:''}</span>`,{on:picks[id].includes(pickKey(item,d)),cls:'pick'})
  }
  return{
    view:`<h1>${esc(routine.n)}</h1><p class="soft">${esc(routine.focus||'')}</p>
    ${list.length>1?`<div class="chips" style="margin-top:14px">${list.map(r=>button('pickFrom',r.id,esc(r.n),{on:r.id===id})).join('')}</div>`:''}
    <div style="margin-top:16px">${routine.items.map(item=>item.n?`<h2>${esc(item.n)}${item.text?` <small class="soft">${esc(item.text)}</small>`:''}</h2>${item.drills.map(d=>row(item,d,item.amounts?.[d])).join('')}`:item.drills.map(d=>row(item,d,item.text)).join('')).join('')}</div>
    ${empty()?note(`Turn on at least one thing in ${esc(empty().n)}.`,true):''}`,
    foot:`${button('picksBack','','Back',{cls:'alt'})}${button('picksSave','','Save',{cls:'go',off:!!empty()})}`
  }
}
/** `save(records)` stores and returns whether it worked. `leave` goes back to the week. */
export const picksActions=({redraw,save,leave})=>({
  pick:key=>{picks[id]=picks[id].includes(key)?picks[id].filter(k=>k!==key):[...picks[id],key];redraw()},
  pickFrom:v=>{id=v;redraw(true)},
  picksBack:leave,
  picksSave:()=>{if(save(Object.fromEntries(list.filter(r=>picks[r.id]!==was[r.id]).map(r=>['r-'+r.id,{id:r.id,on:picks[r.id]}]))))leave()}
})
