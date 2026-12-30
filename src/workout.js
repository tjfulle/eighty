// A workout in progress: one page, one card per item, one button at the bottom.
// `w` is the workout. It's kept on the device after every tap, so closing the app loses nothing.
import{dayOf}from'./days.js'
import{nextSets,lastSets,numbers,readyForMore,timesDone}from'./history.js'
import{METRICS}from'./records.js'
import{canDo,gearOf,load}from'./routines.js'
import{NAME}from'./store.js'
import{$,button,closeSheet,esc,icon,note,sheet}from'./ui.js'
import{beep,say}from'./sound.js'

const KEPT=NAME+'-workout'
let w=null,state,redraw=()=>{},timer=null,call=null,ending
try{w=JSON.parse(localStorage.getItem(KEPT))}catch{/* start clean */}
const keep=()=>{try{w?localStorage.setItem(KEPT,JSON.stringify(w)):localStorage.removeItem(KEPT)}catch{/* still on screen */}}
export const current=()=>w

const drillOf=id=>state.drills[id]||{id,n:id}
const chosen=i=>drillOf(w.did[i].drill)
const kindOf=item=>item.use!=='one'?'list':drillOf(item.drills[0]).log==='weight'?'lift':item.dose?.sets?'taps':item.dose?.secs?'timer':'plain'
const planned=item=>item.dose.sets-(w.light&&item.dose.sets>1?1:0)

export function startWorkout(from,routine,light){
  state=from
  if(w&&w.routine===routine.id)return
  const gear=gearOf(state.profile),possible=item=>item.drills.filter(id=>state.drills[id]&&canDo(state.drills[id],state.profile,gear))
  // Skips what he can't do today with what he has, if the routine allows it.
  const items=structuredClone(routine.items).filter(i=>possible(i).length||!i.optional)
  w={routine:routine.id,n:routine.n,skill:routine.skill,list:!!routine.list,...load(routine,state.drills),light:!!light,start:Date.now(),spent:0,since:Date.now(),at:0,items,did:items.map(i=>({drill:possible(i)[0]||i.drills[0]}))}
  w.items.forEach((item,i)=>{if(kindOf(item)==='lift')planLift(i)})
  timer=null;keep()
}
export const resumeWorkout=from=>{state=from;w.since??=w.paused?null:Date.now()}
const planLift=i=>{w.did[i].sets=nextSets(state.sessions,w.did[i].drill,{...w.items[i].dose,sets:planned(w.items[i])})}

// ---------- Clock ----------
const spent=()=>w.spent+(w.since?Date.now()-w.since:0)
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
setInterval(()=>{const c=$('#clock');if(c&&w)c.textContent=clock(Math.floor(spent()/1000))},1000)

// ---------- What's left ----------
const tapsDone=d=>(d.taps||[]).filter(Boolean).length
/** The bottom button for an item, or null when it's finished. */
function nextUp(i){
  const item=w.items[i],d=w.did[i],kind=kindOf(item)
  if(d.done)return null
  if(kind==='lift'){const n=d.sets.findIndex(q=>!q.done);return n<0?null:{act:'log',v:i+':'+n,label:'Log '+(d.sets[n].warm?'warm-up':'set')}}
  if(kind==='taps'){
    const n=Array.from({length:planned(item)},(_,k)=>!!d.taps?.[k]).indexOf(false)
    if(n>=0)return item.call?{act:'callRep',v:i,label:call?'Stop':item.call==='cones'?'Start the calls':'Call rep '+(n+1)}:{act:'tap',v:i+':'+n,label:(/rep/.test(item.text)?'Rep ':'Set ')+(n+1)+' done'}
    return chosen(i).log?{act:'nextItem',v:'',label:'Next'}:null
  }
  if(item.dose?.secs&&!d.timed)return{act:'timer',v:i,label:timer?.i===i&&timer.run?'Pause':timer?.i===i&&timer.left<timer.len?'Resume':'Start timer'}
  return{act:'nextItem',v:'',label:'Next'}
}
const nextOpen=()=>w.items.map((_,k)=>(w.at+1+k)%w.items.length).find(i=>nextUp(i))

