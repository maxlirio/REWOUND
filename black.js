// The Black Death. The same resolved, public participants drive both
// clients and the gallery. Private draws are always shown face down.
import {cards} from './cards.js?v=6'
import {isCitizen,unit,rev,pool} from './engine.js?v=31'
import {actionPlan,cover} from './action.js?v=24'
import {player,landscape,loadActors,loadSet,shadow} from './cast.js?v=4'
import {phaseAway,eraseLegacy} from './rupture.js?v=12'

const sounds={
 b1:'echo',b2:'gate',b3:'leaf',b4:'stamp',b5:'pray',b6:'rift',b7:'leaf',b8:'pray',b9:'magic',b10:'omen',
 bn:'freeze',bp:'leaf',bn1:'omen',bn2:'pray',bn3:'seal',bn4:'gate',bn5:'freeze',
 bp1:'pray',bp2:'rift',bp3:'leaf',bp4:'echo',bp5:'magic',bA:'freeze',bB:'leaf'
}
export const blackKeys=Object.keys(sounds)
const examples={b1:'d6',b2:'b1',b4:'d17',b5:'b7',b6:'b3',b8:'bp',b9:'b7',b10:'b6',
 bn:'b3',bp:'b4',bn1:'b7',bn2:'b5',bn3:'b9',bn4:'b6',bn5:'b10',
 bp1:'b4',bp2:'b3',bp3:'b7',bp4:'b1',bp5:'b8',bA:'b2',bB:'b1'}
