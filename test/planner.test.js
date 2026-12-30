import test from'node:test'
import assert from'node:assert/strict'
import{addDays,daysBetween,weekStart,weekday}from'../src/days.js'
import{readAll}from'../src/records.js'
import{load}from'../src/routines.js'
import{KINDS,armLimit,hasKind,overLimit,planDay,toggleKind,typicalWeek,weekProblems}from'../src/planner.js'

const START='2027-01-04'
const profile=p=>({positions:['C','SS'],hard:2,throwDays:5,...p})
function setup(p){const s=readAll({profile:profile(p)});s.plan=typicalWeek(s);return s}
let at=0
const session=(s,day,id,more)=>({at:++at,day,routine:id,skill:s.routines[id].skill,...load(s.routines[id],s.drills),did:[],...more})
const ids=p=>p.items.map(q=>q.event?'event':q.routine.id),armOf=(s,q)=>q.event?0:load(q.routine,s.drills).arm,legsOf=(s,q)=>q.event?0:load(q.routine,s.drills).legs
const event=(day,more)=>({n:'Showcase',day,len:1,big:true,tests:['sixty'],...more})

test('weekday and week start',()=>{assert.equal(weekday(START),0);assert.equal(weekStart('2027-01-10'),START);assert.equal(addDays('2026-12-31',1),'2027-01-01');assert.equal(daysBetween('2027-03-13','2027-03-15'),2)})
const DAY=n=>addDays(START,n),main=p=>ids(p).filter(i=>!['easy-throw','quick-tee'].includes(i))
test('a typical week: gym then skills on weekdays, a long Saturday, Wednesday and Sunday off',()=>{
  const s=setup(),got=[];for(let i=0;i<7;i++){const p=planDay(s,DAY(i));got.push(ids(p).join());for(const q of p.items)s.sessions.push(session(s,DAY(i),q.routine.id))}
  assert.deepEqual(got,['speed-a,agility,distance-throw,quick-tee','strength-a,full-throw,quick-tee','','speed-b,agility,easy-throw,quick-tee','distance-throw,catching-a,hitting-a,quick-tee','strength-b,full-throw,catching-a,infield-a,hitting-c,quick-tee',''])
})
test('changing one box leaves everything else alone',()=>{
  const s=setup(),was=s.plan.week;was[0]=[{routine:'agility'},{routine:'hitting-b'},{routine:'recovery'}]
  for(const k of KINDS)for(let i=0;i<7;i++){
    const now=toggleKind(was,i,k,s);assert.deepEqual(now.filter((_,n)=>n!==i),was.filter((_,n)=>n!==i));assert.equal(hasKind(now[i],k,s.routines),!hasKind(was[i],k,s.routines))
    for(const other of KINDS)if(other!==k)assert.equal(hasKind(now[i],other,s.routines),hasKind(was[i],other,s.routines))
  }
  assert.deepEqual(toggleKind(was,0,'hitting',s)[0],[{routine:'agility'},{routine:'recovery'}])
})
test('throwing goes distance, velocity, recovery, and velocity turns into recovery past his limit',()=>{
  const s=setup({hard:1}),threw=[];for(let i=0;i<7;i++)for(const q of planDay(s,DAY(i)).items){if(q.routine.skill==='throwing')threw.push(q.routine.id);s.sessions.push(session(s,DAY(i),q.routine.id))}
  assert.deepEqual(threw,['distance-throw','full-throw','easy-throw','distance-throw','easy-throw'])
  const s2=setup({hard:0});s2.sessions=[session(s2,addDays(START,-1),'distance-throw')];assert.ok(ids(planDay(s2,START)).includes('easy-throw'));assert.deepEqual(planDay(s2,START).notes,[])
})
test('his own routine next to a shipped one: each clears itself',()=>{
  const s=setup(),mine=(id,skill)=>{s.routines[id]={id,n:id,skill,mine:true,items:[{drills:['swing-away'],use:'one'}]}};mine('own-hit','hitting');mine('own-throw','throwing')
  s.plan.week[0]=[{routine:'hitting-a'},{routine:'own-hit'},{skill:'throwing'},{routine:'own-throw'}];s.plan.week[1]=[{routine:'quick-tee'}]
  s.sessions.push(session(s,START,'own-throw'));assert.ok(!ids(planDay(s,START)).includes('own-throw'));assert.ok(ids(planDay(s,START)).some(i=>/^(distance|full|easy)-throw/.test(i)))
  s.sessions.push(session(s,START,'own-hit'));assert.ok(!ids(planDay(s,DAY(1))).includes('own-hit'))
})
test('a shipped routine he added doesn’t double up with the row it belongs to',()=>{
  const s=setup();s.plan.week[0]=[{skill:'throwing'},{routine:'full-throw'},{skill:'catching'},{routine:'catching-a'}]
  assert.deepEqual(ids(planDay(s,START)).map(i=>i.split('-')[0]).sort(),['catching','distance']);s.sessions.push(session(s,START,'full-throw'));assert.ok(!ids(planDay(s,START)).some(i=>/throw/.test(i)))
})
test('the cycle waits for him, and a sore arm or a big event skips the long toss too',()=>{
  const s=setup();s.sessions=[session(s,DAY(0),'distance-throw')];assert.ok(ids(planDay(s,DAY(4))).includes('full-throw'))
  const fresh=setup();fresh.checks=[{at:++at,day:DAY(0),v:'sore'}];assert.ok(ids(planDay(fresh,DAY(0))).includes('easy-throw'));fresh.checks=[];fresh.events=[event(DAY(3))];assert.ok(ids(planDay(fresh,DAY(0))).includes('easy-throw'))
  assert.ok(ids(planDay(setup({throwDays:1}),DAY(0))).includes('easy-throw'))
})
test('long toss and hard throwing never land on the same day, whichever comes first',()=>{
  for(const week of[[{skill:'throwing'},{routine:'catching-b'}],[{routine:'catching-b'},{skill:'throwing'}]]){const s=setup();s.plan.week[0]=week;assert.equal(planDay(s,START).items.filter(q=>armOf(s,q)>1).length,1)}
  const s=setup();s.sessions=[session(s,START,'distance-throw')];assert.equal(armLimit(s,START).max,1)
})
test('a pitcher never gets long toss or velocity from the cycle, even with the easy drills off',()=>{
  const s=setup({positions:['P']});s.routines['easy-throw'].items=[];for(let i=0;i<7;i++)assert.ok(planDay(s,DAY(i)).items.every(q=>armOf(s,q)<=1))
})
test('a throwing day put in the week by name still takes its turn in the cycle',()=>{const s=setup();s.plan.week[0]=[{routine:'easy-throw'}];assert.deepEqual(ids(planDay(s,START)),['distance-throw'])})
test('throwing is done for the day once he throws',()=>{for(const id of['easy-throw','full-throw']){const s=setup();s.sessions.push(session(s,START,id));assert.ok(!ids(planDay(s,START)).some(i=>/throw/.test(i)),id)}})
test('making up a missed workout clears it, not today’s short one',()=>{
  const s=setup();s.plan.week=Array.from({length:7},(_,i)=>i?[{routine:'quick-tee'}]:[{routine:'hitting-a'}])
  s.sessions.push(session(s,DAY(3),'hitting-a'));assert.ok(!ids(planDay(s,DAY(4))).includes('hitting-a'))
})
test('missed throwing isn’t made up, and doesn’t hide a missed lift',()=>{
  const s=setup();s.plan.week=[[{skill:'throwing'}],[{routine:'strength-a'}],[],[{routine:'quick-tee'}],[],[],[]];assert.deepEqual(ids(planDay(s,DAY(3))),['strength-a','quick-tee'])
})
test('he can do things out of order without being asked twice',()=>{
  const s=setup();s.sessions.push(session(s,DAY(0),'strength-b'));for(let i=1;i<6;i++)assert.ok(!ids(planDay(s,DAY(i))).includes('strength-b'))
  assert.equal(ids(planDay(s,DAY(3))).includes('speed-b'),true)
})
test('missed work comes back on a day with nothing big, and short daily work doesn’t',()=>{
  const s=setup();s.plan.week[4]=[{routine:'quick-tee'}];const fri=planDay(s,DAY(4))
  assert.deepEqual(ids(fri),['speed-a','quick-tee']);assert.match(fri.items[0].why,/Missed on Monday/)
})
test('missing a short one doesn’t ask for today’s twice',()=>{const s=setup();s.sessions.push(session(s,DAY(1),'quick-tee'));assert.ok(!ids(planDay(s,DAY(1))).includes('quick-tee'))})
test('a missed workout never lands on a day off',()=>assert.deepEqual(ids(planDay(setup(),addDays(START,6))).filter(i=>/speed|strength/.test(i)),[]))
test('pain stops throwing, catching and infield until he says it’s good',()=>{
  const s=setup();s.checks=[{at:++at,day:START,v:'pain'}]
  for(let i=0;i<30;i++){const p=planDay(s,addDays(START,i));assert.ok(p.items.every(q=>!armOf(s,q)&&!['throwing','catching','infield'].includes(q.routine.skill)),ids(p).join());}
  assert.match(planDay(s,START).notes[0].text,/arm pain/)
  s.checks.push({at:++at,day:addDays(START,31),v:'good'});assert.ok(ids(planDay(s,addDays(START,31))).some(i=>/throw/.test(i)))
})
test('not cleared means no throwing',()=>assert.equal(armLimit(setup({cleared:false}),START).max,0))
test('someone who hasn’t been throwing builds up first',()=>assert.match(armLimit(setup({throwDays:1}),START).why,/Build up/))
test('a hard throwing day leaves only easy throwing after it that day',()=>{const s=setup();s.sessions.push(session(s,START,'infield-b'));assert.ok(planDay(s,START).items.every(q=>armOf(s,q)<2))})
test('two hard sessions in one day use up the week',()=>{const s=setup();s.sessions.push(session(s,START,'infield-b'),session(s,START,'full-throw'));assert.equal(armLimit(s,addDays(START,3)).max,1.5)})
test('the days around a big event',()=>{
  const s=setup(),day=addDays(START,12);s.events=[event(day,{len:2})]
  const on=n=>planDay(s,addDays(day,n))
  assert.deepEqual(ids(on(0)),['event']);assert.deepEqual(ids(on(1)),['event']);assert.deepEqual(ids(on(-1)),['tune-up']);assert.deepEqual(ids(on(2)),['recovery'])
  for(const n of[-4,-3,-2])assert.ok(on(n).items.every(q=>armOf(s,q)<2),'no hard throws');assert.ok(on(-2).items.every(q=>legsOf(s,q)<2),'no heavy legs')
  assert.ok(on(-4).items.filter(q=>legsOf(s,q)===2).every(q=>q.light));assert.deepEqual(on(-6).notes.find(n=>n.tests)?.tests,['sixty'])
})
test('a small event only changes the day before and after',()=>{
  const s=setup(),base=setup(),day=addDays(START,12);s.events=[event(day,{big:false})]
  for(const n of[-4,-3,-2])assert.deepEqual(ids(planDay(s,addDays(day,n))),ids(planDay(base,addDays(day,n))));assert.deepEqual(ids(planDay(s,addDays(day,-1))),['tune-up'])
})
test('a routine he builds follows the same rules',()=>{
  const s=setup();s.routines.mine={id:'mine',n:'Coach’s infield',skill:'infield',min:20,items:[{drills:['throws-to-first-game-speed'],use:'one'}]};s.plan.week[0]=[{routine:'mine'}]
  assert.ok(ids(planDay(s,START)).includes('mine'));s.checks=[{at:++at,day:START,v:'sore'}];assert.ok(!ids(planDay(s,START)).includes('mine'))
})

