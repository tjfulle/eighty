// What's in each workout: every exercise it can have, each turned on or off.
import{kindOf}from'./planner.js'
import{ROUTINES,addedItem,pickKey,picksOf}from'./routines.js'
import{$,button,closeSheet,esc,note,sheet}from'./ui.js'

const DAYS=['distance day','velocity day','recovery day']
let state,list,id,picks,added,was

/** Opens the workouts behind one row of the week, on his own one if `own`. False if it has none yet. */
export function openPicks(from,kind,own){
  state=from
  list=Object.values(ROUTINES).filter(r=>(!r.solo||r.own)&&!r.choice&&!r.hidden&&!r.from&&kindOf({routine:r.id},ROUTINES)===kind)
  if(!list.length)return false
  picks=Object.fromEntries(list.map(r=>[r.id,picksOf(state.routines[r.id])]));added=Object.fromEntries(list.map(r=>[r.id,state.routines[r.id].added]));was={picks:{...picks},added:{...added}};id=(own&&list.find(r=>r.own)||list[0]).id
  return true
}
// His own can stay empty.
const empty=()=>list.find(r=>!picks[r.id].length&&!added[r.id].length&&!r.own)
// Speed days have the agility drills too, and hands is infield work.
const skillOf=q=>({agility:'speed',hands:'infield'})[q.skill]||q.skill
/** Drills of the same skill that this workout doesn't have yet. */
const addable=()=>{const has=[...ROUTINES[id].items.flatMap(i=>i.drills),...added[id]];return Object.values(state.drills).filter(d=>skillOf(d)===skillOf(ROUTINES[id])&&!d.hidden&&!has.includes(d.id))}

const shown=d=>!state.drills[d].hidden
/** Every drill he can build with, under the headings the shipped workouts of that skill use. */
function groups(){
  const out={},seen=new Set(),put=(n,ids)=>{for(const d of ids)if(!seen.has(d)){seen.add(d);(out[n]??=[]).push(d)}},{skill}=ROUTINES[id]
  for(const r of Object.values(ROUTINES))if(skillOf(r)===skill)for(const i of r.items)put(i.n||'Drills',i.drills.filter(shown))
  put('More',Object.values(state.drills).filter(d=>skillOf(d)===skill&&!d.hidden).map(d=>d.id))
  return Object.entries(out)
}
const ownRow=d=>{const at=added[id].indexOf(d),{text}=addedItem(state.drills[d]);return button('pickAdded',d,`<i>${at<0?'':at+1}</i><span>${esc(state.drills[d].n)}${text?`<small>${esc(text)}</small>`:''}</span>`,{on:at>=0,cls:'pick'})}
const ownView=()=>`<p class="soft" style="margin-top:16px">Tap exercises in the order you want to do them.</p>${groups().map(([n,ids])=>`<h2>${esc(n)}</h2>${ids.map(ownRow).join('')}`).join('')}`

export function picksPage(){
  const routine=ROUTINES[id],row=(item,d,text)=>{
    const amount=[text,routine.checklist&&(item.days||[]).map(n=>DAYS[n-1]).join(' and ')].filter(Boolean).join(', ')
    return button('pick',pickKey(item,d),`<i></i><span>${esc(state.drills[d].n)}${amount?`<small>${esc(amount)}</small>`:''}</span>`,{on:picks[id].includes(pickKey(item,d)),cls:'pick'})
  }
  return{
    view:`<h1>${esc(routine.n)}</h1><p class="soft">${esc(routine.focus||'')}</p>
    ${list.length>1?`<div class="chips" style="margin-top:14px">${list.map(r=>button('pickFrom',r.id,r.own?'Build your own':esc(r.n),{on:r.id===id})).join('')}</div>`:''}
    ${routine.own?ownView():`<div style="margin-top:16px">${routine.items.map(i=>({...i,drills:i.drills.filter(shown)})).filter(i=>i.drills.length).map(item=>item.n?`<h2>${esc(item.n)}${item.text?` <small class="soft">${esc(item.text)}</small>`:''}</h2>${item.drills.map(d=>row(item,d,item.amounts?.[d])).join('')}`:item.drills.map(d=>row(item,d,item.text)).join('')).join('')}</div>
    ${added[id].length?`<h2>Added by you</h2>${added[id].map(d=>button('pickAdded',d,`<i></i><span>${esc(state.drills[d].n)}</span>`,{on:true,cls:'pick'})).join('')}`:''}
    ${addable().length?button('pickMore','','Add an exercise',{cls:'alt wide'}):''}`}
    ${empty()?note(`Turn on at least one thing in ${esc(empty().n)}.`,true):''}`,
    foot:`${button('picksBack','','Back',{cls:'alt'})}${button('picksSave','','Save',{cls:'go',off:!!empty()})}`
  }
}
/** `save(records)` stores and returns whether it worked. `leave` goes back to where he came from. */
export const picksActions=({redraw,save,leave})=>({
  pick:key=>{picks[id]=picks[id].includes(key)?picks[id].filter(k=>k!==key):[...picks[id],key];redraw()},
  pickMore:()=>sheet(`<h1>Add an exercise</h1><div class="big" style="margin-top:14px">${addable().map(d=>button('pickAdded',d.id,esc(d.n))).join('')}</div><div class="stk">${button('close','','Cancel')}</div>`),
  pickAdded:d=>{added[id]=added[id].includes(d)?added[id].filter(q=>q!==d):[...added[id],d];if($('#sheet').open)closeSheet();redraw()},
  pickFrom:v=>{id=v;redraw(true)},
  picksBack:leave,
  picksSave:()=>{if(save(Object.fromEntries(list.filter(r=>picks[r.id]!==was.picks[r.id]||added[r.id]!==was.added[r.id]).map(r=>['r-'+r.id,{id:r.id,on:picks[r.id],added:added[r.id]}]))))leave()}
})