// ---------- The page ----------
export function workoutPage(){
  const p=w.list?null:nextUp(w.at),more=!w.list&&nextOpen()!==undefined&&nextOpen()!==w.at
  return{
    head:`<div class="wbar">${button('go','today','‹ Home')}${button('pause','',`<b id="clock">${clock(Math.floor(spent()/1000))}</b><small>${w.since?esc(w.n):'Paused'}</small>`,{cls:'clock',aria:w.since?'Pause the clock':'Resume the clock'})}${button('finish','','Finish')}</div>`,
    view:`<div class="stack">${w.light?note('Light day: one set less, and stop well before you’re tired.'):''}${w.list?w.items.map(readItem).join(''):w.items.map(card).join('')}${button('discard','','Cancel this workout',{cls:'plain'})}</div>`,
    foot:`<div>${timer?.rest?`<div class="rest" id="rest"><output></output>${button('restMore','','+30 s')}${button('restSkip','','Skip')}<i></i></div>`:''}<div class="dock">${p?button(p.act,p.v,p.label,{cls:'go'}):button('finish','','Finish workout',{cls:'go'})}${p&&p.act!=='nextItem'&&more?button('nextItem','','Next',{cls:'alt'}):''}</div></div>`
  }
}
const readItem=(item,i)=>{
  const row=(n,text)=>`<li><span>${esc(n)}</span><span class="dose">${esc(text||'')}</span></li>`
  return`<div>${item.use==='all'?`<h3 class="group" style="margin-bottom:8px">${esc(item.n)}</h3>`:''}<ul class="read">${item.use==='all'?item.drills.map(id=>row(drillOf(id).n,item.amounts?.[id])).join(''):row(chosen(i).n,item.text)}</ul>${item.note?`<p class="why" style="margin-top:6px">${esc(item.note)}</p>`:''}${item.drills.filter(id=>drillOf(id).log).map(id=>measure(i,id)).join('')}</div>`
}
function card(item,i){
  const d=w.did[i],kind=kindOf(item),drill=chosen(i),now=i===w.at,done=!nextUp(i),single=item.use==='one',name=single&&(kind==='lift'||!item.n)?drill.n:item.n
  let body=item.note||drill.note?`<p class="why">${esc([item.note,drill.note].filter(Boolean).join(' '))}</p>`:''
  if(kind==='lift')body+=liftRows(item,i)
  if(kind!=='lift'&&item.dose?.secs)body+=`<div class="timer" id="timer-${i}"><p class="lab"></p><output>${mmss(item.dose.secs)}</output><i></i></div>`
  if(item.call==='cones')body+=coneSteps(planned(item))
  if(item.call)body+=`<div class="caller" id="call-${i}">${CALLS[item.call]}</div>`
  if(kind==='taps')body+=`<div class="boxes">${Array.from({length:planned(item)},(_,n)=>button('tap',i+':'+n,n+1,{on:!!d.taps?.[n],aria:`${n+1} of ${planned(item)}`})).join('')}</div>`
  if(kind==='list')body+=item.drills.map(id=>`<div class="checkrow">${button('tick',i+':'+id,`<span class="tick ${d.ticked?.[id]?'on':''}" aria-hidden="true">${d.ticked?.[id]?'✓':''}</span><span class="n">${esc(drillOf(id).n)}</span>`,{on:!!d.ticked?.[id],cls:'check'}).replace('check on','check')}${video(drillOf(id))}</div>`).join('')
  body+=(single?[drill.id]:item.drills).filter(id=>['count','number'].includes(drillOf(id).log)).map(id=>measure(i,id)).join('')
  const tools=[...(kind==='lift'?[['addSet','Add set'],['addWarm','Warm-up']]:[]),...(single&&item.drills.length>1?[['swap','Swap']]:[])]
  return`<section class="card ${now?'now':''} ${done?'finished':''}" id="item-${i}"><div class="cardhead">${button('open-item',i,`<h2>${esc(name)}</h2><small>${single&&item.n&&kind==='lift'?esc(item.n)+', ':''}${esc(item.text||'')}</small>`)}${single?video(drill,kind==='lift'):''}${done?`<i class="did">${icon('check')}</i>`:''}</div>${body}${now&&tools.length?`<div class="tools">${tools.map(([a,l])=>button(a,i,l)).join('')}</div>`:''}</section>`
}
const video=(drill,search)=>{const url=drill.video||search&&'https://www.youtube.com/results?search_query='+encodeURIComponent('how to '+drill.n+' exercise');return url?`<a class="video" href="${esc(url)}" target="_blank" rel="noopener">${drill.video?'Video':'Find a video'}</a>`:''}
function measure(i,id){
  const drill=drillOf(id),d=w.did[i]
  if(drill.log==='number'){const m=METRICS[drill.metric],was=numbers(state,drill.metric).map(q=>q.v);return`<div class="count"><label for="num-${i}"><b>${m.n}, ${m.u}</b><p class="soft">${was.length?`Best ${(m.low?Math.min:Math.max)(...was)}, last ${was.at(-1)}`:'Optional. First one sets the mark'}</p></label><input class="number" id="num-${i}" data-measure="${i}" data-metric="${drill.metric}" inputmode="decimal" value="${esc(d.num)}" placeholder="–"></div>`}
  const was=timesDone(state.sessions,id).map(q=>q.count).filter(Number.isFinite)
  return`<div class="count"><div><b>${esc(drill.label)}</b><p class="soft">${was.length?`Last ${was.at(-1)}, best ${Math.max(...was)}`:'Optional. First one sets the mark'}</p></div><div class="stepper">${button('count',`${i}:${id}:-1`,'−',{aria:'One fewer'})}<output>${d.count?.[id]??'–'}</output>${button('count',`${i}:${id}:1`,'+',{aria:'One more'})}</div></div>`
}

