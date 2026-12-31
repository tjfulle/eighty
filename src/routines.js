import{slug}from'./drills.js'
// The shipped routines. A routine only points to drills, by id.
//
// Routine: id, n, skill, focus, min, solo (only done when he picks it), items,
//   list (a page to read, with a clock, instead of something to check off),
//   checklist (only a list to turn on and off), from and day (a day that takes its items from a checklist),
//   quiet (no clock on the page),
//   own (empty until he fills it), choice (stands for the skill in his week, and he picks the workout that day),
//   arm (when the routine asks more of the arm than its drills say)
// Item: drills, and use: 'one' (pick one), 'some' (pick a few) or 'all'
//   dose   {sets, lo, hi, rest} or {sets} or {secs, rounds}, plus text to show
//   amounts  what to do of each drill, when they differ
//   n      a name, when the item is more than its one drill
//   off    not on until he turns it on
//   days   the days of the cycle it's in, when it isn't all of them
const one=(names,text,dose,more)=>({drills:names.split('|').map(slug),use:'one',text,dose,...more})
const some=(n,names,text,dose,more)=>({...one(names,text,dose,more),n,use:'some'})
const every=(n,names,text,dose,more)=>({...one(names,text,dose,more),n,use:'all'})
// 'Jumping jacks~× 20': each drill with its own amount.
const each=(n,list)=>{const q=list.split('|').map(t=>t.split('~'));return{...every(n,q.map(t=>t[0]).join('|')),amounts:Object.fromEntries(q.map(([d,t])=>[slug(d),t]))}}
const lifts=(n,names,text,sets,lo,hi,more)=>({...one(names,text,{sets,lo,hi,...more?.dose}),n,...(more?.note?{note:more.note}:{})})
const s30=names=>names.split('|').map(n=>one(n,'30 s',{secs:30}))
// Only on these days of the throwing cycle.
const on=(days,item)=>({...item,days})
const REST={dose:{rest:150}},FAST={note:'Light ball. Throw every rep as fast as you can.'}

const BANDS='Pull-aparts~× 12|Rows~× 12|External rotation at side~10 / arm|External rotation at 90°~8 / arm|D1 diagonal pattern~10 / arm|D2 diagonal pattern~10 / arm|Serratus wall slides~× 10'
// A short one starts each workout, for what that workout uses.
const warm={
  speed:each('Warm-up','Leg swings~10 / leg|Hip openers~5 / side|A-skips~2 passes|High knees~2 passes|Lateral band walks~10 / side'),
  throwing:each('Warm-up','Jog, arm circles forward and back~2 passes|World’s greatest stretch~5 / side'),
  hitting:each('Warm-up','Hip openers~5 / side|Open books~6 / side'),
  infield:each('Warm-up','High knees, butt kicks, carioca~1 pass each|Lateral lunge~6 / side|Hip openers~5 / side')
}
const steps=names=>({...each('Ladder',names.split('|').map(n=>n+'~2 passes').join('|')),note:'Quick, light feet. This is footwork, not speed work.'})
// Sprints and jumps: a box to tap for each rep or set, and a rest after it.
const reps=(n,names,text,sets,rest,note)=>one(names,text,{sets,rest},{n,...(note&&{note})})
// After all that squatting.
const loosenHips=each('Loosen up','Hip flexor stretch~30 s / side|90/90 hold~30 s / side')
const spot=one('Hit your spot','10 swings',{},{note:'Pick a spot on the net. Count the hard ones that hit it. Beat last time.'})
const challenge=one('Challenge round','5 swings',{},{note:'Count hard line drives. Beat last time.'})
const activation=one('Swing activation','30 s each, no swings',{secs:30,rounds:['See saw','Half turn','Full turn']})
const moves=rounds=>one('Body moves','30 s each, no ball',{secs:30,rounds},{note:'In front of a mirror if you can.'})
const tee=(names,note='Start with Swing away, then pick 2–4 drills.')=>some('Tee','Swing away|'+names,'10 swings each',{},{note})
const mirror=names=>names.split('|').map(n=>one(n,'30 s, no ball',{secs:30},{note:'In front of a mirror if you can.'}))
const swings=(names,more='')=>every('Swings','Swing away|'+names,'10 swings each',{},{note:'Good swings beat more swings. Got time? Go through it twice.'+more})
const rounds=(name,note)=>one(name,'2–3 rounds × 5–8',{sets:3},{note})
const shuffle=every('Shuffle progression','Fielding position, L/R|Backhand, shuffle left|Forehand, shuffle right|Ready position to sprint|Lateral, hand in glove|Lateral to scap squeeze|Lateral to throw','Down and back each')
const hands=['Hands 1: no glove','Hands 2: with glove','Hands 3: glove to power position'].map(n=>every(n,'Funneling|Short hop, straight on|Short hop, backhand|Short hop, glove side','~5 each'))

