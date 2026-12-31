// The drill library, and building a routine from it.
import{DRILLS,slug}from'./drills.js'
import{DAYS,weekProblems}from'./planner.js'
import{ROUTINES,load}from'./routines.js'
import{cleanDrill,fromLink,safeUrl,toLink}from'./share.js'
import{COACH,NAME}from'./store.js'
import{$,button,closeSheet,esc,icon,note,sheet}from'./ui.js'

const KEPT=NAME+'-builder'
export const SKILL_NAMES={infield:'Infield',hands:'Daily hands',catching:'Catching',hitting:'Hitting',throwing:'Throwing',speed:'Speed',agility:'Agility',strength:'Strength',armcare:'Arm care',warmup:'Warm-up',recovery:'Recovery'}
let state,tab='routines',skill='',solo=false,filmed=false,find='',draft=null,item,drill,shared
try{draft=JSON.parse(localStorage.getItem(KEPT))}catch{/* start clean */}
const keep=()=>{try{draft?localStorage.setItem(KEPT,JSON.stringify(draft)):localStorage.removeItem(KEPT)}catch{/* still on screen */}}
export const openDrills=from=>{state=from}
export const building=()=>!!draft
export const dropRoutine=()=>{draft=null;keep()}

// ---------- Working things out ----------
const drillsOf=r=>r.items.flatMap(i=>i.drills).map(id=>state.drills[id]).filter(Boolean)
const most=list=>{const n={};for(const k of list)n[k]=(n[k]||0)+1;return Object.keys(n).sort((a,b)=>n[b]-n[a])[0]}
const minutesOf=i=>{const{sets=1,secs,rounds,lo,rest}=i.dose||{};return secs?secs*(rounds?.length||1)*(i.dose.sets||1)/60:lo||rest?sets*2.5:i.dose?.sets?sets*1.2:i.use==='one'?3:i.drills.length*2}
const minutes=r=>Math.max(5,Math.round(r.items.reduce((t,i)=>t+minutesOf(i),0)/5)*5)
const facts=r=>{
  const l=load(r,state.drills),alone=r.items.every(i=>i.optional||i.drills.some(id=>!state.drills[id]?.partner))
  return[`${r.items.length} item${r.items.length===1?'':'s'}`,`about ${r.min||minutes(r)} min`,alone?'solo':'needs a partner',l.arm===2?'hard throwing':'',l.legs===2?'heavy legs':''].filter(Boolean).join(', ')
}
const mine=()=>Object.values(state.routines).filter(r=>r.mine&&!r.hidden)
// Only the coach changes the coach's routines. The athlete can copy one.
const canEdit=r=>r.mine&&(COACH||r.by!=='coach')
const doseText=({sets,lo,hi,secs})=>secs?(sets?sets+' × ':'')+(secs%60?secs+' s':secs/60+' min'):sets?sets+(lo?` × ${lo===hi||!hi?lo:lo+'–'+hi}`:' sets'):''
// Starts with the amount the drill has in a shipped routine.
function newItem(id){
  const known=Object.values(ROUTINES).flatMap(r=>r.items).find(i=>i.use==='one'&&i.drills.includes(id)),weight=state.drills[id].log==='weight'
  const dose=known?structuredClone(known.dose||{}):weight?{sets:3,lo:8,hi:10}:{}
  return{drills:[id],use:'one',text:known?.text||doseText(dose),dose,...(known?.note&&{note:known.note})}
}
const itemName=i=>i.use==='one'&&i.drills.length===1?state.drills[i.drills[0]]?.n:i.n||i.drills.map(id=>state.drills[id]?.n).join(' or ')