// ---------- Lifts ----------
export const setsText=sets=>sets.filter(q=>q!==true&&!q.warm).map(q=>q.r?`${q.w?q.w+' × ':''}${q.r}`:q.w+' lb').join(', ')
function liftRows(item,i){
  const d=w.did[i],last=lastSets(state.sessions,d.drill),up=readyForMore(last,item.dose)&&last.sets.some(q=>q.w),reps=!!item.dose.lo,no=reps?'':'noreps'
  let k=0
  return`<p class="why">${last?`Last time ${setsText(last.sets)||'no weight'}.${up?' Every set hit the top, so this is up 5 lb.':''}`:'First time logging this one.'}</p><div class="set head ${no}"><span>Set</span><span>lb</span>${reps?'<span>Reps</span>':''}<span></span></div>
  ${d.sets.map((q,n)=>`<div class="set ${no} ${q.done?'done':''} ${q.warm?'warm':''}">${button('warm',i+':'+n,q.warm?'W':++k,{cls:'setno',aria:q.warm?'Warm-up. Make it a working set':`Set ${k}. Make it a warm-up`})}<input data-set="${i}:${n}:w" inputmode="decimal" placeholder="BW" value="${q.w??''}" aria-label="Weight, blank for bodyweight">${reps?`<input data-set="${i}:${n}:r" inputmode="numeric" value="${q.r??''}" aria-label="Reps">`:''}${button('log',i+':'+n,icon('check'),{on:!!q.done,cls:'tickset',aria:'Done'})}</div>`).join('')}
  ${d.swapped?button('usual',i,'Make this my usual',{cls:'plain'}):''}`
}
const WARM=[.5,.7,.85]

