// Progress: his test numbers, lifts and counts, how each has changed, and every workout he's logged.
import{addDays,dayOf,weekStart}from'./days.js'
import{numbers,trained}from'./history.js'
import{METRICS}from'./records.js'
import{$,button,esc,sheet,shortDay,tabs,topBar}from'./ui.js'

export const HOW={exit:'Best off a tee',bat:'From a bat sensor',hand:'From a bat sensor',infield:'Across the diamond',outfield:'With a crow hop',catcher:'Throw to second',pitch:'Fastball off the mound',broad:'Best of three'}
/** The numbers worth asking this athlete for. */
export const metricsFor=({positions})=>Object.keys(METRICS).filter(k=>{
  const plays=list=>positions.some(p=>list.includes(p))
  return k==='infield'?plays(['1B','2B','3B','SS']):k==='outfield'?plays(['LF','CF','RF']):k==='catcher'||k==='pop'?plays(['C']):k==='pitch'?plays(['P']):true
})
export const toNumber=text=>parseFloat(String(text).replace(',','.'))
/** What's wrong with a typed number, or nothing. */
export function numberProblem(metric,text){
  const m=METRICS[metric],v=toNumber(text)
  if(!(v>=m.min&&v<=m.max))return`${m.n} should be ${m.min} to ${m.max} ${m.u}.`
}

const date=day=>shortDay(day,{month:'short',day:'numeric',year:'numeric'})
function changed(list,m){
  if(list.length<2)return date(list[0].day)
  const by=+(list.at(-1).v-list[0].v).toFixed(2),better=m.low?by<0:by>0
  return by?`<span class="${better?'better':''}">${by>0?'+':'−'}${Math.abs(by)} ${m.u}</span> since ${date(list[0].day)}`:`Same as ${date(list[0].day)}`
}
// One number: how it has gone, with the latest beside its name.
const plot=(act,k,m,list)=>button(act,k,`<span class="today"><b>${esc(m.n)}<small>${changed(list,m)}</small></b><span class="latest">${list.at(-1).v} <small>${esc(m.u)}</small></span></span>${chart(list,m)}`,{cls:'plot'})
const FEEL={u:'',ends:['1 worn out','5 great']}
/** The last 30 days of the check-in's 1 to 5. Single days jump around, so the words give the week's average. */
export function feelPlot({checkIns},n='How you feel'){
  const list=Object.values(checkIns).filter(c=>c.feel&&c.day>addDays(dayOf(),-30)).map(c=>({day:c.day,v:+c.feel})).sort((a,b)=>a.day<b.day?-1:1)
  const lately=list.filter(q=>q.day>addDays(dayOf(),-7)),mean=lately.reduce((t,q)=>t+q.v,0)/lately.length
  return list.length?`<div class="plot"><span class="today"><b>${n}<small>${lately.length?'Average, last 7 days':'Nothing in the last 7 days'}</small></b>${lately.length?`<span class="latest">${+mean.toFixed(1)} <small>of 5</small></span>`:''}</span>${chart(list,{...FEEL,n})}</div>`:''
}
/** A chart for each test number he has, and a button for each he could add. */
export function numberPlots(state){
  const tested=Object.keys(METRICS).filter(k=>numbers(state,k).length),rest=metricsFor(state.profile).filter(k=>!tested.includes(k))
  return`${tested.map(k=>plot('metric',k,METRICS[k],numbers(state,k))).join('')}${rest.length?`<div class="chips" style="margin-top:12px">${rest.map(k=>button('metric',k,'+ '+METRICS[k].n)).join('')}</div>`:''}`
}
const FEW=5
let shownLog=20,allWork=false
export function progressPage(state){
  const{sessions}=state
  const week=sessions.filter(s=>s.day>=weekStart(dayOf())),mins=week.reduce((t,s)=>t+(s.min||0),0),work=trained(state)
  return{
    head:topBar(dayOf(),state.profile.photo),
    view:`<h1>Progress</h1><p class="soft">${week.length} workout${week.length===1?'':'s'}${mins?`, ${mins} min`:''} this week</p>
    ${numberPlots(state)}
    ${feelPlot(state)}
    <h2>In your workouts</h2>${work.length?(allWork?work:work.slice(0,FEW)).map(q=>plot('trend',q.id,q,q.list)).join('')+(work.length>FEW&&!allWork?button('allWork','',`Show all ${work.length}`,{cls:'alt wide'}):''):'<p class="soft">Lifts and anything you count show up here once you log them.</p>'}
    <h2>Log</h2>${sessions.length?sessions.toReversed().slice(0,shownLog).map(s=>button('session',s.key,`<b>${esc(s.n)}<small>${shortDay(s.day)}</small></b><span class="soft">${s.min?s.min+' min':''}</span>`,{cls:'today'})).join('')+(sessions.length>shownLog?button('logMore','','Show more',{cls:'alt wide'}):''):'<p class="soft">Finished workouts are listed here.</p>'}`,
    foot:tabs('progress')
  }
}

