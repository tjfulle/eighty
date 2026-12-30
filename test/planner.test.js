import test from'node:test'
import assert from'node:assert/strict'
import{addDays,daysBetween,weekStart,weekday}from'../src/days.js'
import{readAll}from'../src/records.js'
import{load,usable}from'../src/routines.js'
import{armLimit,designWeek,overLimit,planDay,weekProblems}from'../src/planner.js'

const GEAR=['gym','tee','net','feeder','ladder','cones','wall','field'],START='2027-01-04'
const profile=p=>({positions:['C','SS'],days:[60,60,60,60,60,60,0],goals:['speed','strength'],gear:GEAR,partner:'sometimes',season:'off',dailyHitting:true,dailyThrowing:true,hard:2,throwDays:5,...p})
function setup(p){const s=readAll({profile:profile(p)});s.plan=designWeek(s);return s}
let at=0
const session=(s,day,id,more)=>({at:++at,day,routine:id,skill:s.routines[id].skill,...load(s.routines[id],s.drills),did:[],...more})
const ids=p=>p.items.map(q=>q.event?'event':q.routine.id),armOf=(s,q)=>q.event?0:load(q.routine,s.drills).arm,legsOf=(s,q)=>q.event?0:load(q.routine,s.drills).legs
const event=(day,more)=>({n:'Showcase',day,len:1,big:true,tests:['sixty'],...more})

test('weekday and week start',()=>{assert.equal(weekday(START),0);assert.equal(weekStart('2027-01-10'),START);assert.equal(addDays('2026-12-31',1),'2027-01-01');assert.equal(daysBetween('2027-03-13','2027-03-15'),2)})
test('a fresh athlete gets the week he designed',()=>{
  const s=setup(),got=[];for(let i=0;i<7;i++){const d=addDays(START,i),p=planDay(s,d);got.push(ids(p)[0]);for(const q of p.items)s.sessions.push(session(s,d,q.routine.id))}
  assert.deepEqual(got,['speed-a','strength-b','catching-a','speed-b','strength-a','infield-a','easy-throw'])
})
test('he can do things out of order without being asked twice',()=>{
  const s=setup();s.sessions.push(session(s,START,'strength-b'))
  assert.ok(!ids(planDay(s,START)).includes('strength-b'));const tue=ids(planDay(s,addDays(START,1)));assert.ok(!tue.includes('strength-b'));assert.ok(tue.includes('speed-a'),'Monday’s missed speed moves to the open day')
})
test('a missed workout never lands on a day off',()=>assert.deepEqual(ids(planDay(setup(),addDays(START,6))).filter(i=>/speed|strength/.test(i)),[]))
test('pain stops throwing, catching and infield until he says it’s good',()=>{
  const s=setup();s.checks=[{at:++at,day:START,v:'pain'}]
  for(let i=0;i<30;i++){const p=planDay(s,addDays(START,i));assert.ok(p.items.every(q=>!armOf(s,q)&&!['throwing','catching','infield'].includes(q.routine.skill)),ids(p).join());}
  assert.match(planDay(s,START).notes[0].text,/arm pain/)
  s.checks.push({at:++at,day:addDays(START,30),v:'good'});assert.ok(ids(planDay(s,addDays(START,30))).some(i=>/throw/.test(i)))
})
test('not cleared means no throwing',()=>assert.equal(armLimit(setup({cleared:false}),START).max,0))
test('someone who hasn’t been throwing builds up first',()=>assert.match(armLimit(setup({throwDays:1}),START).why,/Build up/))
test('a hard throwing day leaves only easy throwing after it that day',()=>{const s=setup();s.sessions.push(session(s,START,'infield-b'));assert.ok(planDay(s,START).items.every(q=>armOf(s,q)<2))})
test('full throwing and hitting only go on days with room, one at a time',()=>{
  const s=setup(),easy=['easy-throw','quick-tee'],full=[]
  for(let i=0;i<28;i++){
    const d=addDays(START,i),p=planDay(s,d),main=p.items.filter(q=>!['throwing','hitting'].includes(q.routine.skill)),big=p.items.filter(q=>['throwing','hitting'].includes(q.routine.skill)&&!easy.includes(q.routine.id))
    assert.ok(big.length<=1);if(big.length){full.push(big[0].routine.skill);assert.ok(main.reduce((t,q)=>t+q.routine.min,0)<=50,ids(p).join());assert.ok(s.profile.days[i%7])}
    assert.ok(p.items.reduce((t,q)=>t+q.routine.min,0)<=95,ids(p).join())
    for(const q of p.items)s.sessions.push(session(s,d,q.routine.id))
  }
  assert.ok(full.filter(k=>k==='throwing').length>=3&&full.filter(k=>k==='hitting').length>=4,full.join())
})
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
    const s=setup({positions:pick([['C','SS'],['SS'],['CF'],['1B','C'],['P','3B']]),days:Array.from({length:7},()=>pick([0,30,60,60,90])),goals:some(['speed','strength','hitting','arm','defense'],.4),gear:some(GEAR,.7),partner:pick(['usually','sometimes','never']),season:pick(['off','pre','in']),hard:pick([0,1,2]),throwDays:pick([2,5,6]),daily:r()<.8})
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
  assert.ok(hard>1500,`only ${hard} hard days suggested in ${days}`)
})
test('every mix of open days makes a week without leg problems',()=>{
  for(let b=1;b<128;b++)for(const min of[30,60,90])for(const goals of[['speed','strength'],['hitting','defense'],['arm','speed']])for(const season of['off','in']){
    const s=setup({days:Array.from({length:7},(_,i)=>b>>i&1?min:0),goals,season});assert.deepEqual(weekProblems(s.plan,s),[],`${b} ${min} ${goals} ${season} ${JSON.stringify(s.plan.week)}`)
  }
})
test('routines he built follow the arm rules too',()=>{
  const s=setup(),own=(skill,drills,more)=>({id:'mine',skill,mine:true,items:drills.map(d=>({drills:[d],use:'one'})),...more}),hard=Object.values(s.drills).find(d=>d.arm===2).id,lift=Object.values(s.drills).find(d=>d.skill==='strength').id
  assert.ok(overLimit(s,START,own('strength',[lift,lift,hard]))===null===(armLimit(s,START).max===2))
  s.checks=[{at:++at,day:START,v:'sore'}];assert.equal(overLimit(s,START,own('strength',[lift,lift,hard])).max,1);assert.equal(overLimit(s,START,own('infield',['wall-ball'])),null)
  s.checks=[{at:++at,day:START,v:'pain'}];assert.ok(overLimit(s,START,own('strength',[lift,lift,'wall-ball'])));assert.equal(overLimit(s,START,own('strength',[lift])),null)
  s.routines.mine=own('strength',[lift,lift,'wall-ball']);s.plan.week[0]=[{routine:'mine'}];assert.ok(!ids(planDay(s,START)).includes('mine'))
})
test('daily hitting and throwing are separate choices',()=>{
  const skills=p=>designWeek(setup({dailyHitting:false,dailyThrowing:false,...p})).daily.map(d=>d.skill)
  assert.deepEqual([skills({}),skills({dailyHitting:true}),skills({dailyThrowing:true})],[[],['hitting'],['throwing']])
})
