// The shipped drill library. A drill's id is filed with everything ever done with it,
// so ids are never changed or reused. To rename a drill, give it its old id: ['New name',{id:'old-id'}].
//
// skill    which part of training it belongs to
// arm      1 throwing, 2 hard throwing. legs: 1 light, 2 heavy
// partner  can't be done alone. needs: gear, all of it
// log      what can be recorded besides doing it: weight, count {label,max} or number {metric}
export const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const group=(shared,list)=>list.map(q=>{const[n,own]=[].concat(q);return{id:slug(n),n,arm:0,legs:0,needs:[],...shared,...own}})
const lift=(own,list)=>group({skill:'strength',log:'weight',needs:['gym'],...own},list)
const db={needs:['dumbbells']},none={needs:[]},count=(label,max)=>({log:'count',label,max}),number=metric=>({log:'number',metric})

const all=[
  ...group({skill:'warmup'},['Jog, arm circles forward and back','Jumping jacks','High knees, butt kicks, carioca','Inchworm push-ups','World’s greatest stretch','Reverse lunge with rotation','Lateral lunge','90/90 hip switches','Open books','Knee-to-wall ankle rocks','Glute bridge','Side plank','Scap push-ups','Pogo hops','A-skips','Lateral bounds, stick landing','Shuffle 3-5-7 to sprint','Crossover step, 10 yd sprint','Build-ups 70, 80, 90%']),
  ...group({skill:'armcare'},['Pull-aparts','Rows','External rotation at side','External rotation at 90°','D1 diagonal pattern','D2 diagonal pattern','Serratus wall slides']),

  ...group({skill:'throwing',arm:1},['Wrist flips','Kneeling figure 8','Kneeling power position','Standing figure 8','Standing power position','Tempo arm swings',['Easy throws into a net',{needs:['net']}]]),
  ...group({skill:'throwing',arm:1,partner:true},['Easy catch','Boxers','Jump backs','180s','Throw on run',
    ['Long toss progression',{arm:2}],['On top from 70′',{arm:2}],['Quick feet, quick release',{arm:2,...count('Throws in 20 s',99)}],'Ground ball','Fly ball']),

  ...group({skill:'speed',legs:2},['Box jump','Lateral bounds','10 yd starts','Steal starts, 30 yd','Pogos','Single-leg hops','30 yd fly','Home to first','First to third',
    ['Broad jump',number('broad')],['5-10-5',{needs:['cones'],...number('shuttle')}],['Timed 60',{partner:true,...number('sixty')}]]),
  ...group({skill:'agility',legs:1,needs:['cones']},['Figure 8','Stop and go',['Called cones',{hidden:true}],['Ball reaction',{needs:['wall']}]]),
  ...group({skill:'agility',legs:1,needs:['ladder']},['Ickey shuffle','Lateral shuffle','1-in, 2-out','Crossover steps']),

  ...lift({legs:2},['Back squat','Front squat',['Goblet squat',db],'Trap bar squat','Trap bar deadlift','RDL',['DB RDL',db],'Hip thrust',['Single-leg RDL',db],['Split squat',db],['Bulgarian split squat',db],['Step-up',db],['Reverse lunge',db]]),
  ...lift({legs:1},[['Nordic curl',none],['Slider leg curl',none],'Machine leg curl',['Standing calf raise',none],['Single-leg calf raise',none],'Seated calf raise']),
  ...lift({},['Barbell bench',['DB bench',db],['Incline DB bench',db],'Machine press',['Push-up',none],'Barbell row',['DB row',db],'Cable row','Chest-supported row','Inverted row','Pull-up','Chin-up','Lat pulldown','Landmine press',['DB overhead press',db],'Machine overhead press','Pallof press','Half-kneeling Pallof press',['Bear hold shoulder tap',none],['Farmer carry',db],['Suitcase carry',db],['Scoop toss',{needs:['medball','wall']}],['Shot put throw',{needs:['medball','wall']}]]),

  ...group({skill:'hitting'},['Swing activation','Body moves']),
  ...group({skill:'hitting',needs:['tee']},['Swing away','Bat path drill','Get on plane','Knob to knee','Flamingo','Hit pause drill','Separation drill','Crossover drill','Rock the baby','Paint stick drill','Kabooom','Tee warm-up','Inside, middle, away','High and low',['Hit your spot',count('On target',10)]]),
  ...group({skill:'hitting',needs:['net'],partner:true},['Soft toss','Bounced ball','Changeup drill','Overhand toss','Mixed toss','Situational hitting',['Challenge round',count('Hard line drives',5)]]),
  ...group({skill:'hitting',needs:['feeder']},['Slow feeder','Fast feeder']),

  ...group({skill:'catching',arm:1,partner:true},[['Glove straight-on',{arm:0}],['Glove inside and outside',{arm:0}],['Glove high and low',{arm:0}],['Receiving on the move',{arm:0}],['Straight-on blocks',{arm:0}],['Lateral blocks',{arm:0}],['Block and recover',{arm:0}],'Bunt coverage','Dropped third strike','Wild pitch or passed ball',['Foul pop-ups',{arm:0}],['Catcher chaos',{arm:2}],['Throws to second',{arm:2,...count('Throws to second',99)}]]),
  ...group({skill:'catching'},['Barehand short hops','Blocking footwork','Glove-to-hand transfers','Quick feet, no ball','Throwing footwork, no ball',['Wall receiving',{needs:['wall']}]]),

  ...group({skill:'infield'},['Fielding position, L/R','Backhand, shuffle left','Forehand, shuffle right','Ready position to sprint','Lateral, hand in glove','Lateral to scap squeeze','Lateral to throw','Slow roller footwork, no throw',['Wall ball',{needs:['wall']}]]),
  ...group({skill:'infield',partner:true},['Funneling','Short hop, straight on','Short hop, backhand','Short hop, glove side','Choose your hop',['Fungos',{arm:1}],['Throws to first, game speed',{arm:2}]]),

  ...group({skill:'recovery'},['Hip flexor stretch','90/90 hold','Deep squat hold, heels down','Cross-body shoulder stretch','Easy walk'])
]

const VIDEOS={
  'back-squat':'ultWZbUMPL8','barbell-bench':'CayG6UYqL8g','bulgarian-split-squat':'3ttYrZNeUIs','pallof-press':'HXrLaqNIkTs','nordic-curl':'9XOaewLMMrs','scoop-toss':'28SgOY6CgHo','trap-bar-deadlift':'1jC_nqcSCp8','rdl':'qWb5Zr98B-M','db-rdl':'hQgFixeXdZo','pull-up':'9yVGh3XbJ34','landmine-press':'H94pwr-7iN0',
  'ickey-shuffle':'CtrbzBSM1KU','lateral-shuffle':'-3kmbF30YYE','1-in-2-out':'qdAzIaV0610','crossover-steps':'94QbG9xUrgs','broad-jump':'kJcfH1iovQQ','box-jump':'Joq5e3MguEQ','lateral-bounds':'Biqvx8sMuvs','pogos':'s_qM8NDHp1k','single-leg-hops':'_TQ1_LN63Ew','10-yd-starts':'96qP8O0WEqw','steal-starts-30-yd':'9VXZXbxAs10','5-10-5':'GZOo12gmVsQ','30-yd-fly':'29xcEcWtlvI','home-to-first':'x3Qkp3QUczo','stop-and-go':'6SHPKoZ7oUQ'
}
export const DRILLS=Object.fromEntries(all.map(d=>[d.id,VIDEOS[d.id]?{...d,video:'https://youtu.be/'+VIDEOS[d.id]}:d]))
export const SHIPPED=all.length
