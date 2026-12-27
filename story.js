// Poses are exposures of a locked shot. All timing is driven by audio.
import {rollAt,roll} from './cels.js?v=1'
import {paintAction,cover,cell,exposure,reactCast,actionPlan} from './action.js?v=6'
import {battlePlan,paintBattle,troops} from './battle.js?v=4'
import {reactionCells} from './action.js?v=6'
import {unit,historic,assassin} from './engine.js?v=13'
const root='films/story/'
const score={
 x1:'rift',x2:'rift',x3:'rift',x4:'rift',
 f1:'oath',f2:'mob',f3:'army',f4:'gate',f5:'coach',f6:'paris',f7:'denounce',f8:'oath',f9:'march',f10:'upheaval',
 p1:'pray',p2:'hammer',p3:'leaf',p4:'council',p5:'cavalry',p6:'press',p7:'council',p8:'cavalry',p9:'cavalry',p10:'seal',luther:'leaf',pope:'seal',
 r1:'army',r2:'tribute',r3:'tribute',r4:'warning',r5:'stamp',r6:'omen',r7:'march',r8:'warning',r9:'escape',r10:'senate',
 w1:'coast',w3:'tank',w5:'fly',w7:'cloth',w9:'coast',
 d1:'run',d2:'run',d3:'magic',d4:'freeze',d5:'magic',d6:'echo',d7:'run',d8:'rift',d9:'crash',d10:'magic',
 d11:'axe',d12:'rift',d13:'echo',d14:'rift',d15:'magic',d16:'crash',d17:'magic',d18:'echo',d19:'rift',d20:'axe'
}
export const battlefields=['w2','w4','w6','w8','w10']
export const chapterKeys=[...Object.keys(score),...battlefields]
const walk=x=>{
 const [name,tile]=reactionCells[x.k]
 return {name:'move'+name.slice(8)+'-'+Math.floor(tile/2),offset:(tile%2)*8}
}
const rescues=['r4','r5','r7','r9']
const unique=xs=>xs.filter((x,i)=>xs.findIndex(y=>(x.id!=null&&y.id!=null)?x.id===y.id:x.k===y.k)===i)
export function storyPlan(scene){
 if(scene.kind==='battle')return battlePlan(scene)
 const k=scene.source
 const name=k[0]==='x'?'sandglass':k==='r10'&&!scene.assassinated?'safe':k
 const files={main:roll(name)}
 const add=name=>files[name]=root+name+'.webp'
 const victims=(scene.losses||[]).filter(unit)
 const reactions=victims.length?actionPlan('bomb',victims):null
 if(reactions){
   const {blow,...rest}=reactions.files
   Object.assign(files,rest)
 }
 const gain=scene.changes?.findLast(x=>x.amount>0)
 const people=unique([scene.mark,scene.protected,...scene.moves||[],...scene.arrivals||[]].filter(x=>x&&unit(x)&&!victims.some(y=>y.id!=null&&y.id===x.id)))
 if(scene.condemned)add('sentence')
 if(gain)add('accord')
 for(const x of [...people,...(k==='r10'&&scene.assassinated?scene.cast:[])]){
    const {name}=walk(x)
    files[name]=roll(name)
 }
 const begin=people.length?1.83:1.53
 const cuts=reactions?.cuts.map(({target,sample,gain},j)=>{
   const span=(3.32-begin)/victims.length,start=begin+span*j
   return {target,start,at:start+span*.34,end:start+span,sample,gain}
 })||[]
 const sound=scene.condemned?'army':k==='r10'&&!scene.assassinated?'escape':score[k]
 return {key:'story',scene,files,people,gain,targets:reactions?.targets||[],cuts,audio:root+sound+'.mp3'}
}
export function preview(source,target){
 const base={kind:'story',source,i:0,cast:[],exchanges:[],arrivals:[],moves:[],losses:[]}
 if(battlefields.includes(source))return {...base,kind:'battle',faction:'Allies'}
 if(source==='f10')base.losses=[{k:'f7',kind:'erase'}]
 if(source==='w7')base.arrivals=[{k:'paratrooper'},{k:'engineer'}]
 if(source==='r10')return {...base,assassinated:true,cast:[{k:'r4'},{k:'r5'}]}
 if(source==='f4'||source==='f7'||source==='p4')base.losses.push({k:'d9',kind:'erase'})
 if(['w3','w5','w9'].includes(source))base.arrivals=[{k:source==='w5'?'fighter':source==='w3'?'armor':'infantry'}]
 if(source==='w9')base.arrivals.push({k:'artillery'})
 if(source==='w1')base.arrivals.push({k:'infantry'})
 if(source==='f2')base.arrivals=[{k:'revolutionary'},{k:'revolutionary'}]
 if(['d4','d15','r8'].includes(source))base.mark={k:source==='r8'?'r4':'d9'}
 if(target){
   const who={k:target,id:51}
   if(['d4','d15'].includes(source)&&!(source==='d15'&&!historic(who))||source==='r8'&&assassin(who)||source==='w1'&&troops.includes(target))base.mark=who
   if(['p4','f4','f7','pope'].includes(source)||source==='d11'&&!historic(who))base.losses=[{...who,kind:'erase'}]
   if(['d8','d13','f5','f9','r6','r7','r9'].includes(source)||['w3','w5','w9'].includes(source)&&troops.includes(target))base.moves=[who]
   if(source==='r4'&&historic(who))base.arrivals=[who]
 }
 return base
}
// Each pair of rows is one character in motion in the aqueduct set.
// Keep a wide continuous shot for one person. For several simultaneous
// targets, expose the same beat in adjacent parts of the frame.
function accompany(c,cast,m,t,span){
 const across=cast.length===4?2:3
 const rows=Math.ceil(cast.length/across),height=720/rows
 // Antialiasing at a fractional pixel boundary needs opaque backing.
 c.fillStyle='#08151a';c.fillRect(0,0,1280,720)
 cast.forEach((x,i)=>{
   const {name,offset}=walk(x)
   const row=Math.floor(i/across),cols=Math.min(across,cast.length-row*across)
   const w=1280/cols,scale=Math.max(w/1280,height/720)
   c.save()
   c.translate(i%across*w,row*height);c.beginPath();c.rect(0,0,w,height);c.clip()
   c.translate((w-1280*scale)/2,(height-720*scale)/2);c.scale(scale,scale)
   rollAt(c,m[name],t,span,name,offset,8)
   c.restore()
 })
}
function paintChapter(c,p,m,t){
 const {scene:s,people,cuts,gain}=p,k=s.source
 if(s.condemned){
   if(t<2.6)rollAt(c,m.main,t,2.6,k)
   else cell(c,m.sentence,rescues.indexOf(k))
   return
 }
 if(k==='r10'){
   const cast=s.assassinated?s.cast||[]:[]
   const lead=cast.length?1:0
   if(t<lead)accompany(c,cast,m,t,lead)
   else rollAt(c,m.main,t-lead,3.2-lead,k)
   return
 }
 if(cuts.length&&t>=cuts[0].start){
   reactCast(c,m,cuts,t)
   return
 }
 const seal=gain&&!cuts.length&&['p1','p2','p3','p4','p6','p7','p10','luther','pope'].includes(k)
 const end=cuts.length?Math.ceil(cuts[0].start*5)/5:seal?2.8:3.4
 const start=people.length?(cuts.length?1:seal?1.8:2):end
 if(seal&&t>=end)cell(c,m.accord,gain.k==='pam'?2:3)
 else if(people.length&&t>=start)accompany(c,people,m,t-start,end-start)
 else rollAt(c,m.main,t,k==='p2'?3.2:start,k[0]==='x'?'sandglass':k)
}
export function paintStory(c,plan,m,t){
 c.save();c.scale(c.canvas.width/1280,c.canvas.height/720)
 if(plan.key==='battle')paintBattle(c,plan,m,t)
 else paintChapter(c,plan,m,t)
 c.restore()
}
// The same set and lens for every condemned prisoner. Only the guards'
// captive changes. Leave the original crowd, blade and impact track intact.
const prisoners=["d1","d2","d5","d6","d7","d9","d11","d12","d13","d15","d18","d20","f3","f6","f9","revolutionary","r1","r4","r5","r7","r9","p1","p3","p5","p9","luther","pope","infantry","paratrooper","engineer"]
export function escortPlan({k}){
 if(['armor','artillery','fighter'].includes(k))return actionPlan('verdict',[{k}])
 const n=prisoners.indexOf(k)
 if(n<0)return null
 return {key:'escort',tile:n%4,targets:[],cuts:[],audio:'films/terror.mp4?v=8',
  files:{person:'assets/'+k+'.webp',stock:root+'stock'+Math.floor(n/4)+'.webp',pulley:root+'harvest.webp',blade:root+'blade.webp',steps:root+'escort'+Math.floor(n/4)+'.webp'}}
}
export function paintEscort(c,p,m,t){
 if(p.key==='verdict')return paintAction(c,p,m,t)
 c.clearRect(0,0,c.canvas.width,c.canvas.height)

 c.save();c.scale(c.canvas.width/1280,c.canvas.height/720)
 if(t<.38)cover(c,m.person,-1,1.02,.51,.11)
 else if(t<1.01)cell(c,m.steps,p.tile)
 else if(t<1.69)cell(c,m.stock,p.tile)
 else if(t<2.01)exposure(c,m.pulley,t,[1.77,1.85,1.93])
 else if(t<2.28)cover(c,m.blade,-1)
 else {c.fillStyle='#000';c.fillRect(0,0,1280,720)}
 c.restore()
}