// Thousands of made-up seasons, with an athlete who skips days, does extra hard throwing and gets sore.
function random(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
test('the rules hold in every made-up season',()=>{
  let days=0,hard=0
  for(let seed=1;seed<=1500;seed++){
    const r=random(seed),pick=a=>a[Math.floor(r()*a.length)]
    const s=setup({positions:pick([['C','SS'],['SS'],['CF'],['1B','C'],['P','3B'],['P']]),hard:pick([0,1,2]),throwDays:pick([2,5,6])})
    for(let n=Math.floor(r()*12);n;n--)s.plan.week=toggleKind(s.plan.week,Math.floor(r()*7),pick(KINDS),s)
    s.events=Array.from({length:Math.floor(r()*4)},()=>event(addDays(START,Math.floor(r()*45)),{len:pick([1,1,2,4]),big:r()<.6}))
    for(let i=0;i<42;i++){
      const day=addDays(START,i),p=planDay(s,day),limit=armLimit(s,day),where=`seed ${seed}, ${day}: ${ids(p).join()}`;days++
      const arms=p.items.map(q=>armOf(s,q)),hardOn=[...new Set([...s.sessions.filter(q=>q.arm===2).map(q=>q.day),...s.events.flatMap(e=>Array.from({length:e.len},(_,k)=>addDays(e.day,k)))])].filter(d=>d<=day)
      assert.ok(arms.every(a=>a<=limit.max),'over the arm limit. '+where);assert.ok(arms.filter(a=>a===2).length<=1,'two hard throws. '+where)
      if(arms.includes(2)){
        hard++
        assert.ok(!hardOn.includes(day)&&!hardOn.includes(addDays(day,-1)),'hard two days running. '+where)
        assert.ok(hardOn.filter(d=>d>=weekStart(day)).length<Math.min(2,s.profile.hard),'too many this week. '+where)
        assert.ok(!s.events.some(e=>e.big&&daysBetween(day,e.day)>=0&&daysBetween(day,e.day)<=4),'too close to the event. '+where)
      }
      const legs=p.items.filter(q=>legsOf(s,q)===2)
      if(legs.length){
        const on=n=>s.sessions.filter(q=>q.legs===2&&q.day===addDays(day,-n))
        assert.ok(!(on(1).length&&on(2).length),'third leg day. '+where);assert.ok(!legs.some(q=>on(1).some(y=>y.skill===q.routine.skill)),'same legs two days running. '+where)
        assert.ok(!s.events.some(e=>e.big&&daysBetween(day,e.day)>=0&&daysBetween(day,e.day)<=2),'legs too close. '+where)
      }
      assert.equal(new Set(ids(p)).size,p.items.length,'same thing twice. '+where)
      for(const q of p.items)if(q.routine&&r()<.75)s.sessions.push(session(s,day,q.routine.id,r()<.06?{feel:pick(['tired','sore','pain'])}:r()<.3?{feel:'good'}:{}))
      if(r()<.05)s.sessions.push(session(s,day,'full-throw'))
      if(r()<.2)s.checks.push({at:++at,day,v:'good'})
    }
  }
  assert.ok(hard>1000,`only ${hard} hard days suggested in ${days}`)
})
test('the typical week is easy on his legs, with a row for each position he plays',()=>{
  const rows=(...positions)=>{const s=setup({positions});assert.deepEqual(weekProblems(s.plan,s),[]);return Object.fromEntries(KINDS.map(k=>[k,s.plan.week.filter(d=>hasKind(d,k,s.routines)).length]).filter(([,n])=>n))}
  const always={speed:2,strength:2,throwing:5,hitting:2,daily:5}
  assert.deepEqual(rows('C','SS'),{...always,catching:2,infield:1});assert.deepEqual(rows('2B','3B'),{...always,infield:2});assert.deepEqual(rows('CF','1B'),{...always,outfield:2,firstbase:1});assert.deepEqual(rows('P'),{...always,pitching:2})
})
test('a pitcher only gets easy throwing here, since his bullpens are hard',()=>{
  const s=setup({positions:['P']}),threw=[];for(let i=0;i<7;i++)for(const q of planDay(s,DAY(i)).items)if(q.routine.skill==='throwing')threw.push(q.routine.id)
  assert.deepEqual(threw,Array(5).fill('easy-throw'))
})
test('no hard throwing on a bullpen day, and none for a pitcher whose week has no bullpens',()=>{
  const s=setup({positions:['P','C']});s.plan.week=Array.from({length:7},()=>[{skill:'pitching'},{skill:'throwing'},{routine:'catching-b'},{routine:'infield-b'}]);for(let i=0;i<7;i++)assert.ok(planDay(s,DAY(i)).items.every(q=>armOf(s,q)<2))
  s.plan.week=Array.from({length:7},()=>[{skill:'throwing'}]);assert.deepEqual(ids(planDay(s,START)),['easy-throw'])
})
test('work with no workouts yet doesn’t get in the way',()=>{
  const s=setup({positions:['P','CF']});s.plan.week=[[{routine:'strength-a'}],[{skill:'pitching'},{skill:'outfield'}],[],[],[],[],[]];assert.deepEqual(weekProblems(s.plan,s),[]);assert.deepEqual(ids(planDay(s,DAY(1))),['strength-a'])
})
test('pain stops every kind of position work there is',()=>{for(const p of['C','SS']){const s=setup({positions:[p]});s.checks=[{at:++at,day:DAY(4),v:'pain'}];assert.deepEqual(main(planDay(s,DAY(4))),['hitting-a'])}})
test('daily hitting stands on its own next to a full session',()=>{
  const s=setup();s.plan.week[0]=[{routine:'hitting-a'},{routine:'quick-tee'}];assert.deepEqual(ids(planDay(s,START)),['hitting-a','quick-tee'])
  s.sessions.push(session(s,START,'hitting-a'));assert.deepEqual(ids(planDay(s,START)),['quick-tee'])
})
test('finishing a planned hitting day doesn’t bring up a missed workout',()=>{
  const s=setup(),day=addDays(START,1);s.plan.week[1]=[{routine:'hitting-a'}];s.sessions.push(session(s,day,'hitting-a'));assert.ok(!ids(planDay(s,day)).includes('speed-a'))
})
test('easy hitting doesn’t use up a planned hitting day',()=>{
  const s=setup(),day=START;s.plan.week[0]=[{routine:'hitting-b'},{routine:'quick-tee'}]
  s.sessions.push(session(s,day,'quick-tee'));assert.ok(ids(planDay(s,day)).includes('hitting-b'))
  s.sessions.push(session(s,day,'hitting-c'));assert.ok(!ids(planDay(s,day)).some(i=>/hitting|tee/.test(i)))
})
test('routines he built follow the arm rules too',()=>{
  const s=setup(),own=(skill,drills,more)=>({id:'mine',skill,mine:true,items:drills.map(d=>({drills:[d],use:'one'})),...more}),hard=Object.values(s.drills).find(d=>d.arm===2).id,lift=Object.values(s.drills).find(d=>d.skill==='strength').id
  assert.ok(overLimit(s,START,own('strength',[lift,lift,hard]))===null===(armLimit(s,START).max===2))
  s.checks=[{at:++at,day:START,v:'sore'}];assert.equal(overLimit(s,START,own('strength',[lift,lift,hard])).max,1);assert.equal(overLimit(s,START,own('infield',['wall-ball'])),null)
  s.checks=[{at:++at,day:START,v:'pain'}];assert.ok(overLimit(s,START,own('strength',[lift,lift,'wall-ball'])));assert.equal(overLimit(s,START,own('strength',[lift])),null)
  s.routines.mine=own('strength',[lift,lift,'wall-ball']);s.plan.week[0]=[{routine:'mine'}];assert.ok(!ids(planDay(s,START)).includes('mine'))
})
test('his own day can be swapped in for the usual one',()=>{
  const own=(skill,...drills)=>({['r-'+skill+'-own']:{id:skill+'-own',on:[],added:drills}}),s=readAll({profile:profile(),...own('strength','goblet-squat'),...own('throwing','boxers','on-top-from-70')}),was=typicalWeek(s).week
  const week=toggleKind(toggleKind(was,1,'strength',s,'strength-own'),0,'throwing',s,'throwing-own');s.plan={week}
  assert.deepEqual(week[1].map(e=>e.routine||e.skill),['strength-own','throwing','quick-tee']);assert.deepEqual(week.slice(2),was.slice(2))
  assert.ok(ids(planDay(s,DAY(1))).includes('strength-own'));assert.ok(ids(planDay(s,START)).includes('throwing-own'))
  s.sessions=[session(s,START,'throwing-own',{arm:1})];assert.ok(ids(planDay(s,DAY(1))).includes('distance-throw'),'the cycle carries on from where it was')
  s.sessions=[];s.checks=[{at:1,day:START,v:'sore'}];const sore=ids(planDay(s,START));assert.ok(sore.includes('easy-throw')&&!sore.includes('throwing-own'))
})
test('an empty day of his own is never suggested',()=>{const s=setup();s.plan.week[1]=[{routine:'strength-own'}];assert.deepEqual(ids(planDay(s,DAY(1))),['strength-a'])})
