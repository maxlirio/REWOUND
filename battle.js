// A capture is the flag at the actual site. Combat comes only from the
// chosen exchanges. Nothing fires automatically when the flag changes.
import {cell,exposure} from './action.js?v=4'
const path='films/story/'
export const troops=['infantry','armor','fighter','artillery','paratrooper','engineer']
const loss=[0,1,2,3,0,1]
const sound=k=>k==='armor'||k==='artillery'?'gun':k==='fighter'?'strafe':'volley'
export function battlePlan(scene){
 const {i,source,cast,exchanges}=scene
 const location=Number(source.slice(1))/2-1
 const axis=scene.faction?scene.faction==='Axis':i===0
 const banner=(axis?'crimson':'standard')+(location*2+Number(!axis))
 const files={flag:path+banner+'.webp'}
 const roster=new Map(cast.map(x=>[x.id,x]))
 const losses=new Map(),cuts=[]
 const beats=exchanges.map(({attacker,defender,mutual},index)=>{
   const a=roster.get(attacker),b=roster.get(defender)
   const duration=2.46/exchanges.length,start=index*duration
   const fire=start+duration*.22,contact=start+duration*.55,reply=start+duration*.75
   const cue=(at,sample,gain)=>cuts.push({at,sample:path+sample+'.mp3',gain:gain/Math.sqrt(Math.max(1,exchanges.length*.65))})
   for(const {k} of [a,b]){
     const idx=troops.indexOf(k)
     if(idx===-1)throw Error('Unexpected combatant '+k)
     files[k]=path+'fire'+idx+'.webp'
     const set=idx<4?'losses':'kit'
     files[set]=path+set+'.webp'
   }
   cue(fire,sound(a.k),.78)
   if(mutual)cue(start+duration*.43,sound(b.k),.55)
   cue(contact,'burst',.58)
   losses.set(b.id,contact)
   if(mutual){losses.set(a.id,reply);cue(reply,'burst',.42)}
   return {a,b,start,fire,contact,reply,mutual,duration}
 })
 const survivors=cast.filter(x=>!losses.has(x.id))
 return {key:'battle',scene,targets:[],files,beats,cuts,losses,survivors,banner,
         victor:i,audio:path+(beats.length?'field':'capture')+'.mp3'}
}
function casualty(c,m,k){
 const n=troops.indexOf(k)
 cell(c,n<4?m.losses:m.kit,loss[n])
}
export function paintBattle(c,p,m,t){
 const beat=p.beats.find(b=>t>=b.start&&t<b.start+b.duration)
 if(!beat){
   const f=Math.floor((t-(p.beats.length?2.46:0))*7)
   cell(c,m.flag,[0,1,2,3,2,1][Math.max(0,f)%6])
   return
 }
 const {a,b,start,duration,mutual}=beat,u=(t-start)/duration
 c.save()
 if(u<.33)exposure(c,m[a.k],u,[.1,.22,.298])
 else if(u<.75||!mutual){
   c.translate(1280,0);c.scale(-1,1)
   if(u<.55)cell(c,m[b.k],mutual&&u>=.43?2:0)
   else casualty(c,m,b.k)
 }else casualty(c,m,a.k)
 c.restore()
}
