// Connecting this device to the athlete's private GitHub repo: from Settings, after the first week is built, or to bring in an existing athlete.
import{$,button,closeSheet,esc,note,sheet}from'./ui.js'
import{WHICH_REPO}from'./store.js'

const link=(url,text)=>`<a href="https://github.com/${url}" target="_blank" rel="noopener">${text}</a>`
// GitHub's own default would stop the backup after 30 days.
const NEW_TOKEN='settings/personal-access-tokens/new?name=Eighty&contents=write&expires_in=366'
const STEPS=`<ol><li>${link('signup','Make a free GitHub account')} if you don’t have one.</li><li>${link('new?name=eighty-data&visibility=private','Make a private repo')}. That’s where your training gets saved. Turn on “Add README”.</li><li>${link(NEW_TOKEN,'Make a token')}. It’s the key that lets this app save there. Under “Repository access”, pick “Only select repositories” and choose that repo.</li><li>Copy the token and paste it here.</li></ol>`
const FORM=`<h2>GitHub token</h2><input id="token" type="password" autocomplete="off" aria-label="GitHub token"><div id="which" hidden><h2>Repo name</h2><input id="repo" placeholder="username/eighty-data" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" aria-label="Repo name"></div>${button('connect','','Connect',{cls:'go wide'})}`

/** One line on where the records are kept. `problem` is what the last sync returned. */
export const backupStatus=({token,repo},problem)=>!token?'Everything is saved on this device only.':problem||`Backed up to ${repo}.`

export function settingsPage(sync,problem){
  const waiting=Object.keys(sync.dirty).length
  const connected=()=>`<p class="soft">${esc(backupStatus(sync,problem))}${sync.at?` Last synced ${new Date(sync.at).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})}.`:''}${waiting?` ${waiting} change${waiting===1?'':'s'} waiting.`:''}</p>${button('disconnect','','Disconnect this device',{cls:'alt wide'})}`
  return{view:`<h1>Settings</h1><h2>Backup</h2>${sync.token?connected():`<p class="soft">${backupStatus(sync)}</p>${STEPS}${FORM}`}`,foot:button('go','home','Back',{cls:'alt'})}
}
export const backupPage=()=>({
  view:`<h1>Back up your training</h1><p class="soft">Save it to your own free GitHub account. If you lose this phone, you keep everything.</p>${STEPS}${FORM}`,
  foot:button('go','home','Skip for now',{cls:'alt'})
})
export const importPage=()=>({
  view:`<h1>Welcome back</h1><p class="soft">Paste your GitHub token to get your profile, week and workouts back. Lost it? ${link(NEW_TOKEN,'Make a new one')} and pick the same repo.</p>${FORM}`,
  foot:button('go','home','Back',{cls:'alt'})
})

/** Asks before logging out. `unfinished` names work in progress, which is never backed up. */
export function logOutSheet(sync,problem,unfinished){
  const changes=Object.keys(sync.dirty).length
  const lost=[!sync.repo?'This device has the only copy of your training. Logging out deletes your profile, week and workouts for good.':changes?`${changes} change${changes===1?' isn’t':'s aren’t'} backed up yet. Logging out deletes ${changes===1?'it':'them'} for good. ${problem}`:'',unfinished?`You’ll lose the ${unfinished} you haven’t finished.`:''].filter(Boolean)
  sheet(`<h1>Log out?</h1>${lost.map(t=>note(esc(t),true)).join('')||'<p class="soft">Everything is backed up.</p>'}${sync.repo?'<p class="soft" style="margin-top:14px">You’ll need your GitHub token to log back in.</p>':''}
  <div class="stk">${lost.length?`${button('close','','Stay logged in',{cls:'go'})}${sync.repo&&!changes?'':button('backUp','','Back up first',{cls:'alt'})}${button('logOutYes','','Log out and lose it',{cls:'alt'})}`:`${button('logOutYes','','Log out',{cls:'go'})}${button('close','','Cancel')}`}</div>`)
}

/** `connect(repo,token)` resolves to '' or to what went wrong. `done` runs once connected. */
export const settingsActions=({done,connect,disconnect})=>({
  connect:async()=>{
    const token=$('#token').value.trim(),repo=$('#repo').value.trim(),buttons=[$('[data-act=connect]'),$('#foot button')]
    const failed=why=>sheet(`<h1>That didn’t connect</h1><p class="soft">${esc(why)}</p><div class="stk">${button('close','','OK',{cls:'go'})}</div>`)
    if(!token)return failed('Paste the token first.')
    if(repo&&!/^[\w.-]+\/[\w.-]+$/.test(repo))return failed('Enter the repo name like this: username/eighty-data.')
    // Leaving halfway could start a second athlete while the first is coming in.
    const busy=on=>{for(const b of buttons)b.disabled=on;buttons[0].textContent=on?'Connecting…':'Connect'}
    busy(true)
    const why=await connect(repo,token)
    if(!why)return done()
    busy(false);if(why===WHICH_REPO)$('#which').hidden=false
    failed(why)
  },
  disconnect:()=>sheet(`<h1>Disconnect this device?</h1><p class="soft">Nothing is deleted, here or on GitHub. You’ll need a token to connect again.</p><div class="stk">${button('disconnectYes','','Disconnect',{cls:'alt'})}${button('close','','Cancel')}</div>`),
  disconnectYes:()=>{closeSheet();disconnect()}
})
