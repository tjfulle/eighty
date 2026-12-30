// The front page: what to do next, everything else he could do, and what he's done today.
import{dayOf,daysBetween}from'./days.js'
import{POSITION_WORK,armFeel,easierThan,overLimit,planDay,positionSkills}from'./planner.js'
import{METRICS}from'./records.js'
import{button,comingSoon,esc,icon,note,sheet,shortDay}from'./ui.js'
import{current,feelButtons,setsText}from'./workout.js'

const SKILLS=[['warmup','Warm-up','sun'],['throwing','Throwing','ball'],['speed','Speed','bolt'],['agility','Agility','cone'],['strength','Strength','lift'],['hitting','Hitting','bat'],['pitching','Pitching','ball'],['catching','Catching','mitt'],['firstbase','First base','diamond'],['infield','Infield','diamond'],['outfield','Outfield','mitt'],['recovery','Recovery','moon']]
// Soreness often shows up the next day, so ask once in the two days after hard throwing.
function askArm({sessions,checks},day){
  const hard=sessions.filter(s=>s.arm===2&&s.day<day).at(-1)
  return hard&&daysBetween(hard.day,day)<=2&&![...checks,...sessions.filter(s=>s.feel)].some(c=>c.day>hard.day)
}
const about=r=>[r.focus&&r.focus.replace(/\.$/,''),r.min&&`about ${r.min} min`].filter(Boolean).map(esc).join(', ')
export function todayPage(s,backup){
  const day=dayOf(),{items,done,notes}=planDay(s,day),going=current(),[first,...rest]=going?[null,...items.filter(q=>q.routine?.id!==going.routine&&!(q.routine?.choice&&q.routine.skill===going.skill))]:items,tests=notes.find(n=>n.tests),hurt=armFeel(s,day)==='pain'
  const go=(q,label,cls)=>button('start',q.routine.id+(q.light?':light':''),label,{cls})
  const hero=going?`<p class="soft">In progress</p><h1>${esc(going.n)}</h1></div>${button('resume','','Resume workout',{cls:'go'})}`
    :!first?`<h1>${done.length?'Done for today':'Rest day'}</h1><p class="soft">${done.length?`${done.length} workout${done.length===1?'':'s'}${done.some(d=>d.min)?', '+done.reduce((t,d)=>t+(d.min||0),0)+' min':''}`:'Nothing planned.'}</p></div>`
    :first.event?`<p class="soft">Today</p><h1>${esc(first.event.n)}</h1><p class="soft">${esc(first.why)}</p></div>`
    :`<p class="soft">${esc(first.why||'Suggested')}</p><h1>${first.light?'Light ':''}${esc(first.routine.n)}</h1><p class="soft">${about(first.routine)}</p></div>${first.routine.choice?button('skill',first.routine.skill,'Choose a workout',{cls:'go'}):go(first,'Start workout','go')+button('look',first.routine.id,'See what’s in it',{cls:'plain'})}`
  return{
    head:`<div class="top"><span class="soft">${shortDay(day,{weekday:'long',month:'long',day:'numeric'})}</span><button type="button" class="me" popovertarget="menu" aria-label="Your menu">${icon('user')}</button></div><div id="menu" popover>${button('go','profile','Profile')}${button('go','metrics','Metrics')}${button('go','events','Events')}${button('go','settings','Settings')}${button('logOut','','Log out')}</div>`,
    view:`${hurt?note(`You logged arm pain, so there’s no throwing. Tell your parents or coach.<br>${button('arm','good','It feels good now',{cls:'alt'})}`,true):askArm(s,day)?`<div class="note"><b>How does your arm feel?</b><br>You threw hard recently, and soreness can show up late.${feelButtons('arm')}</div>`:''}
    <section class="hero"><div>${hero}</section>
    ${rest.length?`<h2>${first||going?'Then':'Today'}</h2>${rest.map(q=>button(q.routine.choice?'skill':'look',q.routine.choice?q.routine.skill:q.routine.id+(q.light?':light':''),`<b>${q.light?'Light ':''}${esc(q.routine.n)}<small>${esc(q.why||q.routine.focus||'')}</small></b><span class="soft">${q.routine.min?q.routine.min+' min':''}</span>`,{cls:'today'})).join('')}`:''}
    ${notes.filter(n=>n.text&&!hurt).map(n=>note(esc(n.text))).join('')}${tests?note(`${tests.days} days to go. Practice what they’ll test: ${tests.tests.map(k=>METRICS[k].n.toLowerCase()).join(', ')}.`):''}
    <h2>Or pick one</h2><div class="tiles">${SKILLS.filter(([k])=>!POSITION_WORK.includes(k)||positionSkills(s.profile).includes(k)).map(([k,n,i])=>button('skill',k,`${icon(i)}<span>${n}</span>${done.some(d=>d.skill===k)?`<i class="did">${icon('check')}</i>`:''}`)).join('')}</div>
    ${done.length?`<h2>Done today</h2>${done.map(d=>button('session',d.key,`<b>${esc(d.n)}<small>${d.did.length?`${d.did.length} drill${d.did.length===1?'':'s'}`:''}</small></b><span class="soft">${d.min?d.min+' min':''}</span>`,{cls:'today'})).join('')}`:''}
    <p class="soft small" style="margin-top:26px">Prototype. ${esc(backup)}</p>`,
    foot:`${button('go','week','Week',{cls:'alt'})}${button('go','drills','Drills',{cls:'alt'})}`
  }
}

