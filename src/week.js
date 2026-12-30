// The week he trains by: seven days across, and a row for each kind of work. Once he accepts it, it repeats every week.
import{DAYS,KINDS,POSITION_WORK,hasKind,kindOf,positionSkills,toggleKind,typicalWeek,weekProblems}from'./planner.js'
import{button,esc,note}from'./ui.js'

const NAMES={speed:'Speed & agility',strength:'Strength',throwing:'Throwing',pitching:'Pitching',catching:'Catching',firstbase:'1B skills',infield:'IF skills',outfield:'OF skills',hitting:'Full hitting',daily:'Daily hitting'}
let week,state,kinds,others

export function openWeek(from){
  state=from;week=(from.plan||typicalWeek(from)).week
  const mine=positionSkills(state.profile)
  kinds=KINDS.filter(k=>!POSITION_WORK.includes(k)||mine.includes(k)||week.some(d=>hasKind(d,k,state.routines)))
  // Routines he built, and things like recovery, get a row each.
  others=[...new Set(week.flat().filter(e=>!kindOf(e,state.routines)).map(e=>e.routine))]
}

/** Takes in changed workouts, and keeps the week as it is on screen. */
export const refreshWeek=from=>{state=from}

export function weekPage(){
  const{profile,routines}=state,wrong=weekProblems({week},state)
  const rows=[
    ...kinds.map(k=>({act:'kind',v:k,name:NAMES[k],on:week.map(d=>hasKind(d,k,routines))})),
    ...others.map(id=>({act:'other',v:id,name:routines[id]?.n||id,on:week.map(d=>d.some(e=>e.routine===id))}))
  ]
  return{
    view:`<h1>${profile.name?esc(profile.name)+'’s week':'Your week'}</h1><p class="soft">Tap a circle to turn it on or off, or a name to choose what’s in it. This week repeats until you change it.</p>
    <div class="grid"><span></span>${DAYS.map(d=>`<b>${d.slice(0,3)}</b>`).join('')}<span></span>${rows.map(r=>`${r.act==='kind'?button('picks',r.v,esc(r.name)+'\u00a0›',{cls:'name'}):`<span>${esc(r.name)}</span>`}${r.on.map((on,i)=>button(r.act,i+':'+r.v,'',{on,aria:`${r.name}, ${DAYS[i]}`})).join('')}<small>${r.on.filter(Boolean).length}</small>`).join('')}</div>
    ${wrong.length?note(wrong.map(esc).join('<br>')):''}`,
    foot:`${button('leaveWeek','','Back',{cls:'alt'})}${button('saveWeek','','Use this week',{cls:'go'})}`
  }
}
export const weekActions=({redraw,save,leave})=>({
  kind:v=>{const[i,kind]=v.split(':');week=toggleKind(week,+i,kind,state);redraw()},
  other:v=>{const[i,id]=v.split(':'),on=e=>e.routine===id;week=week.map((d,n)=>n!==+i?d:d.some(on)?d.filter(e=>!on(e)):[...d,{routine:id}]);redraw()},
  leaveWeek:leave,saveWeek:()=>save({week})
})
