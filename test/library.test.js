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
  const at=(k,n)=>all.filter(r=>load(r,DRILLS)[k]===n).map(r=>r.id).sort()
  assert.deepEqual(at('arm',2),['catching-b','full-throw','infield-b'])
  assert.deepEqual(at('legs',2),['speed-a','speed-b','strength-a','strength-b'])
})

const withPicks=(id,change)=>readAll({['r-'+id]:{id,on:change(picksOf(ROUTINES[id]))}}).routines[id].items
test('every drill in a routine can be turned on or off by itself',()=>{for(const r of all){const keys=r.items.flatMap(i=>i.drills.map(d=>pickKey(i,d)));assert.equal(new Set(keys).size,keys.length,r.id)}})
test('saving what’s on by default changes nothing',()=>{for(const r of all)assert.deepEqual(withPicks(r.id,on=>on),r.items,r.id)})
test('turning things on and off',()=>{
  const squats=on=>withPicks('strength-a',()=>on).filter(i=>i.n==='Squat').map(i=>i.drills)
  assert.deepEqual(squats(['Squat/front-squat']),[['front-squat','back-squat','goblet-squat','trap-bar-squat']])
  assert.deepEqual(squats(['Squat/back-squat','Squat/front-squat']),[['back-squat','goblet-squat','trap-bar-squat'],['front-squat','goblet-squat','trap-bar-squat']])
  assert.deepEqual(squats([]),[]);assert.deepEqual(withPicks('speed-a',on=>on.filter(k=>k!=='Ladder/ickey-shuffle'))[0].drills,['lateral-shuffle','1-in-2-out','crossover-steps'])
  assert.deepEqual(withPicks('speed-a',()=>['gone/old-drill','broad-jump/broad-jump']).map(i=>i.drills[0]),['broad-jump'])
})
test('a usual lift saved the old way is still the one that’s on',()=>{
  const items=structuredClone(ROUTINES['strength-a'].items);items[0].drills=['front-squat','back-squat','goblet-squat','trap-bar-squat']
  const on=picksOf(readAll({'r-strength-a':{id:'strength-a',items}}).routines['strength-a']);assert.ok(on.includes('Squat/front-squat')&&!on.includes('Squat/back-squat'))
})
