// Days are 'YYYY-MM-DD' strings everywhere, so a time zone can never move a workout.
// Weeks start on Monday, and weekday 0 is Monday.
const num=day=>Math.round(Date.parse(day+'T00:00:00Z')/864e5)
export const dayOf=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
export const addDays=(day,n)=>new Date((num(day)+n)*864e5).toISOString().slice(0,10)
export const daysBetween=(from,to)=>num(to)-num(from)
export const weekday=day=>(num(day)+3)%7
export const weekStart=day=>addDays(day,-weekday(day))
