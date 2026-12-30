// Starts the app, shows the right screen, and sends taps to it.
import{dayOf}from'./days.js'
import{planDay}from'./planner.js'
import{METRICS,readAll}from'./records.js'
import{openStore}from'./store.js'
import{dropDraft,openSetup,setupActions,setupInput,setupLeftField,setupPage}from'./setup.js'
import{$,button,closeSheet,esc,note,page,sheet,shortDay}from'./ui.js'
import{openWeek,weekActions,weekPage}from'./week.js'

const store=openStore(),state=()=>readAll(store.records)
let screen='today'

function todayPage(){
  const s=state(),{items,notes}=planDay(s,dayOf())
  const tests=notes.find(n=>n.tests)
  return{
    view:`<p class="soft">${shortDay(dayOf(),{weekday:'long',month:'long',day:'numeric'})}</p><h1>${items.length?'Today':'Rest day'}</h1>
    ${items.map(q=>q.event?`<div class="today"><b>${esc(q.event.n)}<small>${q.why}</small></b></div>`:`<div class="today"><b>${q.light?'Light ':''}${esc(q.routine.n)}<small>${esc(q.why||q.routine.focus||'')}</small></b><span class="soft">${q.routine.min} min</span></div>`).join('')}
    ${notes.filter(n=>n.text).map(n=>note(esc(n.text))).join('')}${tests?note(`${tests.days} days to go. Practice what they’ll test: ${tests.tests.map(k=>METRICS[k].n.toLowerCase()).join(', ')}.`):''}
    <p class="soft small" style="margin-top:26px">Doing and logging workouts comes next. Everything here is saved on this device only.</p>`,
    foot:`${button('go','setup','My answers',{cls:'alt'})}${button('go','week','My week',{cls:'go'})}`
  }
}
const PAGES={setup:setupPage,week:weekPage,today:todayPage}
const redraw=fresh=>page(PAGES[screen](),fresh)
function show(next){
  if(next==='setup')openSetup(store.records.profile)
  if(next==='week')openWeek(state())
  screen=next;redraw(true)
}
function save(records){
  try{for(const k in records)store.put(k,records[k]);return true}
  catch(e){sheet(`<h1>That didn’t save</h1><p class="soft">${esc(e.message)}</p><div class="stk">${button('close','','OK',{cls:'go'})}</div>`);return false}
}

const ACTIONS={
  close:closeSheet,go:show,
  ...setupActions({redraw,cancel:()=>show('today'),finish:records=>{if(save(records)){dropDraft();show('week')}}}),
  ...weekActions({redraw,leave:()=>show(store.records.plan?'today':'setup'),save:plan=>{if(save({plan}))show('today')}})
}
const press=el=>{const b=el.closest('[data-act]');if(b&&!b.disabled)ACTIONS[b.dataset.act](b.dataset.v)}
document.addEventListener('click',e=>press(e.target))
document.addEventListener('keydown',e=>{if(e.target.matches?.('g[data-act]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();press(e.target)}})
document.addEventListener('input',e=>setupInput(e.target))
document.addEventListener('focusout',e=>{if(e.target.dataset)setupLeftField(e.target)})

show(!store.records.profile?'setup':!store.records.plan?'week':'today')
