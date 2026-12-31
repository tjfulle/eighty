// The coach's page: how one athlete is doing, his log, and the drills. It works on his GitHub repo through its own copy.
import{SKILL_NAMES,builderActions,builderInput,openDrills}from'./builder.js'
import{addDays,dayOf,daysBetween,weekStart}from'./days.js'
import{eventActions,eventInput,eventList,eventRow,eventsOn}from'./events.js'
import{lastSets,timesDone,trained,weekOf}from'./history.js'
import{feelPlot,metricsActions,numberPlots}from'./metrics.js'
import{KINDS,armFeel,kindOf}from'./planner.js'
import{readAll}from'./records.js'
import{load}from'./routines.js'
import{FORM,NEW_TOKEN,link,settingsActions}from'./settings.js'
import{NAME,openStore}from'./store.js'
import{didList}from'./today.js'
import{$,button,closeSheet,esc,face,note,pickInput,sheet,shortDay}from'./ui.js'
import{NAMES}from'./week.js'
import{setsText}from'./workout.js'

const WEEKS=12
const store=openStore(),state=()=>readAll(store.records),connected=()=>store.sync.token&&store.records.profile
let back=0,filter='',shown=40,skill='hitting',syncProblem=''

const short=day=>shortDay(day,{month:'short',day:'numeric'}),dash=n=>n||'–'
const time=min=>!min?'–':min<60?min+' min':`${Math.floor(min/60)} h${min%60?` ${min%60} min`:''}`
const track=(n,most)=>`<span class="track"><i style="width:${Math.min(100,100*n/(most||1))}%"></i></span>`
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const panel=(title,body)=>`<section class="panel">${title?`<h2>${title}</h2>`:''}${body}</section>`

