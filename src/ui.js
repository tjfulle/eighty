// Small helpers every screen uses.
export const $=q=>document.querySelector(q)
export const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';')
/** A button that calls the action `act` with `v`. */
export const button=(act,v,label,{on,cls='',off,aria}={})=>`<button type="button" data-act="${act}" data-v="${esc(v)}" class="${cls}${on?' on':''}" ${on===undefined?'':`aria-pressed="${!!on}"`} ${off?'disabled':''} ${aria?`aria-label="${esc(aria)}"`:''}>${label}</button>`
export const note=(html,warn)=>`<p class="note${warn?' warn':''}">${html}</p>`
export function sheet(html){
  const d=$('#sheet'),top=d.open?d.scrollTop:0
  d.innerHTML=html
  if(!d.open)d.showModal()
  d.scrollTop=top
}
export const comingSoon=()=>sheet(`<h1>Workouts coming soon</h1><p class="soft">You can still put this in your week.</p><div class="stk">${button('close','','OK',{cls:'go'})}</div>`)
export const closeSheet=()=>$('#sheet').close()
/** Fills the page. Keeps the scroll spot and the focused button, unless it's a new page. */
export function page({head='',view,foot},fresh){
  const at=$('#view').scrollTop,f=document.activeElement?.dataset
  $('#head').innerHTML=head;$('#view').innerHTML=view;$('#foot').innerHTML=foot
  $('#view').scrollTop=fresh?0:at
  if(!fresh&&f?.act)[...document.querySelectorAll(`#view [data-act="${f.act}"]`)].find(b=>b.dataset.v===f.v)?.focus({preventScroll:true})
}
export const shortDay=(day,o={weekday:'short',month:'short',day:'numeric'})=>new Date(day+'T12:00').toLocaleDateString(undefined,o)

const ICONS={
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  ball:'<circle cx="12" cy="12" r="9"/><path d="M6 5.5c3 3.5 3 9.5 0 13M18 5.5c-3 3.5-3 9.5 0 13"/>',
  bat:'<path d="M4 20l5-5M8 16 17.5 4.5a2.1 2.1 0 0 1 3 3L9 17z"/><circle cx="6" cy="7" r="2.5"/>',
  bolt:'<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  lift:'<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>',
  mitt:'<path d="M7 20c-3-3-4-7-3-11 .3-2 2.7-2 3 0V6c0-2 3-2 3 0V5c0-2 3-2 3 0v1c0-2 3-2 3 0v4c1-2 4-1.5 3.5 1C18.5 16 16 20 13 20z"/><circle cx="11.5" cy="13" r="2.5"/>',
  diamond:'<path d="M12 4l8 8-8 8-8-8z"/><path d="M12 10l2 2-2 2-2-2z"/>',
  cone:'<path d="M10.5 4h3l4 14h-11zM8.8 10h6.4M7.5 14.5h9M4 20h16"/>',
  moon:'<path d="M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  check:'<path d="M5 12.5 10 17l9-10"/>',
  chart:'<path d="M4 17l5-6 4 3 7-8M15 6h5v5"/>',
  play:'<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  next:'<path d="M9 5l7 7-7 7"/>'
}
export const icon=n=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]||ICONS.check}</svg>`

/** His picture, or an icon until there is one. */
export const face=photo=>/^data:image\//.test(photo)?`<img class="face" src="${esc(photo)}" alt="">`:icon('user')
/** The bar on top of the two main pages, and the tabs under them. */
export const topBar=(day,photo)=>`<div class="top"><span class="soft">${shortDay(day)}</span><nav>${button('go','week','Plan')}${button('go','drills','Drills')}<button type="button" class="me" popovertarget="menu" aria-label="Your menu">${face(photo)}</button></nav></div><div id="menu" popover>${button('go','profile','Profile')}${button('go','events','Events')}${button('go','settings','Settings')}${button('logOut','','Log out')}</div>`
export const tabs=now=>`<nav class="tabs">${[['today','sun','Today'],['progress','chart','Progress']].map(([k,i,n])=>button('go',k,icon(i)+n,{on:k===now})).join('')}</nav>`
