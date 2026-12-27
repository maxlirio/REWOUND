import {fieldScenes} from './battle.js?v=4'
import {chapterKeys,storyPlan,paintStory,preview,escortPlan,paintEscort} from './story.js?v=5'
import {exposureAt,fps} from './cels.js?v=1'
import {actionPlan,prepareArt,paintAction,syncCast} from './action.js?v=6'
const actions=new Set(['assassin','bomb','lance','verdict','command','release'])
const surface=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
function loadPainting(path){
 return new Promise((resolve,reject)=>{
   const img=new Image()
   img.onload=()=>resolve(img)
   img.onerror=reject
   img.src=path==='films/story/run-d14.webp'?path+'?v=2':path
 })
}
import {cards as C} from './cards.js'
const clips=new Set(['c1','c2','c3','c4','c5','c6','terror','pA','pB','wA','wB','rA','rB'])
export function finale(v){
 if(![0,1].includes(v.win)||v.conceded)return null
 return v.mode==='f'?v.P[v.win].chief.k:v.mode+(v.win===v.side?'A':'B')
}
function warrants(layer,cast){
 for(const {k,e,i} of cast){
   if(!Object.hasOwn(C,k))continue
   const sheet=document.createElement('div'),art=new Image(),caption=document.createElement('span')
   sheet.className='warrant'
   art.src='assets/'+k+'.webp'
   art.alt=''
   caption.textContent=(Number.isInteger(e)?['I','II','III','IV','V'][e]+' · ':'')+C[k].n
   if(i===0||i===1)sheet.dataset.seat=i
   sheet.append(art,caption)
   layer.append(sheet)
 }
}
// Separate impact cues let the number, order and type of casualties vary.
// Schedule against the media clock, and disconnect immediately on skip.
let context
const samples=new Map()
function impacts(cuts){
 if(!cuts.length||!window.AudioContext)return null
 try{
   context??=new AudioContext()
   context.resume().catch(()=>{})
   const bus=context.createGain()
   const limit=context.createDynamicsCompressor()
   limit.threshold.value=-9;limit.ratio.value=7;limit.attack.value=.003;limit.release.value=.14
   bus.connect(limit).connect(context.destination)
   const cues=cuts.map(({sample,at,gain})=>{
     if(!samples.has(sample)){
       samples.set(sample,fetch(sample+"?v=4").then(r=>r.arrayBuffer()).then(data=>context.decodeAudioData(data)).catch(()=>null))
     }
     return {at,gain,sample}
   })
   let index=0,stopped=false
   return {
     tick(t,muted){
       bus.gain.value=muted?0:1
       while(index<cues.length&&cues[index].at<=t+.025){
         const {at,gain,sample}=cues[index++]
         const when=context.currentTime+at-t
         samples.get(sample).then(buffer=>{
           if(stopped||!buffer||when<context.currentTime-.14)return
           const src=context.createBufferSource(),level=context.createGain()
           src.buffer=buffer;level.gain.value=gain
           src.connect(level).connect(bus);src.start(Math.max(when,context.currentTime))
         })
       }
     },
     stop(){stopped=true;bus.disconnect();limit.disconnect()}
   }
 }catch{return null}
}
export function theater({muted,toggle,failed}){
 const box=document.createElement('dialog')
 box.className='theater'
 box.setAttribute('aria-label','Cinematic')
 document.body.append(box)
 let done=null,frame,watch,trackFX,pending=[]
 function stop(notify=false,advance=false){
   if(!advance)pending=[]
   if(!done)return
   const exit=done
   done=null
   trackFX?.stop();trackFX=null
   clearTimeout(watch)
   cancelAnimationFrame(frame)
   const film=box.querySelector('video')
   film.pause()
   film.removeAttribute('src')
   film.load()
   box.close()
   box.replaceChildren()
   if(advance&&pending.length){
     const next=pending.shift()
     play('battle',next.cast,exit,undefined,next.source,next,true)
   }else if(notify)exit()
 }
 box.addEventListener('cancel',event=>{event.preventDefault();stop(true)})
 let previewRight=false
 function play(key,cast=[],exit=()=>{},fromRight,source,scene,continuation=false){
   if(!continuation)stop()
   if(!continuation&&scene?.kind==='battle'&&scene.exchanges.length){
     pending=fieldScenes(scene)
     scene=pending.shift()
   }
   const action=actions.has(key),chapter=key==='story'||key==='battle'
   const escort=key==='terror'&&cast.length===1&&escortPlan(cast[0])
   if(action?!cast.length||cast.some(x=>!Object.hasOwn(C,x.k)):chapter?!chapterKeys.includes(source):!clips.has(key))return exit()
   if(key==='assassin'&&fromRight===undefined){
     fromRight=previewRight
     previewRight=!previewRight
   }
   const plan=escort||(chapter?storyPlan(scene||preview(source)):action?actionPlan(key,cast,fromRight,source):null),images={}
   if(plan)trackFX=impacts(syncCast(plan.cuts))

   done=exit
   box.innerHTML='<video playsinline preload="auto" disablepictureinpicture></video><div class="cast"></div><div class="transport"><button type="button" class="volume"></button><button type="button" class="skip">Skip ›</button></div>'
   const film=box.querySelector('video'),volume=box.querySelector('.volume'),layer=box.querySelector('.cast')
   const stage=plan?surface(1280,720):null
   if(stage)film.after(stage)
   const ctx=stage?.getContext('2d')
   const active=()=>box.contains(film)
   const fail=()=>{if(active()){stop(true);failed()}}
   const update=()=>{volume.textContent=film.muted?'Enable sound':'Mute'}
   film.muted=muted()
   update()
   volume.onclick=()=>{
     if(film.muted===muted())toggle()
     film.muted=muted()
     trackFX?.tick(film.currentTime,film.muted)
     update()
     film.play().catch(fail)
   }
   box.querySelector('.skip').onclick=()=>stop(true)
   if(!plan&&cast.length){
     warrants(layer,cast)
     const count=layer.childElementCount
     layer.style.setProperty('--cols',Math.min(6,count>6?Math.ceil(count/2):count))
     layer.style.setProperty('--rows',Math.ceil(count/6))
   }
   // Drive overlays from decoded media time so slow connections cannot
   // leave a portrait or button on screen after the hard cut to black.
   const terror=key==='terror',cut=chapter?3.28:action?3.58:terror?2.28:key.startsWith('c')?10.2:11.35
   let shown=-1
   function track(){
     if(!active())return
     const t=film.currentTime
     trackFX?.tick(t,film.muted)
     if(ctx&&shown!==exposureAt(t)){
       shown=exposureAt(t)
       ;(escort?paintEscort:chapter?paintStory:paintAction)(ctx,plan,images,shown/fps)
     }
     box.classList.toggle('blackout',t>=cut)
     layer.classList.toggle('entered',t>=(terror?.08:2.16)&&t<(terror?1.52:5.43))
     frame=requestAnimationFrame(track)
   }
   box.classList.remove('blackout')
   box.showModal()
   film.onended=()=>{if(active())stop(true,true)}
   film.onerror=fail
   function timeout(){if(active()){clearTimeout(watch);watch=setTimeout(fail,9500)}}
   film.ontimeupdate=timeout
   timeout()
   function start(){
     if(!active())return
     film.play().catch(()=>{
       if(!active())return
       film.muted=true
       update()
       film.play().catch(fail)
     })
     track()
   }
   if(plan){
     film.hidden=true
     volume.disabled=true
     film.src=plan.audio.includes("?")?plan.audio:plan.audio+"?v=4"
     Promise.all(Object.entries(plan.files).map(async([name,path])=>{
       images[name]=await loadPainting(path)
     })).then(()=>{
       if(!active())return
       prepareArt(plan,images,surface)
       volume.disabled=false
       start()
     }).catch(fail)
   }else{
     film.src='films/'+key+'.mp4?v=8'
     start()
   }
 }
 return {play,stop,get playing(){return !!done}}
}