export function blackTarget(source,k){
 if(!Object.hasOwn(cards,k)||k===source)return false
 if(source==='b4')return cards[k].t==='Event'&&(pool.includes(k)||blackKeys.includes(k))
 if(!unit({k})||!pool.includes(k)&&!blackKeys.includes(k))return false
 switch(source){
   case 'b1':return rev({k})
   case 'b2':case 'b6':case 'b10':return true
   case 'bn5':return k!=='bn'&&k!=='bn4'
   case 'b8':return k==='bp'||k==='bn'
   case 'b9':return isCitizen({k})&&cards[k].p===1
   case 'b3':case 'b7':return false
   default:return isCitizen({k})
 }
}
export function blackPreview(source,target=examples[source]){
 if(target&&!blackTarget(source,target))return null
 const e=isCitizen({k:source})?Math.floor((Number(source.slice(1))-1)/2):2
 const self={k:source,id:50,i:0},who={k:target,id:51,i:['bn5','bn1'].includes(source)?1:0}
 const s={kind:'story',mode:'b',source,sourceId:50,i:0,e,cast:[],arrivals:[],moves:[],losses:[],exchanges:[]}
 const move=(a,from,to)=>s.moves.push({...a,from,to,via:source})
 const lose=(a,kind)=>s.losses.push({...a,kind})
 const draw=amount=>s.changes=[{k:'draw',i:0,amount}]
 switch(source){
   case 'b2':move(self,e,e+1);move(who,e,e+1);break
   case 'b1':case 'bp4':move(who,e,e+1);break
   case 'b4':case 'bp3':s.restored=who;if(source==='bp3')draw(1);break
   case 'bp1':case 'b5':s.protected=who;lose(self,'erase');break
   case 'b6':case 'bp2':move(who,e,e-1);break
   case 'b7':draw(2);break
   case 'b8':case 'bn4':move(who,e-1,e);break
   case 'b9':case 'bp5':s.arrivals.push({...who,e});break
   case 'bn1':s.mark=who;break
   case 'b10':case 'bp':case 'bB':lose(who,'erase');break
   case 'bn':case 'bn2':case 'bn3':case 'bn5':case 'bA':
     lose(who,isCitizen(who)?'purge':'erase')
     if(source==='bn2')draw(1)
 }
 return s
}
export function blackPlan(scene){
 const {source,moves=[],arrivals=[],losses=[],protected:saved,restored,mark}=scene
 const k=scene.copied?.k||source
 const draws=(scene.changes||[]).filter(x=>x.k==='draw').reduce((n,x)=>n+x.amount,0)
 const victims=losses.filter(unit)
 const reaction=victims.length?actionPlan('bomb',victims,false,undefined,{mode:'b'}):{targets:[],cuts:[]}
 const files={main:'assets/'+k+'.webp'}
 const people=[...moves,...arrivals,saved,mark].filter(a=>a&&unit(a))
 const chief=['bn','bp'].includes(k)&&!saved&&!moves.length?{k,i:scene.i}:null
 if(chief)people.push(chief)
 if(people.length||victims.length||saved){
   loadSet(files,{mode:'b'})
   loadActors(files,people)
 }
 for(const a of victims)files['glass-'+a.k]=reaction.files['glass-'+a.k]
 if(restored)files.recovered='assets/'+restored.k+'.webp'
 if(draws)files.back='faces/back-b.webp'
 if(losses.some(a=>a.k==='bp1'))files.legacy='assets/bp1.webp'
 const cuts=reaction.cuts.map((cut,i)=>({...cut,start:.8,at:1.6+i*.15,end:3.08}))
 return {key:'story',black:true,scene,people,files,chief,draws,targets:reaction.targets,cuts,audio:'films/story/'+sounds[k]+'.mp3'}
}
const clamp=x=>Math.min(1,Math.max(0,x))
function ease(x){x=clamp(x);return x*x*(3-2*x)}
function opening(c,img,t,y){
 cover(c,img,-1,1,.5,y)
 // A narrow shaft of light through the moving shutters.
 c.save()
 c.globalCompositeOperation='screen'
 const x=1800*t-610
 const g=c.createLinearGradient(x,0,x+420,185)
 g.addColorStop(0,'#fff7c500');g.addColorStop(.55,'#ffe7ae39');g.addColorStop(1,'#fff7c500')
 c.fillStyle=g;c.fillRect(0,0,1280,720);c.restore()
}
function card(c,img,t,x,back){
 const u=ease(t),w=back?204:466,h=back?286:352
 if(!u)return
 c.save()
 c.translate(x,787-u*431)
 c.rotate((1-u)*.38+(x-640)/5500)
 c.shadowColor='#0e1115ad';c.shadowBlur=31;c.shadowOffsetY=20
 c.fillStyle=back?'#101722':'#f2daaf'
 c.fillRect(-w/2-4,-h/2-4,w+8,h+8)
 c.shadowColor='transparent'
 cover(c,img,-1,1,.5,.5,-w/2,-h/2,w,h)
 c.restore()
}
export function paintBlack(c,p,m,t){
 const {scene:s,cuts,chief,draws}=p
 const {moves=[],arrivals=[],protected:saved,mark}=s
 const u=ease((t-.8)/2.12)
 if(t<.8||!m.stage)opening(c,m.main,t,(s.copied?.k||s.source)==='bn3'?.57:.39)
 else{
   landscape(c,m,-1)
   const pose=(a,x,h=622,flip=false,step=7)=>{
     if(!a.k.startsWith('b'))shadow(c,x,687,h*.31)
     player(c,m,a,step,x,h,flip,710)
   }
   if(chief)pose(chief,311)
   if(saved||mark)pose(saved||mark,saved?324:640)
   if(mark){c.fillStyle='rgba(15,22,30,'+u*.53+')';c.fillRect(0,0,1280,720)}
   for(const {target,at,end}of cuts){
     const offset=chief||saved||moves.length?246:0
     const progress=(t-at)/(end-at)
     phaseAway(c,m,target,progress,offset,0,1280,720)
     if(target.kind==='purge'&&progress>0&&progress<1){
       // Obsidian flakes mark a permanent loss, distinct from the blue wash.
       c.save();c.fillStyle='#201d26';c.strokeStyle='#c8b598';c.lineWidth=1.6
       for(let j=0;j<23;j++){
         const age=clamp(progress*1.55-j%5*.095)
         const spread=Math.sin(j*4.31),fall=age*age
         c.save();c.translate(640+offset+spread*(58+256*age),292+Math.cos(j)*125+fall*482)
         c.rotate(age*6+j);c.scale(Math.cos(age*5+j),1)
         c.globalAlpha=Math.sin(age*Math.PI)*.91
         c.beginPath();c.moveTo(0,-20);c.lineTo(-9,10);c.lineTo(8,18);c.closePath();c.fill();c.stroke()
         c.restore()
       }
       c.restore()
     }
   }
   if(m.legacy)eraseLegacy(c,m.legacy,(t-1.6)/1.48)
   moves.forEach((a,i)=>{
     const left=a.from>a.to,n=moves.length
     const shift=n===1?688:n===2?457:312
     const x=cuts.length?311+(left?-1:1)*ease((t-2.1)/1.1)*218:640+(left?-1:1)*((u-.5)*shift+(i-(n-1)/2)*341)
     pose(a,x,n===3?503:590,left,cuts.length?ease((t-2.1)/1.1)*7:Math.round(u*7))
   })
   arrivals.forEach(a=>{
     c.save()
     const top=702-ease((t-.85)/1.36)*704
     c.beginPath();c.rect(0,top,1280,720);c.clip()
     pose(a,640);c.restore()
     if(top>0){
       const g=c.createLinearGradient(0,top,0,top+46)
       g.addColorStop(0,'#c9f7ffba');g.addColorStop(1,'#d4feff00')
       c.fillStyle=g;c.fillRect(340,top,600,46)
     }
   })
 }
 if(m.recovered||draws){
   const at=cuts.length?2.52:.82
   if(t>at){
     c.fillStyle='rgba(12,19,28,'+ease((t-at)*1.8)*.41+')';c.fillRect(0,0,1280,720)
     if(m.recovered)card(c,m.recovered,(t-at)/.87,draws?477:640,false)
     const delay=m.recovered ? .41 : 0, duration=cuts.length ? .53 : .92
     for(let i=0;i<draws;i++)card(c,m.back,(t-at-.22*i-delay)/duration,m.recovered?876:640+(i-(draws-1)/2)*253,true)
   }
 }
}