function chart(list,m){
  // One day of numbers has no trend to draw.
  if(list[0]?.day===list.at(-1)?.day)return''
  const at=q=>Date.parse(q.day),from=at(list[0]),span=at(list.at(-1))-from
  const vs=list.map(q=>q.v),[lo,hi]=m.ends?[1,5]:[Math.min(...vs),Math.max(...vs)]
  const xy=q=>[72+(at(q)-from)/span*240,hi===lo?60:104-(q.v-lo)/(hi-lo)*80].map(n=>n.toFixed(1))
  return`<svg class="chart" viewBox="0 0 320 136" role="img" aria-label="${esc(m.n)} from ${list[0].v} to ${list.at(-1).v} ${m.u}"><path class="rule" d="M64 24H320M64 104H320"/><text x="0" y="28">${m.ends?.[1]??`${hi} ${m.u}`}</text>${hi===lo?'':`<text x="0" y="108">${m.ends?.[0]??`${lo} ${m.u}`}</text>`}<polyline points="${list.map(xy).join(' ')}"/>${list.map(q=>{const[x,y]=xy(q);return`<circle cx="${x}" cy="${y}" r="4.5"/>`}).join('')}<text x="64" y="130">${date(list[0].day)}</text><text x="320" y="130" text-anchor="end">${date(list.at(-1).day)}</text></svg>`
}
const FROM={setup:'From setup',practice:'From a workout'}
function metricSheet(state,k){
  const m=METRICS[k],list=numbers(state,k),best=list.length&&(m.low?Math.min:Math.max)(...list.map(q=>q.v))
  sheet(`<h1>${m.n}</h1><p class="soft">${HOW[k]||'Lower is better'}${list.length?`. Your best: ${best} ${m.u}`:''}</p>${chart(list,m)}
  <h2>Add a number</h2><div class="add"><input id="metric-v" inputmode="decimal" placeholder="${m.u}" autocomplete="off" aria-label="${m.n} in ${m.u}"><input id="metric-day" type="date" value="${dayOf()}" max="${dayOf()}" aria-label="Date"></div><p class="note warn" id="metric-bad" hidden></p>
  <div class="stk">${button('metricSave',k,'Save',{cls:'go'})}${button('close','','Close')}</div>
  ${list.length?`<h2>History</h2>${list.toReversed().map(q=>`<div class="past"><b>${q.v} ${m.u}</b><span class="soft">${date(q.day)}${FROM[q.how]?`<small>${FROM[q.how]}</small>`:''}</span>${q.key?button('metricDrop',k+':'+q.key,'Delete',{aria:`Delete ${q.v} ${m.u}, ${date(q.day)}`}):''}</div>`).join('')}`:''}`)
}
function trendSheet(state,id){
  const q=trained(state).find(q=>q.id===id),best=Math.max(...q.list.map(p=>p.v))
  sheet(`<h1>${esc(q.n)}</h1><p class="soft">${q.u==='lb'?'Heaviest set each time. ':''}Your best: ${best} ${esc(q.u)}</p>${chart(q.list,q)}<h2>History</h2>${q.list.toReversed().map(p=>`<div class="past"><b>${p.v} ${q.u==='lb'?'lb':''}</b><span class="soft">${date(p.day)}</span></div>`).join('')}<div class="stk">${button('close','','Close',{cls:'alt'})}</div>`)
}
export const metricsActions=({state,save,redraw})=>{
  const refresh=k=>{redraw();metricSheet(state(),k)}
  return{
    metric:k=>metricSheet(state(),k),trend:id=>trendSheet(state(),id),logMore:()=>{shownLog+=40;redraw()},allWork:()=>{allWork=true;redraw()},
    metricSave:k=>{
      const text=$('#metric-v').value,day=$('#metric-day').value,bad=numberProblem(k,text)||(!day||day>dayOf()?'Pick today or an earlier day.':'')
      if(bad){$('#metric-bad').textContent=bad;$('#metric-bad').hidden=false;return}
      if(save({['m-'+Date.now()]:{metric:k,v:toNumber(text),day,at:Date.now(),how:'test'}}))refresh(k)
    },
    metricDrop:v=>{const[k,key]=v.split(':'),q=state().readings.find(r=>r.key===key);sheet(`<h1>Delete ${q.v} ${METRICS[k].u}?</h1><p class="soft">From ${date(q.day)}.</p><div class="stk">${button('metricDropYes',v,'Delete',{cls:'alt'})}${button('metric',k,'Keep it')}</div>`)},
    metricDropYes:v=>{const[k,key]=v.split(':');if(save({[key]:null}))refresh(k)}
  }
}
