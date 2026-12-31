import {fieldScenes} from './battle.js?v=9'
import {chapterKeys,storyPlan,paintStory,preview,escortPlan,paintEscort,courierEvent} from './story.js?v=25'
import {exposureAt,fps} from './cels.js?v=1'
import {actionPlan,prepareArt,paintAction,syncCast} from './action.js?v=24'
const actions=new Set(['assassin','bomb','lance','verdict','command','release','aftermath'])
const surface=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
function loadPainting(path){
 return new Promise((resolve,reject)=>{
   const img=new Image()
   img.onload=()=>resolve(img)
   img.onerror=reject
   if(/\/(run|act|glass)-s5\.webp$/.test(path))img.src=path+'?v=3'
   else if(/\/run-s(1|3|6|9|10)\.webp$/.test(path))img.src=path+'?v=2'
   else if(path==='assets/s9.webp'||path==='assets/bn3.webp'||/\/run-d(1|20)\.webp$/.test(path))img.src=path+'?v=2'
   else if(path.endsWith('/glass-d2.webp')||path.endsWith('/run-d6.webp'))img.src=path+'?v=2'
   else if(path.endsWith('/run-d2.webp'))img.src=path+'?v=5'
   else img.src=/run-(d14|f7|p10|pope)\.webp$/.test(path)?path+'?v=3':path
 })
}
import {cards as C} from './cards.js?v=6'
import {eras} from './engine.js?v=31'
const clips=new Set(['c1','c2','c3','c4','c5','c6','terror','pA','pB','wA','wB','rA','rB','sA','bA','bB'])
export function finale(v){
 if(![0,1].includes(v.win)||v.conceded)return null
 if(v.mode==='s')return 'sA'
 return v.mode==='f'?v.P[v.win].chief.k:v.mode+(v.win===v.side?'A':'B')
}
// Count the actual public transfers. A single payment may span several
// Eras, and a Secure bonus can coincide with a cost in the same scene.
export function queueCaption(label,scene){
 const k=scene?.source
 const event=courierEvent(scene)
 if(event)return label+' · '+C[event.k].n
 if((k==='d20'||scene?.copied?.k==='d20')&&scene.mark)return label+' · '+C[scene.mark.k].n
 if(k?.startsWith('b')||scene?.copied?.k?.startsWith('b')){
   const move=scene.moves?.[0]
   const loss=scene.losses?.find(a=>a.k!==k)
   const focus=scene.protected||loss||scene.restored||scene.arrivals?.[0]||move||scene.mark
   const action=scene.protected?'Saved ':loss?.kind==='purge'?'Purged ':loss?'Erased ':scene.restored?'Recovered ':''
   if(focus)return label+' · '+action+C[focus.k].n+(move&&!loss?' · '+eras[move.from]+' → '+eras[move.to]:'')
   const draws=scene.changes?.find(a=>a.k==='draw')
   return draws?label+' · Draw '+draws.amount:label
 }
 if(k!=='funding'&&!/^s\d+$/.test(k))return label
 const move=scene.moves?.[0]
 if(move){
   const count=k==='funding'&&scene.moves.length>1?' ×'+scene.moves.length:''
   return label+count+' · '+eras[move.from]+' → '+eras[move.to]
 }
 if(scene.restored)return label+' · '+C[scene.restored.k].n
 const changes=scene.changes?.filter(x=>x.k==='funding')||[]
 const gain=changes.reduce((n,x)=>n+Math.max(0,x.amount),0)
 const spent=changes.reduce((n,x)=>n+Math.max(0,-x.amount),0)
 if(k==='s9'&&spent)return label+' → '+eras[2]
 const count=[gain?'+'+gain:'',spent?'−'+spent:''].filter(Boolean).join(' / ')
 return count?label+' · '+count+(k==='funding'?'':' Funding'):label
}
function warrants(layer,cast){
 for(const {k,e,i} of cast){
   if(!Object.hasOwn(C,k))continue
   const sheet=document.createElement('div'),art=new Image(),caption=document.createElement('span')
   sheet.className='warrant'
   art.src='assets/'+k+'.webp'+(k==='bn3'?'?v=2':'')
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
       samples.set(sample,fetch(sample+"?v=5").then(r=>r.arrayBuffer()).then(data=>context.decodeAudioData(data)).catch(()=>null))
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
// Paint one continuous shot across two Queue windows. Keep the strip in
// the gutter as well, so neither a hand nor a boot vanishes at the split.
function pursuitWindows(queue,box,stage,jump,frameQueue){
 const track=queue.closest('.timeline'),target=queue.closest('.era')
 const columns=Array.from(track.querySelectorAll(':scope > .era'))
 const from=columns[jump.from],origin=from?.querySelector('.queue')
 if(!origin||jump.from>=jump.to||columns[jump.to]!==target)return
 const skipped=columns.slice(jump.from+1,jump.to)
 const source=document.createElement('div')
 source.className='queue-pursuit-origin'
 source.setAttribute('aria-hidden','true')
 const caption=document.createElement('span')
 caption.textContent=box.querySelector('.film-title').textContent
 const left=surface(1,1),right=surface(1,1),seam=surface(1,1)
 seam.className='pursuit-seam'
 seam.setAttribute('aria-hidden','true')
 source.append(left,caption)
 origin.append(source)
 box.classList.add('pursuit-arrival')
 box.querySelector('video').after(right)
 // Keep this absolutely positioned strip out of the indexed Era children.
 track.append(seam)
 track.classList.add('pursuing')
 for(const col of skipped)col.classList.add('pursuit-skipped')
 let slices=[],painted=false
 function draw(){
   if(!painted)return
   for(const {ctx,x,w} of slices){
     const {width,height}=ctx.canvas
     ctx.drawImage(stage,x,0,w,720,0,0,width,height)
   }
 }
 function layout(){
   if(!source.isConnected||!box.isConnected)return
   const base=track.getBoundingClientRect()
   const l=source.getBoundingClientRect(),r=box.getBoundingClientRect()
   const top=Math.max(l.top,r.top)+1,bottom=Math.min(l.bottom,r.bottom)-32
   const mid=(l.right+r.left)/2,gap=r.left-l.right+2
   // Preserve the painted aspect ratio and the complete stride even on a
   // short landscape screen. Both windows share a common horizon.
   const height=Math.min(bottom-top,Math.min(mid-l.left-1,r.right-mid-1)*9/8)
   if(height<1||gap<=0)return
   const scale=height/720,width=640*scale-gap/2,y=top+(bottom-top-height)/2
   const edge=width/scale
   if(edge<=0)return
   function strip(canvas,start,end,pixels,offset,anchor){
     const ratio=Math.min(2,window.devicePixelRatio||1)
     canvas.width=Math.max(1,Math.round(pixels*ratio))
     canvas.height=Math.max(1,Math.round(height*ratio))
     Object.assign(canvas.style,{width:pixels+'px',height:height+'px',top:offset+'px',...anchor})
     return {ctx:canvas.getContext('2d'),x:start,w:end-start}
   }
   slices=[
     strip(left,0,edge,width,y-l.top-1,{right:'0px'}),
     strip(seam,edge,1280-edge,gap,y-base.top+track.scrollTop,{left:l.right-1-base.left+track.scrollLeft+'px'}),
     strip(right,1280-edge,1280,width,y-r.top-1,{left:'0px'})
   ]
   track.scrollTo({left:track.scrollLeft+mid-base.left-track.clientWidth/2,behavior:'instant'})
   frameQueue?.(queue)
   draw()
 }
 const observer=new ResizeObserver(layout)
 observer.observe(track);observer.observe(source);observer.observe(box)
 layout()
 return {
   paint(){painted=true;draw()},
   close(){
     observer.disconnect()
     source.remove();seam.remove()
     track.classList.remove('pursuing')
     for(const col of skipped)col.classList.remove('pursuit-skipped')
     if(queue.isConnected)frameQueue?.(queue)
   }
 }
}

export function theater({muted,toggle,failed,icon,frameQueue}){
 // Only the archive and finales take focus. The table has a separate,
 // non-modal screen so its other cards and controls remain usable.
 const theater=document.createElement('dialog')
 theater.className='theater'
 theater.setAttribute('aria-label','Cinematic')
 document.body.append(theater)
 let crossing,box,done=null,frame,watch,trackFX,pending=[],syncSound
 const inQueue=()=>!!done&&box!==theater
 function stop(notify=false,advance=false){
   if(!advance)pending=[]
   if(!done)return
   const exit=done
   done=null
   trackFX?.stop();trackFX=null
   clearTimeout(watch)
   cancelAnimationFrame(frame)
   const queue=box===theater?null:box.parentElement
   const film=box.querySelector('video')
   crossing?.close();crossing=null
   syncSound=null
   film.onended=film.onerror=film.ontimeupdate=null
   film.pause()
   film.removeAttribute('src')
   film.load()
   if(box===theater)box.close()
   else box.remove()
   box.replaceChildren()
   if(advance&&pending.length){
     const next=pending.shift()
     const dest=queue?.closest('.timeline')?.children[next.e]?.querySelector('.queue')??queue
     play(next.kind,next.cast,exit,next.fromRight,next.source,next,{queue:dest,continuation:true})
   }else if(notify)exit()
 }
 theater.addEventListener('cancel',event=>{event.preventDefault();stop(true)})
 document.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&inQueue()&&!document.querySelector('dialog[open]'))stop(true)
 })
 // The Nihilist always wears red, even when the host chose seat zero.
 // Recolour a presentation copy, including nested Secure and replay effects.
 function costumeScene(scene){
   if(!scene)return scene
   const dress=a=>a?.k?.startsWith('d')&&[0,1].includes(a.i)?{...a,i:1-a.i}:a
   const copy={...scene,after:costumeScene(scene.after)}
   for(const k of ['cast','moves','losses','arrivals'])if(scene[k])copy[k]=scene[k].map(dress)
   for(const k of ['copied','protected','restored','mark'])if(scene[k])copy[k]=dress(scene[k])
   return copy
 }
 function playQueue(scene,queue,exit){
   if(!queue?.isConnected)return exit()
   if(scene.mode==='b'&&scene.side===0)scene=costumeScene(scene)
   const {kind,tie,cast,fromRight,source}=scene
   play(kind==='terror'&&tie?'verdict':kind,cast,exit,fromRight,source,scene,{queue})
 }
 let previewRight=false
 function play(key,cast=[],exit=()=>{},fromRight,source,scene,{queue,continuation=false}={}){
   if(!continuation)stop()
   if(!continuation&&scene?.kind==='battle'&&scene.exchanges.length){
     pending=fieldScenes(scene)
     scene=pending.shift()
   }
   if(scene?.after)pending.push({...scene.after,mode:scene.mode})
   const action=actions.has(key),chapter=key==='story'||key==='battle'
   const escort=key==='terror'&&cast.length===1&&escortPlan(cast[0])
   if(key==='terror'&&!escort)return exit()
   if(action?!cast.length||cast.some(x=>!Object.hasOwn(C,x.k)):chapter?!chapterKeys.includes(source):!clips.has(key))return exit()
   if(key==='assassin'&&fromRight===undefined){
     fromRight=previewRight
     previewRight=!previewRight
   }
   const plan=escort||(chapter?storyPlan(scene||preview(source)):action?actionPlan(key,cast,fromRight,source,scene):null),images={}
   if(plan)trackFX=impacts(syncCast(plan.cuts))

   done=exit
   box=queue?document.createElement('div'):theater
   const jump=queue&&source==='d2'&&scene?.moves?.[0]
   if(queue){
     box.className='queue-film'
     const label=scene?.shard==='f'?'The Guillotine':plan?.selfErase?C[plan.targets[0].k].n+' · Self-erasure':C[source]?.n||({assassin:'Assassin',lance:'Time Lance',bomb:'Time Bomb',verdict:'Reign of Terror',terror:'Reign of Terror',release:'Erasure'})[key]||'Cinematic'
     box.setAttribute('role','group')
     box.setAttribute('aria-label',queueCaption(label,scene))
     queue.append(box)
     if(!jump){
       frameQueue?.(queue)
       requestAnimationFrame(()=>{if(queue.isConnected&&inQueue()&&box.parentElement===queue)frameQueue?.(queue)})
     }
   }
   box.innerHTML='<video playsinline preload="auto" disablepictureinpicture></video><div class="cast"></div><div class="transport"><button type="button" class="volume"></button><button type="button" class="skip">Skip ›</button></div>'
   const film=box.querySelector('video'),volume=box.querySelector('.volume'),layer=box.querySelector('.cast')
   if(queue){
     const title=document.createElement('span')
     title.className='film-title'
     title.textContent=box.getAttribute('aria-label')
     if(jump){
       const count=scene.moves.length>1?' ×'+scene.moves.length:''
       title.textContent+=count+' · '+eras[jump.from]+' → '+eras[jump.to]
       box.setAttribute('aria-label','Relentless Pursuit · '+title.textContent)
     }
     box.append(title)
   }
   const stage=plan?surface(1280,720):null
   if(jump&&stage)crossing=pursuitWindows(queue,box,stage,jump,frameQueue)
   if(stage&&!crossing){film.after(stage);if(jump)frameQueue?.(queue)}
   const ctx=stage?.getContext('2d')
   const active=()=>done&&box.contains(film)
   const fail=()=>{if(active()){stop(true);failed()}}
   const update=()=>{
     const label=film.muted?'Enable sound':'Mute'
     volume.setAttribute('aria-label',label)
     if(queue)volume.innerHTML=icon(film.muted?'mute':'sound')
     else volume.textContent=label
   }
   syncSound=()=>{
     film.muted=muted()
     trackFX?.tick(film.currentTime,film.muted)
     update()
   }
   film.muted=muted()
   update()
   volume.onclick=()=>{
     if(film.muted===muted())toggle()
     else syncSound()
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
       crossing?.paint()
     }
     box.classList.toggle('blackout',t>=cut)
     layer.classList.toggle('entered',t>=(terror?.08:2.16)&&t<(terror?1.52:5.43))
     frame=requestAnimationFrame(track)
   }
   box.classList.remove('blackout')
   if(!queue)box.showModal()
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
     const audioVersion=key==='lance'||source==='s3'||source==='s6'?6:5
     film.src=plan.audio.includes("?")?plan.audio:plan.audio+"?v="+audioVersion
     Promise.all(Object.entries(plan.files).map(async([name,path])=>{
       images[name]=await loadPainting(path)
     })).then(()=>{
       if(!active())return
       prepareArt(plan,images,surface)
       volume.disabled=false
       start()
     }).catch(fail)
   }else{
     film.src='films/'+key+'.mp4?v='+(key==='sA'||key==='bA'?9:8)
     start()
   }
 }
 return {play,playQueue,stop,updateSound:()=>syncSound?.(),get inline(){return inQueue()},get playing(){return !!done}}
}