const list=[
  {id:'warmup',list:true,n:'Pregame',skill:'warmup',min:15,focus:'The full warm-up before a game or practice',items:[
    each('Raise','Jog, arm circles forward and back~2 passes|Jumping jacks~× 20|High knees, butt kicks, carioca~1 pass each'),
    each('Mobility','Inchworm push-ups~× 5|World’s greatest stretch~5 / side|Reverse lunge with rotation~5 / side|Lateral lunge~6 / side|90/90 hip switches~× 8|Open books~6 / side|Knee-to-wall ankle rocks~8 / side'),
    each('Activation','Glute bridge~× 10|Side plank~20 s / side|Scap push-ups~× 10'),
    each('Arm care',BANDS),
    each('Speed','Pogo hops~2 × 10|A-skips~2 passes|Lateral bounds, stick landing~4 / side|Shuffle 3-5-7 to sprint~2 / direction|Crossover step, 10 yd sprint~2 / direction|Build-ups 70, 80, 90%~1 each')]},
  // One checklist, and a three-day cycle that takes its drills from it.
  {id:'throwing',checklist:true,n:'Throwing',skill:'throwing',focus:'Three days that take turns: distance, velocity, recovery.',items:[
    warm.throwing,each('Bands',BANDS),
    ...s30('Wrist flips'),on([3],{...one('Kneeling figure 8','30 s',{secs:30}),off:true}),on([3],{...one('Kneeling power position','30 s',{secs:30}),off:true}),
    on([1,3],one('Standing figure 8','30 s',{secs:30})),on([1,2],one('Standing power position','30 s',{secs:30})),on([2,3],one('Tempo arm swings','30 s',{secs:30})),
    one('Easy catch','5–8 min',{},{note:'Relaxed, comfortable distance.'}),...s30('Boxers|Jump backs|180s'),
    on([1],one('Throw on run','30 s',{secs:30})),on([1],one('Fly ball','5 each side',{},{note:'Get behind it, then throw through it.'})),on([1],one('Long toss progression','40–50 throws',{},{note:'Some arc, nice and loose. This is distance, not effort.'})),
    on([2],one('Quick feet, quick release','20 s × 2',{sets:2,secs:20},{note:'Count your throws.'})),on([2],one('On top from 70′','10 throws',{},{note:'Full effort, regular ball. Use a radar gun if you have one.'})),
    on([3],one('Ground ball','5 each side',{},{note:'Footwork first. Film a few throws and watch them.'})),on([3],one('Easy throws into a net','5 min',{},{note:'When you’re on your own.'}))]},
  {id:'distance-throw',from:'throwing',day:1,arm:1.5,list:true,n:'Throwing: distance',skill:'throwing',min:40,focus:'Long toss, nice and loose',items:[]},
  {id:'full-throw',from:'throwing',day:2,arm:2,list:true,n:'Throwing: velocity',skill:'throwing',min:35,focus:'Fewer throws, full effort',items:[]},
  {id:'easy-throw',from:'throwing',day:3,list:true,n:'Throwing: recovery',skill:'throwing',min:25,focus:'Light throws and clean footwork',items:[]},
  {id:'throwing-own',own:true,solo:true,list:true,n:'My throwing day',skill:'throwing',focus:'The one you built',items:[]},
  {id:'speed-1',n:'Speed A',skill:'speed',min:45,focus:'Acceleration and top speed',items:[warm.speed,
    steps('One-in|Two-in|Lateral two-in|In-in-out-out'),
    reps('Jump','Broad jump|Box jump','3 × 3',3,60),
    reps('Acceleration','Acceleration sprint, 15–20 yd|Steal starts, 30 yd|10 yd starts','6 reps',6,75,'Do the last two from your steal lead. Stop if you’re slowing down.'),
    reps('Top speed','Flying 10s|30 yd fly|First to third','3 reps',3,90),
    reps('Agility','Shuffle to crossover sprint|Figure 8|Stop and go','3 × 2',3,90),
    reps('React','Reactive first step|Ball reaction','4 reps',4,105),
    {...one('Timed 60','1 rep'),off:true}]},
  {id:'speed-2',n:'Speed B',skill:'speed',min:45,focus:'Agility and change of direction',items:[warm.speed,
    steps('Ickey shuffle|Lateral in-in-out-out|Crossover steps|Single-leg hops, ladder'),
    reps('Jump','Lateral bounds|Single-leg hops','3 × 4 / side',3,60),
    reps('Change of direction','5-10-5|Stop and go','4 reps',4,105,'Sink into the stop, then drive out of it.'),
    reps('React','Reactive change of direction|Ball reaction','6 reps',6,105),
    reps('Acceleration','Acceleration sprint, 15–20 yd|Home to first|Steal starts, 30 yd','4 reps',4,75,'Do the last two out of your swing, home to first. Stop if you’re slowing down.'),
    reps('Agility','Shuffle to crossover sprint|Figure 8','3 × 2',3,90)]},
  {id:'speed-own',own:true,solo:true,n:'My speed day',skill:'speed',focus:'The one you built',items:[]},
  // Replaced by the two above. Their drills still get their amounts from here.
  {id:'speed-a',hidden:true,n:'Speed A',skill:'speed',items:[one('Broad jump','4 × 3',{sets:4}),one('Box jump','3 × 4',{sets:3}),one('Lateral bounds','3 × 6 / side',{sets:3}),one('10 yd starts','4 reps',{sets:4}),one('Steal starts, 30 yd','4 reps',{sets:4}),one('5-10-5','4 reps',{sets:4})]},
  {id:'speed-b',hidden:true,n:'Speed B',skill:'speed',items:[one('Pogos','3 × 15',{sets:3}),one('Single-leg hops','3 × 4 / side',{sets:3}),one('30 yd fly','4 reps',{sets:4}),one('Home to first','3 reps',{sets:3}),one('First to third','2 reps',{sets:2}),one('Timed 60','1 rep')]},
  {id:'agility',hidden:true,n:'Agility',skill:'agility',items:[steps('Ickey shuffle|Lateral shuffle|1-in, 2-out|Crossover steps'),one('Figure 8','4 reps',{sets:4}),one('Stop and go','4 reps',{sets:4}),one('Ball reaction','2 × 6',{sets:2})]},
  {id:'strength-a',n:'Strength A',skill:'strength',min:60,focus:'Squat, press, row',items:[
    each('Mobility','World’s greatest stretch~5 / side|Knee-to-wall ankle rocks~8 / side|90/90 hip switches~× 8|Open books~6 / side'),
    lifts('Rotational throw','Scoop toss|Rotational slam|Shot put throw','3 × 5 / side',3,undefined,undefined,FAST),
    lifts('Squat','Back squat|Front squat|Goblet squat|Trap bar squat','4 × 4–6',4,4,6,REST),
    lifts('Chest press','Barbell bench|DB bench|Incline DB bench|Machine press|Push-up','3 × 6–8',3,6,8,REST),
    lifts('Row','Barbell row|DB row|Cable row|Chest-supported row|Inverted row','3 × 8–10',3,8,10),
    lifts('Single-leg squat','Split squat|Bulgarian split squat|Step-up|Reverse lunge','3 × 6–8 / side',3,6,8),
    lifts('Hamstring curl','Nordic curl|Slider leg curl|Machine leg curl','3 × 4–6',3,4,6,{note:'Lower slowly. Start with 2 sets the first week, because these make you sore.'}),
    lifts('Anti-rotation core','Pallof press|Half-kneeling Pallof press|Bear hold shoulder tap','3 × 10 / side',3,10,10,{note:'Don’t let it turn you.'})]},
  {id:'strength-b',n:'Strength B',skill:'strength',min:60,focus:'Hinge, pull, overhead',items:[
    each('Mobility','Reverse lunge with rotation~5 / side|Lateral lunge~6 / side|Hip flexor stretch~30 s / side|Scap push-ups~× 10'),
    lifts('Rotational throw','Shot put throw|Scoop toss|Rotational slam','3 × 5 / side',3,undefined,undefined,FAST),
    lifts('Hinge','Trap bar deadlift|RDL|DB RDL','4 × 4–6',4,4,6,REST),
    lifts('Vertical pull','Pull-up|Chin-up|Lat pulldown','3 × 6–8',3,6,8,REST),
    lifts('Overhead press','Landmine press|DB overhead press|Machine overhead press','3 × 6–8',3,6,8),
    lifts('Hip extension','Hip thrust|Single-leg RDL','3 × 8–10',3,8,10),
    lifts('Carry','Farmer carry|Suitcase carry','3 × 30 yd',3),
    lifts('Rotational core','Cable chop|Cable lift','3 × 8 / side',3,8,8,{note:'Turn from your hips, not your arms.'})]},
  {id:'strength-own',own:true,solo:true,n:'My strength day',skill:'strength',focus:'The one you built',items:[]},
  {id:'hitting',choice:true,n:'Hitting',skill:'hitting',focus:'You pick the workout',items:[]},
  {id:'hitting-1',n:'Hitting 1',skill:'hitting',min:20,focus:'Start here: load and stride',items:[warm.hitting,...mirror('Stride drill|Separation drill|Full turns'),swings('Rock the baby|Crossover drill|Knob to knee|Hit pause drill|Bat path drill')]},
  {id:'hitting-2',n:'Hitting 2',skill:'hitting',min:20,focus:'Swing path and finish',items:[warm.hitting,...mirror('Stride drill|Separation drill|Half turns|Full turns'),swings('Knob to knee|Hit pause drill|Bat path drill|Get on plane|Paint stick drill')]},
  {id:'hitting-3',n:'Hitting 3',skill:'hitting',min:20,focus:'Balance and timing',items:[warm.hitting,...mirror('Stride drill|Separation with resistance|Half turns|Full turns|Full turns with timing'),swings('Knob to knee|Flamingo|Bat path drill|Get on plane|Changeup drill',' Someone tosses for the changeup drill.')]},
  {id:'hitting-4',n:'Hitting 4',skill:'hitting',min:20,focus:'Adjust to a moving ball',items:[warm.hitting,...mirror('Separation with resistance|Half turns|Full turns|Full turns with timing'),swings('Flamingo|Bat path drill|Get on plane|Changeup drill|Bounced ball',' Someone tosses for the last two.')]},
  {id:'quick-tee',n:'Tee at home',skill:'hitting',min:15,focus:'Just you and a tee, about 40 swings',items:[warm.hitting,activation,tee('Bat path drill|Get on plane|Knob to knee|Flamingo|Hit pause drill','Swing away, then two drills.'),spot]},
  {id:'hitting-own',own:true,solo:true,n:'My hitting day',skill:'hitting',focus:'The one you built',items:[]},
  // Replaced by the four above. Their drills still get their amounts from here.
  {id:'hitting-a',hidden:true,n:'Hitting A',skill:'hitting',min:30,focus:'Home tee: path and plane',items:[moves(['Separation drill','Half turns','Full turns']),tee('Bat path drill|Get on plane|Knob to knee|Crossover drill|Rock the baby'),one('Inside, middle, away','5 swings each',{},{note:'Move the tee: inside pitch out front, away pitch deeper.'}),spot]},
  {id:'hitting-b',hidden:true,n:'Hitting B',skill:'hitting',min:30,focus:'Cage: build up speed',items:[activation,one('Tee warm-up','10 swings'),some('Toss drills','Soft toss|Slow feeder|Bounced ball|Changeup drill','10 swings each',{},{note:'Pick one or two.'}),
    rounds('Overhand toss|Slow feeder','Medium speed. Third round is optional.'),rounds('Fast feeder','Go up in speed each round. Third round is optional.'),{...challenge,optional:true}]},
  {id:'hitting-c',hidden:true,n:'Hitting C',skill:'hitting',min:30,focus:'Home tee: lower half and timing',items:[moves(['Stride drill','Separation with resistance','Full turns with timing']),tee('Flamingo|Hit pause drill|Paint stick drill|Knob to knee|Kabooom'),one('High and low','5 swings each',{},{note:'Move the tee, keep the same swing.'}),spot]},
  {id:'hitting-d',hidden:true,n:'Hitting D',skill:'hitting',min:30,focus:'Cage: compete',items:[activation,one('Tee warm-up','10 swings'),rounds('Mixed toss|Slow feeder','A thrower mixes speed and location. On the feeder, change speed each round.'),rounds('Fast feeder','Game speed. Third round is optional.'),
    {...one('Situational hitting','3–5 swings each',{},{note:'Two strikes. Runner on second, no outs: right side. Runner on third, one out: drive it deep. Hit and run.'}),optional:true},{...challenge,optional:true}]},
  {id:'catching-a',arm:1,n:'Catching A',skill:'catching',min:45,focus:'Receive and block',items:[
    each('Mobility','Knee-to-wall ankle rocks~8 / side|90/90 hip switches~× 8|Deep squat hold, heels down~30 s|Lateral band walks~10 / side|Open books~6 / side'),
    every('Receiving','Barehand short hops|Glove inside and outside|Glove high and low','15 min',{secs:900},{note:'Finish with random locations and speeds.'}),
    every('Blocking','Straight-on blocks|Lateral blocks|Block and recover','20 min',{secs:1200},{note:'Finish at random. Five clean in a row to end.'}),loosenHips]},
  {id:'catching-b',n:'Catching B',skill:'catching',min:55,focus:'Transfer, throw, situations',items:[
    each('Mobility','Knee-to-wall ankle rocks~8 / side|Lateral lunge~6 / side|Reverse lunge with rotation~5 / side|Open books~6 / side|Scap push-ups~× 10'),
    every('Receiving warm-up','Glove straight-on|Receiving on the move','5 min',{secs:300}),every('Throwing','Glove-to-hand transfers|Quick feet, no ball|Throws to second','15 min',{secs:900}),
    every('Game situations','Bunt coverage|Dropped third strike|Wild pitch or passed ball|Foul pop-ups','15 min',{secs:900}),one('Catcher chaos','10 min',{secs:600},{note:'Mix blocks, bunt, pop-up, throw.'}),loosenHips]},
  {id:'catching-solo',arm:1,n:'Catching solo',skill:'catching',min:20,solo:true,focus:'When nobody can throw to you',items:[
    each('Mobility','Knee-to-wall ankle rocks~8 / side|90/90 hip switches~× 8|Deep squat hold, heels down~30 s'),
    one('Blocking footwork','3 × 6',{sets:3},{note:'Straight, left, right. Drop, block, recover to your feet.'}),one('Glove-to-hand transfers','3 × 10',{sets:3}),one('Throwing footwork, no ball','3 × 5',{sets:3}),{...one('Wall receiving','3 × 15',{sets:3},{note:'Tennis ball off a wall, barehand. Stick each one.'}),optional:true}]},
  {id:'hands',list:true,quiet:true,n:'Daily hands',skill:'hands',min:10,focus:'Off a wall or rebounder',items:[
    {...each('Knees, bare hand','Wall short hop, straight on~× 5|Wall short hop, glove side~× 5|Wall short hop, backhand~× 5'),note:'Kneel 6–8 feet away. Toss it easy so it hops right in front of you. Use a tennis ball.'},
    {...each('Knees, glove on','Wall short hop, straight on~× 5|Wall short hop, glove side~× 5|Wall short hop, backhand~× 5'),note:'Glove hand only. Reach out front and go get it.'},
    {...each('On your feet','Two hands, funnel to chest~× 5|Glove side, one hand~× 5|Backhand, right foot forward~× 5|Backhand, left foot forward~× 5'),note:'Stay low, eyes behind the ball.'},
    {...each('Speed it up','Rapid-fire short hops~× 10|Slow roller off the wall~× 5|Field to power position~× 5|Glove-to-hand transfers~× 10'),note:'Quick hands. Missing a few is fine.'}]},
  {id:'infield-a',n:'Infield A',skill:'infield',min:45,focus:'Range and feet',items:[warm.infield,shuffle,...hands,one('Choose your hop'),one('Fungos','Rest of session',{},{note:'Feet to the ball. Backhand, glove side, forehand, in-between hops.'})]},
  {id:'infield-b',n:'Infield B',skill:'infield',min:45,focus:'Exchange and throws',items:[warm.infield,shuffle,...hands,one('Choose your hop'),every('Fungos','Fungos|Throws to first, game speed','Rest of session',{},{note:'Get to the throwing position. Clean exchange, slow rolls, charges.'})]},
  {id:'infield-solo',arm:1,n:'Infield solo',skill:'infield',min:20,solo:true,focus:'By yourself, with a wall if you have one',items:[warm.infield,shuffle,{...one('Wall ball','15 each',{},{note:'Straight on, backhand, glove side, short hops.'}),optional:true},one('Glove-to-hand transfers','3 × 10',{sets:3}),one('Slow roller footwork, no throw','2 × 5',{sets:2})]},
  // No longer used.
  {id:'tune-up',hidden:true,n:'Tune-up',skill:'speed',min:15,items:[one('10 yd starts','3 easy reps',{sets:3}),{...one('Swing away','10 easy swings'),optional:true}]},
  {id:'recovery',n:'Recovery',skill:'recovery',min:8,items:[...['Hip flexor stretch','90/90 hold'].map(n=>one(n,'45 s / side',{secs:45,rounds:['Left','Right']})),one('Deep squat hold, heels down','60 s',{secs:60}),one('Cross-body shoulder stretch','30 s / side',{secs:30,rounds:['Left','Right']}),one('Open books','6 / side'),one('Easy walk','5 min',{secs:300})]}
]
export const ROUTINES=Object.fromEntries(list.map(r=>[r.id,r]))

