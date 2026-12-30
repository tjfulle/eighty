// Beeps for the timers. A phone only allows sound after a tap, so every tap wakes it.
let audio
export function wakeAudio(){try{audio??=new AudioContext();audio.resume()}catch{/* no sound here */}}
export function beep(pitch,ms){
  try{
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
    o.frequency.value=pitch;g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.001,t+ms/1000)
    o.connect(g).connect(audio.destination);o.start(t);o.stop(t+ms/1000)
  }catch{/* no sound here */}
}
