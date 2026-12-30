import test from'node:test'
import assert from'node:assert/strict'
import{fromLink,toLink}from'../src/share.js'
import{DRILLS}from'../src/drills.js'
import{ROUTINES}from'../src/routines.js'

const mine={id:'tarp-hops',n:'Tarp hops ½',skill:'infield',arm:0,legs:0,needs:[],partner:true,video:'https://youtu.be/abc'},drills={...DRILLS,'tarp-hops':mine}
const link=r=>new URL(toLink(r,drills,DRILLS,'https://x.io/eighty/')).hash,raw=o=>'#routine='+Buffer.from(JSON.stringify(o)).toString('base64url')
test('a routine comes out the way it went in, with its own drills',()=>{
  const items=[{drills:['tarp-hops'],use:'one',text:'3 × 8–10',dose:{sets:3,lo:8,hi:10},note:'Soft hands'},{drills:['wall-ball'],use:'one',text:'',dose:{}}],got=fromLink(link({n:'Coach’s infield',items}),DRILLS)
  assert.deepEqual(got,{n:'Coach’s infield',items,drills:[mine]})
})
test('every shipped routine survives the trip',()=>{for(const r of Object.values(ROUTINES)){const got=fromLink(link(r),DRILLS);assert.deepEqual(got.items.map(i=>[i.drills,i.use,i.text]),r.items.map(i=>[i.drills,i.use,i.text||'']),r.id);assert.deepEqual(got.drills,[])}})
test('a drill he already has isn’t replaced',()=>assert.deepEqual(fromLink(link({n:'A',items:[{drills:['tarp-hops'],use:'one'}]}),drills).drills,[]))
test('junk is refused, and bad parts are dropped',()=>{
  for(const h of['','#today','#routine=','#routine=%%%',raw(null),raw([]),raw({items:'x'}),raw({n:'A',items:[{drills:['nope']}]}),raw({n:'A',items:[{drills:['__proto__','constructor']}]}),'#routine='+'A'.repeat(30000)])assert.equal(fromLink(h,DRILLS),null,h.slice(0,40))
  const got=fromLink(raw({n:'<img src=x>'.repeat(20),items:[{drills:['wall-ball',7],use:'eval',dose:{sets:9999,secs:'1',lo:5},call:'x',note:{}}],drills:[{n:'Bad',skill:'x',arm:9,needs:['gym','bomb'],video:'javascript:alert(1)'}]}),DRILLS)
  assert.equal(got.n.length,40);assert.deepEqual(got.items,[{drills:['wall-ball'],use:'one',text:'',dose:{lo:5}}]);assert.deepEqual(got.drills,[{id:'bad',n:'Bad',skill:'infield',arm:0,legs:0,needs:['gym']}])
})
test('a shared copy still counts as throwing if the original did',()=>assert.equal(fromLink(link({...ROUTINES['catching-a'],n:'Mine'}),DRILLS).arm,1))
