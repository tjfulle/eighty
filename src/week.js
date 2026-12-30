// The week he trains by: seven days across, and a row for each kind of work. Once he accepts it, it repeats every week.
import{DAYS,KINDS,fieldingFor,hasKind,kindOf,toggleKind,typicalWeek,weekProblems}from'./planner.js'
import{button,esc,note}from'./ui.js'

const NAMES={speed:'Speed & agility',strength:'Strength',throwing:'Throwing',fielding:'Position skills',hitting:'Full hitting',daily:'Daily hitting'}
let week,state,others

export function openWeek(from){
  state=from;week=(from.plan||typicalWeek(from)).week
  // Routines he built, and things like recovery, get a row each.
  others=[...new Set(week.flat().filter(e=>!kindOf(e,state.routines)).map(e=>e.routine))]
}

export function weekPage(){
  const{profile,routines}=state,wrong=weekProblems({week},state)
  const rows=[
    ...KINDS.map(k=>({act:'kind',v:k,name:NAMES[k],on:week.map(d=>hasKind(d,k,routines))})).filter(r=>r.v!=='fielding'||fieldingFor(profile).length||r.on.some(Boolean)),
    ...others.map(id=>({act:'other',v:id,name:routines[id]?.n||id,on:week.map(d=>d.some(e=>e.routine===id))}))
  ]
  return{
    view:`<h1>${profile.name?esc(profile.name)+'’s week':'Your week'}</h1><p class="soft">Tap to turn things on or off. An empty day is a day off. This week repeats until you change it.</p>
    <div class="grid"><span></span>${DAYS.map(d=>`<b>${d.slice(0,3)}</b>`).join('')}<span></span>${rows.map(r=>`<span>${esc(r.name)}</span>${r.on.map((on,i)=>button(r.act,i+':'+r.v,'',{on,aria:`${r.name}, ${DAYS[i]}`})).join('')}<small>${r.on.filter(Boolean).length}</small>`).join('')}</div>
    ${wrong.length?note(wrong.map(esc).join('<br>')):''}`,
    foot:`${button('leaveWeek','','Back',{cls:'alt'})}${button('saveWeek','','Use this week',{cls:'go'})}`
  }
}
export const weekActions=({redraw,save,leave})=>({
  kind:v=>{const[i,kind]=v.split(':');week=toggleKind(week,+i,kind,state);redraw()},
  other:v=>{const[i,id]=v.split(':'),on=e=>e.routine===id;week=week.map((d,n)=>n!==+i?d:d.some(on)?d.filter(e=>!on(e)):[...d,{routine:id}]);redraw()},
  leaveWeek:leave,saveWeek:()=>save({week})
})
