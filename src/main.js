// Starts the app, shows the right screen, and sends taps to it.
import{buildPage,builderActions,builderInput,building,dropRoutine,drillsPage,offerShared,openDrills}from'./builder.js'
import{dayOf}from'./days.js'
import{eventActions,eventInput,eventsPage}from'./events.js'
import{metricsActions,progressPage}from'./metrics.js'
import{overLimit}from'./planner.js'
import{openPicks,picksActions,picksPage}from'./pick.js'
import{readAll}from'./records.js'
import{pickKey,picksOf,shippedItem}from'./routines.js'
import{NAME,openStore}from'./store.js'
import{logActions}from'./log.js'
import{backupPage,backupStatus,importPage,logOutSheet,settingsActions,settingsPage}from'./settings.js'
import{dropDraft,openSection,openSetup,profilePage,setupActions,setupEvents,setupInput,setupLeftField,setupPage,setupStarted,startPage}from'./setup.js'
import{wakeAudio}from'./sound.js'
import{addSheet,addToday,checkedIn,daySheet,lookSheet,sessionSheet,skillSheet,swapSheet,swapToday,takeOffToday,todayPage,weekMove}from'./today.js'
import{$,button,closeSheet,comingSoon,pickInput,esc,page,sheet}from'./ui.js'
import{openWeek,refreshWeek,weekActions,weekPage}from'./week.js'
import{current,dropWorkout,resumeWorkout,startWorkout,workoutActions,workoutInput,workoutPage}from'./workout.js'

let store=openStore()
const state=()=>readAll(store.records)
let screen='today',syncProblem='',fromWeek
const PAGES={start:startPage,setup:setupPage,progress:()=>progressPage(state()),events:()=>eventsPage(state()),profile:()=>profilePage(store.records.profile),week:weekPage,picks:picksPage,settings:()=>settingsPage(store.sync,syncProblem),backup:backupPage,import:importPage,today:()=>todayPage(state(),backupStatus(store.sync,syncProblem)),workout:workoutPage,drills:drillsPage,build:buildPage}
const redraw=fresh=>page(PAGES[screen](),fresh)
const home=()=>!store.records.profile?setupStarted()?'setup':'start':!store.records.plan?'week':'today'
function show(next){
  if(next==='home')next=home()
  if(next==='setup')openSetup()
  if(next==='week')openWeek(state())
  if(next==='drills'||next==='build')openDrills(state())
  if(next==='workout')resumeWorkout(state())
  screen=next;redraw(true);stayAwake()
}
const problem=text=>sheet(`<h1>That didn’t save</h1><p class="soft">${esc(text)}</p><div class="stk">${button('close','','OK',{cls:'go'})}</div>`)
/** Stores records by key. False, with the reason on screen, if it couldn't. */
function save(records){
  try{for(const k in records)store.put(k,records[k]);sync();return true}
  catch(e){problem(e.message);return false}
}

async function sync(){
  const why=await store.syncNow()
  if(!store.sync.token)return
  syncProblem=why
  // Something saved during the last upload still has to go up.
  if(!syncProblem&&Object.keys(store.sync.dirty).length)return sync()
  // Redrawing would close an open menu.
  if(['today','settings','progress','events'].includes(screen)&&!$('#menu:popover-open'))redraw()
}

const askLogOut=()=>logOutSheet(store.sync,syncProblem,[current()&&'workout',building()&&'routine'].filter(Boolean).join(' and '))
function logOut(){
  store.close();dropWorkout();dropRoutine()
  for(const k of Object.keys(localStorage))if(k.startsWith(NAME+'-'))localStorage.removeItem(k)
  store=openStore();syncProblem='';closeSheet();show('home')
}

