import test from'node:test'
import assert from'node:assert/strict'
import{addDays,daysBetween,weekStart,weekday}from'../src/days.js'
import{readAll}from'../src/records.js'
import{load,usable}from'../src/routines.js'
import{amountOf,armLimit,designWeek,minutesOf,overLimit,planDay,setAmount,weekProblems}from'../src/planner.js'

const GEAR=['gym','tee','net','feeder','ladder','cones','wall','field'],START='2027-01-04'
const profile=p=>({positions:['C','SS'],days:[90,90,0,90,90,180,0],gear:GEAR,partner:'sometimes',hard:2,throwDays:5,...p})
function setup(p){const s=readAll({profile:profile(p)});s.plan=designWeek(s);return s}
let at=0
const session=(s,day,id,more)=>({at:++at,day,routine:id,skill:s.routines[id].skill,...load(s.routines[id],s.drills),did:[],...more})
const ids=p=>p.items.map(q=>q.event?'event':q.routine.id),armOf=(s,q)=>q.event?0:load(q.routine,s.drills).arm,legsOf=(s,q)=>q.event?0:load(q.routine,s.drills).legs
const event=(day,more)=>({n:'Showcase',day,len:1,big:true,tests:['sixty'],...more})

test('weekday and week start',()=>{assert.equal(weekday(START),0);assert.equal(weekStart('2027-01-10'),START);assert.equal(addDays('2026-12-31',1),'2027-01-01');assert.equal(daysBetween('2027-03-13','2027-03-15'),2)})
const DAY=n=>addDays(START,n),main=p=>ids(p).filter(i=>!['easy-throw','quick-tee'].includes(i))
test('a typical week: 90 minute days, gym then skills, and a long Saturday',()=>{
  const s=setup(),got=[];for(let i=0;i<7;i++){const p=planDay(s,DAY(i));got.push(ids(p).join());for(const q of p.items)s.sessions.push(session(s,DAY(i),q.routine.id))}
  assert.deepEqual(got,['speed-a,agility,easy-throw,quick-tee','strength-a,easy-throw,quick-tee','','speed-b,agility,easy-throw,quick-tee','easy-throw,infield-a,hitting-c,quick-tee','strength-b,full-throw,catching-a,hitting-a,quick-tee',''])
  s.plan.week.forEach((d,i)=>assert.ok(Math.abs(minutesOf(d,s.routines)-s.profile.days[i])<=15,`day ${i}`))
})
test('changing one box leaves everything else alone',()=>{
  const s=setup(),was=s.plan.week;was[0]=[{routine:'agility'},{routine:'hitting-b'},{routine:'recovery'}]
  const now=setAmount(was,3,'strength',1,s);assert.deepEqual(now.filter((_,i)=>i!==3),was.filter((_,i)=>i!==3));assert.deepEqual(now[3].map(e=>e.routine),['speed-b','agility','strength-a','easy-throw','quick-tee'])
  assert.deepEqual(setAmount(was,0,'hitting',0,s)[0],[{routine:'agility'},{routine:'recovery'}])
  assert.deepEqual(setAmount(setAmount(was,5,'fielding',0,s),5,'fielding',2,s)[5].filter(e=>e.skill).map(e=>e.skill).sort(),['catching','infield'])
})
test('making up a missed workout clears it, not today’s short one',()=>{
  const s=setup();s.plan.week=Array.from({length:7},(_,i)=>i?[{routine:'quick-tee'}]:[{routine:'hitting-a'}])
  s.sessions.push(session(s,DAY(3),'hitting-a'));assert.ok(!ids(planDay(s,DAY(4))).includes('hitting-a'))
})
test('an easy throw only clears its own day',()=>{
  const s=setup({throwDays:0});s.plan.week[0]=[{routine:'full-throw'}];s.plan.week[1]=[{routine:'easy-throw'}];s.sessions.push(session(s,DAY(0),'easy-throw'));assert.ok(ids(planDay(s,DAY(1))).includes('easy-throw'))
})
test('a missed throw his arm isn’t ready for doesn’t hide a missed lift',()=>{
  const s=setup({throwDays:0});s.plan.week=[[{routine:'full-throw'}],[{routine:'strength-a'}],[],[{routine:'easy-throw'}],[],[],[]];assert.deepEqual(ids(planDay(s,DAY(3))),['strength-a','easy-throw'])
})
test('he can do things out of order without being asked twice',()=>{
  const s=setup();s.sessions.push(session(s,DAY(0),'strength-b'));for(let i=1;i<6;i++)assert.ok(!ids(planDay(s,DAY(i))).includes('strength-b'))
  assert.equal(ids(planDay(s,DAY(3))).includes('speed-b'),true)
})
test('missed work comes back on a day with nothing big, and short daily work doesn’t',()=>{
  const s=setup();s.plan.week[4]=[{routine:'easy-throw'}];const fri=planDay(s,DAY(4))
  assert.deepEqual(ids(fri),['speed-a','easy-throw']);assert.match(fri.items[0].why,/Missed on Monday/)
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
test('two hard sessions in one day use up the week',()=>{const s=setup();s.sessions.push(session(s,START,'infield-b'),session(s,START,'full-throw'));assert.equal(armLimit(s,addDays(START,3)).max,1)})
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
    const r=random(seed),pick=a=>a[Math.floor(r()*a.length)],some=(a,p)=>a.filter(()=>r()<p)
    const s=setup({positions:pick([['C','SS'],['SS'],['CF'],['1B','C'],['P','3B']]),days:Array.from({length:7},()=>pick([0,30,60,90,90,180])),perWeek:{strength:pick([0,1,2,3]),speed:pick([0,1,2,3]),throwing:pick([3,5,7]),hitting:pick([0,2,4]),daily:pick([0,3,7]),fielding:pick([0,2,5])},gear:some(GEAR,.7),partner:pick(['usually','sometimes','never']),hard:pick([0,1,2]),throwDays:pick([2,5,6])})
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
      for(const q of p.items)if(!q.event&&!q.routine.event)assert.ok(usable(q.routine,s.profile,s.drills),'can’t do it with what he has. '+where)
      for(const q of p.items)if(q.routine&&r()<.75)s.sessions.push(session(s,day,q.routine.id,r()<.06?{feel:pick(['tired','sore','pain'])}:r()<.3?{feel:'good'}:{}))
      if(r()<.05)s.sessions.push(session(s,day,'full-throw'))
      if(r()<.2)s.checks.push({at:++at,day,v:'good'})
    }
  }
  assert.ok(hard>1000,`only ${hard} hard days suggested in ${days}`)
})
test('a week has everything he asked for, on days he’s open',()=>{
  for(let b=1;b<128;b++)for(const perWeek of[{strength:2,speed:1,throwing:5,hitting:2,daily:3,fielding:2},{strength:3,speed:2,throwing:7,hitting:4,daily:7,fielding:4},{strength:0,speed:3,throwing:0,hitting:0,daily:1,fielding:0}]){
    const days=Array.from({length:7},(_,i)=>b>>i&1?90:0),open=days.filter(Boolean).length,work=Math.min(6,open),s=setup({days,perWeek}),on=k=>s.plan.week.filter(d=>amountOf(d,k,s.routines)).length
    const most={strength:work,speed:work,hitting:work,throwing:open,daily:open};for(const k in most)assert.equal(on(k),Math.min(perWeek[k],most[k]),`${b} ${k}`)
    assert.equal(s.plan.week.reduce((t,d)=>t+amountOf(d,'fielding',s.routines),0),Math.min(perWeek.fielding,work*2));s.plan.week.forEach((d,i)=>assert.ok(!d.length||days[i]))
  }
})
test('a stand-in for gear he lacks clears the workout it stood in for',()=>{
  const tee=setup({gear:['tee','net'],partner:'never'});tee.plan.week=[[{routine:'hitting-b'}],[{routine:'quick-tee'}],[],[],[],[{routine:'hitting-a'}],[]]
  const got=ids(planDay(tee,START));assert.match(got[0],/hitting-[ac]/);tee.sessions.push(session(tee,START,got[0]))
  assert.deepEqual(ids(planDay(tee,START)),[]);assert.deepEqual(ids(planDay(tee,DAY(1))),['quick-tee'])
  const net=setup({gear:['net'],partner:'never'});net.plan.week[0]=[{routine:'full-throw'}];assert.deepEqual(ids(planDay(net,START)),['easy-throw'])
  net.sessions.push(session(net,START,'easy-throw'));assert.deepEqual(ids(planDay(net,START)),[])
})
test('a missed full throw replaces that day’s easy one',()=>{
  const s=setup();s.plan.week=[[{routine:'full-throw'}],[],[{routine:'easy-throw'}],[],[],[],[]];assert.deepEqual(ids(planDay({...s,profile:{...s.profile,days:Array(7).fill(90)}},DAY(2))),['full-throw'])
})
test('daily hitting stands on its own next to a full session',()=>{
  const s=setup();s.plan.week[0]=[{routine:'hitting-a'},{routine:'quick-tee'}];assert.deepEqual(ids(planDay(s,START)),['hitting-a','quick-tee'])
  s.sessions.push(session(s,START,'hitting-a'));assert.deepEqual(ids(planDay(s,START)),['quick-tee'])
})
test('his legs get a break whenever his days allow it',()=>{
  const legs=p=>weekProblems(setup(p).plan,setup(p)).filter(q=>/legs|between/.test(q)),off=n=>Array.from({length:7},(_,i)=>i===n?0:90)
  for(let n=0;n<7;n++)for(const[strength,speed]of[[2,1],[2,2],[3,1],[3,2]])assert.deepEqual(legs({days:off(n),perWeek:{strength,speed}}),[],`${n} ${strength} ${speed}`)
  for(let b=1;b<128;b++)assert.deepEqual(legs({days:Array.from({length:7},(_,i)=>b>>i&1?60:0),perWeek:{strength:1,speed:1}}),[],`${b}`)
})
test('a workout softened to one he already did isn’t suggested again',()=>{
  const s=setup({throwDays:0});s.plan.week[0]=[{routine:'full-throw'}];assert.ok(ids(planDay(s,START)).includes('easy-throw'))
  s.sessions.push(session(s,START,'easy-throw'));assert.ok(!ids(planDay(s,START)).some(i=>/throw/.test(i)))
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