// ---------- Athlete ----------
function dayRow(s,day){
  const list=s.sessions.filter(q=>q.day===day),c=s.checkIns[day]||{},arm=s.checks.filter(q=>q.day===day).at(-1)?.v
  const facts=[arm&&`arm ${arm}`,c.feel&&`felt ${c.feel} of 5`,c.sleep&&`slept ${c.sleep==='Under 7'?'under 7':c.sleep} hours`,c.protein&&'hit protein'].filter(Boolean)
  const work=list.map(q=>button('open',q.key,`${esc(q.n)}<small>${[q.min&&q.min+' min',q.feel&&'arm '+q.feel].filter(Boolean).join(', ')||'No time'}</small>`))
  return`<li class="${day===dayOf()?'here':''}"><b>${shortDay(day,{weekday:'short'})}<small>${short(day)}</small></b><div><div class="big">${eventsOn(s.events,day).map(eventRow).join('')}${work.join('')}</div>${facts.length?`<p class="soft checked">${facts.join(', ')}</p>`:work.length?'':`<p class="soft">${day>dayOf()?'':'Nothing logged'}</p>`}</div></li>`
}
function weekView(s){
  const first=addDays(weekStart(dayOf()),-7*back),w=weekOf(s,first),of=k=>s.plan?.week.filter(d=>d.some(e=>kindOf(e,s.routines)===k)).length||0
  const kinds=KINDS.map(k=>[NAMES[k],new Set(w.list.filter(q=>kindOf({skill:q.skill},s.routines)===k).map(q=>q.day)).size,of(k)]).filter(([,n,goal])=>n||goal)
  const stats=[[time(w.min),'training'],[w.list.length,`workout${w.list.length===1?'':'s'}`],[`${w.days} of 7`,'days trained'],[w.feel?`${w.feel} of 5`:'–','how he felt'],[`${w.slept} of 7`,'nights of 8+ hours'],[`${w.protein} of 7`,'days on protein']]
  return`<div class="weekhead"><h2>${['This week','Last week'][back]||'Week of '+short(first)}</h2>${button('week',back+1,'‹',{aria:'Week before'})}${button('week',back-1,'›',{aria:'Week after',off:!back})}</div>
  <section class="panel stats">${stats.map(([n,t])=>`<div><b>${n}</b>${t}</div>`).join('')}</section>
  <div class="cols">${panel('By day',`<ul class="days">${Array.from({length:7},(_,i)=>dayRow(s,addDays(first,i))).join('')}</ul>`)}
  ${panel('Against his plan',kinds.length?`<ul class="wk">${kinds.map(([n,done,goal])=>`<li><span>${n}</span>${track(done,goal)}<span>${done} of ${goal}</span></li>`).join('')}</ul>`:'<p class="soft">He hasn’t planned a week yet.</p>')}</div>`
}
function weekTable(s){
  const since=s.sessions[0]?.day??dayOf(),n=Math.min(WEEKS,1+daysBetween(weekStart(since),weekStart(dayOf()))/7),rows=Array.from({length:n},(_,i)=>[i,weekOf(s,addDays(weekStart(dayOf()),-7*i))])
  return table(['Week of','Time','Workouts','Days','Throwing','Hard','Hitting','Felt','8+ hours'],rows.map(([i,w])=>[button('week',i,short(addDays(weekStart(dayOf()),-7*i)),{on:i===back}),time(w.min),dash(w.list.length),dash(w.days),dash(w.throwing),dash(w.hard),dash(w.hitting),dash(w.feel),dash(w.slept)]))
}
function liftTable(s){
  const lifts=trained(s).filter(q=>q.u==='lb')
  return lifts.length?table(['Lift','Last sets','Best','Times','Last done'],lifts.map(q=>[button('trend',q.id,esc(q.n)),esc(setsText(lastSets(s.sessions,q.id).sets)),`${Math.max(...q.list.map(p=>p.v))} lb`,timesDone(s.sessions,q.id).length,short(q.list.at(-1).day)])):'<p class="soft">No lifts logged yet.</p>'
}
function athletePage(s){
  const p=s.profile,arm=armFeel(s,dayOf()),counts=trained(s).filter(q=>q.u!=='lb')
  return`<div class="who">${face(p.photo)}<div><h1>${esc(p.name||'Athlete')}</h1><p class="soft">${[p.positions.join(', '),p.grad&&`class of ${p.grad}`,p.school].filter(Boolean).map(esc).join(', ')}</p></div></div>
  ${arm?note(`<b>Arm: ${arm}.</b> ${arm==='pain'?'Throwing is off his list until he says it feels good.':'The app is keeping his throwing easy.'}`,true):p.cleared===false?note('<b>Not cleared to throw.</b> Throwing is off his list until that changes in his profile.',true):''}
  ${weekView(s)}
  ${panel('Week by week',weekTable(s))}
  ${panel('Test numbers',`<div class="plots">${numberPlots(s)}${feelPlot(s,'How he feels')}</div>`)}
  ${panel('Lifts',liftTable(s))}
  ${counts.length?panel('Counts',table(['Drill','Last','Best','Last done'],counts.map(q=>[button('trend',q.id,esc(q.n)),`${q.list.at(-1).v} ${esc(q.u)}`,Math.max(...q.list.map(v=>v.v)),short(q.list.at(-1).day)]))):''}
  ${panel('Upcoming events',eventList(s.events.filter(e=>addDays(e.day,e.len-1)>=dayOf())))}`
}