// ---------- Pages ----------
const matches=()=>Object.values(state.drills).filter(d=>!d.hidden&&(!skill||d.skill===skill)&&(!solo||!d.partner)&&(!filmed||d.video)&&d.n.toLowerCase().includes(find.toLowerCase()))
/** A button to the drill's video, or to a YouTube search when it has none. */
const watch=d=>`<a class="play${d.video?'':' find'}" href="${esc(d.video||'https://www.youtube.com/results?search_query='+encodeURIComponent((['strength','warmup','recovery','armcare'].includes(d.skill)?'how to ':'baseball '+SKILL_NAMES[d.skill]+' drill ')+d.n))}" target="_blank" rel="noopener" aria-label="${d.video?'Video of':'Search YouTube for'} ${esc(d.n)}">${d.video?icon('play')+'Video':'Find'}</a>`
const rows=()=>matches().map(d=>`<div class="dr">${button('b-drill',d.id,`${esc(d.n)}<small>${SKILL_NAMES[d.skill]}${d.partner?', partner':''}${d.arm===2?', hard throwing':''}${DRILLS[d.id]?'':', added by you'}</small>`)}${watch(d)}${draft?button('b-put',d.id,'+',{cls:'plus',aria:'Add '+d.n}):''}</div>`).join('')||'<p class="soft" style="padding:14px 0">No drills match.</p>'
const library=()=>`<input id="b-find" type="search" value="${esc(find)}" placeholder="Search drills" autocomplete="off" aria-label="Search drills"><div class="chips" style="margin-top:10px">${button('b-filmed','','Has a video',{on:filmed})}${button('b-solo','','Solo only',{on:solo})}${Object.entries(SKILL_NAMES).filter(([k])=>k!=='hands').map(([k,n])=>button('b-skill',k,n,{on:skill===k})).join('')}</div>${button('b-newDrill','','Add your own drill',{cls:'alt wide'})}<div id="b-rows" style="margin-top:12px">${rows()}</div>`
const card=r=>button('b-routine',r.id,`<b>${esc(r.n)}<small>${facts(r)}</small></b>`,{cls:'today'})
/** Every routine there is, and the ways to make or bring in another. */
export const routineList=()=>{
  const coachs=mine().filter(r=>r.by==='coach'),his=mine().filter(r=>r.by!=='coach'),part=(name,list)=>list.length?`<h2>${name}</h2>${list.map(card).join('')}`:''
  return`${button('b-new','',draft?'Keep building “'+esc(draft.n||'your routine')+'”':'Build a routine',{cls:'go wide'})}${button('b-paste','','Add one from a link',{cls:'alt wide'})}${part(COACH?'From you':'From your coach',coachs)}${part(COACH?'His own':'Mine',his)}${part('Ready to go',Object.values(state.routines).filter(r=>!r.mine&&!r.checklist&&r.items.length&&!r.hidden))}`
}
export const drillsPage=()=>({
  view:`<h1>Drills</h1><div class="seg" style="margin-top:12px">${button('b-tab','routines','Routines',{on:tab==='routines'})}${button('b-tab','all','All drills',{on:tab==='all'})}</div>
  ${tab==='all'?`<div style="margin-top:14px">${library()}</div>`:routineList()}`,
  foot:button('go','home','Back',{cls:'alt'})
})
export function buildPage(){
  const n=draft.items.length,l=load(draft,state.drills)
  return{
    view:`<h1>${draft.saved?'Edit routine':'Build a routine'}</h1><input id="b-name" value="${esc(draft.n)}" placeholder="Name it" maxlength="40" autocomplete="off" aria-label="Name" style="margin-top:12px">
    <h2>In this routine</h2>${n?draft.items.map((i,k)=>`<div class="dr">${button('b-item',k,`${esc(itemName(i))}<small>${esc(i.text||'Tap to set how much')}</small>`)}${button('b-up',k,'↑',{off:!k,aria:'Move up'})}${button('b-down',k,'↓',{off:k===n-1,aria:'Move down'})}${button('b-cut',k,'×',{aria:'Remove'})}</div>`).join(''):'<p class="soft">Tap + on the drills you want. Then tap one here to set how much.</p>'}
    ${l.arm===2?note('This has hard throwing in it, so it counts as a hard throwing day.'):''}<h2>Add drills</h2>${library()}`,
    foot:`<div class="sum">${n} item${n===1?'':'s'}<small>${n?'about '+minutes(draft)+' min':''}</small></div>${button('b-quit','','Cancel',{cls:'alt'})}${button('b-save','','Save',{cls:'go',off:!n})}`
  }
}

