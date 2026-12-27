// Paint the same short sequence in both seats, using the media clock and
// public unit art. One sheet holds four matching views of the same location.
import {token} from './engine.js?v=13'
const people=['infantry','revolutionary','engineer','paratrooper']
const vehicles=['armor','artillery','fighter']
const root='films/action/'
// Chest or hull coordinates in each original painting. Re-check when art changes.
export const centers={
 d1:[.49,.4],d2:[.52,.36],d5:[.5,.35],d6:[.49,.37],
 d7:[.55,.39],d9:[.49,.35],d11:[.51,.38],d12:[.45,.39],
 d13:[.46,.35],d15:[.48,.35],d18:[.52,.34],d20:[.47,.37],
 f3:[.54,.36],f6:[.5,.33],f9:[.5,.33],f7:[.51,.37],
 r1:[.46,.36],r4:[.53,.38],r5:[.5,.36],r7:[.49,.34],
 r9:[.45,.37],p1:[.5,.36],p3:[.5,.35],p5:[.48,.35],
 p9:[.41,.34],luther:[.44,.36],pope:[.46,.4],
 c1:[.45,.36],c2:[.52,.35],c3:[.48,.39],c4:[.5,.38],
 c5:[.47,.36],c6:[.48,.38],
 infantry:[.55,.36],engineer:[.42,.35],paratrooper:[.49,.38],revolutionary:[.44,.35],
 armor:[.48,.5],artillery:[.54,.56],fighter:[.5,.49]
}
// One painting per unit, indexed in reading order on four-shot sheets.
// The duplicate lower cells are alternates. Keep the first binding stable.
const reactions=[
 ['d1','d2','d5','d6'],['d7','d9','d11','d12'],['d13','d15','d18','d20'],
 ['f3','f6','f9'],['r1','r4','r5','r7'],['r9','p1','p3','p5'],
 ['p9','luther','pope','f7'],['c1','c2','c3','c4'],['c5','c6'],
 ['infantry','engineer','paratrooper','revolutionary'],['armor','artillery','fighter']
]
export const reactionCells=Object.fromEntries(reactions.flatMap((row,n)=>row.map((k,j)=>[k,['fracture'+n,j]])))
// Compress the cuts, never the list. A long cast gets a shorter shot per unit.
function sequence(targets,begin){
 const span=(3.48-begin)/targets.length
 return targets.map((target,j)=>{
   const start=begin+span*j,at=start+Math.min(.68,span*.36)
   const end=start+span
   const sound=target.result==='hit'?'collapse':target.result==='wreck'?'destroy':'split'+j%3
   return {target,start,at,end,sample:root+sound+'.mp3',gain:Math.min(.83,.84*Math.sqrt(span))}
 })
}
// Every exposure is an actual painting. Never interpolate, warp or split
// its pixels. The one continuous object is a round cut from the gun plate.
const stories='films/story/'
export function actors(targets,files){
 for(const {k,result} of targets){
   const [name]=reactionCells[k],n=name.slice(8)
   files['still'+n]=stories+'still'+n+'.webp'
   if(result==='hit'||result==='wreck'){
     if(result==='hit'){
       files.fallen=root+'fallen.webp'
       files.hit=root+'hit.webp'
     }else{
       files.wreck=root+'wreck.webp'
       files.losses=stories+'losses.webp'
     }
   }else{
     files[name]=stories+name+'.webp'
     files['shock'+n]=stories+'shock'+n+'.webp'
     files.hush=stories+'hush.webp'
   }
 }
}
export function actionPlan(key,cast,fromRight=false,source='c2'){
 const targets=cast.map(x=>({...x,result:key==='lance'?'queue':!token(x)?'glass':people.includes(x.k)?'hit':'wreck'}))
 const kinds=new Set(targets.map(x=>x.result))
 const sound=key==='release'||key==='command'?'command':key==='bomb'?'detonation':key==='lance'?key:key+'-'+(kinds.size>1?(kinds.has('glass')?'mixed':'hit'):targets[0].result)
 const files={}
 actors(targets,files)
 if(key==='assassin')Object.assign(files,{shots:root+'shots.webp',passage:root+'passage.webp',draw:stories+'draw.webp'})
 if(key==='bomb')files.blow=stories+'blow.webp'
 if(key==='lance')files.shaft=stories+'shaft.webp'
 if(key==='verdict')files.order=stories+'folio-f8.webp'
 if(key==='command'){
    files.chief='assets/'+source+'.webp'
    files.decree=stories+'order-'+source+'.webp'
 }
 if(key==='release')files.clock=stories+'clockwork.webp'
 const cuts=key==='bomb'?sequence(targets,1.205):['release','command'].includes(key)?sequence(targets,1.04):[]
 const mirrored=key==='assassin'&&fromRight
 return {key,source,targets,files,cuts,mirrored,audio:root+sound+(mirrored?'-right':'')+'.mp3'}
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
export function prepareArt(plan,images){
 for(const {k} of plan.targets){
   const entry=reactionCells[k]
   if(!entry||plan.key==='battle')continue
   const [name]=entry,n=name.slice(8)
   if(!images['still'+n])throw Error('Missing intact plate for '+k)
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
export function portrait(c,m,k,phase='still'){
 const [name,n]=reactionCells[k]
 cell(c,m[phase+name.slice(8)],n)
}
export function aftermath(c,m,{k,result},phase){
 // Purge is physical. Erasure takes the subject out of the landscape.
 if(result==='hit'){
   const j=people.indexOf(k)
   if(j!==0){c.save();c.translate(1280,0);c.scale(-1,1)}
   cell(c,phase<.44?m.hit:m.fallen,j)
   if(j!==0)c.restore()
 }else if(result==='wreck'){
   const j=vehicles.indexOf(k)
   if(phase<.57)cell(c,m.wreck,j)
   else cell(c,m.losses,[1,3,2][j])
 }else if(phase<.145)portrait(c,m,k,'shock')
 else if(phase<.70)portrait(c,m,k,'fracture')
 else if(result==='queue'){
   if(phase<.8)cell(c,m.hush,2)
   else portrait(c,m,k)
 }else cell(c,m.hush,0)
}
export function reaction(c,m,cut,t,last=true){
 const {target,start,at,end}=cut
 if(t<at)portrait(c,m,target.k)
 else{
   const short=end-start<.84,erased=target.result==='glass'
   const phase=(t-at)/(end-at)
   // Protect the reading time of a big group. A single empty view closes it.
   if(erased&&short)portrait(c,m,target.k,'fracture')
   else aftermath(c,m,target,erased&&!last?Math.min(.68,phase):phase)
 }
}
function montage(c,p,m,t){
 const {cuts,key}=p
 if(t<cuts[0].start){
   if(key==='bomb')exposure(c,m.blow,t,[.56,.855,1.07])
   else if(key==='command')exposure(c,m.decree,t,[.34,.58,.81])
   else cell(c,m.clock,t<.5?3:1)
   return
 }
 const cut=cuts.find(x=>t<x.end)||cuts.at(-1)
 if(t>=3.48&&cut.target.result==='glass')cell(c,m.hush,0)
 else reaction(c,m,cut,t,cut===cuts.at(-1))
}
function gun(c,p,m,t){
 const target=p.targets[0]
 if(t<1.02)exposure(c,m.draw,t,[.23,.43,.79])
 else if(t<1.625){
   const u=(t-1.02)/.605
   cover(c,m.passage,-1,1.18)
   slug(c,m.shots,{x:86+1030*u+358*u**7,y:352-34*u,w:276,angle:-.033})
 }else if(t<2.078){
   portrait(c,m,target.k)
   const {x,y}=contact(target.k)
   const path=projectile(Math.min(t,2.045),x,y)
   if(path)slug(c,m.shots,path)
 }else aftermath(c,m,target,(t-2.078)/1.62)
}
export function paintAction(c,p,m,t){
 c.save();c.scale(c.canvas.width/1280,c.canvas.height/720)
 if(p.mirrored){c.translate(1280,0);c.scale(-1,1)}
 if(t>=3.72){c.fillStyle='#000';c.fillRect(0,0,1280,720)}
 else if(p.cuts.length)montage(c,p,m,t)
 else if(p.key==='assassin')gun(c,p,m,t)
 else if(p.key==='lance'){
   if(t<1.45)exposure(c,m.shaft,t,[.36,.64,1.12])
   else if(t<2.045)portrait(c,m,p.targets[0].k)
   else aftermath(c,m,p.targets[0],(t-2.045)/1.66)
 }else if(t<1.43)exposure(c,m.order,t,[.39,.83,1.13])
 else{
   const n=p.targets.length,span=2.19/n
   const j=Math.min(n-1,Math.floor((t-1.43)/span))
   const start=1.43+span*j
   reaction(c,m,{target:p.targets[j],start,at:start+Math.min(span*.37,.615),end:start+span},t,j===n-1)
 }
 c.restore()
}