// ---------- Timers ----------
const REST=150,READY=5
const mmss=s=>s>=60?clock(s):String(s)
const run=(phase,s)=>Object.assign(timer,{phase,left:s,end:Date.now()+s*1000,run:true})
function paint(){
  if(!timer)return
  const box=timer.rest?$('#rest'):$('#timer-'+timer.i)
  if(!box)return
  const name=timer.rounds[timer.n]||'',t=mmss(Math.ceil(timer.left))
  box.querySelector('output').textContent=timer.rest?'Rest '+t:t
  box.querySelector('i').style.width=100*(1-timer.left/(timer.phase==='ready'?READY:timer.len))+'%'
  if(!timer.rest){box.className='timer'+(timer.phase==='ready'?' ready':timer.run?' run':'');box.querySelector('.lab').textContent=timer.phase==='ready'?'Get set'+(name?': '+name:''):name}
}
setInterval(()=>{
  if(!timer?.run||!w)return
  const was=Math.ceil(timer.left);timer.left=Math.max(0,(timer.end-Date.now())/1000)
  const now=Math.ceil(timer.left);if(now<was&&now>0&&now<=3)beep(880,120)
  if(timer.left<=0){
    if(timer.phase==='ready'){run('work',timer.len);beep(1320,350)}
    else{
      beep(660,900);navigator.vibrate?.([200,100,200])
      if(timer.n<timer.rounds.length-1){timer.n++;run('ready',READY)}
      else{const{rest,i}=timer;timer=null;if(!rest){w.did[i].timed=true;if(kindOf(w.items[i])!=='list')w.did[i].done=true};rest?redraw():moveOn()}
    }
  }
  paint()
},100)

// ---------- Calling reps: time to get set, a random wait, then the call ----------
const CALLS={go:'Get set, then react to the call',cones:'The number shows here'}
// Seen from above, facing the phone. The cone being called lights up.
const conePicture=()=>`<svg class="cones" viewBox="0 0 260 196" role="img" aria-label="Seen from above. You’re in the middle, facing the phone. Cone 1 is front left, 2 front right, 3 back right, 4 back left."><rect x="106" y="3" width="48" height="22" rx="5"/><text class="phone" x="130" y="18">Phone</text>${[[1,46,60],[2,214,60],[3,214,166],[4,46,166]].map(([n,x,y])=>`<path class="way" d="M130 108L${x} ${y}"/><g class="c${n}"><path d="M${x} ${y-28}l22 44h-44z"/><text x="${x}" y="${y+10}">${n}</text></g>`).join('')}<circle cx="130" cy="108" r="21"/><text class="you" x="130" y="113">You</text></svg>`
const coneSteps=reps=>`<ol class="steps"><li>Set 4 cones in a square around you, each 5 big steps from the middle.</li><li>Prop the phone up in front of you, sound on.</li><li>Tap Start and stand in the middle. When it calls a number, sprint to that cone, touch it and get back to the middle.</li><li>Rest until the next call. It calls all ${reps} for you.</li></ol>${conePicture()}`
const firstTap=i=>Array.from({length:planned(w.items[i])},(_,k)=>!!w.did[i].taps?.[k]).indexOf(false)
const stopCall=()=>{clearTimeout(call);call=null}
function callRep(i){
  if(call){stopCall();return redraw()}
  if(w.items[i].call==='cones')return callCones(i)
  const show=(t,cls)=>{const b=$('#call-'+i);if(b){b.textContent=t;b.className='caller '+cls}}
  w.at=i;call=1;redraw();toCurrent(true);show('Get set','set');say('Get set')
  call=setTimeout(()=>{
    show('Wait for it','set')
    call=setTimeout(()=>{
      const d=w.did[i],n=firstTap(i)
      beep(1500,500);navigator.vibrate?.(300);show('Go!','now')
      if(n>=0)(d.taps??=[])[n]=true
      keep();call=setTimeout(()=>{call=null;moveOn()},4000)
    },2000+Math.random()*3000)
  },4000)
}