// ---------- Sheets ----------
const list=r=>`<dl>${r.items.map(i=>`<dt>${esc(itemName(i))}</dt><dd>${esc(i.text||(i.use==='all'?i.drills.length+' drills':''))}</dd>`).join('')}</dl>`
function routineSheet(id){
  const r=state.routines[id],{plan}=state,on=i=>plan.week[i].some(e=>e.routine===id),wrong=plan?weekProblems(plan,state):[]
  sheet(`<h1>${esc(r.n)}</h1><p class="soft">${facts(r)}</p>${list(r)}
  ${plan?`<h2>Put it in ${COACH?'his':'my'} week</h2><div class="seg">${DAYS.map((d,i)=>button('b-day',id+':'+i,d.slice(0,3),{on:on(i)})).join('')}</div>${wrong.length?note(wrong.map(esc).join('<br>')):''}`:''}
  <div class="stk">${plan&&!COACH?button('start',id,'Start it now',{cls:'go'}):''}${canEdit(r)?button('b-edit',id,'Edit',{cls:'alt'}):button('b-copy',id,'Make my own version',{cls:'alt'})}${button('b-share',id,'Share it',{cls:'alt'})}${canEdit(r)?button('b-delete',id,'Delete'):''}${button('close','','Close')}</div>`)
}
const step=(key,label,v,unit='')=>`<div class="count"><b>${label}</b><div class="stepper">${button('b-dose',key+':-1','−',{aria:'Less'})}<output>${v}${unit}</output>${button('b-dose',key+':1','+',{aria:'More'})}</div></div>`
const HOW=[['reps','Sets and reps'],['sets','Just sets'],['time','Timed'],['','No amount']]
const howOf=({sets,lo,secs})=>secs?'time':lo?'reps':sets?'sets':''
function itemSheet(){
  const i=draft.items[item],how=howOf(i.dose),{sets,lo,hi,secs}=i.dose
  sheet(`<h1>${esc(itemName(i))}</h1><h2>How much?</h2><div class="chips">${HOW.map(([k,l])=>button('b-how',k,l,{on:how===k})).join('')}</div><div class="stack" style="margin-top:16px">${how==='time'?step('secs','Time',secs>=60?`${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}`:secs,secs>=60?'':' s'):how?step('sets','Sets',sets)+(how==='reps'?step('lo','Reps, at least',lo)+step('hi','Reps, at most',hi||lo):''):''}</div>
  <h2>Note</h2><textarea id="b-note" rows="3" maxlength="300" placeholder="A cue, or how to do it" aria-label="Note">${esc(i.note)}</textarea><div class="stk">${button('b-itemDone','','Done',{cls:'go'})}</div>`)
}
function drillSheet(id){
  const d=state.drills[id],own=!DRILLS[id]
  sheet(`<h1>${esc(d.n)}</h1><p class="soft">${[SKILL_NAMES[d.skill],d.partner?'needs a partner':'solo',d.arm===2?'hard throwing':d.arm===1?'easy throwing':d.arm?'long toss':'',d.legs===2?'heavy on the legs':''].filter(Boolean).join(', ')}</p>${d.note?note(esc(d.note)):''}<div class="stk">${d.video?`<a class="btn alt" href="${esc(d.video)}" target="_blank" rel="noopener">Watch the video</a>`:''}${draft?button('b-put',id,'Add it to the routine',{cls:'go'}):''}${button('b-editDrill',id,own?'Edit':'Change the video or note',{cls:'alt'})}${button('close','','Close')}</div>`)
}
function ownSheet(problem=''){
  const old=!!drill.key,shipped=DRILLS[drill.id],chip=(k,v,l)=>button('b-set',k+':'+v,l,{on:String(drill[k]??'')===String(v)})
  sheet(`<h1>${old?esc(drill.n):'Add your own drill'}</h1>${shipped?'':`<h2>Name</h2><input id="b-dn" value="${esc(drill.n)}" maxlength="60" autocomplete="off" aria-label="Name"><h2>What’s it for?</h2><div class="chips">${Object.entries(SKILL_NAMES).map(([k,l])=>chip('skill',k,l)).join('')}</div>
  <h2>Throwing</h2><div class="seg">${chip('arm',0,'None')}${chip('arm',1,'Easy')}${chip('arm',2,'Hard')}</div><h2>Legs</h2><div class="seg">${chip('legs',0,'Easy')}${chip('legs',1,'Some')}${chip('legs',2,'Heavy')}</div><h2>Needs a partner?</h2><div class="seg">${chip('partner',true,'Yes')}${chip('partner',false,'No')}</div><h2>Uses weight?</h2><div class="seg">${chip('log','weight','Yes')}${chip('log','','No')}</div>`}
  <h2>Video link</h2><input id="b-dv" inputmode="url" value="${esc(drill.video)}" placeholder="https://" maxlength="300" autocomplete="off" aria-label="Video link"><h2>Note</h2><textarea id="b-dt" rows="3" maxlength="300" placeholder="How to do it" aria-label="Note">${esc(drill.note)}</textarea>${problem?note(problem,true):''}
  <div class="stk">${button('b-saveDrill','','Save',{cls:'go'})}${old&&!shipped?button('b-hideDrill','','Remove from the library',{cls:'alt'}):''}${button('close','','Cancel')}</div>`)
}
/** Offers a routine that came in a link. False if the link isn't one. */
export function offerShared(from,hash){
  state=from;shared=fromLink(hash,state.drills)
  if(!shared)return false
  const all={...state.drills,...Object.fromEntries(shared.drills.map(d=>[d.id,d]))},was=state;state={...state,drills:all}
  sheet(`<p class="soft">Someone shared a routine</p><h1>${esc(shared.n)}</h1><p class="soft">${facts(shared)}</p>${list(shared)}${shared.drills.length?note(`Comes with ${shared.drills.length} new drill${shared.drills.length===1?'':'s'}: ${shared.drills.map(d=>esc(d.n)).join(', ')}.`):''}<div class="stk">${button('b-accept','',COACH?'Add it to his':'Add it to mine',{cls:'go'})}${button('close','','No thanks')}</div>`)
  state=was
  return true
}

