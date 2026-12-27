// Paint keyframes at twelve exposures per second. Only transitions, camera,
// drifting air and the projectiles are interpolated between those exposures.
import {paintAction,cover,glow,veil,impact,rift,actionPlan} from './action.js?v=3'
import {battlePlan,paintBattle} from './battle.js'
import {cards} from './cards.js'
import {unit} from './engine.js?v=12'
const root='films/story/',clamp=n=>Math.max(0,Math.min(1,n))
const chapters={
 x1:'clockwork0 rift',x2:'clockwork1 rift',x3:'clockwork2 rift',x4:'clockwork3 rift',
 f1:'oath0 oath', f2:'oath1 mob alps2',f3:'oath2 army',f4:'oath3 gate alps3',
 f5:'carriage0 coach',f6:'carriage1 paris',f7:'carriage2 denounce',f8:'carriage3 oath',
 f9:'alps0 march',f10:'alps1 upheaval',
 p1:'theses0 pray',p2:'theses1 hammer accord2',p3:'theses2 leaf',p4:'theses3 council',
 p5:'scripture0 cavalry',p6:'scripture1 press accord2',p7:'scripture2 council',p8:'scripture3 cavalry',
 p9:'accord0 cavalry',p10:'accord1 seal',luther:'theses1 hammer accord2',pope:'accord3 seal',
 r1:'senate0 army',r2:'senate1 tribute',r3:'senate2 tribute',r4:'senate3 warning',
 r5:'omens0 stamp',r6:'omens1 omen',r7:'omens2 march',r8:'omens3 warning',r9:'ides0 escape',r10:'ides1 senate',
 w1:'winter1 coast',w3:'advance0 tank',w5:'winter2 fly',w7:'advance1 cloth',w9:'winter3 coast advance2',
 d1:'tricks0 run',d2:'runner0 run',d3:'clockwork0 magic',d4:'clockwork1 freeze',d5:'tricks1 magic',
 d6:'tricks2 echo',d7:'shots0 run',d8:'clockwork2 rift',d9:'dawn3 crash',d10:'events0 magic',
 d11:'tricks3 axe',d12:'threads0 rift',d13:'threads1 echo',d14:'events2 rift',d15:'threads2 magic',
 d16:'clockwork3 crash',d17:'dawn0 magic',d18:'threads3 echo',d19:'dawn1 rift',d20:'dawn2 axe'
}
export const battlefields=['w2','w4','w6','w8','w10']
export const chapterKeys=[...Object.keys(chapters),...battlefields]
const tileName=id=>id.slice(0,-1)
export function storyPlan(scene){
 if(scene.kind==='battle')return battlePlan(scene)
 const k=scene.source
 const [panel,sound,last]=chapters[k].split(' ')
 const files={card:'assets/'+k+'.webp'}
 const sheet=id=>{
   if(!id)return
   const name=tileName(id)
   files[name]=(['shots','events'].includes(name)?'films/action/':root)+name+'.webp'
 }
 sheet(panel);sheet(last)
 if(scene.condemned)sheet('sentence0')
 if(k==='r10'&&scene.assassinated)for(const x of scene.cast)files[x.k]='assets/'+x.k+'.webp'
 if(scene.changes?.length)sheet('accord2')
 if(k==='w3'||k==='w5'||k==='w9')sheet('column0')
 if(k==='f2'||k==='f4')sheet('support0')
 if(k==='w5'||k==='w3'||k==='w9')sheet('battlefx0')
 const person=scene.mark||scene.moves?.[0]||scene.arrivals?.[0]
 if(person)files[person.k]='assets/'+person.k+'.webp'
 const victims=(scene.losses||[]).filter(x=>unit(x))
 const reactions=victims.length?actionPlan('bomb',victims):null
 if(reactions)Object.assign(files,reactions.files)
 const cuts=reactions?.cuts.map(({target,sample,gain},j)=>{
   const span=1.76/victims.length,start=1.47+span*j
   return {target,start,at:start+span*.41,end:start+span,sample,gain}
 })||[]
 const audio=scene.condemned?'army':k==='r10'&&!scene.assassinated?'escape':sound
 return {key:'story',scene,panel,last,person,targets:reactions?.targets||[],files,cuts,audio:root+audio+'.mp3'}
}
export function preview(source){
 const base={kind:'story',source,i:0,cast:[],exchanges:[],arrivals:[],moves:[],losses:[]}
 if(battlefields.includes(source)){
   const teams=[
     [['fighter','infantry','infantry'],['fighter','infantry']],
     [['armor','infantry','infantry'],['armor','infantry']],
     [['armor','fighter','artillery','infantry'],['armor','infantry','paratrooper']],
     [['artillery','infantry','engineer'],['infantry','engineer']],
     [['armor','infantry','paratrooper'],['armor','infantry']]
   ][battlefields.indexOf(source)]
   const cast=teams.flatMap((team,i)=>team.map((k,j)=>({id:i*10+j,k,i})))
   const exchanges=teams[1].map((_,j)=>({attacker:j,defender:10+j,mutual:teams[0][j]!=='artillery'}))
   return {...base,kind:'battle',cast,exchanges}
 }
 if(source==='r10')return {...base,assassinated:true,cast:[{k:'r4'},{k:'r5'}]}
 if(source==='f4'||source==='f7'||source==='p4')base.losses.push({k:'d9',kind:'erase'})
 if(['w3','w5','w9'].includes(source))base.arrivals=[{k:source==='w5'?'fighter':source==='w3'?'armor':'infantry'}]
 if(source==='f2')base.arrivals=[{k:'revolutionary'},{k:'revolutionary'}]
 if(['d4','d15','r8'].includes(source))base.mark={k:source==='r8'?'r4':'d9'}
 return base
}
function panel(c,images,id,z=1.03,x=.5,y=.5){
 cover(c,images[tileName(id)],Number(id.slice(-1)),z,x,y)
}
function air(c,t,kind,wind){
 const flames=kind==='f'||kind==='w'
 c.save();c.globalCompositeOperation='screen'
 for(let j=0;j<61;j++){
   const u=(.754*j+t*(.11+.037*(j%6)))%1,x=(j*457+t*wind+Math.sin(j+u*8)*23)%1340
   const w=.7+(j%4)*.72
   c.globalAlpha=Math.sin(u*Math.PI)*(.32+.09*(j%5))
   c.fillStyle=kind==='d'?'#8ef7ff':flames?'#ffab4a':'#ffdeac'
   c.fillRect(x,728-u*744,w,flames?w*2:w)
 }
 c.restore()
}
function paintChapter(c,p,m,t){
 const {scene,panel:shot,last,person}=p,k=scene.source,family=k[0],j=Number(k.slice(1))||1
 const u=Math.floor(t*12)/12
 const start=k==='p2'||k==='luther'?.78:j%3===0?.81:.94
 const end=j%2===0?2.06:2.18
 const forward=j%2===0
 const focus=forward?.33:.66
 const ps=clamp((u-start)/(end-start))
 if(scene.condemned&&t>.61){
   panel(c,m,'sentence'+['r4','r5','r7','r9'].indexOf(k),1.06+.12*(u-.61),.51,.33)
   veil(c,'#190905',clamp((t-2.49)*2))
 }else if(k==='r10'){
   if(t<.78&&scene.assassinated&&scene.cast.length){
     const w=1280/scene.cast.length
     scene.cast.forEach(({k},n)=>cover(c,m[k],-1,1.09+u*.17,.5,.04,w*n,0,w,720))
   }else if(t<.57)cover(c,m.card,-1,1.1+.16*u,.51,.48)
   else if(t<1.43)panel(c,m,'ides1',1.025+.16*(u-.54),.58,.45)
   else if(!scene.assassinated)cover(c,m.card,-1,1.36-(u-1.42)*.18,.5,.34)
   else if(t<1.96)panel(c,m,'ides2',1.05+(u-1.42)*.54,.48,.26)
   else if(t<2.15)veil(c,'#050307',1)
   else panel(c,m,'ides3',1.24-(u-2.14)*.153,.6,.83)
 }else if(family==='x'){
   panel(c,m,'clockwork'+(j-1),1.36-.3*clamp(u*.38),.42,.53)
   c.save();c.translate(640,360)
   c.rotate(-t*t*1.53);c.scale(265,265);rift(c,1.18-clamp(t*.31));c.restore()
   glow(c,640,360,800,'#6aceff',Math.exp(-Math.abs(t-2.07)*9))
   if(t>2.07)cover(c,m.card,-1,1.53-.39*(u-2.08),.5,.4)
 }else if(k==='d2'&&t>.58){
   panel(c,m,'runner'+(Math.floor(t*8)%4),1.07+.1*ps,.5,.43)
 }else if(t<start){
   cover(c,m.card,-1,1.02+.16*u,focus,unit({k})?.025+.052*u:.29+.11*u)
 }else if(t<end){
   const hammer=k==='p2'||k==='luther'
   const kick=hammer?.052*Math.exp(-14*((t-start)%.46)):0
   panel(c,m,shot,1.045+.17*(forward?ps:1-ps)+kick,.24+.48*ps,.47)
 }else if(last){
   panel(c,m,last,1.21-.14*clamp(u-end),.55,.45)
 }else if(scene.changes?.some(x=>x.amount>0)){
   panel(c,m,scene.changes.find(x=>x.amount>0).k==='pam'?'accord2':'accord3',1.06+.11*(u-end),.46,.52)
 }else if(person){
   cover(c,m[person.k],-1,1.16-.11*(u-end),.53,.065)
   if(scene.mark)veil(c,'#18405c',.34*clamp(t-end))
 }else{
   const z=1.41-.31*clamp((u-end)*.86)
   if(forward)cover(c,m.card,-1,z,.5,unit({k})?.05:.41)
   else panel(c,m,shot,z,.64,.39)
 }
 if(family==='d'&&t>start){
   const s=Math.sin(clamp((t-start)/2.32)*Math.PI)
   glow(c,628,355,240+200*s,'#51cfff',s*.36)
   if(['d4','d8','d17','d3','d18'].includes(k)){
     c.save();c.translate(640,360);c.scale(326,326);c.globalAlpha=s*.72;rift(c,(t-start)*.38);c.restore()
   }
 }
 if(k==='f2'&&t>1.06){
   const img=m.support
   for(let n=0;n<scene.arrivals.filter(x=>x.k==='revolutionary').length;n++){
     const x=clamp((u-1.06-.32*n)*.53)
     c.drawImage(img,img.width/2,img.height/2,img.width/2,img.height/2,x*954-447,375+n*67,610,345)
   }
 }
 if(['w5','w3','w9'].includes(k)&&t>1.19){
   const column=m.column,w=column.width/2,h=column.height/2
   const travel=clamp((u-1.19)/1.9)
   const kx=k==='w5'?'fighter':k==='w3'?'armor':'infantry'
   if(scene.arrivals?.some(v=>v.k===kx)){
     if(k==='w5'){
       for(let j=0;j<3;j++){
         const size=300-j*46
         c.drawImage(column,2,h+2,w-4,h-4,travel*1920-335-j*190,215-213*travel+j*85,size,size*.5625)
       }
     }else{
       const n=k==='w3'?1:0,size=n?695:362,number=n?1:3
       for(let j=0;j<number;j++){
         c.drawImage(column,w*n+2,2,w-4,h-4,travel*1300-520-j*162,720-size*.54+Math.sin(19*u+j)*6,size,size*.5625)
       }
     }
   }
   const img=m.battlefx,a=clamp((u-1.19)/1.97)
   c.save();c.globalAlpha=.79*Math.sin(a*Math.PI)
   c.drawImage(img,0,img.height/2,img.width/2,img.height/2,500-700*a,196,1200,544);c.restore()
 }
 if(k==='f5'||k==='f4'){
   c.save();c.strokeStyle='#efefe949'
   for(let n=0;n<160;n++){
     const x=(n*419+1350-213*u)%1340,y=(n*77+962*u)%742
     c.beginPath();c.moveTo(x,y);c.lineTo(x-6,y+19);c.stroke()
   }
   c.restore()
 }
 if(p.cuts.length&&t>=p.cuts[0].start){
   const cut=p.cuts.find(b=>t<b.end)||p.cuts.at(-1)
   const dt=t-cut.at
   cover(c,m.shots,3,1.1,.45,.5)
   const local=2.045+(dt<0?.41*dt/(cut.at-cut.start):1.08*dt/(cut.end-cut.at))
   impact(c,m,cut.target,local,640,360,1280,720,true)
   if(dt>=0)glow(c,620,310,460,cut.target.result==='glass'?'#9edfff':'#fda14d',Math.exp(-dt*16))
 }
 air(c,u,family,14+j*3)
}
export function paintStory(c,plan,m,t){
 c.save();c.scale(c.canvas.width/1280,c.canvas.height/720)
 if(plan.key==='battle')paintBattle(c,plan,m,t)
 else paintChapter(c,plan,m,t)
 const ring=c.createRadialGradient(640,343,235,640,343,780)
 ring.addColorStop(0,'#17090100');ring.addColorStop(1,'#1b080089')
 c.fillStyle=ring;c.fillRect(0,0,1280,720)
 veil(c,'#000',Math.max(1-13*t,(t-3.1)*4.3))
 c.restore()
}

