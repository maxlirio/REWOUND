import {cards as C} from './cards.js?v=2'
// A capture is the flag at the actual site. Combat comes only from the
// chosen exchanges. Nothing fires automatically when the flag changes.

const path='films/story/'
export const troops=['infantry','armor','fighter','artillery','paratrooper','engineer']
// Keep card tokens in their own period. The separate Revolutionary reel
// is used by action.js for physical purges, never in World War II.
const reactions=[...troops,'revolutionary']
const centers=[[.323,.44],[.50,.512],[.49,.45],[.63,.29],[.45,.40],[.35,.24],[.52,.425]]
export function impactPath(k){
 const n=reactions.indexOf(k)
 if(n<0)throw Error('Unexpected impact '+k)
 return path+'impact'+n+'.webp'
}
export function impactContact(k,mirrored=false){
 const [x,y]=centers[reactions.indexOf(k)]
 return {x:1280*(mirrored?1-x:x),y:720*y}
}
function plate(c,img,n,rows){
 const w=img.width/2,h=img.height/rows
 const r=Math.min((w-8)/1280,(h-8)/720),sw=1280*r,sh=720*r
 c.drawImage(img,w*(n%2)+(w-sw)*.5,h*(n>>1)+(h-sh)*.5,sw,sh,0,0,1280,720)
}
export function impact(c,img,frame,mirrored=false){
 c.save()
 if(mirrored){c.translate(1280,0);c.scale(-1,1)}
 plate(c,img,Math.max(0,Math.min(5,Math.floor(frame))),3)
 c.restore()
}
// Default Power is for the archive only. The engine records actual Power
// after modifiers have been applied. Never veto a real exchange in playback.
export const matchups=troops.flatMap(a=>troops.filter(b=>C[b].p<=C[a].p).map(b=>[a,b]))
export function encounter(source,faction='Allies',pair=''){
 const cast=[],exchanges=[]
 if(pair){
   const [a,b]=matchups.find(([a,b])=>a+'-'+b===pair)||[]
   if(!a)throw Error('Unavailable pairing '+pair)
   cast.push({id:1,i:0,k:a},{id:2,i:1,k:b})
   exchanges.push({attacker:1,defender:2,mutual:a!=='artillery'})
 }
 return {source,faction,kind:'battle',cast,exchanges,i:0}
}
// Preserve the engine order, including two copies of the same unit.
// Reserve the full final shot for the site's flag.
export function fieldScenes(scene){
 const exchanges=scene.exchanges.map(ex=>({...scene,duel:true,exchanges:[ex]}))
 return [...exchanges,{...scene,exchanges:[]}]
}
// Six paintings per reel. Both shots of a duel match the same landmarks.
// Attrition devotes four frames to the opening shot, three to the reply and
// five to each physical loss. Barrage follows the shell instead of returning fire.
const fps=5
const duelSeconds=3.36
const compactSeconds=2.46
const sound=k=>k==='armor'||k==='artillery'?'gun':k==='fighter'?'strafe':'volley'
const blast=(k,weapon)=>['armor','artillery'].includes(weapon)&&['infantry','paratrooper','engineer'].includes(k)
const hitSound=(k,weapon)=>blast(k,weapon)?path+'burst.mp3':'films/action/'+(['armor','fighter','artillery'].includes(k)?'destroy':'collapse')+'.mp3'
const firePath=k=>{
 const n=troops.indexOf(k)
 if(n<0)throw Error('Unexpected combatant '+k)
 return path+'release'+n+'.webp'
}
function casualtyPath(k,weapon){
 if(blast(k,weapon))return path+'blast'+troops.indexOf(k)+'.webp'
 return k==='engineer'?path+'impact5b.webp':impactPath(k)
}
export function battlePlan(scene){
 const {i,source,cast,exchanges}=scene
 const location=Number(source.slice(1))/2-1
 const axis=scene.faction?scene.faction==='Axis':i===0
 const banner=(axis?'crimson':'standard')+(location*2+Number(!axis))
 const files=scene.duel?{}:{flag:path+banner+'.webp'}
 const roster=new Map(cast.map(x=>[x.id,x]))
 const losses=new Map(),cuts=[]
 const beats=exchanges.map(({attacker,defender,mutual},index)=>{
   const a=roster.get(attacker),b=roster.get(defender)
   const duration=(scene.duel?duelSeconds:compactSeconds)/exchanges.length,start=index*duration
   const step=duration/duelSeconds/fps
   const fire=start+step*3,contact=start+step*(mutual?7:12),reply=start+step*12
   const cue=(at,sample,gain)=>cuts.push({at,sample,gain:gain/Math.sqrt(Math.max(1,exchanges.length*.65))})
   files[a.k]=firePath(a.k)
   const front='front'+index,back='back'+index
   files[front]=casualtyPath(b.k,a.k)
   cue(fire,path+sound(a.k)+'.mp3',.68)
   if(mutual){
     files[b.k]=firePath(b.k)
     files[back]=casualtyPath(a.k,b.k)
     cue(start+step*6,path+sound(b.k)+'.mp3',.57)
   }else files.salvo=path+'salvo.webp'
   cue(contact,hitSound(b.k,a.k),.52)
   losses.set(b.id,contact)
   if(mutual){losses.set(a.id,reply);cue(reply,hitSound(a.k,b.k),.49)}
   return {a,b,front,back,start,fire,contact,reply,mutual,duration,step}
 })
 const survivors=cast.filter(x=>!losses.has(x.id))
 return {key:'battle',scene,targets:[],files,beats,cuts,losses,survivors,banner,
         victor:i,audio:path+(beats.length?'field':'capture')+'.mp3'}
}
function firing(c,m,k,f,flip){
 // The engineer has an extra draw pose before aiming.
 const pos=k==='engineer'?[0,2,3,4][f]:f
 impact(c,m[k],pos,flip)
}
export function paintBattle(c,p,m,t){
 const beat=p.beats.find(b=>t>=b.start&&t<b.start+b.duration)
 if(!beat&&p.scene.duel)return
 if(!beat){
   const f=Math.floor((t-(p.beats.length?compactSeconds:0))*fps+1e-6)
   plate(c,m.flag,[0,1,2,3,2,1][Math.max(0,f)%6],2)
   return
 }
 const {a,b,front,back,start,step,mutual}=beat
 const f=Math.floor((t-start)/step+1e-6)
 // Attacker always faces right. Keep the reverse shot mirrored through
 // the hit and fall, including when the tokens have identical illustrations.
 if(!mutual){
   if(f<5)impact(c,m[a.k],f)
   else if(f<11)impact(c,m.salvo,f-5)
   else impact(c,m[front],f-11,true)
 }else if(f<4)firing(c,m,a.k,f,false)
 else if(f<7)firing(c,m,b.k,f-3,true)
 else if(f<12)impact(c,m[front],f-6,true)
 else impact(c,m[back],f-11)
}
