import test from'node:test'
import assert from'node:assert/strict'
import fs from'node:fs'
import{DRILLS,SHIPPED}from'../src/drills.js'
import{readAll}from'../src/records.js'
import{ROUTINES,load,pickKey,picksOf}from'../src/routines.js'

const all=Object.values(ROUTINES)
test('no two drills share an id',()=>assert.equal(Object.keys(DRILLS).length,SHIPPED))
// History is filed under these ids. Add new ones to ids.txt; never take one out.
test('no shipped id has gone missing',()=>{
  const have=new Set([...Object.keys(DRILLS),...Object.keys(ROUTINES).map(id=>'routine '+id)]),listed=fs.readFileSync(new URL('ids.txt',import.meta.url),'utf8').trim().split('\n')
  assert.deepEqual(listed.filter(id=>!have.has(id)),[])
  assert.deepEqual([...have].filter(id=>!listed.includes(id)),[],'add these to ids.txt')
})
test('routines only point to real drills',()=>{for(const r of all)for(const i of r.items)for(const d of i.drills)assert.ok(DRILLS[d],`${r.id}: ${d}`)})
test('an item with a choice has a name to show',()=>{for(const r of all)for(const i of r.items)if(i.use!=='one'&&i.drills.length>1)assert.ok(i.n,r.id)})
test('arm and leg loads',()=>{
  const at=(k,n)=>Object.values(readAll({}).routines).filter(r=>load(r,DRILLS)[k]===n).map(r=>r.id).sort()
  assert.deepEqual(at('arm',2),['catching-b','full-throw','infield-b','throwing'])
  assert.deepEqual(at('legs',2),['speed-1','speed-2','speed-a','speed-b','strength-a','strength-b'])
})