// The same set and lens for every condemned prisoner. Only the guards'
// captive changes. Leave the original crowd, blade and impact track intact.
const prisoners=["d1","d2","d5","d6","d7","d9","d11","d12","d13","d15","d18","d20","f3","f6","f9","revolutionary","r1","r4","r5","r7","r9","p1","p3","p5","p9","luther","pope","infantry","paratrooper","engineer"]
export function escortPlan({k}){
 if(['armor','artillery','fighter'].includes(k))return actionPlan('verdict',[{k}])
 const n=prisoners.indexOf(k)
 if(n<0)return null
 return {key:'escort',tile:n%4,targets:[],cuts:[],audio:'films/terror.mp4?v=3',
  files:{person:'assets/'+k+'.webp',steps:root+'escort'+Math.floor(n/4)+'.webp'}}
}
export function paintEscort(c,p,m,t){
 if(p.key==='verdict')return paintAction(c,p,m,t)
 c.clearRect(0,0,c.canvas.width,c.canvas.height)
 if(t>=1.65)return
 c.save();c.scale(c.canvas.width/1280,c.canvas.height/720)
 const u=Math.floor(t*14)/14
 if(t<.61)cover(c,m.person,-1,1.24-.24*u,.51,.32)
 else cover(c,m.steps,p.tile,1.04+(u-.6)*.19,.47,.38)
 air(c,u,'f',58)
 veil(c,'#080708',Math.max(1-t*11,(t-1.59)*6))
 c.restore()
}