// A routine is as hard on the arm and legs as its hardest drill. Heavy legs takes two such drills:
// one box jump in a hitting routine doesn't make it a leg day.
export function load(routine,drills){
  const picks=routine.items.flatMap(i=>i.drills.map(id=>drills[id]).filter(Boolean)),heavy=routine.items.filter(i=>i.drills.some(id=>drills[id]?.legs===2)).length
  return{arm:Math.max(routine.arm||0,...picks.map(d=>d.arm)),legs:heavy>1?2:Math.min(1,Math.max(0,...picks.map(d=>d.legs)))}
}

// ---------- What he has turned on ----------
/** Names one drill in one item, since a drill can be in a routine twice. */
export const pickKey=(item,drill)=>(item.n||item.drills[0])+'/'+drill
/** The shipped item that a changed one came from. */
export const shippedItem=(id,item)=>ROUTINES[id].items.find(i=>i.n===item.n&&item.drills.every(d=>i.drills.includes(d)))
/** What's on in a shipped routine. Until he changes it: the first choice of each 'pick one', and all of everything else that isn't `off`. */
export const picksOf=routine=>routine.on||routine.items.filter(i=>!i.off).flatMap(i=>(i.use==='one'?i.drills.slice(0,1):i.drills).map(d=>pickKey(shippedItem(routine.id,i)||i,d)))
/** The items with only what's on. Two lifts on in the same item become two items, and the ones that are off stay as swaps. */
export const pickedItems=(routine,on)=>routine.items.flatMap(item=>{
  const isOn=d=>on.includes(pickKey(item,d)),picked=item.drills.filter(isOn)
  if(!picked.length)return[]
  return item.use==='one'?picked.map(d=>({...item,drills:[d,...item.drills.filter(q=>!isOn(q))]})):[{...item,drills:picked}]
})
/** An item for a drill he added himself, with the amount it has in a shipped routine. Hard throws only go on the velocity day of the cycle. */
export const addedItem=drill=>{
  const known=Object.values(ROUTINES).flatMap(r=>r.items).filter(i=>i.drills.includes(drill.id)),alone=known.find(i=>i.use==='one'),listed=known.find(i=>i.amounts)
  const amount=alone?{text:alone.text,dose:alone.dose||{},...(alone.note&&{note:alone.note})}:listed?{text:listed.amounts[drill.id],dose:{}}:drill.log==='weight'?{text:'3 × 8–10',dose:{sets:3,lo:8,hi:10}}:{text:'',dose:{}}
  return{drills:[drill.id],use:'one',...amount,...(drill.skill==='throwing'&&drill.arm>1&&{days:[2]})}
}
/** The items of one day in a cycle. */
export const dayItems=(items,day)=>items.filter(i=>!i.days||i.days.includes(day))