// One tap calls every rep, so he can stay out on the cones.
const CONES={first:8,back:5,rest:12}
function callCones(n,last){
  const wait=(s,then)=>call=setTimeout(()=>$('#call-'+n)?then():stopCall(),s*1000)
  const show=(text,cls,cone)=>{const b=$('#call-'+n);b.textContent=text;b.className='caller '+cls;b.closest('.card').classList.add('calling');if(cone)b.closest('.card').querySelector('.c'+cone).classList.add('lit')}
  w.at=n;call=1;redraw();toCurrent(true)
  show(last?'Back to the middle, then rest':'Go stand in the middle','set');say(last?'Back to the middle':'Stand in the middle')
  wait(last?CONES.rest:CONES.first,()=>{
    show('Get set','set');say('Get set')
    wait(2+Math.random()*3,()=>{
      // Never the same cone twice in a row.
      const cone=[1,2,3,4].filter(k=>k!==last)[Math.floor(Math.random()*(last?3:4))]
      beep(1500,300);say(String(cone));navigator.vibrate?.(300);show(cone,'now',cone);{const k=firstTap(n);if(k>=0)(w.did[n].taps??=[])[k]=true;keep()}
      wait(CONES.back,()=>{if(firstTap(n)>=0)return callCones(n,cone);call=null;say('Done');moveOn()})
    })
  })
}