let waiting
const begin=id=>{const s=state();startWorkout(s,s.routines[id]);closeSheet();show('workout')}
const ACTIONS={
  close:closeSheet,go:show,section:i=>{openSection(store.records.profile,+i);screen='setup';redraw(true)},resume:()=>show('workout'),
  skill:v=>skillSheet(state(),v),look:v=>lookSheet(state(),v),swapDay:v=>swapSheet(state(),v),swapTodayTo:id=>{swapToday(state().routines[id]);closeSheet();redraw(true)},
  addWorkout:()=>addSheet(state()),addToday:id=>{addToday(state().routines[id]);closeSheet();redraw()},takeOffToday:id=>{takeOffToday(id);closeSheet();redraw()},
  day:v=>daySheet(state(),v),weekMove:v=>{weekMove(+v);redraw()},session:v=>sessionSheet(state(),v),
  start:v=>{
    // Every way into a workout comes through here, so none gets past the arm rules.
    const s=state();if(overLimit(s,dayOf(),s.routines[v]))return lookSheet(s,v)
    const going=current()
    if(!going||going.routine===v)return begin(v)
    waiting=v;sheet(`<h1>You’re still in ${esc(going.n)}</h1><p class="soft">Finish it first, or drop it and start the new one.</p><div class="stk">${button('resumeOld','','Go back to it',{cls:'go'})}${button('startNew','','Drop it and start',{cls:'alt'})}</div>`)
  },
  resumeOld:()=>{closeSheet();show('workout')},startNew:()=>{ACTIONS.discardYes();begin(waiting)},
  arm:v=>{if(save({['a-'+dayOf()]:{at:Date.now(),day:dayOf(),v}}))redraw()},checkIn:v=>{if(save(checkedIn(state(),v)))redraw()},
  ...logActions({state,save,redraw}),
  // Asks right away, so it works offline, and again if a sync then clears what was waiting.
  logOut:async()=>{askLogOut();await sync();if($('#sheet[open] [data-act=logOutYes]'))askLogOut()},
  logOutYes:logOut,backUp:()=>{closeSheet();show('settings')},
  ...metricsActions({state,save,redraw}),
  ...eventActions({redraw,from:()=>screen==='setup'?setupEvents:{list:()=>state().events,save:(key,e)=>save({[key]:e})}}),
  ...setupActions({redraw,cancel:()=>show(store.records.profile?'profile':'start'),finish:records=>{const next=store.records.profile?'profile':'week';if(save(records)){dropDraft();show(next)}}}),
  ...settingsActions({
    done:()=>screen==='settings'?redraw():show('home'),
    connect:async(repo,token)=>{
      const why=await store.connect(repo,token)
      if(why||screen!=='import'||store.records.profile)return why
      store.disconnect();return'We couldn’t find any training there. Check the repo and token, or go back and start as a new user.'
    },
    disconnect:()=>{store.disconnect();syncProblem='';redraw()}
  }),
  ...weekActions({redraw,leave:()=>show(store.records.plan?'today':'profile'),save:plan=>{const first=!store.records.plan;if(save({plan}))show(first&&!store.sync.token?'backup':'today')}}),
  picks:kind=>{fromWeek=true;if(!openPicks(state(),kind))return comingSoon();screen='picks';redraw(true)},
  buildOwn:skill=>{fromWeek=false;openPicks(state(),skill,true);closeSheet();screen='picks';redraw(true)},
  // Not through show('week'), which would drop changes to the week he hasn't saved yet.
  ...picksActions({redraw,save,leave:()=>{if(!fromWeek)return show('today');refreshWeek(state());screen='week';redraw(true)}}),
  ...builderActions({redraw,save,show,fresh:state,base:()=>location.origin+location.pathname}),
  ...workoutActions({redraw,leave:()=>show('today'),save:record=>save({['s-'+record.at.toString(36)]:record}),
    // The swapped-in drill takes the place of the one it was swapped for.
    keepUsual:(id,item,drill)=>{
      const{key,...r}=state().routines[id]
      if(r.mine)return save({['r-'+id]:{...r,items:r.items.map(i=>i.n===item.n&&i.drills[0]===item.drills[0]?{...i,drills:[drill,...i.drills.filter(d=>d!==drill)]}:i)}})
      const shipped=shippedItem(id,item),was=pickKey(shipped,item.drills[0])
      save({['r-'+id]:{id,added:r.added,on:picksOf(r).map(k=>k===was?pickKey(shipped,drill):k)}})
    }})
}
const press=el=>{const b=el.closest('[data-act]');if(b&&!b.disabled){wakeAudio();ACTIONS[b.dataset.act](b.dataset.v)}}
document.addEventListener('click',e=>press(e.target))
document.addEventListener('keydown',e=>{if(e.target.matches?.('g[data-act]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();press(e.target)}})
document.addEventListener('input',e=>{pickInput(e.target);setupInput(e.target,redraw);eventInput(e.target);workoutInput(e.target);builderInput(e.target)})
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
// Coming back to the app shows the right day and syncs.
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(screen==='today')redraw();sync()}})
addEventListener('online',sync)
// Logged out in another tab. This one would write everything back.
addEventListener('storage',e=>{if(e.key===NAME+'-records'&&!e.newValue){store.close();location.reload()}})

// A shared routine is offered once, and the link is cleaned up so a refresh doesn't ask again.
function openLink(){
  if(!location.hash)return
  const{hash}=location
  history.replaceState(null,'',location.pathname+location.search)
  if(!offerShared(state(),hash)&&hash.startsWith('#routine='))sheet(`<h1>That link didn’t work</h1><p class="soft">Part of it may be missing. Ask for it again.</p><div class="stk">${button('close','','OK',{cls:'go'})}</div>`)
}
addEventListener('hashchange',openLink)
show('home');openLink();sync()
navigator.serviceWorker?.register('sw.js').catch(()=>{/* works without it */})
