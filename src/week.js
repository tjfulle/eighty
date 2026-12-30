// The week he designs: which workouts go on which days.
import{DAYS,designWeek,weekProblems}from'./planner.js'
import{load,usable}from'./routines.js'
import{button,closeSheet,esc,note,sheet}from'./ui.js'

const SKILLS={catching:'Catching',infield:'Infield'},BUILD=['speed','agility','strength','hitting','catching','infield','throwing']
const same=(a,b)=>(a.routine||a.skill)===(b.routine||b.skill)
let week,state,fresh

export function openWeek(from){state=from;fresh=!from.plan;week=structuredClone(from.plan||designWeek(from))}
export const weekPlan=()=>week
const routineOf=e=>state.routines[e.routine]||Object.values(state.routines).find(r=>r.skill===e.skill&&!r.solo)
const nameOf=e=>e.skill?SKILLS[e.skill]:routineOf(e)?.n||'Gone'
const minutes=(e,day)=>Math.min(routineOf(e)?.min||0,state.profile.days[day]||Infinity)
const color=e=>{const r=routineOf(e),l=r?load(r,state.drills):{};return!e.skill&&l.arm===2?'arm':l.legs===2?'':'light'}

export function weekPage(){
  const wrong=weekProblems(week,state),{name}=state.profile,daily=week.daily.map(d=>d.skill)
  return{
    view:`<h1>${name?esc(name)+'’s week':'Your week'}</h1><p class="soft">Tap a workout to move it. Tap + to add one.</p>${wrong.length?note(wrong.map(esc).join('<br>')):''}
    ${week.week.map((list,i)=>`<section class="day"><div><b>${DAYS[i]}</b><span class="soft small">${list.length?list.reduce((t,e)=>t+minutes(e,i),0)+' min':daily.length?'Easy day':'Rest'}</span>${button('addTo',i,'+',{aria:'Add to '+DAYS[i]})}</div>${list.map((e,n)=>button('openEntry',i+':'+n,`<i></i>${esc(nameOf(e))}<span>${minutes(e,i)} min</span>`,{cls:'w '+color(e)})).join('')}</section>`).join('')}
    ${daily.length?note('Every day: 10–15 minutes of '+daily.join(' and ')+'. The app picks the easy or the full one, and your arm rules always come first.'):''}
    ${fresh?'':button('rebuild','','Build a new week from my profile',{cls:'alt wide'})}`,
    foot:`${button('leaveWeek','','Back',{cls:'alt'})}${button('saveWeek','','Use this week',{cls:'go'})}`
  }
}
export const weekActions=({redraw,save,leave})=>{
  let from,at
  const days=(act,skip)=>`<div class="chips" style="margin-top:12px">${DAYS.map((d,i)=>i===skip?'':button(act,i,d)).join('')}</div>`
  const done=()=>{closeSheet();redraw()}
  return{
    openEntry:v=>{[from,at]=v.split(':').map(Number);const e=week.week[from][at],r=routineOf(e);sheet(`<h1>${esc(nameOf(e))}</h1><p class="soft">${esc(e.skill?'Switches between its workouts, and goes easy when your arm needs it.':r?.focus||'')}</p><h2>Move it to</h2>${days('moveTo',from)}<div class="stk">${button('remove','','Remove it',{cls:'alt'})}${button('close','','Cancel')}</div>`)},
    moveTo:v=>{const[e]=week.week[from].splice(at,1);if(!week.week[v].some(q=>same(q,e)))week.week[v].push(e);done()},
    remove:()=>{week.week[from].splice(at,1);done()},
    addTo:v=>{
      from=+v
      const can=Object.values(state.routines).filter(r=>!r.event&&!state.plan?.daily?.some(d=>d.easy===r.id)&&usable(r,state.profile,state.drills)&&!week.week[from].some(e=>e.routine===r.id))
      sheet(`<h1>Add to ${DAYS[from]}</h1>${BUILD.map(k=>{const list=can.filter(r=>r.skill===k);return list.length?`<h2>${k[0].toUpperCase()+k.slice(1)}</h2><div class="chips">${list.map(r=>button('add',r.id,esc(r.n))).join('')}</div>`:''}).join('')}<div class="stk">${button('close','','Cancel')}</div>`)
    },
    add:v=>{week.week[from].push({routine:v});done()},
    rebuild:()=>{week=designWeek(state);redraw(true)},
    leaveWeek:leave,saveWeek:()=>save(week)
  }
}
