// Keeps the records on the device and copies them to the athlete's own private GitHub repo.
// The device's copy is the one the app runs on. Changes made offline wait in `dirty`.
import{VERSION,check}from'./records.js'

const FILE='db.json',API='https://api.github.com'
export const NAME='eighty',WHICH_REPO='We couldn’t tell which repo is yours from that token. Enter its name too.'
const OFFLINE='Couldn’t reach GitHub. Check your connection.'
const encode=text=>btoa(Array.from(new TextEncoder().encode(text),b=>String.fromCharCode(b)).join(''))
const decode=b64=>new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g,'')),c=>c.charCodeAt()))
const toFile=data=>'{\n'+Object.keys(data).sort().map(k=>JSON.stringify(k)+': '+JSON.stringify(data[k])).join(',\n')+'\n}\n'
const fail=(message,code)=>{throw Object.assign(new Error(message),{code})}

// The remote file wins, except for records changed on this device since the last sync.
// Records this version doesn't know are carried along untouched.
export function merge(remote,local,dirty){
  const out={...remote}
  for(const k in dirty)k in local?out[k]=local[k]:delete out[k]
  return out
}
// Refuses a file this app must not write to.
function guard(remote,local){
  if(!remote.meta&&Object.keys(remote).length)fail('That repo holds data from another app. Use a different one.','foreign')
  if(remote.meta?.v>VERSION)fail('This data was saved by a newer version of the app. Reload to update.','newer')
  if(remote.meta&&local.meta&&remote.meta.athlete!==local.meta.athlete)fail('That repo belongs to a different athlete.','athlete')
}

// Browser storage is shared by every app at the same web address, so all of this app's names start with its own.
export function openStore({storage=localStorage,fetch=globalThis.fetch.bind(globalThis),newId=()=>crypto.randomUUID()}={}){
  const read=(k,otherwise)=>{try{return JSON.parse(storage.getItem(NAME+'-'+k))??otherwise}catch{return otherwise}}
  const write=(k,v)=>{if(!closed)storage.setItem(NAME+'-'+k,JSON.stringify(v))}
  const records=read('records',{}),sync=read('sync',{dirty:{}})
  let running=null,closed=false

  function put(key,value){
    if(records.meta?.v>VERSION)fail('This data was saved by a newer version of the app. Reload to update.','newer')
    check(key,value)
    if(!records.meta){records.meta={v:VERSION,athlete:newId()};sync.dirty.meta=1}
    const before=records[key]
    value===null?delete records[key]:records[key]=value
    sync.dirty[key]=(sync.dirty[key]||0)+1
    try{write('records',records);write('sync',sync)}
    catch{before===undefined?delete records[key]:records[key]=before;fail('This device is out of storage, so that wasn’t saved.','full')}
  }
  async function ask(token,path,options={}){
    const res=await fetch(API+path,{...options,cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}})
    if(!res.ok)fail(res.status===401?'GitHub rejected the token. It may have expired.':res.status===409?'Someone else saved first.':'That token can’t open your repo. Make a new one, and pick your repo when you do.',res.status)
    return res.json()
  }
  const github=(path,options)=>ask(sync.token,'/repos/'+sync.repo+path,options)
  async function exchange(){
    const sent={...sync.dirty},entry=(await github('/contents/')).find(f=>f.name===FILE)
    let data=records
    if(entry&&entry.sha!==sync.sha){
      const remote=JSON.parse(decode((await github('/git/blobs/'+entry.sha)).content))
      guard(remote,records.profile?records:{})
      // Drills can be saved before anyone is set up here. They join the athlete in the repo.
      if(remote.meta&&!records.profile){records.meta=remote.meta;delete sent.meta;delete sync.dirty.meta}
      data=merge(remote,records,sent)
    }
    let sha=entry?.sha
    if(Object.keys(entry?sent:data).length)sha=(await github('/contents/'+FILE,{method:'PUT',body:JSON.stringify({message:'Update training data',content:encode(toFile(data)),sha})})).content.sha
    // Anything changed while waiting on GitHub stays dirty for the next round.
    for(const k in sent)if(sync.dirty[k]===sent[k])delete sync.dirty[k]
    for(const k of new Set([...Object.keys(records),...Object.keys(data)]))if(!sync.dirty[k])k in data?records[k]=data[k]:delete records[k]
    Object.assign(sync,{sha,at:Date.now()})
    write('records',records);write('sync',sync)
  }
  /** Sends and fetches changes. Resolves to '' or to what went wrong, in words. */
  function syncNow(){
    if(!sync.token)return Promise.resolve('')
    return running??=(async()=>{
      for(let tries=3;;tries--)try{await exchange();return''}
      catch(e){if(e.code===409&&tries>1)continue;return e.code?e.message:OFFLINE}
    })().finally(()=>{running=null})
  }
  /** Without a `repo`, uses the only private one the token can reach. Resolves like `syncNow`. */
  async function connect(repo,token){
    await running
    if(!repo)try{
      const found=await ask(token,'/user/repos?visibility=private&per_page=100')
      if(found.length!==1)return WHICH_REPO
      repo=found[0].full_name
    }catch(e){return e.code?e.message:OFFLINE}
    const before={...sync}
    // A new repo gets everything on the device. The same repo with a new token gets only what changed, or old copies would overwrite newer ones.
    Object.assign(sync,{repo,token,sha:'',dirty:repo.toLowerCase()===sync.repo?.toLowerCase()?sync.dirty:Object.fromEntries(Object.keys(records).map(k=>[k,1]))})
    const problem=await syncNow()
    if(problem){for(const k in sync)delete sync[k];Object.assign(sync,before)}
    write('sync',sync)
    return problem
  }
  /** Forgets the token. Records and unsent changes stay on the device. */
  function disconnect(){sync.token='';write('sync',sync)}
  /** Stops all writing, so a sync still running can't bring back what logging out removes. */
  function close(){closed=true}
  return{records,sync,put,syncNow,connect,disconnect,close}
}
