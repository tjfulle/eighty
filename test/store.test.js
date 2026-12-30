import test from'node:test'
import assert from'node:assert/strict'
import{check,readAll}from'../src/records.js'
import{openStore}from'../src/store.js'

const b64=t=>Buffer.from(t).toString('base64'),session=n=>({at:n,day:'2027-01-04',n:'Strength A',did:[{drill:'back-squat',sets:[{w:200+n,r:5}]}]})
function device(limit=Infinity){const m=new Map();return{m,getItem:k=>m.get(k)??null,setItem:(k,v)=>{if(v.length>limit)throw new Error('full');m.set(k,v)}}}
function gitHub(start){
  const repo={text:start?JSON.stringify(start):null,sha:start?'v0':undefined,writes:0,down:false,before:null}
  const answer=(status,body)=>({ok:status<300,status,json:async()=>body})
  repo.fetch=async(url,{method,body}={})=>{
    if(repo.down)throw new Error('offline')
    if(method==='PUT'){
      await repo.before?.()
      const q=JSON.parse(body);if(q.sha!==repo.sha)return answer(409)
      repo.text=Buffer.from(q.content,'base64').toString();repo.sha='v'+ ++repo.writes;return answer(200,{content:{sha:repo.sha}})
    }
    return url.endsWith('/contents/')?answer(200,repo.text?[{name:'db.json',sha:repo.sha}]:[]):answer(200,{content:b64(repo.text)})
  }
  repo.data=()=>JSON.parse(repo.text)
  return repo
}
const open=(repo,storage=device())=>openStore({storage,fetch:repo.fetch,newId:()=>'athlete-1'})

