// The week he trains by: a grid of days and kinds of work. Once he accepts it, it repeats every week.
import{DAYS,KINDS,amountOf,designWeek,kindOf,minutesOf,mostOf,perWeekFor,setAmount,weekProblems}from'./planner.js'
import{button,esc,note}from'./ui.js'

const NAMES={speed:'Speed',strength:'Lift',throwing:'Throw',fielding:'Skills',hitting:'Hit',daily:'Daily hit'},FULL_NAMES={speed:'Speed and agility',strength:'Strength',throwing:'Throwing',fielding:'Position skills',hitting:'Full hitting',daily:'Daily hitting'}
let week,state,fresh

export function openWeek(from){state=from;fresh=!from.plan;week=(from.plan||designWeek(from)).week}
// What the grid has no column for: routines he built, recovery.
const extras=day=>day.filter(e=>!kindOf(e,state.routines))
const hours=min=>min<60?min+' min':+(min/60).toFixed(1)+' hours'

export function weekPage(){
  const{profile,routines}=state,kinds=KINDS.filter(k=>mostOf(k,profile)||week.some(d=>amountOf(d,k,routines))),wrong=weekProblems({week},state)
  const cell=(i,k)=>{const min=minutesOf(week[i].filter(e=>kindOf(e,routines)===k),routines);return button('cell',i+':'+k,min||'',{on:!!min,aria:`${DAYS[i]}, ${FULL_NAMES[k]}, ${min?min+' minutes':'off'}`})}
  // How many he has of what he asked for.
  const tally=k=>`<small class="tally">${week.reduce((t,d)=>t+(k==='fielding'?amountOf(d,k,routines):+!!amountOf(d,k,routines)),0)}/${perWeekFor(profile)[k]}</small>`
  return{
    view:`<h1>${profile.name?esc(profile.name)+'’s week':'Your week'}</h1><p class="soft">Tap a box to change it. This is your week, every week, until you change it.</p>
    <div class="grid" style="--kinds:${kinds.length}"><span></span>${kinds.map(k=>`<b>${NAMES[k]}</b>`).join('')}<b>Min</b>${DAYS.map((d,i)=>`<span>${d.slice(0,3)}</span>${kinds.map(k=>cell(i,k)).join('')}<span class="soft">${minutesOf(week[i],routines)||'Off'}</span>${extras(week[i]).map(e=>`<small>+ ${esc(routines[e.routine]?.n)}</small>`).join('')}`).join('')}<span></span>${kinds.map(tally).join('')}</div>
    <p class="soft" style="margin-top:14px">About ${hours(minutesOf(week.flat(),routines))} a week. For throwing, 15 is easy and 30 is full. Your arm rules always come first.</p>
    ${wrong.length?note(wrong.map(esc).join('<br>')):''}
    ${fresh?'':button('rebuild','','Build a new week from my profile',{cls:'alt wide'})}`,
    foot:`${button('leaveWeek','','Back',{cls:'alt'})}${button('saveWeek','','Use this week',{cls:'go'})}`
  }
}
export const weekActions=({redraw,save,leave})=>({
  cell:v=>{
    const[i,kind]=v.split(':'),n=amountOf(week[i],kind,state.routines)
    week=setAmount(week,+i,kind,(n+1)%(mostOf(kind,state.profile)+1),state);redraw()
  },
  rebuild:()=>{week=designWeek(state).week.map((d,i)=>[...d,...extras(week[i])]);redraw(true)},
  leaveWeek:leave,saveWeek:()=>save({week})
})