const withPicks=(id,change)=>readAll({['r-'+id]:{id,on:change(picksOf(ROUTINES[id]))}}).routines[id].items
test('every drill in a routine can be turned on or off by itself',()=>{for(const r of all){const keys=r.items.flatMap(i=>i.drills.map(d=>pickKey(i,d)));assert.equal(new Set(keys).size,keys.length,r.id)}})
test('what’s on by default is everything not marked off',()=>{for(const r of all)if(!r.from){const want=r.items.filter(i=>!i.off);assert.deepEqual(readAll({}).routines[r.id].items,want,r.id);assert.deepEqual(withPicks(r.id,on=>on),want,r.id)}})
test('turning things on and off',()=>{
  const squats=on=>withPicks('strength-a',()=>on).filter(i=>i.n==='Squat').map(i=>i.drills)
  assert.deepEqual(squats(['Squat/front-squat']),[['front-squat','back-squat','goblet-squat','trap-bar-squat']])
  assert.deepEqual(squats(['Squat/back-squat','Squat/front-squat']),[['back-squat','goblet-squat','trap-bar-squat'],['front-squat','goblet-squat','trap-bar-squat']])
  assert.deepEqual(squats([]),[]);assert.deepEqual(withPicks('speed-1',on=>on.filter(k=>k!=='Ladder/one-in'))[1].drills,['two-in','lateral-two-in','in-in-out-out'])
  assert.deepEqual(withPicks('speed-1',()=>['gone/old-drill','Jump/broad-jump']).map(i=>i.drills[0]),['broad-jump'])
})
test('a usual lift saved the old way is still the one that’s on',()=>{
  const items=structuredClone(ROUTINES['strength-a'].items);items.find(i=>i.n==='Squat').drills=['front-squat','back-squat','goblet-squat','trap-bar-squat']
  const on=picksOf(readAll({'r-strength-a':{id:'strength-a',items}}).routines['strength-a']);assert.ok(on.includes('Squat/front-squat')&&!on.includes('Squat/back-squat'))
})
test('a velocity day is hard whatever is left on it',()=>{const s=readAll({'r-throwing':{id:'throwing',on:['Wrist flips/wrist-flips','wrist-flips/wrist-flips']}});assert.deepEqual(['distance-throw','full-throw','easy-throw'].map(d=>load(s.routines[d],DRILLS).arm),[1.5,2,1])})
test('one throwing list feeds three different days',()=>{
  const names=(id,records={})=>readAll(records).routines[id].items.flatMap(i=>i.drills),days=['distance-throw','full-throw','easy-throw'],all=days.map(d=>names(d)),daily=['wrist-flips','easy-catch','boxers','jump-backs','180s']
  for(const d of all)assert.deepEqual(daily.filter(q=>!d.includes(q)),[]);for(const d of names('throwing'))assert.ok(all.some(q=>q.includes(d)),d)
  assert.deepEqual(ROUTINES.throwing.items.flatMap(i=>i.drills).filter(d=>!names('throwing').includes(d)),['kneeling-figure-8','kneeling-power-position'])
  assert.deepEqual(days.map(d=>load(readAll({}).routines[d],DRILLS).arm),[1.5,2,1])
  const r={'r-throwing':{id:'throwing',on:picksOf(ROUTINES.throwing).filter(k=>!k.startsWith('boxers'))}};assert.ok(days.every(d=>!names(d,r).includes('boxers')))
})
test('both strength days are full body: mobility, a throw, five lifts and core',()=>{
  const {routines:r}=readAll({});for(const[id,lifts,core]of[['strength-a',['Squat','Chest press','Row','Single-leg squat','Hamstring curl'],'Anti-rotation core'],['strength-b',['Hinge','Vertical pull','Overhead press','Hip extension','Carry'],'Rotational core']])
    assert.deepEqual(r[id].items.map(i=>i.n),['Mobility','Rotational throw',...lifts,core])
})
test('an exercise he adds goes at the end, and a hard throw only on velocity day',()=>{
  const s=readAll({'d-crow':{id:'crow',n:'Crow hop throws',skill:'throwing',arm:2,legs:0},'r-throwing':{id:'throwing',added:['crow','gone']},'r-strength-a':{id:'strength-a',added:['farmer-carry','standing-calf-raise']}}).routines
  assert.deepEqual(s['strength-a'].items.at(-1),{drills:['standing-calf-raise'],use:'one',text:'3 × 8–10',dose:{sets:3,lo:8,hi:10}});assert.equal(s['strength-a'].items.length,ROUTINES['strength-a'].items.length+2);assert.equal(s['strength-a'].items.at(-2).text,'3 × 30 yd')
  assert.deepEqual(['distance-throw','full-throw','easy-throw'].map(d=>s[d].items.some(i=>i.drills[0]==='crow')),[false,true,false])
})
test('a drill he adds comes with the amount it has in a shipped workout',()=>{
  const items=readAll({'r-strength-own':{id:'strength-own',on:[],added:['open-books','nordic-curl','seated-calf-raise']},'r-throwing-own':{id:'throwing-own',on:[],added:['boxers','on-top-from-70']}}).routines
  assert.deepEqual(items['strength-own'].items.map(i=>i.text),['6 / side','3 × 4–6','3 × 8–10']);assert.deepEqual(items['throwing-own'].items[0].dose,{secs:30});assert.equal(load(items['throwing-own'],DRILLS).arm,2)
})
test('four hitting workouts build the swing, and one needs only a tee',()=>{
  const {routines:r,drills}=readAll({}),partner=id=>r[id].items.flatMap(i=>i.drills).filter(d=>drills[d].partner)
  for(const n of[1,2,3,4])assert.equal(r['hitting-'+n].items.at(-1).drills.length,6);assert.deepEqual(['hitting-1','hitting-2','quick-tee'].flatMap(partner),[]);assert.deepEqual(partner('hitting-3'),['changeup-drill'])
})
test('every video belongs to a real drill, and no two drills share one',()=>{
  const listed=[...fs.readFileSync(new URL('../src/drills.js',import.meta.url),'utf8').split('const VIDEOS={')[1].split('\n}')[0].matchAll(/'([\w-]+)':'([\w-]{11})'/g)]
  assert.ok(listed.length>80);for(const[,id]of listed)assert.ok(DRILLS[id]?.video,id);assert.equal(new Set(listed.map(q=>q[2])).size,listed.length)
})
test('a hidden drill leaves every workout, and comes back when shown',()=>{
  const has=(records,id,d)=>readAll(records).routines[id].items.some(i=>i.drills.includes(d)),hide={'d-back-squat':{id:'back-squat',hidden:true},'d-easy-catch':{id:'easy-catch',hidden:true}}
  assert.deepEqual([has({},'strength-a','back-squat'),has(hide,'strength-a','back-squat'),has(hide,'strength-a','front-squat')],[true,false,true])
  assert.deepEqual([has({},'full-throw','easy-catch'),has(hide,'full-throw','easy-catch')],[true,false])
})