test('two devices end up with the same records',async()=>{
  const repo=gitHub(),phone=open(repo),laptop=open(repo)
  phone.put('s-1',session(1));assert.equal(await phone.connect('t/log','k'),'')
  assert.equal(await laptop.connect('t/log','k'),'');assert.deepEqual(laptop.records['s-1'],session(1))
  laptop.put('s-2',session(2));phone.put('s-3',session(3));await laptop.syncNow();await phone.syncNow();await laptop.syncNow()
  assert.deepEqual(phone.records,laptop.records);assert.equal(Object.keys(repo.data()).filter(k=>k[0]==='s').length,3)
  phone.put('s-1',null);await phone.syncNow();await laptop.syncNow();assert.ok(!laptop.records['s-1'])
})
test('work done offline survives a restart and goes up later',async()=>{
  const repo=gitHub(),disk=device();let phone=open(repo,disk);await phone.connect('t/log','k')
  repo.down=true;phone.put('s-1',session(1));assert.match(await phone.syncNow(),/Couldn’t reach GitHub/)
  phone=open(repo,disk);repo.down=false;assert.equal(await phone.syncNow(),'');assert.ok(repo.data()['s-1'])
})
test('a disconnected device keeps its records, stops syncing and can connect again',async()=>{
  const repo=gitHub(),a=open(repo);a.put('s-1',session(1));await a.connect('t/log','k');a.disconnect()
  a.put('s-2',session(2));assert.equal(await a.syncNow(),'');assert.ok(a.records['s-1']&&!repo.data()['s-2'])
  assert.equal(await a.connect('t/log','k'),'');assert.ok(repo.data()['s-2'])
})
test('an athlete comes to a new device',async()=>{
  const repo=gitHub(),old=open(repo),fresh=open(repo);old.put('s-1',session(1));await old.connect('t/log','k')
  assert.equal(await fresh.connect('t/log','k'),'');assert.deepEqual(fresh.records,old.records)
})
test('drills saved before importing join the athlete who comes in',async()=>{
  const repo=gitHub({meta:{v:1,athlete:'athlete-9'},profile:{positions:[]}}),a=open(repo);a.put('r-mine',{id:'mine'})
  assert.equal(await a.connect('t/log','k'),'');assert.equal(a.records.meta.athlete,'athlete-9');assert.equal(repo.data().meta.athlete,'athlete-9');assert.ok(repo.data()['r-mine']);assert.deepEqual(a.sync.dirty,{})
})
test('connecting an empty device to an empty repo writes nothing',async()=>{const repo=gitHub();assert.equal(await open(repo).connect('t/log','k'),'');assert.equal(repo.writes,0)})
test('a new token for the same repo doesn’t bring back old copies',async()=>{
  const repo=gitHub(),phone=open(repo),laptop=open(repo);phone.put('s-1',session(1));phone.put('s-2',session(2));await phone.connect('t/log','k');await laptop.connect('t/log','k')
  phone.disconnect();phone.put('s-3',session(3));laptop.put('s-1',null);laptop.put('s-2',session(9));await laptop.syncNow()
  assert.equal(await phone.connect('T/Log','k2'),'');assert.ok(!repo.data()['s-1']);assert.deepEqual(repo.data()['s-2'],session(9));assert.ok(repo.data()['s-3'])
})
test('a repo that was emptied is filled again',async()=>{
  const repo=gitHub(),a=open(repo);a.put('s-1',session(1));await a.connect('t/log','k');a.disconnect();repo.text=null;repo.sha=undefined
  assert.equal(await a.connect('t/log','k'),'');assert.ok(repo.data()['s-1'])
})
test('switching repos during an upload sends everything to the new one',async()=>{
  const one=gitHub(),two=gitHub(),a=openStore({storage:device(),newId:()=>'athlete-1',fetch:(url,o)=>(url.includes('t/one')?one:two).fetch(url,o)})
  a.put('s-1',session(1));await a.connect('t/one','k');a.put('s-2',session(2));const busy=a.syncNow();a.disconnect()
  assert.equal(await a.connect('t/two','k'),'');await busy;assert.ok(two.data()['s-1']&&two.data()['s-2'])
})
test('someone else saving first is merged, not overwritten',async()=>{
  const repo=gitHub(),a=open(repo),b=open(repo);a.put('s-1',session(1));await a.connect('t/log','k');await b.connect('t/log','k')
  a.put('s-2',session(2));b.put('s-3',session(3))
  repo.before=async()=>{repo.before=null;await b.syncNow()}
  assert.equal(await a.syncNow(),'');assert.deepEqual(Object.keys(repo.data()).sort(),['meta','s-1','s-2','s-3'])
})
test('a change made while syncing isn’t lost',async()=>{
  const repo=gitHub(),a=open(repo);a.put('s-1',session(1));await a.connect('t/log','k')
  a.put('s-1',session(2));repo.before=()=>{repo.before=null;a.put('s-1',session(9))}
  await a.syncNow();assert.deepEqual(a.records['s-1'],session(9));await a.syncNow();assert.deepEqual(repo.data()['s-1'],session(9))
})
test('refuses another app’s file, a newer file and another athlete’s, and changes none of them',async()=>{
  for(const[start,why]of[[{'s-x':{ts:1,c:'speed',s:'A',data:{}}},/another app/],[{meta:{v:99,athlete:'athlete-1'},'s-1':{}},/newer version/],[{meta:{v:1,athlete:'someone'},'s-1':session(1)},/different athlete/]]){
    const repo=gitHub(start),a=open(repo),was=repo.text;a.put('profile',{positions:[]});a.put('s-9',session(9))
    assert.match(await a.connect('t/log','k'),why);assert.equal(repo.text,was);assert.equal(repo.writes,0);assert.deepEqual(Object.keys(a.records).sort(),['meta','profile','s-9']);assert.ok(!a.sync.token)
  }
})
test('records this version doesn’t know are carried along',async()=>{
  const repo=gitHub({meta:{v:1,athlete:'athlete-1'},'z-future':{hello:1}}),a=open(repo);await a.connect('t/log','k');a.put('s-1',session(1));await a.syncNow()
  assert.deepEqual(repo.data()['z-future'],{hello:1})
})
test('a sync still running can’t write after the store is closed',async()=>{
  const repo=gitHub(),disk=device(),a=open(repo,disk);a.put('s-1',session(1));await a.connect('t/log','k');a.put('s-2',session(2))
  const busy=a.syncNow();a.close();disk.m.clear();await busy;assert.equal(disk.m.size,0)
})
test('a full device says so and keeps the old record',()=>{
  const a=openStore({storage:device(400),fetch:async()=>{},newId:()=>'g'});a.put('a-1',{at:1,day:'2027-01-04',v:'good'})
  assert.throws(()=>a.put('s-1',{...session(1),cue:'x'.repeat(600)}),/out of storage/);assert.ok(!a.records['s-1'])
})
test('bad records are turned away',()=>{
  const a=open(gitHub())
  for(const[k,v]of[['s-1',{}],['m-1',{metric:'exit',v:500,day:'2027-01-01'}],['a-1',{at:1,day:'soon',v:'good'}],['d-back-squat',null],['profile',null],['limits',{hardPerWeek:5,baseDays:0}],['q-1',{}]])assert.throws(()=>a.put(k,v),undefined,k)
  assert.deepEqual(a.records,{})
})
test('shares no storage names with other apps',()=>{const disk=device();disk.setItem('gt-db','{"mine":1}');open(gitHub(),disk).put('s-1',session(1));assert.equal(disk.m.get('gt-db'),'{"mine":1}');assert.ok([...disk.m.keys()].every(k=>k==='gt-db'||k.startsWith('eighty-')))})
test('a check-in is one record a day, and a wrong one is refused',()=>{
  check('c-2027-01-05',{day:'2027-01-05',feel:'4',sleep:'8+',protein:true});assert.throws(()=>check('c-2027-01-05',{day:'2027-01-05',feel:'6'}));check('c-2027-01-05',{day:'2027-01-05'});assert.throws(()=>check('c-2027-01-05',{day:'2027-01-05',sleep:'12'}))
  assert.equal(readAll({'c-2027-01-05':{day:'2027-01-05',protein:true}}).checkIns['2027-01-05'].protein,true)
})