/** `save(records)` stores and returns whether it worked. `fresh()` reads the records again. */
export function builderActions({redraw,save,fresh,show,base}){
  const reread=()=>{state=fresh()},change=()=>{keep();redraw()}
  const record=({saved,...r})=>({['r-'+r.id]:{id:r.id,n:r.n,skill:most(drillsOf(r).map(d=>d.skill)),min:minutes(r),mine:true,...(r.by&&{by:r.by}),...(r.arm&&{arm:r.arm}),items:r.items}})
  const blank=()=>({id:'mine-'+Date.now().toString(36),...(COACH&&{by:'coach'})})
  const build=d=>{draft=d;find=skill='';keep();closeSheet();show('build')}
  const move=(k,by)=>{const l=draft.items;[l[k],l[k+by]]=[l[k+by],l[k]];change()}
  const withoutRoutine=id=>state.plan&&{plan:{...state.plan,week:state.plan.week.map(d=>d.filter(e=>e.routine!==id))}}
  return{
    'b-tab':v=>{tab=v;redraw()},'b-solo':()=>{solo=!solo;redraw()},'b-filmed':()=>{filmed=!filmed;redraw()},'b-skill':v=>{skill=skill===v?'':v;redraw()},
    'b-routine':routineSheet,'b-drill':drillSheet,
    'b-new':()=>draft?show('build'):build({...blank(),n:'',items:[]}),
    'b-copy':id=>{const r=state.routines[id];build({...blank(),n:'My '+r.n,arm:r.arm,items:structuredClone(r.items)})},
    'b-edit':id=>{const{n,arm,by,items}=state.routines[id];build({id,n,arm,by,items:structuredClone(items),saved:true})},
    'b-put':id=>{draft.items.push(newItem(id));if($('#sheet').open)closeSheet();change()},
    'b-cut':v=>{draft.items.splice(v,1);change()},'b-up':v=>move(+v,-1),'b-down':v=>move(+v,1),
    'b-item':v=>{item=+v;itemSheet()},
    'b-how':v=>{const i=draft.items[item],{rest,rounds}=i.dose;i.dose=v==='reps'?{sets:i.dose.sets||3,lo:8,hi:10,...(rest&&{rest})}:v==='sets'?{sets:i.dose.sets||3}:v==='time'?{secs:30,...(rounds&&{rounds})}:{};i.text=doseText(i.dose);keep();itemSheet()},
    'b-dose':v=>{
      const[k,by]=v.split(':'),d=draft.items[item].dose,size=k==='secs'?(d.secs+ +by>=300?60:d.secs+ +by>=60?15:5):1
      d[k]=Math.min({sets:12,lo:100,hi:100,secs:3600}[k],Math.max(k==='secs'?5:1,(d[k]??d.lo)+size*by))
      if(k==='lo'&&d.hi<d.lo)d.hi=d.lo
      if(k==='hi'&&d.hi<d.lo)d.lo=d.hi
      draft.items[item].text=doseText(d);keep();itemSheet()
    },
    'b-itemDone':()=>{closeSheet();change()},
    'b-quit':()=>{draft=null;keep();show('drills')},
    'b-save':()=>{draft.n=draft.n.trim()||'My routine';if(save(record(draft))){draft=null;keep();tab='routines';show('drills')}},
    'b-day':v=>{const[id,i]=v.split(':'),week=state.plan.week.map(d=>[...d]),at=week[i].findIndex(e=>e.routine===id);at<0?week[i].push({routine:id}):week[i].splice(at,1);if(save({plan:{...state.plan,week}})){reread();routineSheet(id)}},
    'b-delete':id=>{const{key,...r}=state.routines[id];if(save({['r-'+id]:{...r,hidden:true},...withoutRoutine(id)})){reread();closeSheet();redraw()}},
    'b-share':async id=>{
      const r=state.routines[id],url=toLink(r,state.drills,DRILLS,base())
      if(navigator.share)try{await navigator.share({title:r.n,text:`${r.n}, a routine for Eighty`,url});return}catch(e){if(e.name==='AbortError')return}
      let copied=false;try{await navigator.clipboard.writeText(url);copied=true}catch{/* shown below instead */}
      sheet(`<h1>${copied?'Link copied':'Copy this link'}</h1><p class="soft">Send it to anyone with Eighty. They get their own copy. It has the drills in it and nothing about you.</p><textarea rows="4" readonly aria-label="Link" style="margin-top:14px">${esc(url)}</textarea><div class="stk">${button('close','','Done',{cls:'go'})}</div>`)
    },
    'b-paste':()=>sheet(`<h1>Add one from a link</h1><p class="soft">Paste a routine link someone sent.</p><textarea id="b-link" rows="4" aria-label="Link" style="margin-top:14px"></textarea><p class="note warn" id="b-badLink" hidden>That isn’t a whole routine link. Copy it again.</p><div class="stk">${button('b-pasted','','Next',{cls:'go'})}${button('close','','Cancel')}</div>`),
    'b-pasted':()=>{const v=$('#b-link').value.trim();if(!offerShared(state,v.slice(Math.max(0,v.indexOf('#')))))$('#b-badLink').hidden=false},
    'b-accept':()=>{const r={...blank(),n:shared.n,arm:shared.arm,items:shared.items};state={...state,drills:{...state.drills,...Object.fromEntries(shared.drills.map(d=>[d.id,d]))}};if(save({...Object.fromEntries(shared.drills.map(d=>['d-'+d.id,d])),...record(r)})){tab='routines';closeSheet();show('drills')}},
    'b-newDrill':()=>{drill={n:find,skill:skill||'infield',arm:0,legs:0,partner:false,log:''};ownSheet()},
    'b-editDrill':id=>{drill={partner:false,log:'',...state.drills[id],key:true};ownSheet()},
    'b-set':v=>{const i=v.indexOf(':'),k=v.slice(0,i),x=v.slice(i+1);drill[k]=k==='arm'||k==='legs'?+x:k==='partner'?x==='true':x;ownSheet()},
    'b-saveDrill':()=>{
      const{key,...d}=drill,url=(d.video||'').trim(),video=safeUrl(url)
      if(url&&!video)return ownSheet('Paste the whole link, starting with https://')
      // A shipped drill keeps everything but its video and note.
      if(DRILLS[d.id]){if(save({['d-'+d.id]:{id:d.id,video,note:(d.note||'').trim(),...(d.hidden&&{hidden:true})}})){reread();closeSheet();redraw()}return}
      const id=d.id||slug(d.n||'')
      if(!id)return ownSheet('Give it a name.')
      if(!key&&state.drills[id]&&!state.drills[id].hidden)return ownSheet('There’s already a drill with that name.')
      if(!save({['d-'+id]:cleanDrill({...d,id,video})}))return
      reread();if(draft&&!key)draft.items.push(newItem(id));find='';closeSheet();change()
    },
    'b-hideDrill':()=>{const{key,...d}=drill;if(save({['d-'+d.id]:{...cleanDrill(d),hidden:true}})){reread();closeSheet();redraw()}}
  }
}
export function builderInput(el){
  if(el.id==='b-find'){find=el.value;$('#b-rows').innerHTML=rows()}
  else if(el.id==='b-name'){draft.n=el.value;keep()}
  else if(el.id==='b-note'){const i=draft.items[item];el.value.trim()?i.note=el.value.trim():delete i.note;keep()}
  else if(el.id==='b-dn')drill.n=el.value
  else if(el.id==='b-dv')drill.video=el.value
  else if(el.id==='b-dt')drill.note=el.value
}
