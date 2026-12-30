// Starts the app, shows the right screen, and sends taps to it.
import{buildPage,builderActions,builderInput,drillsPage,offerShared,openDrills}from'./builder.js'
import{dayOf}from'./days.js'
import{overLimit}from'./planner.js'
import{readAll}from'./records.js'
import{openStore}from'./store.js'
import{dropDraft,openSetup,setupActions,setupInput,setupLeftField,setupPage}from'./setup.js'
import{wakeAudio}from'./sound.js'
import{lookSheet,sessionSheet,skillSheet,todayPage}from'./today.js'
import{button,closeSheet,esc,page,sheet}from'./ui.js'
import{openWeek,weekActions,weekPage}from'./week.js'
import{current,resumeWorkout,startWorkout,workoutActions,workoutInput,workoutPage}from'./workout.js'

const store=openStore(),state=()=>readAll(store.records)
let screen='today'
const PAGES={setup:setupPage,week:weekPage,today:()=>todayPage(state()),workout:workoutPage,drills:drillsPage,build:buildPage}
const redraw=fresh=>page(PAGES[screen](),fresh)
const home=()=>!store.records.profile?'setup':!store.records.plan?'week':'today'
function show(next){
  if(next==='home')next=home()
  if(next==='setup')openSetup(store.records.profile)
  if(next==='week')openWeek(state())
  if(next==='drills'||next==='build')openDrills(state())
  if(next==='workout')resumeWorkout(state())
  screen=next;redraw(true);stayAwake()
}
const problem=text=>sheet(`<h1>That didn’t save</h1><p class="soft">${esc(text)}</p><div class="stk">${button('close','','OK',{cls:'go'})}</div>`)
/** Stores records by key. False, with the reason on screen, if it couldn't. */
function save(records){
  try{for(const k in records)store.put(k,records[k]);return true}
  catch(e){problem(e.message);return false}
}

let waiting
const begin=v=>{const[id,light]=v.split(':'),s=state();startWorkout(s,s.routines[id],!!light);closeSheet();show('workout')}
const ACTIONS={
  close:closeSheet,go:show,resume:()=>show('workout'),
  skill:v=>skillSheet(state(),v),look:v=>lookSheet(state(),v),session:v=>sessionSheet(state(),v),
  start:v=>{
    // Every way into a workout comes through here, so none gets past the arm rules.
    const s=state();if(overLimit(s,dayOf(),s.routines[v.split(':')[0]]))return lookSheet(s,v)
    const going=current()
    if(!going||going.routine===v.split(':')[0])return begin(v)
    waiting=v;sheet(`<h1>You’re still in ${esc(going.n)}</h1><p class="soft">Finish it first, or drop it and start the new one.</p><div class="stk">${button('resumeOld','','Go back to it',{cls:'go'})}${button('startNew','','Drop it and start',{cls:'alt'})}</div>`)
  },
  resumeOld:()=>{closeSheet();show('workout')},startNew:()=>{ACTIONS.discardYes();begin(waiting)},
  arm:v=>{if(save({['a-'+Date.now()]:{at:Date.now(),day:dayOf(),v}}))redraw()},
  drop:v=>{if(save({[v]:null})){closeSheet();redraw()}},
  ...setupActions({redraw,cancel:()=>show('home'),finish:records=>{if(save(records)){dropDraft();show('week')}}}),
  ...weekActions({redraw,leave:()=>show(store.records.plan?'today':'setup'),save:plan=>{if(save({plan}))show('today')}}),
  ...builderActions({redraw,save,show,fresh:state,base:()=>location.origin+location.pathname}),
  ...workoutActions({redraw,leave:()=>show('today'),save:record=>save({['s-'+record.at.toString(36)]:record}),
    // The routine keeps the same choices, with this one first.
    keepUsual:(id,item,drill)=>{const{key,...r}=state().routines[id];save({['r-'+id]:{...(r.mine?r:{id}),items:r.items.map(i=>i.n===item.n&&i.drills.includes(drill)?{...i,drills:[drill,...i.drills.filter(d=>d!==drill)]}:i)}})}})
}
const press=el=>{const b=el.closest('[data-act]');if(b&&!b.disabled){wakeAudio();ACTIONS[b.dataset.act](b.dataset.v)}}
document.addEventListener('click',e=>press(e.target))
document.addEventListener('keydown',e=>{if(e.target.matches?.('g[data-act]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();press(e.target)}})
document.addEventListener('input',e=>{setupInput(e.target);workoutInput(e.target);builderInput(e.target)})
document.addEventListener('focusin',e=>{if(e.target.dataset?.set)e.target.select()})
document.addEventListener('focusout',e=>{if(e.target.dataset)setupLeftField(e.target)})
// The screen stays on during a workout, or the timers and calls would stop. A phone drops this whenever the app is hidden.
let awake=null
async function stayAwake(){
  const on=screen==='workout'&&!document.hidden
  if(!on){awake?.release();awake=null}
  else if(!awake||awake.released)awake=await navigator.wakeLock?.request('screen').catch(()=>null)
}
document.addEventListener('visibilitychange',stayAwake)
// A phone left open overnight should wake up on the right day.
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&screen==='today')redraw()})

// A shared routine is offered once, and the link is cleaned up so a refresh doesn't ask again.
function openLink(){
  if(!location.hash)return
  const{hash}=location
  history.replaceState(null,'',location.pathname+location.search)
  if(!offerShared(state(),hash)&&hash.startsWith('#routine='))sheet(`<h1>That link didn’t work</h1><p class="soft">Part of it may be missing. Ask for it again.</p><div class="stk">${button('close','','OK',{cls:'go'})}</div>`)
}
addEventListener('hashchange',openLink)
show('home');openLink()
