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
export function theater({muted,toggle,failed}){
 const box=document.createElement('dialog')
 box.className='theater'
 box.setAttribute('aria-label','Cinematic')
 document.body.append(box)
 let done=null,frame,watch
 function stop(notify=false){
   if(!done)return
   const exit=done
   done=null
   clearTimeout(watch)
   cancelAnimationFrame(frame)
   const film=box.querySelector('video')
   film.pause()
   film.removeAttribute('src')
   film.load()
   box.close()
   box.replaceChildren()
   if(notify)exit()
 }
 box.addEventListener('cancel',event=>{event.preventDefault();stop(true)})
 function play(key,cast=[],exit=()=>{}){
   stop()
   if(!clips.has(key))return exit()
   done=exit
   box.innerHTML='<video playsinline preload="auto" disablepictureinpicture></video><div class="cast"></div><div class="transport"><button type="button" class="volume"></button><button type="button" class="skip">Skip ›</button></div>'
   const film=box.querySelector('video'),volume=box.querySelector('.volume'),layer=box.querySelector('.cast')
   const active=()=>box.contains(film)
   const fail=()=>{if(active()){stop(true);failed()}}
   const update=()=>{volume.textContent=film.muted?'Enable sound':'Mute'}
   film.muted=muted()
   update()
   volume.onclick=()=>{
     if(film.muted===muted())toggle()
     film.muted=muted()
     update()
     film.play().catch(fail)
   }
   box.querySelector('.skip').onclick=()=>stop(true)
   if(cast.length){
     warrants(layer,cast)
     const count=layer.childElementCount
     layer.style.setProperty('--cols',Math.min(6,count>6?Math.ceil(count/2):count))
     layer.style.setProperty('--rows',Math.ceil(count/6))
   }
   // Drive overlays from decoded media time so slow connections cannot
   // leave a portrait or button on screen after the hard cut to black.
   const terror=key==='terror',cut=terror?4.51:key.startsWith('c')?10.2:6.05
   function track(){
     if(!active())return
     const t=film.currentTime
     box.classList.toggle('blackout',t>=cut)
     layer.classList.toggle('entered',t>=(terror?.55:2.16)&&t<(terror?3.63:5.43))
     frame=requestAnimationFrame(track)
   }
   box.classList.remove('blackout')
   box.showModal()
   film.onended=()=>{if(active())stop(true)}
   film.onerror=fail
   function timeout(){if(active()){clearTimeout(watch);watch=setTimeout(fail,9500)}}
   film.ontimeupdate=timeout
   timeout()
   film.src='films/'+key+'.mp4?v=2'
   film.play().catch(()=>{
     if(!active())return
     film.muted=true
     update()
     film.play().catch(fail)
   })
   track()
 }
 return {play,stop,get playing(){return !!done}}
}
