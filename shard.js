import {drawCel,exposureAt,roll} from './cels.js?v=1'
import {landscape,loadActors,loadSet,player} from './cast.js?v=2'
import {actors,contact} from './action.js?v=15'
import {unit} from './engine.js?v=18'
import {phaseAway} from './rupture.js?v=7'

export const shardKeys=[...Array.from({length:10},(_,i)=>'s'+(i+1)),'funding']

export function shardPlan(scene){
 const k=scene.source,files={main:roll(k)}
 // A trip and its round-end purge are independent scenes. The machine
 // and the Funding tokens can cross Eras but have no walking animation.
 const people=scene.restored?[scene.restored]:(scene.moves||[]).filter(unit)
 const targets=(scene.losses||[]).filter(unit).map(x=>({...x,result:'purge'}))
 const cuts=targets.map((target,i)=>({target,start:1.4,at:1.8+i*.4,end:3,
   sample:'films/action/split'+i%3+'.mp3',gain:.55}))
 let set
 if(targets.length||people.length&&!scene.restored)set=loadSet(files,scene)
 actors(targets,files)
 loadActors(files,people)
 return {key:'story',shard:true,scene,files,set,people,targets,cuts,audio:'films/story/'+k+'.mp3'}
}

// Unlike the glass wash for erasure, a purge removes the entire figure
// in a single passing plane. The second cut follows the first by two cels.
function sever(c,m,{target,at},j,x,h,reverse){
 const step=j-exposureAt(at)
 if(step>=4)return
 const w=h*16/9
 const intact=()=>phaseAway(c,m,target,-1,x-contact(target.k).x*w/1280,724-h,w,h)
 if(step<0)return intact()
 const dir=reverse?-1:1
 const edge=x+dir*(step-1.5)*224,top=edge+dir*112,bottom=edge-dir*112
 c.save()
 c.beginPath()
 c.moveTo(top,0);c.lineTo(bottom,720)
 c.lineTo(reverse?0:1280,720);c.lineTo(reverse?0:1280,0);c.closePath()
 c.clip()
 intact()
 c.restore()
 c.save()
 c.globalCompositeOperation='screen'
 const fill=c.createLinearGradient(top-dir*100,0,top+dir*18,37)
 fill.addColorStop(0,'#dc701000');fill.addColorStop(.81,'#f7af5877')
 fill.addColorStop(.85,'#fff8cb');fill.addColorStop(.9,'#ffedbe')
 fill.addColorStop(1,'#ffd89200')
 c.fillStyle=fill
 c.fillRect(Math.min(top,bottom)-122,0,Math.abs(top-bottom)+244,720)
 c.restore()
}

// Breakthrough opens onto the same empty hall regardless of the player.
// Only a successful recovery brings a specific Revisionist through it.
function emerge(c,m,who,f){
 if(f<0||!who)return
 const full=['d1','d2','d5','d6','d15','d18','d20'].includes(who.k)
 c.save()
 if(f===0)c.globalAlpha=.55
 if(full)player(c,m,who,f,606+f*31,383+f*26,false,582+f*20)
 else {
   // Some character cels end at the waist. Cut in close enough that
   // the lower edge of their painting stays outside the camera aperture.
   player(c,m,who,f,612+f*24,548+f*23,false,724)
 }
 c.restore()
}

export function paintShard(c,p,m,t){
 const {scene,people,cuts,set}=p,k=scene.source
 const j=Math.min(15,exposureAt(t)),who=people[0]
 const frame=n=>drawCel(c,m.main,n,k)
 if(k==='s8'){
   frame(j)
   emerge(c,m,who,j-8)
 }else if(cuts.length||who){
   // Match the spark in Kairos 1.0 or the pulse in Kairos 2.0 to the
   // reverse shot. The laboratory and its occupants stay registered.
   if(j<7)return frame(Math.round(j*({s3:12,s4:8,s6:11,s7:11}[k])/6))
   landscape(c,m,set)
   if(cuts.length){
     const pair=cuts.length>1
     cuts.forEach((cut,i)=>sever(c,m,cut,j,pair?325+630*i:640,pair?554:664,i===1))
   }else{
     const back=who.to<who.from,f=Math.max(0,j-8)
     const x=640+(back?-1:1)*(f-3.5)*(who.k==='s5'?48:73)
     player(c,m,who,f,x,674,back,724)
   }
 }else{
   const spent=k==='funding'&&scene.changes?.length&&scene.changes.every(x=>x.amount<0)
   frame(spent?15-j:j)
 }
}