// ---------- Log ----------
const skillsOf=s=>[...new Set(s.sessions.map(q=>q.skill))].filter(k=>SKILL_NAMES[k])
function logPage(s){
  const list=s.sessions.filter(q=>!filter||q.skill===filter).reverse()
  return`<h1>Log</h1><div class="two"><select id="filter" aria-label="Show"><option value="">All workouts</option>${skillsOf(s).map(k=>`<option value="${k}" ${k===filter?'selected':''}>${SKILL_NAMES[k]}</option>`).join('')}</select>${button('newSession','','Add a workout',{cls:'alt'})}</div>
  ${list.slice(0,shown).map(q=>button('open',q.key,`<b>${esc(q.n)}<small>${shortDay(q.day)}${q.feel?`, arm ${q.feel}`:''}</small></b><span class="soft">${q.min?time(q.min):'No time'}</span>`,{cls:'today'})).join('')||'<p class="soft" style="margin-top:16px">No workouts yet.</p>'}
  ${list.length>shown?button('more','','Show more',{cls:'alt wide'}):''}`
}
const whenFields=(day,min)=>`<div class="two"><div><h2>Date</h2><input type="date" id="s-day" value="${day}" max="${dayOf()}" aria-label="Date"></div><div><h2>Minutes</h2><input id="s-min" inputmode="numeric" value="${min||''}" placeholder="–" aria-label="Minutes"></div></div><p class="note warn" id="s-bad" hidden></p>`
function openSession(s,key){
  const q=s.sessions.find(v=>v.key===key)
  sheet(`<h1>${esc(q.n)}</h1>${q.feel?`<p class="soft">Arm after: ${q.feel}</p>`:''}${whenFields(q.day,q.min)}${q.did.length?`<h2>What he did</h2>${didList(s,q)}`:''}${q.cue?`<h2>Cue</h2><p>${esc(q.cue)}</p>`:''}<div class="stk">${button('saveWhen',key,'Save',{cls:'go'})}${button('drop',key,'Delete this workout',{cls:'alt'})}${button('close','','Close')}</div>`)
}
function newSession(s){
  const list=Object.values(s.routines).filter(r=>!r.hidden&&!r.choice&&!r.checklist&&r.items.length)
  sheet(`<h1>Add a workout</h1><p class="soft">For one he did but didn’t log. Sets and weights can only be logged in his app.</p><h2>Workout</h2><select id="s-routine" aria-label="Workout">${list.map(r=>`<option value="${esc(r.id)}">${esc(r.n)}</option>`).join('')}</select>${whenFields(dayOf())}<div class="stk">${button('addSession','','Save',{cls:'go'})}${button('close','','Cancel')}</div>`)
}
/** The date and minutes typed in, or nothing, with the reason on screen. */
function when(){
  const day=$('#s-day').value,text=$('#s-min').value.trim(),min=Math.round(+text),bad=!day||day>dayOf()?'Pick today or an earlier day.':text&&!(min>=1&&min<=600)?'Minutes should be 1 to 600.':''
  if(!bad)return{day,min:text?min:undefined}
  $('#s-bad').textContent=bad;$('#s-bad').hidden=false
}

// ---------- Drills ----------
function drillsPage(s){
  const list=Object.values(s.drills).filter(d=>d.skill===skill).sort((a,b)=>!!a.hidden-!!b.hidden||a.n.localeCompare(b.n))
  return`<h1>Drills</h1><div class="two"><select id="skill" aria-label="Kind of drill">${Object.entries(SKILL_NAMES).filter(([k])=>k!=='hands').map(([k,n])=>`<option value="${k}" ${k===skill?'selected':''}>${n}</option>`).join('')}</select>${button('b-newDrill','','Add a drill',{cls:'alt'})}</div>
  <p class="soft" style="margin:12px 0 14px">He sees your notes and videos in his workouts. Hiding a drill takes it out of them and keeps its history.</p>
  ${list.map(d=>{const n=timesDone(s.sessions,d.id).length;return`<div class="dr ${d.hidden?'off':''}"><div><b>${esc(d.n)}</b><small>${[d.hidden&&'Hidden',n&&`done ${n} time${n===1?'':'s'}`,esc(d.note)].filter(Boolean).join('. ')}</small></div>${d.video?`<a href="${esc(d.video)}" target="_blank" rel="noopener">Video</a>`:''}${button('b-editDrill',d.id,'Edit',{aria:'Edit '+d.n})}${button('hide',d.id,d.hidden?'Show':'Hide',{aria:`${d.hidden?'Show':'Hide'} ${d.n}`})}</div>`}).join('')}`
}

// ---------- Settings ----------
const settingsPage=()=>`<h1>Settings</h1>${connected()?panel('Connected',`<p>${esc(store.records.profile.name||'His training')}, from ${esc(store.sync.repo)}</p><p class="soft">${esc(syncProblem)||(store.sync.at?`Last synced ${new Date(store.sync.at).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})}.`:'')}</p>${button('disconnect','','Disconnect',{cls:'alt wide'})}`)
  :panel('Connect to an athlete',`<p class="soft">Use the GitHub repo he backs up to. His app has its name under Settings. You need a token for it too: use his, or have him ${link(NEW_TOKEN,'make a new one')} from his GitHub account.</p>${FORM}`)}<a class="btn alt wide" href="../">Open the athlete app</a>`

