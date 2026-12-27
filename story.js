// Poses are exposures of a locked shot. All timing is driven by audio.
import {paintAction,cover,cell,exposure,reaction,actionPlan} from './action.js?v=4'
import {battlePlan,paintBattle,troops} from './battle.js?v=3'
import {reactionCells,portrait} from './action.js?v=4'
import {unit,historic,assassin} from './engine.js?v=13'
const root='films/story/'
const score={
 x1:'rift',x2:'rift',x3:'rift',x4:'rift',
 f1:'oath',f2:'mob',f3:'army',f4:'gate',f5:'coach',f6:'paris',f7:'denounce',f8:'oath',f9:'march',f10:'upheaval',
 p1:'pray',p2:'hammer',p3:'leaf',p4:'council',p5:'cavalry',p6:'press',p7:'council',p8:'cavalry',p9:'cavalry',p10:'seal',luther:'hammer',pope:'seal',
 r1:'army',r2:'tribute',r3:'tribute',r4:'warning',r5:'stamp',r6:'omen',r7:'march',r8:'warning',r9:'escape',r10:'senate',
 w1:'coast',w3:'tank',w5:'fly',w7:'cloth',w9:'coast',
 d1:'run',d2:'run',d3:'magic',d4:'freeze',d5:'magic',d6:'echo',d7:'run',d8:'rift',d9:'crash',d10:'magic',
 d11:'axe',d12:'rift',d13:'echo',d14:'rift',d15:'magic',d16:'crash',d17:'magic',d18:'echo',d19:'rift',d20:'axe'
}
export const battlefields=['w2','w4','w6','w8','w10']
export const chapterKeys=[...Object.keys(score),...battlefields]
const specific={d2:'runner',d7:'draw',d10:'blow',d14:'shaft',p2:'nailed'}
const rescues=['r4','r5','r7','r9']
const unique=xs=>xs.filter((x,i)=>xs.findIndex(y=>(x.id!=null&&y.id!=null)?x.id===y.id:x.k===y.k)===i)
export function storyPlan(scene){
 if(scene.kind==='battle')return battlePlan(scene)
 const k=scene.source
 const name=k[0]==='x'?'clockwork':specific[k]||'folio-'+k
 const files={main:root+name+'.webp'}
 const add=name=>files[name]=root+name+'.webp'
 const victims=(scene.losses||[]).filter(unit)
 const reactions=victims.length?actionPlan('bomb',victims):null
 if(reactions){
   const {blow,...rest}=reactions.files
   Object.assign(files,rest)
 }
 const gain=scene.changes?.findLast(x=>x.amount>0)
 const people=unique([scene.mark,scene.protected,...scene.moves||[],...scene.arrivals||[]].filter(x=>x&&unit(x)&&!victims.some(y=>y.id!=null&&y.id===x.id)))
 const art=x=>{files[x.k]='assets/'+x.k+'.webp'}
 if(scene.condemned)add('sentence')
 if(k==='r10'){
   add('ides')
   if(scene.assassinated)scene.cast.forEach(art)
   else art({k:'r2'})
 }
 if(k==='p2'||gain||k==='luther')add('accord')
 if(k==='luther')add('nailed')
 if(k==='d2')art({k})
 if(k[0]==='x'){add('hush');add('sandglass')}
 for(const {k:key} of people){
   const [name]=reactionCells[key],plate='still'+name.slice(8)
   add(plate)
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
const times={
 f1:[.68,1.44,2.15],f2:[.57,1.04,1.53],f3:[.51,1.08,1.87],f4:[.48,.79,1.1],f5:[.46,.98,1.56],
 f6:[.6,1.41,2.22],f7:[.43,.84,1.21],f8:[.54,1.06,1.74],f9:[.49,.94,1.41],f10:[.49,.93,1.33],
 p2:[.91,1.05,1.77],p4:[.43,.84,1.16],p6:[.63,1.12,1.82],p10:[.45,.94,1.51],
 w1:[.5,.97,1.45],w3:[.4,.7,1.15],w5:[.46,.86,1.28],w7:[.5,.81,1.24],w9:[.48,.91,1.35],
 d10:[.56,.855,1.37],d14:[.65,.97,1.38],d7:[.52,.99,1.52]
}
const feature=(c,m,x)=>cover(c,m[x.k],-1,1.015,.5,['artillery','armor','fighter'].includes(x.k)?.46:.12)
function paintChapter(c,p,m,t){
 const {scene:s,people,cuts,gain}=p,k=s.source
 if(s.condemned){
   if(t<1.21)exposure(c,m.main,t,[.33,.67,.94])
   else cell(c,m.sentence,rescues.indexOf(k))
   return
 }
 if(k==='r10'){
   const who=s.cast||[]
   if(s.assassinated&&who.length&&t<1.03)feature(c,m,who[Math.floor(t*who.length/1.03)])
   else if(!s.assassinated&&t>1.82)feature(c,m,{k:'r2'})
   else if(t<2.13)exposure(c,m.main,t,[1.29,1.53,1.84])
   else cell(c,m.ides,t<2.55?2:3)
   return
 }
 if(k==='d2'){
   if(t<.58)feature(c,m,{k})
   else cell(c,m.main,Math.floor(t*8)%4)
   return
 }
 if(k[0]==='x'){
   const n=Number(k[1])-1
   if(t<.63)cell(c,m.main,n)
   else if(t<1.69)exposure(c,m.sandglass,t,[.87,1.08,1.39])
   else cell(c,m.hush,t<2.31?0:2)
   return
 }
 if(cuts.length&&t>=cuts[0].start){
   const cut=cuts.find(x=>t<x.end)||cuts.at(-1)
   reaction(c,m,cut,t,cut===cuts.at(-1))
   return
 }
 if(k==='p2'||k==='luther'){
   if(k==='luther'&&t<.71)exposure(c,m.main,t,[.22,.46,.61])
   else if(t<2.54)exposure(c,k==='p2'?m.main:m.nailed,t,times.p2)
   else cell(c,m.accord,gain?.k==='bull'?3:2)
   return
 }
 // Finish on the actual public choices, including rescue, arrival or transfer.
 const seal=gain&&!cuts.length&&['p1','p3','p4','p6','p7','p10','pope'].includes(k)
 const end=cuts[0]?.start||(seal?2.63:3.36)
 const start=cuts.length?1.26:people.length>1?1.66:1.99
 if(seal&&t>=end)cell(c,m.accord,gain.k==='pam'?2:3)
 else if(people.length&&t>=start)portrait(c,m,people[Math.min(people.length-1,Math.floor((t-start)*people.length/(end-start)))].k)
 else{
   const beats=times[k]||[.58,1.19,1.89]
   const limit=cuts.length||people.length?start-.2:3.13
   const speed=Math.max(1,beats[2]/limit)
   exposure(c,m.main,t*speed,beats)
 }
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
 return {key:'escort',tile:n%4,targets:[],cuts:[],audio:'films/terror.mp4?v=7',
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
