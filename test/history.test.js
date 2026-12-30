import test from'node:test'
import assert from'node:assert/strict'
import{nextSets,numbers}from'../src/history.js'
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