// ---------- Moving through it ----------
function toCurrent(jump){const el=$('#item-'+w.at),v=$('#view');if(el)v.scrollTo({top:w.at?el.offsetTop-v.offsetTop-12:0,behavior:jump||matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
const change=()=>{keep();redraw();paint()}
// Goes to the next unfinished item once this one is done.
function moveOn(){
  if(!nextUp(w.at)&&nextOpen()!==undefined){w.at=nextOpen();change();toCurrent()}
  else change()
}

// ---------- Finishing ----------
const FEELS=[['good','Good'],['tired','Tired'],['sore','Sore'],['pain','Pain']]
export const feelButtons=(act,on)=>`<div class="four">${FEELS.map(([v,l])=>button(act,v,l,{on:v===on})).join('')}</div>`
/** What was done, by drill, without the plan around it. */
function results(){
  return w.items.flatMap((item,i)=>{
    const d=w.did[i],kind=kindOf(item),base=id=>({drill:id,n:drillOf(id).n,...(item.n&&{as:item.n})}),count=id=>d.count?.[id]!==undefined?{count:d.count[id]}:{}
    if(item.use!=='one')return item.drills.filter(id=>d.ticked?.[id]||d.count?.[id]!==undefined).map(id=>({...base(id),...count(id)}))
    if(kind==='lift'){const sets=d.sets.filter(q=>q.done).map(({w:lb,r,warm})=>({w:lb,r,...(warm&&{warm})}));return sets.length?[{...base(d.drill),sets}]:[]}
    const extra={...(tapsDone(d)&&{sets:Array(tapsDone(d)).fill(true)}),...count(d.drill),...(d.num!==undefined&&{num:d.num})}
    return Object.keys(extra).length||d.timed||d.done?[{...base(d.drill),...extra}]:[]
  })
}
function newMarks(did){
  const out=[]
  for(const d of did){
    const drill=drillOf(d.drill),was=timesDone(state.sessions,d.drill)
    if(drill.metric&&d.num){const m=METRICS[drill.metric],old=numbers(state,drill.metric).map(q=>q.v);if(!old.length||(m.low?d.num<Math.min(...old):d.num>Math.max(...old)))out.push(`${m.n}: ${d.num} ${m.u}`)}
    if(d.count){const old=was.map(q=>q.count).filter(Number.isFinite);if(!old.length||d.count>Math.max(...old))out.push(`${drill.label}: ${d.count}`)}
    if(drill.log==='weight'&&d.sets){const top=q=>Math.max(0,...(q.sets||[]).filter(s=>s!==true&&!s.warm).map(s=>s.w||0)),old=Math.max(0,...was.map(top));if(old&&top(d)>old)out.push(`${d.n}: ${top(d)} lb, up from ${old}`)}
  }
  return out
}
export function finishSheet(){
  const did=ending.did,sets=did.flatMap(d=>d.sets||[]),lb=sets.reduce((t,q)=>t+(q.w||0)*(q.r||1),0),marks=newMarks(did)
  const facts=[...(ending.min?[[ending.min,ending.min===1?'minute':'minutes']]:[]),...(lb?[[sets.length,'sets'],[lb.toLocaleString(),'pounds lifted']]:w.list?[]:[[`${w.items.filter((_,i)=>!nextUp(i)).length} of ${w.items.length}`,'done']])]
  sheet(`<h1>Workout done</h1><p class="soft">${esc(w.n)}</p><div class="facts">${facts.map(([n,l])=>`<div><b>${n}</b>${l}</div>`).join('')}</div>${marks.length?`<h2>New marks</h2><ul class="wins">${marks.map(t=>`<li>${icon('check')}${esc(t)}</li>`).join('')}</ul>`:''}
  ${ending.timed?'':`<h2>How many minutes?</h2><div class="chips">${[5,10,15,20,30,45,60,90].map(m=>button('minutes',m,m,{on:m===ending.min})).join('')}</div>`}
  ${w.arm?`<h2>How does your arm feel?</h2>${feelButtons('armAfter',ending.feel)}`:''}<div class="stk">${button('saveWorkout','','Done',{cls:'go',off:!!w.arm&&!ending.feel})}${button('close','','Go back to this workout')}</div>`)
}

const pair=v=>v.split(':').map((q,i)=>i===0||/^\d+$/.test(q)?+q:q)
/** `save(record)` stores the session. `keepUsual(routineId, item, drillId)` makes a swap permanent. */
export function workoutActions({redraw:draw,save,leave,keepUsual}){
  redraw=()=>draw()
  return{
    'open-item':v=>{w.at=+v;stopCall();change()},
    pause:()=>{if(w.since){w.spent=spent();w.since=null;w.paused=true}else{w.since=Date.now();w.paused=false}change()},
    nextItem:()=>{w.did[w.at].done=true;if(timer&&!timer.rest)timer=null;stopCall();moveOn()},
    tap:v=>{const[i,n]=pair(v),t=w.did[i].taps??=[];t[n]=!t[n];w.at=i;moveOn()},
    tick:v=>{const i=+v.slice(0,v.indexOf(':')),id=v.slice(v.indexOf(':')+1),t=w.did[i].ticked??={};t[id]?delete t[id]:t[id]=true;w.at=i;change()},
    count:v=>{const[i,id,by]=v.split(':'),c=w.did[i].count??={};c[id]=Math.min(drillOf(id).max,Math.max(0,(c[id]??0)+ +by));change()},
    log:v=>{
      const[i,n]=pair(v),q=w.did[i].sets[n]
      if(!q.done&&!q.r){$(`[data-set="${i}:${n}:r"]`)?.focus();return}
      q.done=!q.done;w.at=i
      if(q.done&&!q.warm&&w.items[i].dose.rest){timer={rest:true,rounds:[''],n:0,len:w.items[i].dose.rest||REST};run('work',timer.len)}
      moveOn()
    },
    warm:v=>{
      const[i,n]=pair(v),d=w.did[i],q=d.sets[n],working=()=>d.sets.filter(s=>!s.warm)
      if(q.warm)delete q.warm
      else{q.warm=true;if(working().length<planned(w.items[i]))d.sets.push({w:d.sets.at(-1).w,r:d.sets.at(-1).r})}
      d.sets=[...d.sets.filter(s=>s.warm),...working()];change()
    },
    addSet:v=>{const{w:lb,r}=w.did[v].sets.at(-1);w.did[v].sets.push({w:lb,r});change()},
    addWarm:v=>{const s=w.did[v].sets,warm=s.filter(q=>q.warm),top=s.find(q=>!q.warm)?.w;s.splice(warm.length,0,{w:top?Math.round(top*WARM[Math.min(warm.length,2)]/5)*5:null,r:w.items[v].dose.lo||1,warm:true});change()},
    swap:v=>sheet(`<h1>${esc(w.items[v].n||'Swap')}</h1><div class="big" style="margin-top:14px">${w.items[v].drills.filter(id=>!drillOf(id).hidden).map(id=>{const last=lastSets(state.sessions,id);return button('swapTo',v+':'+id,`${esc(drillOf(id).n)}<small>${last?'Last time '+esc(setsText(last.sets)):'Not done yet'}</small>`,{on:id===w.did[v].drill})}).join('')}</div><div class="stk">${button('close','','Cancel')}</div>`),
    swapTo:v=>{const i=+v.slice(0,v.indexOf(':')),id=v.slice(v.indexOf(':')+1);if(id!==w.did[i].drill){w.did[i]={drill:id,swapped:true};if(kindOf(w.items[i])==='lift')planLift(i)}w.at=i;closeSheet();change()},
    usual:v=>{delete w.did[v].swapped;keepUsual(w.routine,w.items[v],w.did[v].drill);change()},
    timer:v=>{
      const i=+v,item=w.items[i];w.at=i
      if(timer?.i!==i)timer={i,rounds:item.dose.rounds||[''],n:0,len:item.dose.secs,left:item.dose.secs,phase:'work'}
      const fresh=timer.left===timer.len&&!timer.n&&timer.len<=60
      timer.run?timer.run=false:run(fresh?'ready':timer.phase,fresh?READY:timer.left)
      change()
    },
    callRep:v=>callRep(+v),
    restMore:()=>{timer.end+=30000;timer.len+=30},restSkip:()=>{timer=null;change()},
    discard:()=>sheet(`<h1>Cancel this workout?</h1><p class="soft">What you’ve checked off won’t be saved.</p><div class="stk">${button('discardYes','','Cancel the workout',{cls:'go'})}${button('close','','Keep going')}</div>`),
    discardYes:()=>{stopCall();w=timer=null;keep();closeSheet();leave()},
    finish:()=>{stopCall();const m=Math.round(spent()/60000),timed=m>=1&&m<=150;ending={did:results(),timed,min:timed?m:undefined};finishSheet()},
    minutes:v=>{ending.min=+v;finishSheet()},armAfter:v=>{ending.feel=v;finishSheet()},
    saveWorkout:()=>{
      const{did,min,feel}=ending
      if(save({at:Date.now(),day:dayOf(),routine:w.routine,n:w.n,skill:w.skill,arm:w.arm,legs:w.legs,...(min&&{min}),...(feel&&{feel}),...(w.light&&{light:true}),did})){w=timer=null;keep();closeSheet();leave()}
    }
  }
}
export function workoutInput(el){
  if(!w)return
  if(el.dataset.set){
    const[i,n,f]=el.dataset.set.split(':'),sets=w.did[i].sets,q=sets[n],was=q[f],v=parseFloat(el.value.replace(',','.')),x=v>0&&v<2000?(f==='r'?Math.round(v):v):null
    // A new weight carries down to the sets still to come that had the same one.
    if(f==='w')sets.forEach((s,k)=>{if(k>+n&&!s.done&&!s.warm===!q.warm&&s.w===was){s.w=x;$(`[data-set="${i}:${k}:w"]`).value=x??''}})
    q[f]=x;keep()
  }
  if(el.dataset.measure){const m=METRICS[el.dataset.metric],v=parseFloat(el.value.replace(',','.')),d=w.did[el.dataset.measure];v>=m.min&&v<=m.max?d.num=v:delete d.num;keep()}
}
