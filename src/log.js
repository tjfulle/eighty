// Fixing a finished workout, in his app and on the coach's page.
import{dayOf,daysBetween}from'./days.js'
import{FEELS}from'./records.js'
import{$,button,closeSheet,esc,pickField,sheet,shortDay}from'./ui.js'

export const whenFields=(day,min)=>`<div class="two"><div><h2>Date</h2>${pickField('date',day,'Date',`id="s-day" max="${dayOf()}"`)}</div><div><h2>Minutes</h2><input id="s-min" inputmode="numeric" value="${min||''}" placeholder="–" aria-label="Minutes"></div></div><p class="note warn" id="s-bad" hidden></p>`
const complain=why=>{$('#s-bad').textContent=why;$('#s-bad').hidden=false;$('#s-bad').scrollIntoView({block:'center'})}
/** The date and minutes typed in, or nothing, with the reason on screen. */
export function readWhen(){
  const day=$('#s-day').value,text=$('#s-min').value.trim(),min=Math.round(+text)
  if(!day||day>dayOf())return complain('Pick today or an earlier day.')
  if(text&&!(min>=1&&min<=600))return complain('Minutes should be 1 to 600.')
  return{day,min:text?min:undefined}
}

// Each box is named by where its number goes: drill, then a set and w or r, or count or num.
const box=(at,v,label)=>`<input data-fix="${at}" inputmode="decimal" value="${v??''}" placeholder="–" aria-label="${esc(label)}">`
function drillFields(e,i){
  const lifted=(e.sets||[]).map((q,j)=>q===true?'':`<div class="set fix"><span>${q.warm?'Warm':j+1}</span>${box(`${i}.${j}.w`,q.w,`${e.n}, set ${j+1}, pounds`)}${box(`${i}.${j}.r`,q.r,`${e.n}, set ${j+1}, reps`)}</div>`).join('')
  const single=['count','num'].filter(k=>e[k]!==undefined).map(k=>`<div class="set fix one"><span>${k==='count'?'Count':'Best'}</span>${box(`${i}.${k}`,e[k],e.n)}</div>`).join('')
  return lifted||single?`<h2>${esc(e.n)}</h2>${lifted&&'<div class="set head fix"><span>Set</span><span>lb</span><span>Reps</span></div>'}${lifted}${single}`:''
}
/** What he did with the numbers typed in, or nothing if one is off. A set with both boxes empty goes away. */
function readDrills(did){
  const out=structuredClone(did)
  for(const el of document.querySelectorAll('[data-fix]')){
    const text=el.value.trim(),v=text?+text:null,at=el.dataset.fix.split('.')
    if(text&&!(v>=0&&v<=2000)){el.focus();return complain(`Check ${el.ariaLabel}.`)}
    if(at.length===3)out[at[0]].sets[at[1]][at[2]]=v
    else if(v===null)delete out[at[0]][at[1]]
    else out[at[0]][at[1]]=v
  }
  return out.map(e=>e.sets?{...e,sets:e.sets.filter(q=>q===true||q.w!==null||q.r!==null)}:e)
}

function editSheet(q){
  sheet(`<h1>${esc(q.n)}</h1>${whenFields(q.day,q.min)}${q.arm?`<h2>Arm after</h2><select id="s-feel" aria-label="Arm after"><option value="">–</option>${FEELS.map(f=>`<option value="${f}" ${f===q.feel?'selected':''}>${f[0].toUpperCase()+f.slice(1)}</option>`).join('')}</select>`:''}${q.did.map(drillFields).join('')}<div class="stk">${button('logSave',q.key,'Save',{cls:'go'})}${button('logDrop',q.key,'Delete this workout',{cls:'alt'})}${button('close','','Cancel')}</div>`)
}
export function logActions({state,save,redraw}){
  const find=key=>state().sessions.find(q=>q.key===key),put=records=>{if(save(records)){closeSheet();redraw()}}
  return{
    logEdit:key=>editSheet(find(key)),
    logSave:id=>{
      const{key,min,feel,...q}=find(id),when=readWhen(),did=when&&readDrills(q.did),arm=$('#s-feel')?$('#s-feel').value:feel
      // Keeps the time of day, so workouts on the same day stay in order.
      if(did)put({[key]:{...q,day:when.day,at:q.at+864e5*daysBetween(q.day,when.day),...(when.min&&{min:when.min}),...(arm&&{feel:arm}),did}})
    },
    logDrop:key=>{const q=find(key);sheet(`<h1>Delete ${esc(q.n)}?</h1><p class="soft">From ${shortDay(q.day)}. This can’t be undone.</p><div class="stk">${button('logDropYes',key,'Delete',{cls:'alt'})}${button('logEdit',key,'Keep it')}</div>`)},
    logDropYes:key=>put({[key]:null})
  }
}
