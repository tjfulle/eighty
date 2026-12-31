// The shipped drill library. A drill's id is filed with everything ever done with it,
// so ids are never changed or reused. To rename a drill, give it its old id: ['New name',{id:'old-id'}].
//
// skill    which part of training it belongs to
// arm      1 throwing, 1.5 long toss, 2 hard throwing. legs: 1 light, 2 heavy
// partner  can't be done alone
// log      what can be recorded besides doing it: weight, count {label,max} or number {metric}
export const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const group=(shared,list)=>list.map(q=>{const[n,own]=[].concat(q);return{id:slug(n),n,arm:0,legs:0,...shared,...own}})
const lift=(own,list)=>group({skill:'strength',log:'weight',...own},list)
const count=(label,max)=>({log:'count',label,max}),number=metric=>({log:'number',metric})

const all=[
  ...group({skill:'warmup'},['Jog, arm circles forward and back','Jumping jacks','High knees, butt kicks, carioca','Inchworm push-ups','World’s greatest stretch','Reverse lunge with rotation','Lateral lunge','90/90 hip switches','Open books','Knee-to-wall ankle rocks','Glute bridge','Side plank','Scap push-ups','Pogo hops','A-skips','High knees','Leg swings','Hip openers','Lateral band walks','Lateral bounds, stick landing','Shuffle 3-5-7 to sprint','Crossover step, 10 yd sprint','Build-ups 70, 80, 90%']),
  ...group({skill:'armcare'},['Pull-aparts','Rows','External rotation at side','External rotation at 90°','D1 diagonal pattern','D2 diagonal pattern','Serratus wall slides']),

  ...group({skill:'throwing',arm:1},['Wrist flips','Kneeling figure 8','Kneeling power position','Standing figure 8','Standing power position','Tempo arm swings','Easy throws into a net']),
  ...group({skill:'throwing',arm:1,partner:true},['Easy catch','Boxers','Jump backs','180s','Throw on run',
    ['Long toss progression',{arm:1.5}],['On top from 70′',{arm:2}],['Quick feet, quick release',{arm:2,...count('Throws in 20 s',99)}],'Ground ball','Fly ball']),

  ...group({skill:'speed',legs:2},[['Box jump',{note:'Step down, don’t jump down. No box? Do squat jumps.'}],['Lateral bounds',{note:'Stick each landing.'}],['Pogos',{note:'Stiff ankles, quick off the ground.'}],'Single-leg hops',['Broad jump',{note:'Stick the landing. Measure your best one.',...number('broad')}],
    ['Acceleration sprint, 15–20 yd',{note:'Standing or staggered start. Everything you’ve got from the first step.'}],['10 yd starts',{note:'Go when you’re ready.'}],['Steal starts, 30 yd',{note:'From your lead. Go when you’re ready.'}],['Home to first',{note:'Run through the bag.'}],
    ['Flying 10s',{note:'Build up for 10–15 yards, then sprint the last 10.'}],['30 yd fly',{note:'20 build, 10 fast.'}],['First to third',{note:'Round second hard. Set cones for the curve if you’re not on a field.'}],
    ['5-10-5',{note:'Start at the middle cone: 5 yards, 10 back, 5 through. Switch the way you start. Film it from the middle cone and time your best.',...number('shuttle')}],['Timed 60',{note:'Every other week, when someone can time it.',partner:true,...number('sixty')}]]),
  ...group({skill:'agility',legs:1},[['Shuffle to crossover sprint',{note:'Shuffle 5 yards, cross over and sprint 10. Go once each way per set.'}],['Figure 8',{note:'Two cones, 10 feet apart. Tight turns, both ways.'}],['Stop and go',{note:'Sprint 10 yards, stop in two steps, go again.'}],['Called cones',{hidden:true}],
    ['Reactive first step',{partner:true,note:'A partner points or calls a side. Go 5–10 yards. On your own? Swap to ball reaction.'}],['Reactive change of direction',{partner:true,note:'Shuffle until a partner points or calls a side, then cut and go 5–10 yards. On your own? Swap to ball reaction.'}],['Ball reaction',{note:'Tennis ball off a wall, underhand, and beat the second bounce. With a partner, they drop it.'}]]),
  ...group({skill:'agility',legs:1},['Ickey shuffle','Lateral shuffle','1-in, 2-out','Crossover steps','One-in','Two-in','Lateral two-in','In-in-out-out','Lateral in-in-out-out','Single-leg hops, ladder']),

  ...lift({legs:2},['Back squat','Front squat','Goblet squat','Trap bar squat','Trap bar deadlift','RDL','DB RDL','Hip thrust','Single-leg RDL','Split squat','Bulgarian split squat','Step-up','Reverse lunge']),
  ...lift({legs:1},['Nordic curl','Slider leg curl','Machine leg curl','Standing calf raise','Single-leg calf raise','Seated calf raise']),
  ...lift({},['Barbell bench','DB bench','Incline DB bench','Machine press','Push-up','Barbell row','DB row','Cable row','Chest-supported row','Inverted row','Pull-up','Chin-up','Lat pulldown','Landmine press','DB overhead press','Machine overhead press','Pallof press','Half-kneeling Pallof press','Bear hold shoulder tap','Farmer carry','Suitcase carry','Scoop toss','Shot put throw','Rotational slam','Cable chop','Cable lift']),

  ...group({skill:'hitting'},['Swing activation','Body moves','Stride drill','Separation with resistance','Half turns','Full turns','Full turns with timing']),
  ...group({skill:'hitting'},['Swing away','Bat path drill','Get on plane','Knob to knee','Flamingo','Hit pause drill','Separation drill','Crossover drill','Rock the baby','Paint stick drill','Kabooom','Tee warm-up','Inside, middle, away','High and low',['Hit your spot',count('On target',10)]]),
  ...group({skill:'hitting',partner:true},['Soft toss','Bounced ball','Changeup drill','Overhand toss','Mixed toss','Situational hitting',['Challenge round',count('Hard line drives',5)]]),
  ...group({skill:'hitting'},['Slow feeder','Fast feeder']),

  ...group({skill:'catching',arm:1,partner:true},[['Glove straight-on',{arm:0}],['Glove inside and outside',{arm:0}],['Glove high and low',{arm:0}],['Receiving on the move',{arm:0}],['Straight-on blocks',{arm:0}],['Lateral blocks',{arm:0}],['Block and recover',{arm:0}],'Bunt coverage','Dropped third strike','Wild pitch or passed ball',['Foul pop-ups',{arm:0}],['Catcher chaos',{arm:2}],['Throws to second',{arm:2,...count('Throws to second',99)}]]),
  ...group({skill:'catching'},['Barehand short hops','Blocking footwork','Glove-to-hand transfers','Quick feet, no ball','Throwing footwork, no ball','Wall receiving']),

  ...group({skill:'infield'},['Fielding position, L/R','Backhand, shuffle left','Forehand, shuffle right','Ready position to sprint','Lateral, hand in glove','Lateral to scap squeeze','Lateral to throw','Slow roller footwork, no throw','Wall ball']),
  ...group({skill:'infield'},['Wall short hop, straight on','Wall short hop, glove side','Wall short hop, backhand','Two hands, funnel to chest','Glove side, one hand','Backhand, right foot forward','Backhand, left foot forward','Rapid-fire short hops','Field to power position','Slow roller off the wall']),
  ...group({skill:'infield',partner:true},['Funneling','Short hop, straight on','Short hop, backhand','Short hop, glove side','Choose your hop',['Fungos',{arm:1}],['Throws to first, game speed',{arm:2}]]),

  ...group({skill:'recovery'},['Hip flexor stretch','90/90 hold','Deep squat hold, heels down','Cross-body shoulder stretch','Easy walk'])
]