// ---------- Showing it ----------
const PAGES={athlete:athletePage,log:logPage,drills:drillsPage}
const here=()=>!connected()?'settings':location.hash.slice(1)in PAGES||location.hash==='#settings'?location.hash.slice(1):'athlete'
function redraw(){
  const s=state(),now=here();openDrills(s)
  $('#view').innerHTML=now==='settings'?settingsPage():PAGES[now](s)
  for(const a of document.querySelectorAll('header a'))a.hash==='#'+now?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')
  status()
}
function status(){$('#status').textContent=!connected()?'Not connected':syncProblem?'Sync problem, see Settings':Object.keys(store.sync.dirty).length?'Saving…':'Synced'}
function save(records){
  try{for(const k in records)store.put(k,records[k]);sync();return true}
  catch(e){sheet(`<h1>That didn’t save</h1><p class="soft">${esc(e.message)}</p><div class="stk">${button('close','','OK',{cls:'go'})}</div>`);return false}
}
async function sync(){
  status();const why=await store.syncNow();if(!store.sync.token)return
  syncProblem=why
  if(!why&&Object.keys(store.sync.dirty).length)return sync()
  // Redrawing would take away what's being typed.
  $('#sheet').open||document.activeElement?.matches('input,select')?status():redraw()
}
const plain=({key,...q})=>q
const ACTIONS={
  close:closeSheet,open:key=>openSession(state(),key),more:()=>{shown+=60;redraw()},
  week:n=>{const jump=Math.abs(n-back)>1;back=Math.max(0,+n);redraw();if(jump)scrollTo(0,0)},
  newSession:()=>newSession(state()),
  addSession:()=>{
    const s=state(),r=s.routines[$('#s-routine').value],w=when();if(!w)return
    const at=Date.now()-864e5*daysBetween(w.day,dayOf()),{arm,legs}=load(r,s.drills)
    if(save({['s-'+at.toString(36)]:{at,day:w.day,routine:r.id,n:r.n,skill:r.skill,arm,legs,...(w.min&&{min:w.min}),did:[]}})){closeSheet();redraw()}
  },
  saveWhen:key=>{
    const{min,...q}=plain(state().sessions.find(v=>v.key===key)),w=when();if(!w)return
    // Keeps the time of day, so workouts on the same day stay in order.
    if(save({[key]:{...q,day:w.day,at:q.at+864e5*daysBetween(q.day,w.day),...(w.min&&{min:w.min})}})){closeSheet();redraw()}
  },
  drop:key=>{const q=state().sessions.find(v=>v.key===key);sheet(`<h1>Delete ${esc(q.n)}?</h1><p class="soft">From ${shortDay(q.day)}. It goes away in his app too.</p><div class="stk">${button('dropYes',key,'Delete',{cls:'alt'})}${button('open',key,'Keep it')}</div>`)},
  dropYes:key=>{if(save({[key]:null})){closeSheet();redraw()}},
  hide:id=>{const d=state().drills[id];if(save({['d-'+id]:{...store.records['d-'+id],id,hidden:!d.hidden}}))redraw()},
  ...metricsActions({state,save,redraw}),
  ...eventActions({redraw,from:()=>({list:()=>state().events,save:(key,e)=>save({[key]:e})})}),
  ...builderActions({redraw,save,fresh:state}),
  ...settingsActions({
    done:()=>{location.hash='athlete';redraw()},
    connect:async(repo,token)=>{
      const why=await store.connect(repo,token)
      if(why||store.records.profile)return why
      store.disconnect();return'There’s no training in that repo yet. Check its name, and that his app is backed up to it.'
    }
  }),
  disconnect:()=>{const n=Object.keys(store.sync.dirty).length;sheet(`<h1>Disconnect?</h1><p class="soft">His training stays in his app and on GitHub. You’ll need the repo and token to connect again.</p>${n?note(`${n} change${n===1?'':'s'} you made here ${n===1?'hasn’t':'haven’t'} been sent yet, and would be lost.`,true):''}<div class="stk">${button('disconnectYes','','Disconnect',{cls:'alt'})}${button('close','','Cancel')}</div>`)},
  disconnectYes:()=>{store.close();for(const k of Object.keys(localStorage))if(k.startsWith(NAME+'-'))localStorage.removeItem(k);location.reload()}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled)ACTIONS[b.dataset.act](b.dataset.v)})
document.addEventListener('input',e=>{
  pickInput(e.target);eventInput(e.target);builderInput(e.target)
  if(e.target.id==='filter'){filter=e.target.value;shown=40;redraw()}
  if(e.target.id==='skill'){skill=e.target.value;redraw()}
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
addEventListener('online',sync)
addEventListener('hashchange',()=>{redraw();scrollTo(0,0)})
redraw();sync()
navigator.serviceWorker?.register('../sw.js').catch(()=>{/* works without it */})
