// Poses are exposures of a locked shot. All timing is driven by audio.
import {drawCel,exposureAt,rollAt,roll} from './cels.js?v=1'
import {paintAction,cover,cell,exposure,actors,contact,actionPlan} from './action.js?v=24'
import {battlePlan,paintBattle,troops} from './battle.js?v=9'
import {shardKeys,shardPlan,paintShard} from './shard.js?v=10'
import {loadFlight,flight,flyby,sky} from './flight.js?v=8'
import {phaseAway,eraseLegacy,eraseEvent} from './rupture.js?v=12'
import {landscape,tile,player,lead,shadow,loadSet,loadActors,article,step,file} from './cast.js?v=4'
import {paintStasis} from './stasis.js?v=5'
import {reactionCells} from './action.js?v=24'
import {cards} from './cards.js?v=6'
import {unit,historic,assassin,cmd,pool,blackChiefs} from './engine.js?v=31'
import {blackKeys,blackPreview,blackTarget,blackPlan,paintBlack} from './black.js?v=3'
const root='films/story/'
const vehicle=k=>k==='armor'||k==='artillery'
const score={
 x1:'rift',x2:'rift',x3:'rift',x4:'rift',
 f1:'oath',f2:'mob',f3:'army',f4:'gate',f5:'coach',f6:'paris',f7:'denounce',f8:'oath',f9:'march',f10:'upheaval',
 p1:'pray',p2:'hammer',p3:'leaf',p4:'council',p5:'cavalry',p6:'press',p7:'council',p8:'cavalry',p9:'cavalry',p10:'seal',luther:'leaf',pope:'seal',
 r1:'army',r2:'tribute',r3:'tribute',r4:'warning',r5:'stamp',r6:'omen',r7:'march',r8:'warning',r9:'escape',r10:'senate',
 w1:'coast',w3:'tank',w5:'fly',w7:'cloth',w9:'coast',
 d1:'courier',d2:'pursuit',d3:'magic',d4:'freeze',d5:'magic',d6:'echo',d7:'run',d8:'rift',d9:'crash',d10:'magic',
 d11:'axe',d12:'rift',d13:'echo',d14:'rift',d15:'magic',d16:'crash',d17:'magic',d18:'echo',d19:'rift',d20:'axe'
}
export const battlefields=['w2','w4','w6','w8','w10']
export const chapterKeys=[...Object.keys(score),...battlefields,...shardKeys,...blackKeys]
const rescues=['r4','r5','r7','r9']
const unique=xs=>xs.filter((x,i)=>xs.findIndex(y=>(x.id!=null&&y.id!=null)?x.id===y.id:x.k===y.k)===i)
const featured=new Set(['d11','d13','d15','f9','r6','r8','r10'])
export function courierEvent(scene){
 if(scene?.source==='d1'||scene?.copied?.k==='d1')
   return scene.losses?.find(x=>x.kind==='erase'&&canTarget('d1',x.k))
}
export function storyPlan(scene){
 if(scene.kind==='battle')return battlePlan(scene)
 if(scene.kind==='assassin')return actionPlan('assassin',scene.cast,scene.fromRight,'d7',scene)
 const k=scene.source
 if(blackKeys.includes(k)||blackKeys.includes(scene.copied?.k))return blackPlan(scene)
 if(shardKeys.includes(k))return shardPlan(scene)
 const event=courierEvent(scene)
 if(event)return {key:'story',scene,courier:true,targets:[],cuts:[],
   files:{main:roll('d1'),event:'assets/'+event.k+'.webp'},audio:root+score.d1+'.mp3'}
 if(k==='d20'||scene.copied?.k==='d20'){
   const target=scene.mark?.k
   const files={main:roll('d20')}
   if(canTarget('d20',target))files.legacy='assets/'+target+'.webp'
   return {key:'story',scene,files,targets:[],cuts:[],iconoclast:true,
     audio:root+(files.legacy?'iconoclast':'cloth')+'.mp3'}
 }
 const pruned=k==='d11'&&scene.losses?.find(a=>!unit(a))
 if(pruned)return {key:'story',scene,pruned:true,targets:[],cuts:[],audio:root+'axe.mp3',
   files:{main:roll('d11'),legacy:'assets/'+pruned.k+'.webp'}}
 const name=k[0]==='x'?'sandglass':k==='r10'&&!scene.assassinated?'safe':k
 const files={main:roll(name)}
 const victims=(scene.losses||[]).filter(unit)
 const reactions=victims.length?actionPlan('bomb',victims,false,undefined,scene):null
 if(reactions)actors(reactions.targets,files)
 const gain=scene.changes?.findLast(x=>x.amount>0&&x.k!=='draw')
 const senate=k==='r10'&&scene.assassinated
 const people=unique([scene.mark,scene.protected,...scene.moves||[],...scene.arrivals||[],scene.copied,...senate?scene.cast:[]]
   .filter(x=>x&&unit(x)&&!victims.some(y=>y.id!=null&&y.id===x.id)))
 if(scene.condemned)files.sentence=root+'sentence.webp'
 if(gain)files.writ=root+'writ-'+gain.k+'.webp'
 // Stalker's passage is already painted into every frame of its own sheet.
 // Keep its move metadata for the table without staging a second figure.
 const staged=k!=='d2'&&!scene.condemned&&(people.length||victims.length||['d4','d8','p4'].includes(k))
 let set
 if(staged){
   set=loadSet(files,scene,[...people,...victims])
   loadActors(files,people.filter(x=>x.k!=='fighter'))
   if(people.some(x=>x.k==='fighter'))loadFlight(files,k[0]!=='w')
   if(k==='d18')loadActors(files,[{k:'d18'}])
   if(k==='d4'){
     delete files.main
     files.orbit='films/stasis/orbit.webp'
   }
   if(featured.has(k)||k==='d18'&&scene.moves?.length){
     files.lead=file('lead-'+(k==='d18'?'d13':k))
     delete files.main
   }
   if(['r4','r7','r9'].includes(k)){
     loadActors(files,[{k}])
     delete files.main
   }
   if(k==='p4'){
     files.herald=file('herald')
     delete files.main
   }
   if(k==='d8'){files.orbit='films/stasis/orbit.webp';delete files.main}
   if(scene.protected&&['pope','p4'].includes(k))loadActors(files,[{k:'p5'}])
 }
 // The stamp lands on exposure seven. The reverse angle holds on the
 // affected people together through both impacts and a clear final beat.
 const cuts=reactions?.cuts.map(({target,sample,gain},j)=>{
   const at=(k==='d11'?1.6:['f7','pope'].includes(k)?2.04:1.84)+.20*j
   return {target,start:1.4,at,end:3.18,sample,gain}
 })||[]
 const sound=scene.condemned?'army':k==='r10'&&!scene.assassinated?'escape':score[k]
 return {key:'story',scene,files,set,people,gain,targets:reactions?.targets||[],cuts,audio:root+sound+'.mp3'}
}
// The gallery and offline review share the same casting rules. The live
// match always supplies its own resolved participants, including protectors.
export function inScenario(mode,k){
 if(!Object.hasOwn(reactionCells,k))return false
 if(blackKeys.includes(k))return mode==='b'
 if(mode==='b')return pool.includes(k)
 if(!historic({k}))return true
 if(troops.includes(k))return mode==='w'
 if(k==='revolutionary')return mode==='f'
 if(k==='luther'||k==='pope')return mode==='p'
 return k[0]===mode
}
export function canTarget(source,k,chief){
 if(blackKeys.includes(source))return blackTarget(source,k)
 if(source==='d11'&&cards[k]&&!unit({k}))return pool.includes(k)||blackKeys.includes(k)&&['Legacy','Event'].includes(cards[k].t)
 if(source==='d1')return cards[k]?.t==='Event'
 if(source==='d20')return cards[k]?.t==='Legacy'
 if(!Object.hasOwn(reactionCells,k))return false
 switch(source){
   case 'assassin':case 'lance':case 'bomb':case 'release':
   case 'd4':case 'd8':case 'd13':return true
   // All chiefs can erase themselves during cleanup. Mara and Noor
   // have no ability to erase a rival chief.
   case 'command':
     if(blackChiefs.includes(chief)){
       // Cleanup can target your own Commander and fixed unit, or any
       // friendly Historical unit or shared deck unit.
       return inScenario('b',k)&&(!/^b[np]/.test(k)||k.startsWith(chief))
     }
     return !blackKeys.includes(k)&&(!['c1','c5'].includes(chief)||!cmd({k})||chief===k)
   case 'terror':case 'f8':return prisoners.includes(k)
   case 'verdict':case 'f4':case 'f5':return inScenario('f',k)
   case 'f7':case 'f9':return inScenario('f',k)&&k!==source
   case 'f10':return k==='f7'
   case 'd11':return !historic({k})
   case 'd15':return historic({k})
   case 'd18':return k!=='d18'&&(pool.includes(k)||['bp4','bn4'].includes(k))&&cards[k].r[0].startsWith('ON PLAY')
   case 'r4':return inScenario('r',k)&&historic({k})&&k!==source
   case 'r6':case 'r7':case 'r9':return inScenario('r',k)&&k!==source
   case 'r8':case 'r10':return assassin({k})
   case 'p4':return inScenario('p',k)
   // An opposing Charles V silences Leo X in the same Era.
   case 'pope':return inScenario('p',k)&&k!=='pope'&&k!=='p9'
   case 'w1':case 'w3':case 'w5':case 'w7':case 'w9':return troops.includes(k)
   case 's7':return inScenario('s',k)
   case 's4':case 's8':return pool.includes(k)
   default:return false
 }
}
const examples={d1:'d17',d20:'s3',d4:'d9',d8:'d5',d11:'d6',d13:'d2',d15:'f3',d18:'d13',
 f4:'d9',f5:'f6',f7:'f6',f9:'f3',f10:'f7',p4:'luther',pope:'luther',
 r4:'r1',r6:'r5',r7:'r1',r8:'r4',r9:'r1',r10:'r4',
 w1:'infantry',w3:'infantry',w5:'armor',w7:'paratrooper',w9:'fighter',
 s4:'d9',s7:'s1',s8:'d2'}