const VIDEOS={
  'back-squat':'ultWZbUMPL8','barbell-bench':'CayG6UYqL8g','bulgarian-split-squat':'3ttYrZNeUIs','pallof-press':'HXrLaqNIkTs','nordic-curl':'9XOaewLMMrs','scoop-toss':'28SgOY6CgHo','trap-bar-deadlift':'1jC_nqcSCp8','rdl':'qWb5Zr98B-M','db-rdl':'hQgFixeXdZo','pull-up':'9yVGh3XbJ34','landmine-press':'H94pwr-7iN0',
  'ickey-shuffle':'CtrbzBSM1KU','lateral-shuffle':'-3kmbF30YYE','1-in-2-out':'qdAzIaV0610','crossover-steps':'94QbG9xUrgs','broad-jump':'kJcfH1iovQQ','box-jump':'Joq5e3MguEQ','lateral-bounds':'Biqvx8sMuvs','pogos':'s_qM8NDHp1k','single-leg-hops':'_TQ1_LN63Ew','10-yd-starts':'96qP8O0WEqw','steal-starts-30-yd':'9VXZXbxAs10','5-10-5':'GZOo12gmVsQ','30-yd-fly':'29xcEcWtlvI','home-to-first':'x3Qkp3QUczo','stop-and-go':'6SHPKoZ7oUQ',
  'world-s-greatest-stretch':'T6j7BpxeqqU','90-90-hip-switches':'pdSKeez7KIU','open-books':'peeW19ofFUg','knee-to-wall-ankle-rocks':'ElrpduJn92Y','inchworm-push-ups':'VBLLBRPTrfc','serratus-wall-slides':'yJZ6Tpd5j58','external-rotation-at-90':'3Wf1GY60SWs','90-90-hold':'csZg2sqZG4I',
  'wrist-flips':'ZapqfTIKeOw','standing-figure-8':'OJMYGqwhxhw','standing-power-position':'qZlzXFNZYY0','long-toss-progression':'Dako4zqyN2Y','quick-feet-quick-release':'wiC-34RGpOI','flying-10s':'YwGVhDyQZeE','shuffle-to-crossover-sprint':'Vu-2wL-dt7Q','ball-reaction':'-pudLqL4GdA','in-in-out-out':'SybJ4cCnR64','lateral-in-in-out-out':'6rkW1Mmz4Ak',
  'front-squat':'hmUbw3V1wWU','goblet-squat':'q4CSeayuKbo','hip-thrust':'mPmlbj9Uf1s','single-leg-rdl':'QiVFZZkwpNM','split-squat':'0dImWxZvWdw','step-up':'aKj-6hgiViA','machine-leg-curl':'q1cKTmaeQWo','seated-calf-raise':'6O5hh1rBtx8','db-bench':'Soq7ElEu0MU','incline-db-bench':'xBj33JqHOPI','machine-press':'P8Hx90LdGH4','barbell-row':'vmHbJ_JmUS4','db-row':'STQRoYJC83o','cable-row':'7BkgqzC6WsM','chest-supported-row':'llFTFDwmGcw','lat-pulldown':'von4DUh9soE','db-overhead-press':'rkkCpKSccjQ','machine-overhead-press':'3R14MnZbcpw','farmer-carry':'E94UNm8fD-4','rotational-slam':'rA5uUD5JG9M',
  'stride-drill':'BbxxaQpOjHg','bat-path-drill':'4Jnd8N9Lwv4','knob-to-knee':'KiVl7U2Fou4','flamingo':'KtNrHXT9rak','hit-pause-drill':'-XMOAwnsBDs','separation-drill':'lVQC9VSAwbw','crossover-drill':'bg8JVGzbUPY','paint-stick-drill':'BRW1n_OKHfU','half-turns':'K0YgOb78OzY',
  'glove-straight-on':'bWStjkKumTw','straight-on-blocks':'0ahP9ephnoI','lateral-blocks':'5t6Tm2leLP0','block-and-recover':'NlJ7wJ14CA8','throws-to-second':'5No9AeOjGIk','glove-to-hand-transfers':'G-L5IEHQMgc','throwing-footwork-no-ball':'LpR4QgQK2AE','quick-feet-no-ball':'uFfOZts-ZwE','wild-pitch-or-passed-ball':'rWGsnSuKK54','wall-ball':'c8xLMckpdPw','short-hop-straight-on':'44k2DWo9TaU','short-hop-backhand':'4lHdInOtOCc','short-hop-glove-side':'WOYKvsSPHtE','slow-roller-footwork-no-throw':'ytmBAo1_bsM'
}
export const DRILLS=Object.fromEntries(all.map(d=>[d.id,VIDEOS[d.id]?{...d,video:'https://youtu.be/'+VIDEOS[d.id]}:d]))
export const SHIPPED=all.length
