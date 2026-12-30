import test from'node:test'
import assert from'node:assert/strict'
import fs from'node:fs'
import{DRILLS,SHIPPED}from'../src/drills.js'
import{ROUTINES,load,usable}from'../src/routines.js'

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
test('gear and company decide what he can do',()=>{
  const can=(gear,partner='sometimes')=>all.filter(r=>usable(r,{gear,partner},DRILLS)).map(r=>r.id)
  assert.equal(can(['gym','tee','net','feeder','ladder','cones','wall','field']).length,all.length)
  assert.ok(!can(['tee']).includes('hitting-b'));assert.ok(can(['tee']).includes('hitting-a'))
  const alone=can(['tee','net'],'never')
  assert.ok(alone.includes('catching-solo')&&alone.includes('infield-solo')&&alone.includes('easy-throw'));assert.ok(!alone.includes('catching-a')&&!alone.includes('full-throw'))
})