export function preview(source,target=examples[source]){
 if(blackKeys.includes(source))return blackPreview(source,target||undefined)
 target=target||examples[source]
 if(target&&!canTarget(source,target))return null
 const e=/^[frwps]\d+$/.test(source)?Math.floor((Number(source.slice(1))-1)/2):2
 const base={kind:'story',source,sourceId:50,i:0,e,cast:[],exchanges:[],arrivals:[],moves:[],losses:[]}
 if(battlefields.includes(source))return {...base,kind:'battle',faction:'Allies'}
 const who={k:target,id:target===source&&source==='s7'?50:51,i:['f9','f10','d15','d18','r4','r7','s4','s7','s8','w1','w3','w7','w9'].includes(source)?0:1}
 const arrival=(k,id=52,era=e)=>base.arrivals.push({k,id,i:0,e:era})
 const shift=(from,to,via=source)=>base.moves.push({...who,from,to,via})
 const funds=(amount,i=0)=>base.changes=[{k:'funding',amount,i,e}]
 switch(source){
   case 'd1':base.losses.push({...who,kind:'erase'});break
   case 'd20':base.mark=who;break
   case 's1':funds(2);break
   case 's2':funds(1);break
   case 's3':funds(-2);break
   case 's4':base.losses.push({...who,kind:'purge'});break
   case 's5':funds(-3,1);break
   case 's6':funds(-1);break
   case 's7':funds(-1);shift(e,e-1);break
   case 's8':base.restored=who;break
   case 's9':funds(-3);break
   case 'funding':base.moves.push({k:'funding',i:0,id:51,from:e,to:e+1,via:source});break
   case 'd2':base.moves.push({k:source,id:base.sourceId,i:base.i,from:e-1,to:e});break
   case 'r10':return {...base,assassinated:true,cast:[{...who,i:0},{k:target==='r5'?'r4':'r5',id:52,i:0}]}
   case 'f2':arrival('revolutionary');arrival('revolutionary',53);break
   case 'w1':
     arrival('infantry',target==='infantry'?who.id:52)
     base.mark=who
     break
   case 'w3':arrival('armor');shift(e-1,e);break
   case 'w5':arrival('fighter');shift(e,e-1);break
   case 'w7':
     arrival('paratrooper',target==='paratrooper'?who.id:52)
     arrival('engineer',53,e+1)
     shift(e,e+1,'engineer')
     break
   case 'w9':arrival('infantry');arrival('artillery',53);shift(e-1,e);break
   case 'd4':case 'd15':case 'r8':base.mark=who;break
   case 'd11':case 'p4':case 'pope':case 'f4':case 'f7':case 'f10':
     if(source==='p4')base.mark=who
     if(source==='f7')base.losses.push({k:'d9',id:52,i:0,kind:'erase'})
     base.losses.push({...who,kind:target==='revolutionary'?'purge':'erase'})
     break
   case 'd8':case 'd13':shift(e,e+1);break
   case 'f5':case 'r6':case 'r9':shift(e,e-1);break
   case 'f9':case 'r7':shift(e-1,e);break
   case 'r4':arrival(target,who.id);break
   case 'd18':
     base.copied=who
     if(blackKeys.includes(target))return {...blackPreview(target),source,copied:who,moves:[{k:'b1',id:52,i:0,from:2,to:3,via:target}]}
     if(target==='d1')base.losses.push({k:examples.d1,id:52,i:1,kind:'erase'})
     if(target==='d20')base.mark={k:examples.d20,id:52,i:1}
     if(target==='d7')return {...base,kind:'assassin',cast:[{k:'d9',id:52,i:1}]}
     if(target==='d13')base.moves.push({k:'d9',id:52,i:1,from:e,to:e+1,via:'d13'})
     break
 }
 return base
}
// Block the action in a shared space. All x coordinates refer to a
// character's centre of mass, even when the painted pose is off centre.
function assembly(c,p,m,t){
 const {scene:s,set,people:cast,cuts}=p,k=s.source
 const j=exposureAt(t),who=cast[0]
 const march=(x,n,at,h=666,reverse=false,y=724)=>player(c,m,x,n,at,h,reverse,y)
 const original=idx=>drawCel(c,m.main,Math.min(15,idx),k)
 const stage=()=>landscape(c,m,set)
 const slot=(i,n)=>640+(i-(n-1)/2)*Math.min(510,1140/n)
 if(k==='d4'){
   paintStasis(c,m,who?.k,t,(_,images,key,index)=>{
     if(key==='fighter'){
       sky(c,m)
       flight(c,m,296+68*index,432-16*index,594+24*index)
       return
     }
     stage()
     if(key)tile(c,article(images,'act-',who),4,2,index)
   })
   return
 }
 if(k==='f9'){
   // The same rally gesture plays against the same pass. The chosen
   // ally advances from behind the officer as he signals the charge.
   stage()
   shadow(c,373,640,297)
   lead(c,m,j,-287,0)
   march(who,[0,0,0,0,0,0,1,1,2,2,3,4,5,6,7,7,7][j]??7,
     690+Math.max(0,j-5)*30,654)
   return
 }
 if(k==='d8'){
   const air=who?.k==='fighter'
   if(air)sky(c,m)
   else stage()
   const left=who&&who.to<who.from
   const x=left?1040-47*j:240+47*j
   // A fixed slit of time parts as the actual subject crosses it.
   const rim=(a)=>{
     c.save()
     c.globalCompositeOperation='screen';c.globalAlpha=a
     const w=Math.sin(j/16*Math.PI)*186+24
     c.shadowColor='#7afaff';c.shadowBlur=15
     c.drawImage(m.orbit,944,628,300,300,640-w,0,2*w,720)
     c.drawImage(m.orbit,944,628,300,300,640-w,0,2*w,720)
     c.restore()
   }
   rim(.92)
   if(air)flight(c,m,x,458-13*j,642,left)
   else if(who)march(who,(j-2)*.65,x,680,vehicle(who.k)?!left:left)
   rim(Math.max(0,1-Math.abs(8-j)/5))
   return
 }
 if(k==='d13'||k==='d18'||k==='d15'){
   const copy=k==='d18',target=s.moves[0]||s.mark
   if(target?.k==='fighter'&&j>=6){
     // Give the player the first beat on the ground, then cut to the
     // aircraft in clear air. The pilot flies in the chosen direction.
     const left=target.to<target.from,n=j-6
     sky(c,m)
     flight(c,m,left?968-n*64:312+n*64,454-19*n,608+18*n,left)
     return
   }
   stage()
   const self=target&&(s.sourceId!=null&&target.id===s.sourceId||copy&&target.id===s.copied?.id)
   const heavy=vehicle(target?.k)
   if(heavy)march(target,(j-3)*.75,730+Math.max(0,j-4)*25,632,true,708)
   if(copy&&(!target||target.id!==s.sourceId))march({k:'d18',i:s.i},j*.53,heavy?92:225,heavy?332:586)
   if(!target){
     march(s.copied,j*.64,680+19*j,682)
     return
   }
   if(!self){
     const n=k==='d15'?[0,1,2,6,7,8,9,10,10,11,11,12,12,13,14,15,15][j]:Math.min(9,j)
     if(heavy)lead(c,m,n,copy?37:k==='d15'?-20:-65,318,728,410)
     else lead(c,m,n,copy?-40:k==='d15'?-95:-235,40,1216,684)
   }
   if(heavy||target.k==='fighter')return
   const wait=Math.max(0,j-5)
   const start=self?410:copy?795:711
   const end=k==='d15'?1110:1060
   march(target,wait*.83,start+(end-start)*wait/11,674)
   return
 }
 if(k==='r10'){
   stage()
   const sink=Math.max(0,j-9)
   lead(c,m,[0,1,2,3,4,5,6,7,9,10,11][Math.min(j,10)],0,sink*sink*10)
   for(let z=0;z<cast.length;z++){
     const right=z%2===1
     const side=right?1:-1
     const gap=z>=2?723-28*Math.min(14,j):572-36*Math.min(13,j)
     march(cast[z],(j-(z>=2?3:0))*.62,640+side*gap,z>=2?704:605,right)
   }
   return
 }
 if(['r4','r7','r9'].includes(k)){
   stage()
   const primary={k,i:s.i}
   const contact=Math.min(j/(s.moves?.length?1.2:2),7)
   if(k==='r4'){
     const recruit=s.arrivals[0],other=s.moves[0]
     march(primary,contact,175+25*contact,590)
     march(recruit,contact,1040-38*contact,642,true)
     if(other)march(other,j-8,1550-70*Math.max(0,j-6),684,true)
   }else{
     const leave=k==='r9'
     march(primary,Math.floor(j*.54),leave?700-15*j:240+17*j,610,leave)
     march(who,j-3,leave?443-27*j:1240-32*j,668,true)
   }
   return
 }
 if(k==='r6'||k==='r8'){
   stage()
   const dream=k==='r6'
   if(dream){
     c.save();c.globalAlpha=.3+Math.sin(j/18*Math.PI)*.68
     march(who,j*.55,1055-17*j,603,true)
     c.restore()
     lead(c,m,Math.min(15,10+Math.floor(j*.38)),-125,0)
   }else{
     march(who,Math.min(5,j),935-18*Math.min(j,5),655,true)
     // Exclude the stock Roman on the stairs from this angle.
     c.save();c.beginPath();c.rect(0,0,670,720);c.clip()
     lead(c,m,[4,4,5,5,6,6,7,8,9,10,11,12,13,14,14,15,15][j]??15,-29,0)
     c.restore()
   }
   return
 }
 if(k==='f2'){
   original(j)
   cast.forEach((person,i)=>march(person,j*.64-i,i?1130-j*14:125+j*18,i?565:617,!!i))
   return
 }
 if(k==='f5'){
   if(j<4){original(j*2);return}
   stage()
   march(who,(j-4)*.68,1220-(j-4)*46,645,true)
   c.fillStyle='#0a1b423c';c.fillRect(0,0,1280,720)
   return
 }
 if(k[0]==='w'){
   // Establish the operation, then place aircraft over the horizon,
   // rolling stock on the road and the half-portraits at the lens.
   if(j<5){original(j*3);return}
   const airLoss=cuts.find(({target})=>target.k==='fighter')
   if(airLoss){
     flyby(c,m,airLoss.target,t,airLoss.at,airLoss.end)
     return
   }
   stage()
   const planes=cast.filter(x=>x.k==='fighter')
   const engines=cast.filter(x=>vehicle(x.k))
   const soldiers=cast.filter(x=>!vehicle(x.k)&&x.k!=='fighter')
   const movement=x=>s.moves?.some(v=>v.id===x.id)||s.mark?.id===x.id
   const n=j-5
   planes.forEach((x,i)=>{
     const left=movement(x)&&(k==='w5'||k==='w1')
     const u=144+n*78
     const high=planes.length>1&&!i
     flight(c,m,left?1280-u:u,(high?100:planes.length>1?246:169)-n*4,high?204:230+n*7,left)
   })
   engines.forEach((x,i)=>{
     // Lower the nearer tracks and keep a second vehicle in the distance.
     const pair=engines.length>1
     const pos=pair?i?890:280:soldiers.length?756:640
     const h=pair?i?474:414:613
     const left=k==='w5'||k==='w1'
     const delta=(n-5)*(movement(x)?49:12)*(left?-1:1)
     march(x,n*.67,pos+delta,h,!left,pair&&!i?635:718)
   })
   for(const {target,at,end} of cuts){
     const phase=(t-at)/(end-at)
     if(vehicle(target.k))phaseAway(c,m,target,phase,257,71,1032,581)
     else phaseAway(c,m,target,phase)
   }
   const heavy=engines.length||cuts.some(({target})=>vehicle(target.k))
   soldiers.forEach((x,i)=>{
     const frame=step(n*.78-i*.65)
     const left=k==='w5'||k==='w1'
     const shift=(movement(x)?(n-5)*(left?-40:39):(frame-4)*11)
     const pos=heavy?(i?1089:186):slot(i,soldiers.length)
     const h=heavy?(x.k==='paratrooper'?422:350):x.k==='paratrooper'?680:595-30*i
     march(x,frame,pos+shift,h,left)
   })
   return
 }
 if(k==='d11'||k==='p4'||cuts.length||s.mark||s.protected){
   const stamp=k==='f7'||k==='pope',axe=k==='d11'
   const opening=stamp?8:k==='f4'||k==='f10'?6:0
   if(j<opening){
     original(stamp?j:Math.min(15,j*3))
     return
   }
   stage()
   if(axe){
     shadow(c,368,578,216)
     lead(c,m,Math.min(15,j),-201,0)
   }
   const ally=s.protected
   const court=k==='p4'
   if(court){
     const f=[0,1,2,3,4,5,5,5,4,5,5,5,6,6,7,7,7][j]??7
     const x=684+Math.max(0,5-j)*52
     shadow(c,x+231,677,197)
     tile(c,m.herald,4,2,f,x,101,544,582)
   }
   if(ally&&['pope','p4'].includes(k))march({k:'p5'},j-6,(court?431:283)+15*j,647)
   if(!cuts.length||ally){
     const saved=ally||s.mark
     if(saved)march(saved,j-6,court?424-16*Math.max(0,j-6):ally?702+25*j:772-12*j,670,!!ally||court)
   }
   cuts.forEach(({target,at,end},i)=>{
     const x=axe?830:court||ally?408:slot(i,cuts.length)
     const h=cuts.length>1?618:664
     const w=h*16/9
     const phase=(t-at)/(end-at)
     const u=x-contact(target.k).x*w/1280
     phaseAway(c,m,target,phase,u,724-h,w,h)
   })
   return
 }
 original(j)
}
function paintChapter(c,p,m,t){
 const {scene:s,gain}=p,k=s.source
 if(p.courier){
   const j=Math.min(15,exposureAt(t))
   drawCel(c,m.main,j,'d1')
   eraseEvent(c,m,(j-7)/7,j)
   return
 }
 if(p.pruned){
   drawCel(c,m.main,Math.min(15,exposureAt(t)),'d11')
   eraseLegacy(c,m.legacy,(t-1.6)/1.45)
   return
 }
 if(p.iconoclast){
   // The hammer meets the left edge of the window on exposure nine.
   // With no Legacy in the Era he stops without swinging.
   const j=Math.min(15,exposureAt(t))
   drawCel(c,m.main,m.legacy?j:[0,0,0,0,1,1,1,2,2,2,2,2,2,2,2,2][j],'d20')
   if(m.legacy)eraseLegacy(c,m.legacy,(t-1.6)/1.45)
   return
 }
 if(s.condemned){
   if(t<2.6)rollAt(c,m.main,t,2.6,k)
   else cell(c,m.sentence,rescues.indexOf(k))
   return
 }
 const seal=gain&&!p.cuts.length&&['p1','p2','p3','p4','p6','p7','p10','luther','pope'].includes(k)
 if(seal&&t>=2.6)cell(c,m.writ,Math.min(3,exposureAt(t-2.6)))
 else if(m.stage)assembly(c,p,m,t)
 else rollAt(c,m.main,t,k==='p2'?3.2:seal?2.6:3.4,k[0]==='x'?'sandglass':k)
}
export function paintStory(c,plan,m,t){
 c.save();c.scale(c.canvas.width/1280,c.canvas.height/720)
 if(plan.key==='battle')paintBattle(c,plan,m,t)
 else if(plan.black)paintBlack(c,plan,m,t)
 else if(plan.shard)paintShard(c,plan,m,t)
 else paintChapter(c,plan,m,t)
 c.restore()
}
// The same set and lens for every condemned prisoner. Only the guards'
// captive changes. Leave the original crowd, blade and impact track intact.
const prisoners=['d1','d2','d5','d6','d7','d9','d11','d12','d13','d15','d18','d20','f3','f6','f9','revolutionary']
export function escortPlan({k}){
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