// ---------- Sheets ----------
export function skillSheet(s,skill){
  const list=Object.values(s.routines).filter(r=>r.skill===skill&&!r.event&&!r.checklist&&r.items.length&&!r.hidden)
  const own=Object.values(s.routines).find(r=>r.skill===skill&&r.own)
  if(!list.length)return comingSoon()
  if(list.length===1)return lookSheet(s,list[0].id)
  sheet(`<h1>${SKILLS.find(k=>k[0]===skill)[1]}</h1><div class="big" style="margin-top:14px">${list.map(r=>{const last=s.sessions.filter(q=>q.routine===r.id).at(-1);return button('look',r.id,`${esc(r.n)}<small>${esc(r.focus||'')}${last?` Last done ${shortDay(last.day)}.`:''}</small>`)}).join('')}${own?button('buildOwn',skill,`${own.items.length?'Change your own':'Build your own'}<small>Choose the exercises</small>`):''}</div><div class="stk">${button('close','','Cancel')}</div>`)
}
/** What's in a routine, with the button to start it, or why he can't today. */
export function lookSheet(s,v){
  const[id,light]=v.split(':'),r=s.routines[id],stopped=overLimit(s,dayOf(),r),easier=stopped?.max&&easierThan(s,dayOf(),r)
  const line=i=>`<dt>${esc(i.use==='one'?s.drills[i.drills[0]]?.n:i.n)}</dt><dd>${esc(i.text||(i.use==='all'?i.drills.length+' drills':''))}</dd>`
  sheet(`<h1>${light?'Light ':''}${esc(r.n)}</h1><p class="soft">${about(r)}</p><dl>${r.items.map(line).join('')}</dl>${stopped?note(esc(stopped.why),true):''}
  <div class="stk">${stopped?easier?button('start',easier.id,'Do '+esc(easier.n)+' instead',{cls:'go'}):'':button('start',v,'Start workout',{cls:'go'})}${button('close','',stopped?'Close':'Cancel')}</div>`)
}
export function sessionSheet(s,key){
  const d=s.sessions.find(q=>q.key===key)
  const text=e=>[e.sets?.some(q=>q!==true)?setsText(e.sets):e.sets?e.sets.length+' sets':'',e.count!==undefined?`${s.drills[e.drill]?.label||'Count'} ${e.count}`:'',e.num?`${e.num} ${METRICS[s.drills[e.drill]?.metric]?.u||''}`:''].filter(Boolean).join(', ')||'Done'
  sheet(`<h1>${esc(d.n)}</h1><p class="soft">${shortDay(d.day)}${d.min?`, ${d.min} min`:''}${d.feel?`, arm ${d.feel}`:''}</p><dl>${d.did.map(e=>`<dt>${esc(e.n)}</dt><dd>${esc(text(e))}</dd>`).join('')}</dl><div class="stk">${button('close','','Close',{cls:'alt'})}${button('drop',key,'Delete this workout')}</div>`)
}
