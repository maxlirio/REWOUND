// Preload the first two controls without opening an audio session until input.
const keys='tap press place slide deal lock crack fall rewind wood'.split(' ')
const buttons=new Set(['tap','press'])
const cue={summon:'place',secure:'lock',play:'place',rewind:'rewind',erase:'crack',purge:'fall',action:'wood',move:'slide',discard:'slide',deploy:'place'}

export function mixer(silent){
 let context,bus,resuming,generation=0,lastDrop=-Infinity
 const bytes=new Map(),samples=new Map(),active=new Set()
 function fetchSample(key){
   if(!bytes.has(key)){
     const task=Promise.resolve().then(()=>fetch('audio/'+key+'.mp3?v=6'))
       .then(response=>response.ok?response.arrayBuffer():null).catch(()=>null)
     bytes.set(key,task)
   }
   return bytes.get(key)
 }
 function sample(key){
   if(!samples.has(key)){
     const task=fetchSample(key).then(data=>data&&context.decodeAudioData(data))
       .catch(()=>null).then(buffer=>{
         bytes.delete(key)
         if(!buffer)samples.delete(key) // a connection failure can recover on the next play
         return buffer
       })
     samples.set(key,task)
   }
   return samples.get(key)
 }
 if(!silent())for(const key of buttons)fetchSample(key)
 function unlock(){
   if(silent())return
   try{
     if(!context){
       context=new AudioContext({latencyHint:'interactive'})
       bus=context.createGain()
       const limiter=context.createDynamicsCompressor()
       limiter.threshold.value=-9;limiter.knee.value=6;limiter.ratio.value=6
       limiter.attack.value=.003;limiter.release.value=.09
       bus.connect(limiter).connect(context.destination)
       for(const key of keys)sample(key)
     }
     if(context.state==='suspended'||context.state==='interrupted')resuming=context.resume().catch(()=>{})
   }catch{}
 }
 for(const type of ['pointerdown','keydown','touchend'])window.addEventListener(type,unlock,{capture:true,passive:true})
 // The table flies a dropped card to its destination in 280ms, a normal play in 670ms.
 window.addEventListener('pointerup',()=>{
   if(document.body?.classList.contains('holding'))lastDrop=performance.now()
 },{capture:true,passive:true})

 async function play(key,level=.36,delay=0,pan=0){
   if(silent()||document.hidden||!keys.includes(key))return
   const start=performance.now()+delay*1000,stamp=generation
   try{
     if(context?.state!=='running')unlock()
     if(!context)return
     const request=sample(key)
     // Check the current mute and film state again just before each scheduled effect.
     if(delay>.035)await new Promise(resolve=>setTimeout(resolve,(delay-.025)*1000))
     const buffer=await request
     if(context.state!=='running'&&resuming)await resuming
     const remaining=(start-performance.now())/1000
     if(!buffer||silent()||document.hidden||stamp!==generation||remaining<(buttons.has(key) ? -.09 : -.16))return
     if(context.state!=='running')return
     const source=context.createBufferSource(),gain=context.createGain()
     source.buffer=buffer
     gain.gain.value=level*(.97+Math.random()*.06)
     source.playbackRate.value=1+(Math.random()-.5)*(buttons.has(key) ? .05 : .075)
     source.connect(gain)
     if(pan&&context.createStereoPanner){
       const stereo=context.createStereoPanner()
       stereo.pan.value=pan
       gain.connect(stereo).connect(bus)
     }else gain.connect(bus)
     source.onended=()=>active.delete(source)
     source.start(context.currentTime+Math.max(0,remaining))
     active.add(source)
   }catch{} // Audio never blocks a turn.
 }
 function effects(list,scene){
   // An erased token still emits a rules-level purge. Only that unit
   // gets the phase sound when films are off. Keep combat impacts.
   const phased=['command','release','bomb','aftermath'].includes(scene?.kind)||scene?.kind==='terror'&&scene.tie
     ?scene.cast:scene?.kind==='story'?scene.losses:[]
   if(silent()||document.hidden)return
   const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
   const dropped=performance.now()-lastDrop<320
   lastDrop=-Infinity
   list.slice(0,4).forEach(({kind,e,id},j)=>{
     if(kind==='purge'&&phased?.some(x=>x.id===id))kind='erase'
     if(!cue[kind])return
     // Follow the visible era instead of the seat, including a scrolled timeline.
     const rect=Number.isInteger(e)&&document.querySelector('.table [data-era="'+e+'"]')?.getBoundingClientRect()
     const pan=rect?.width?Math.max(-.35,Math.min(.35,.7*((rect.left+rect.width/2)/window.innerWidth-.5))):0
     const base=j*(reduced ? .14 : .245)+(!reduced&&j&&list[0].kind==='secure' ? .79 : 0)
     const level=.45/Math.sqrt(j+1)
     if(!reduced&&kind==='secure'){
       play('lock',level,base+.29)
       play('place',level*.52,base+.94,pan)
     }else if(!reduced&&(kind==='play'||kind==='deploy')){
       if(!dropped)play('slide',level*.49,base,pan*.38)
       play('place',level,base+(dropped ? .14 : .47),pan)
     }else play(cue[kind],level,base,pan)
   })
 }
 function update(muted){
   if(muted){
     generation++
     for(const source of active){try{source.stop(context.currentTime+.025)}catch{}}
     active.clear()
   }
   if(bus)bus.gain.setTargetAtTime(muted?0:1,context.currentTime,.005)
 }
 return {play,effects,update}
}
