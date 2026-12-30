// Paint the same short sequence in both seats, using the media clock and
// public unit art. One sheet holds four matching views of the same location.
import {loadFlight,flyby,flight,sky} from './flight.js?v=8'
import {paintOrder,prepareOrder} from './order.js?v=6'
import {rollAt,roll,exposureAt} from './cels.js?v=1'
import {paintIntact,phaseAway,soloPhase,preparePhase,prepareLegacy,prepareEvent} from './rupture.js?v=12'
import {file,loadSet,landscape,fitCostumes,lead,shadow,tile,player} from './cast.js?v=4'
import {impact,impactPath,impactContact} from './battle.js?v=9'
import {cmd,token,blackChiefs} from './engine.js?v=30'
const people=['infantry','revolutionary','engineer','paratrooper']
const lethal=({result})=>result==='hit'||result==='wreck'
const root='films/action/'
// Chest or hull coordinates in each original painting. Re-check when art changes.
export const centers={
 b1:[.5,.35],b2:[.5,.35],b3:[.5,.35],b4:[.5,.35],b5:[.5,.35],
 b6:[.5,.35],b7:[.5,.35],b8:[.5,.35],b9:[.5,.35],b10:[.5,.35],
 bn:[.5,.34],bp:[.5,.34],bn4:[.5,.35],bp4:[.5,.35],
 d1:[.49,.4],d2:[.535,.415],d5:[.5,.35],d6:[.49,.37],
 d7:[.55,.39],d9:[.49,.35],d11:[.51,.38],d12:[.45,.39],
 d13:[.46,.35],d15:[.48,.35],d18:[.52,.34],d20:[.47,.37],
 f3:[.54,.36],f6:[.5,.33],f9:[.5,.33],f7:[.51,.37],
 s1:[.5,.35],s5:[.5,.82],s7:[.5,.35],
 r1:[.46,.36],r4:[.53,.38],r5:[.5,.36],r7:[.49,.34],
 r9:[.45,.37],p1:[.5,.36],p3:[.5,.35],p5:[.48,.35],
 p9:[.41,.34],luther:[.44,.36],pope:[.46,.4],
 c1:[.45,.36],c2:[.52,.35],c3:[.48,.39],c4:[.5,.38],
 c5:[.47,.36],c6:[.48,.38],
 infantry:[.55,.36],engineer:[.42,.35],paratrooper:[.49,.38],revolutionary:[.44,.35],
 armor:[.48,.5],artillery:[.54,.56],fighter:[.5,.49]
}
// Only the first, intact cell of each transparent cast sheet is used.
export const reactionCells=Object.fromEntries(Object.keys(centers).map(k=>[k,[k==='fighter'?'airborne':'glass-'+k,0]]))
// Compress the cuts, never the list. A long cast gets a shorter shot per unit.
function sequence(targets,begin){
 const span=(3.48-begin)/targets.length
 return targets.map((target,j)=>{
   const start=begin+span*j,at=start+Math.min(.68,span*.36)
   const end=start+span
   const sound='split'+j%3
   return {target,start,at,end,sample:root+sound+'.mp3',gain:Math.min(.83,.84*Math.sqrt(span))}
 })
}
export function actors(targets,files){
 for(const target of targets){
   const k=target.k
   if(lethal(target)){
     if(k==='revolutionary')files.fall=file('fall')
     else files['impact-'+k]=impactPath(k)
   }else if(k==='fighter')loadFlight(files)
   else files['glass-'+k]=file('glass-'+k)
 }
}
export function actionPlan(key,cast,fromRight=false,source,scene){
 // Commanders are unique in a match. Use the final cast after protection
 // redirects. A voluntary release can have no ordering Commander at all.
 if(key==='command')source??='c2'
 const selfErase=cast.length===1&&cmd(cast[0])&&(
   key==='command'&&source===cast[0].k||
   key==='release'&&(source==null||source===cast[0].k)
 )
 // The cause selects the performance. A token goes back to the supply
 // in either case. Only a bullet warrants the physical impact paintings.
 const targets=cast.map(x=>({...x,result:key==='lance'?'queue':
   key!=='assassin'||!token(x)?'phase':people.includes(x.k)?'hit':'wreck'}))
 const outcome=targets[0]?.result
 const sound=key==='assassin'?'assassin-'+(outcome==='phase'?'glass':outcome)
   :key==='verdict'?'verdict-glass':key==='bomb'?'detonation':key==='lance'?key:'command'
 const files={}
 actors(targets,files)
 const set=loadSet(files,{source:scene?.location||(key==='command'?source:key),mode:scene?.mode},targets)
 if(key==='assassin')Object.assign(files,{shots:root+'shots.webp',lead:file('lead-d7')})
 if(key==='bomb')files.blow=file('detonation')
 if(key==='lance')files.shaft=roll('d14')
 if(key==='verdict')files.order=roll('f8')
 if(key==='command'&&!selfErase&&targets[0]?.k!=='fighter'){
   if(blackChiefs.includes(source))files['act-'+source]=file('act-'+source)
   else files.lead=file('lead-order-'+source)
   if(source==='c5')files.pendant=file('act-c5')
   if(source==='c4')files.gesture=roll('order-c4')
 }
 if(key==='release'&&!selfErase)files.clock=roll('sandglass')
 const cuts=key==='aftermath'?sequence(targets,0):key==='bomb'?sequence(targets,1.205):['release','command'].includes(key)?sequence(targets,1.04):[]
 const mirrored=key==='assassin'&&fromRight
 return {key,source,targets,files,cuts,set,selfErase,mirrored,audio:root+sound+(mirrored?'-right':'')+'.mp3'}
}
export function cover(c,img,n,z=1,x=.5,y=.5,dx=0,dy=0,w=1280,h=720){
 const a=img.width/(n<0?1:2),b=img.height/(n<0?1:2)
 const s=Math.min(a/w,b/h)/z,sw=w*s,sh=h*s
 c.drawImage(img,(n<0?0:n%2*a)+(a-sw)*x,(n<0?0:n>>1?b:0)+(b-sh)*y,sw,sh,dx,dy,w,h)
}
export function cell(c,img,n){
 // The gutter guard stays identical in all four exposures.
 cover(c,img,n,1.025)
}
export function exposure(c,img,t,times){
 let frame=0
 while(frame<times.length&&t>=times[frame])frame++
 cell(c,img,frame)
}
// Landmarks in the locked, undamaged plates (x,y as a fraction of a cell).
export function contact(k){
 const [u,v]=centers[k]
 return {x:1280*(u-.5)*1.025+640,y:720*(v-.5)*1.025+360}
}
export function prepareArt(plan,images,surface){
 if(plan.key==='battle')return
 if(images.legacy&&!plan.iconoclast)prepareLegacy(images.legacy,surface)
 if(plan.courier)return prepareEvent(images,surface)
 if(plan.iconoclast){
   if(images.legacy)prepareLegacy(images.legacy,surface)
   return
 }
 if(plan.key==='command'&&images.lead)prepareOrder(plan,images,surface)
 fitCostumes(images,[...plan.targets,...plan.people||[]],surface)
 for(const target of plan.targets){
   const {k}=target
   const layer=lethal(target)?k==='revolutionary'?'fall':'impact-'+k:reactionCells[k][0]
   if(!images[layer])throw Error('Missing '+layer)
   if(target.result==='phase')preparePhase(images,target,surface,centers[k])
 }
}
export function projectile(t,x,y){
 if(t<1.69||t>2.045)return null
 const u=(t-1.69)/.355,span=x+115
 return {x:x-span*(1-u),y:y+41*(1-u)-u*(1-u)*19,w:113-47*u,angle:Math.atan2(-60+38*u,span)}
}
function slug(c,art,{x,y,w,angle}){
 c.save();c.translate(x,y);c.rotate(angle)
 // The sprite has its origin at the leading edge. Leave the original sky
 // outside the clipping path and rebuild the brush trails at flight speed.
 const len=380+w*2.4
 const g=c.createLinearGradient(-len-w,0,-w*.85,0)
 g.addColorStop(0,'#4abaff00');g.addColorStop(.55,'#5cbcff8c');g.addColorStop(1,'#dcffff')
 c.fillStyle=g
 for(let j=0;j<26;j++){
   const phase=j*3.7
   const spread=w*(.06+.19*Math.sin(j*47))
   c.globalAlpha=.22+.2*Math.sin(j*13)
   c.beginPath();c.moveTo(-w*.82,spread)
   c.quadraticCurveTo(-w-len*.31,spread*.53+11*Math.sin(phase),-w-len*(.85+.15*Math.cos(phase)),spread*1.68)
   c.lineTo(-w*.91,spread+w*.065);c.closePath();c.fill()
 }
 c.globalAlpha=1;
 c.scale(w/97,w/97)
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-11,-16,-40,-23,-94,-23)
 c.quadraticCurveTo(-100,0,-94,23);c.bezierCurveTo(-55,23,-11,16,0,0)
 c.clip()
 c.drawImage(art,595,668,97,47,-97,-23,97,47)
 c.restore()
}
function mark(target){
 return lethal(target)?impactContact(target.k,true):contact(target.k)
}
export function physical(c,m,k,phase,x=0,y=0,w=1280,h=720){
 const f=phase<0?0:Math.min(5,1+Math.floor(phase*5.5))
 if(k==='revolutionary')tile(c,m.fall,3,2,f,x,y,w,h)
 else impact(c,m['impact-'+k],f,true)
}
function outcome(c,m,target,phase){
 if(lethal(target))physical(c,m,target.k,phase)
 else phaseAway(c,m,target,phase)
}
function reaction(c,m,cut,t,visibleWidth){
 const {target,at,end}=cut
 if(target.k==='fighter')return flyby(c,m,target,t,at,end,visibleWidth)
 outcome(c,m,target,(t-at)/(end-at))
}
// Several simultaneous losses share a screen. Each lane stays on the same
// target until the figure is gone. Pages follow turn order, including twins.
export function syncCast(cuts){
 if(cuts.length<3||!cuts[0].target)return cuts
 const count=cuts.length,begin=cuts[0].start
 const rows=Math.ceil(count/9),pages=Math.ceil(count/(3*rows))
 const span=(cuts.at(-1).end-begin)/pages
 const grouped=[]
 for(let page=0;page<pages;page++){
   const start=begin+page*span,end=start+span
   const first=Math.round(page*count/pages),stop=Math.round((page+1)*count/pages)
   const size=stop-first
   for(let i=first;i<stop;i++){
     const at=start+span*(.2+(i-first)*.11/size)
     grouped.push({...cuts[i],start,at,end,gain:cuts[i].gain/Math.sqrt(size)})
   }
 }
 return grouped
}
export function reactCast(c,m,cuts,t){
 if(cuts.length<3){
   const cut=cuts.find(x=>t<x.end)||cuts.at(-1)
   reaction(c,m,cut,t)
   return
 }
 const shared=syncCast(cuts)
 const page=(shared.find(x=>t<x.end)||shared.at(-1)).start
 const lanes=shared.filter(x=>x.start===page)
 const height=720/Math.ceil(lanes.length/3)
 for(const [i,cut] of lanes.entries()){
   const row=Math.floor(i/3),cols=Math.min(3,lanes.length-3*row)
   const col=i%3,w=1280/cols,scale=Math.max(w/1280,height/720)
   const x=Math.min(1280*scale-w,Math.max(0,mark(cut.target).x*scale-w*.5))
   c.save()
   c.translate(w*col,height*row)
   c.beginPath();c.rect(0,0,w,height);c.clip()
   c.translate(-x,(height-720*scale)*.5);c.scale(scale,scale)
   reaction(c,m,cut,t,w/scale)
   c.restore()
 }
}
// Register the feet of each caster, the treads and the two gun wheels
// to one road. At this distance an adult stands just over half as tall
// as the tank. Keep the muzzle clear of the raised hand in every pose.
const footing={
 c1:[193,207],c2:[182,213],c3:[192,231],
 c4:[146,217],c5:[163,220],c6:[220,223]
}
function groundOrder(c,m,p,j,target,phase){
 const tank=target.k==='armor'
 const [u,v]=footing[p.source]
 const h=tank?383:446,w=h*16/9
 const x=tank?188:229,y=668
 const size=tank?.88:.715
 const base=653,left=tank?236:337
 const top=base-(tank?697:710)*size
 c.save()
 c.globalAlpha=Math.min(1,Math.max(0,1.22-phase*2.12))
 if(tank){
   shadow(c,left+658*size,base-19*size,556*size)
   shadow(c,left+754*size,base-6*size,192*size)
 }else{
   shadow(c,left+635*size,base-33*size,541*size)
   shadow(c,left+782*size,base-4*size,201*size)
   shadow(c,left+324*size,base-40*size,162*size)
 }
 c.restore()
 phaseAway(c,m,target,phase,left,top,1280*size,720*size)
 shadow(c,x,y,155)
 paintOrder(c,m,p.source,j,x-u*w/416,y-v*h/234,w,h)
}
function montage(c,p,m,t){
 const {cuts,key,set}=p
 if(p.selfErase){
   landscape(c,m,set)
   soloPhase(c,m,cuts[0].target,exposureAt(t))
   return
 }
 if(key==='command'){
   const {target,at,end}=cuts[0]
   if(target.k==='fighter')return flyby(c,m,target,t,at,end)
   landscape(c,m,set)
   const j=exposureAt(t),phase=(t-at)/(end-at)
   if(target.k==='armor'||target.k==='artillery')return groundOrder(c,m,p,j,target,phase)
   if(blackChiefs.includes(p.source)){
     player(c,m,{k:p.source},7,325,600,false,706)
   }else{
     shadow(c,332,675,270)
     paintOrder(c,m,p.source,j,p.source==='c4'?-113:-208,77,1144,644)
   }
   phaseAway(c,m,target,phase,303+Math.max(0,(.51-centers[target.k][0])*1180),59,1180,664)
   return
 }
 if(t<cuts[0].start){
   if(key==='bomb'){
     landscape(c,m,set)
     tile(c,m.blow,4,2,[0,1,2,3,4,5,7][Math.min(6,Math.floor(t*5))])
   }
   else rollAt(c,m.clock,t,1.04,'sandglass')
   return
 }
 if(cuts.length>1||cuts[0].target.k!=='fighter')landscape(c,m,set)
 reactCast(c,m,cuts,t)
}
function gun(c,p,m,t){
 const target=p.targets[0]
 if(t<1.02){
   landscape(c,m,p.set)
   // Poses 5 and 10 contain only pieces of the shooter. Hold the
   // intact aim through the report, then lift the barrel for recoil.
   lead(c,m,[0,3,6,8,13,14][Math.min(5,exposureAt(t))])
 }else if(t<1.625){
   const u=(t-1.02)/.605
   cover(c,m.stage,p.set,1.87,.52,.44)
   slug(c,m.shots,{x:86+1030*u+358*u**7,y:352-34*u,w:276,angle:-.033})
 }else{
   landscape(c,m,p.set)
   outcome(c,m,target,(t-2.045)/1.44)
   if(t<2.045){
     const {x,y}=mark(target)
     const path=projectile(t>=2?2.045:t,x,y)
     if(path)slug(c,m.shots,path)
   }
 }
}
// Cel 10 (third row, third column) has the complete painted tip just before it
// crosses the right edge. Continue that same stroke into the target shot.
// The point reaches the unit's phase origin on the last pre-impact beat.
function lanceContact(c,img,k,t){
 if(t<1.8)return
 const {x,y}=contact(k)
 const u=t>=2?1:.33
 c.save()
 c.translate(x*u,y+.31*x*(1-u))
 // Let the wake run beyond the left edge even for the furthest target.
 c.scale(1.9,1.9)
 c.translate(-383,-72)
 c.shadowColor='#b5ffff';c.shadowBlur=14
 c.beginPath()
 c.moveTo(383,72);c.lineTo(320,120);c.lineTo(333,98)
 c.lineTo(273,119);c.lineTo(287,111);c.lineTo(185,149)
 c.lineTo(215,135);c.lineTo(169,155)
 c.lineTo(84,181);c.lineTo(51,190);c.lineTo(0,204)
 c.lineTo(92,159);c.lineTo(36,173);c.lineTo(113,145);c.lineTo(83,158)
 c.lineTo(191,119);c.lineTo(171,129)
 c.lineTo(266,95);c.lineTo(316,82);c.lineTo(270,68)
 c.closePath()
 c.fillStyle='#aeedff';c.fill();c.clip()
 c.drawImage(img,img.width/2,Math.round(img.height/2),img.width/4,Math.floor(img.height/4),0,0,418,235)
 c.restore()
}
// A single forward impulse carries the whole unit away. Hold the empty
// set for the last exposures, even if playback skips past the impact.
function lance(c,p,m,t){
 if(t<1.45)return rollAt(c,m.shaft,t,1.45,'d14')
 const target=p.targets[0],plane=target.k==='fighter'
 if(plane)sky(c,m)
 else landscape(c,m,p.set)
 const s=t-2.045
 if(s>=.92)return
 const dx=1550*Math.max(0,s)**2
 const lift=plane ? .31*dx : 0
 if(s>0){
   c.save()
   c.translate(dx,-lift)
   c.globalAlpha=Math.min(1,(.92-s)*3)
   lanceContact(c,m.shaft,target.k,t)
   c.restore()
 }
 if(plane)flight(c,m,640+s*146+dx,353-s*51-lift,824+s*80)
 else paintIntact(c,m,target,dx)
 if(s<=0)lanceContact(c,m.shaft,target.k,t)
}
export function paintAction(c,p,m,t){
 c.save();c.scale(c.canvas.width/1280,c.canvas.height/720)
 if(p.mirrored){c.translate(1280,0);c.scale(-1,1)}
 if(t>=3.72){c.fillStyle='#000';c.fillRect(0,0,1280,720)}
 else if(p.cuts.length)montage(c,p,m,t)
 else if(p.key==='assassin')gun(c,p,m,t)
 else if(p.key==='lance')lance(c,p,m,t)
 else if(t<1.43)rollAt(c,m.order,t,1.43,'f8')
 else{
   const span=2.19/p.targets.length
   const cuts=p.targets.map((target,j)=>{
     const start=1.43+span*j
     return {target,start,at:start+Math.min(span*.37,.615),end:start+span}
   })
   landscape(c,m,p.set)
   reactCast(c,m,cuts,t)
 }
 c.restore()
}
