import test from'node:test'
import assert from'node:assert/strict'
import{nextSets,numbers,trained,weekOf}from'../src/history.js'
import{readAll}from'../src/records.js'

const dose={sets:3,lo:6,hi:8},did=(day,drill,sets,more)=>({at:Date.parse(day),day,did:[{drill,sets,...more}]})
test('first time starts blank, at the bottom of the range',()=>assert.deepEqual(nextSets([],'barbell-bench',dose),Array(3).fill({w:null,r:6})))
test('repeats last time until every set reaches the top',()=>assert.deepEqual(nextSets([did('2027-01-04','barbell-bench',[{w:135,r:8},{w:135,r:8},{w:135,r:7}])],'barbell-bench',dose).map(q=>q.w),[135,135,135]))
test('then adds 5 lb, back at the bottom, and keeps warm-ups',()=>assert.deepEqual(nextSets([did('2027-01-04','barbell-bench',[{w:95,r:8,warm:true},...Array(3).fill({w:135,r:8})])],'barbell-bench',dose),[{w:95,r:8,warm:true},...Array(3).fill({w:140,r:6})]))
test('finds a drill’s history whichever workout it was in',()=>assert.equal(nextSets([{day:'2027-01-01',routine:'coach',did:[{drill:'back-squat',sets:[{w:225,r:5}]}]}],'back-squat',{sets:1,lo:4,hi:6})[0].w,225))
test('test numbers come from readings and from drills, in date order',()=>{
  const s=readAll({'m-1':{metric:'sixty',v:7.1,day:'2027-02-01',how:'laser'}});s.sessions=[{day:'2027-01-05',did:[{drill:'timed-60',num:7.3}]}]
  assert.deepEqual(numbers(s,'sixty').map(q=>q.v),[7.3,7.1])
})
test('within a day, the last one measured is the latest, wherever it came from',()=>{
  const s=readAll({'m-9':{metric:'sixty',v:7.1,day:'2027-02-01',at:9,how:'test'},'m-setup-sixty':{metric:'sixty',v:7.5,day:'2027-02-01',how:'setup'}});s.sessions=[{day:'2027-02-01',at:5,did:[{drill:'timed-60',num:7.3}]}]
  assert.deepEqual(numbers(s,'sixty').map(q=>q.v),[7.5,7.3,7.1])
})
test('lifts show the heaviest working set, and counts the count, newest first',()=>{
  const s=readAll({});s.sessions=[did('2027-01-04','barbell-bench',[{w:185,r:1,warm:true},{w:135,r:8},{w:140,r:6}],{n:'Barbell bench'}),{at:2,day:'2027-01-06',did:[{drill:'hit-your-spot',n:'Hit your spot',count:7},{drill:'pull-up',n:'Pull-up',sets:[{w:null,r:8}]}]}]
  assert.deepEqual(trained(s).map(q=>[q.id,q.u,q.list.map(p=>p.v)]),[['hit-your-spot','on target',[7]],['barbell-bench','lb',[140]]])
})
test('a week adds up its own days only',()=>{
  const s=readAll({'s-1':{at:1,day:'2027-01-03',n:'Early',skill:'throwing',min:99,arm:2,did:[]},'s-2':{at:2,day:'2027-01-04',n:'A',skill:'throwing',min:30,arm:2,did:[]},'s-3':{at:3,day:'2027-01-04',n:'B',skill:'hitting',did:[]},'s-4':{at:4,day:'2027-01-10',n:'C',skill:'hitting',min:20,did:[]},'c-2027-01-04':{day:'2027-01-04',feel:'3',sleep:'8+',protein:true},'c-2027-01-05':{day:'2027-01-05',feel:'4'}})
  const{list,...w}=weekOf(s,'2027-01-04')
  assert.deepEqual([list.length,w],[3,{min:50,days:2,throwing:1,hard:1,hitting:2,slept:1,protein:1,feel:3.5}])
  assert.equal(weekOf(s,'2027-02-01').feel,undefined)
})
