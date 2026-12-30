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
export const closeSheet=()=>$('#sheet').close()
/** Fills the page. Keeps the scroll spot and the focused button, unless it's a new page. */
export function page({head='',view,foot},fresh){
  const at=$('#view').scrollTop,f=document.activeElement?.dataset
  $('#head').innerHTML=head;$('#view').innerHTML=view;$('#foot').innerHTML=foot
  $('#view').scrollTop=fresh?0:at
  if(!fresh&&f?.act)[...document.querySelectorAll(`#view [data-act="${f.act}"]`)].find(b=>b.dataset.v===f.v)?.focus({preventScroll:true})
}
export const shortDay=(day,o={weekday:'short',month:'short',day:'numeric'})=>new Date(day+'T12:00').toLocaleDateString(undefined,o)
