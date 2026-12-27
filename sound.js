// Short stereo samples. Unlock the mixer on a real input, including iOS.
const samples=new Map(), keys='tap press place slide deal lock crack fall rewind wood'.split(' ')
export function mixer(silent){
 let context,bus
 function unlock(){
   if(silent())return
   try{
     if(!context){
       context=new AudioContext()
       bus=context.createGain()
       const limiter=context.createDynamicsCompressor()
       limiter.threshold.value=-9;limiter.knee.value=6;limiter.ratio.value=6
       limiter.attack.value=.003;limiter.release.value=.09
       bus.connect(limiter).connect(context.destination)
       for(const name of keys){
         samples.set(name,fetch('audio/'+name+'.mp3?v=2').then(r=>r.arrayBuffer())
           .then(bytes=>context.decodeAudioData(bytes)).catch(()=>null))
       }
     }
     if(context.state==='suspended')context.resume().catch(()=>{})
   }catch{}
 }
 for(const type of ['pointerdown','keydown','touchend'])window.addEventListener(type,unlock,{capture:true,passive:true})
 async function play(key,level=.36,delay=0){
   if(silent())return
   unlock()
   const at=performance.now(),sample=await samples.get(key)
   if(!sample||silent()||performance.now()-at>600)return
   const source=context.createBufferSource(),gain=context.createGain()
   source.buffer=sample
   gain.gain.value=level
   source.playbackRate.value=.97+Math.random()*.06
   source.connect(gain).connect(bus)
   source.start(context.currentTime+delay)
 }
 function effects(list){
   const cue={secure:'lock',play:'place',rewind:'rewind',erase:'crack',purge:'fall',action:'wood',move:'slide',discard:'slide',deploy:'place'}
   list.slice(0,4).forEach(({kind},j)=>{
     if(cue[kind])play(cue[kind],.47/Math.sqrt(j+1),(j&&list[0].kind==='secure'?.79:0)+j*.22+(kind==='secure'?.27:0))
   })
 }
 return {play,effects,update(muted){if(bus)bus.gain.setTargetAtTime(muted?0:1,context.currentTime,.01)}}
}
