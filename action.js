// Paint the same short sequence in both seats, using the media clock and
// public unit art. One sheet holds four matching views of the same location.
import {token} from './engine.js?v=12'
const people=['infantry','revolutionary','engineer','paratrooper']
const vehicles=['armor','artillery','fighter']
const clamp=x=>Math.min(1,Math.max(0,x)),tau=2*Math.PI
const root='films/action/'
// Chest or hull coordinates in each original painting. Re-check when art changes.
export const centers={
 d1:[.4,.31],d2:[.53,.36],d5:[.5,.32],d6:[.51,.39],d7:[.52,.36],d9:[.5,.31],
 c1:[.5,.3],c2:[.55,.39],c3:[.45,.33],c4:[.44,.41],c5:[.44,.43],c6:[.49,.33],
 f3:[.6,.31],f6:[.46,.34],f7:[.45,.32],f9:[.48,.33],revolutionary:[.45,.32],
 r1:[.51,.32],r4:[.43,.31],r5:[.47,.3],r7:[.48,.28],r9:[.49,.29],
 infantry:[.49,.32],armor:[.52,.55],fighter:[.55,.45],artillery:[.42,.50],
 paratrooper:[.37,.47],engineer:[.45,.32],d11:[.47,.48],d12:[.44,.58],d13:[.32,.4],
 d15:[.39,.42],d18:[.58,.46],d20:[.49,.43],luther:[.49,.33],pope:[.43,.34],
 p5:[.44,.29],p9:[.45,.26],p1:[.49,.33],p3:[.42,.33]
}
// One painting per unit, indexed in reading order on four-shot sheets.
// The duplicate lower cells are alternates. Keep the first binding stable.
const reactions=[
 ['d1','d2','d5','d6'],['d7','d9','d11','d12'],['d13','d15','d18','d20'],
 ['f3','f6','f9'],['r1','r4','r5','r7'],['r9','p1','p3','p5'],
 ['p9','luther','pope','f7'],['c1','c2','c3','c4'],['c5','c6'],
 ['infantry','engineer','paratrooper','revolutionary'],['armor','artillery','fighter']
]
export const reactionCells=Object.fromEntries(reactions.flatMap((row,n)=>row.map((k,j)=>[k,['react'+n,j]])))
// Compress the cuts, never the list. A long cast gets a shorter shot per unit.
function sequence(targets,begin){
 const span=(3.61-begin)/targets.length
 return targets.map((target,j)=>{
   const start=begin+span*j,at=start+Math.min(.68,span*.42)
   const end=start+span
   const sound=target.result==='hit'?'collapse':target.result==='wreck'?'destroy':'split'+j%3
   return {target,start,at,end,sample:root+sound+'.mp3',gain:Math.min(.83,.84*Math.sqrt(span))}
 })
}
export function actionPlan(key,cast,fromRight=false,source='c2'){
 const sheets=['shots']
 if(key==='assassin')sheets.push('passage')
 if(key==='bomb'||key==='lance')sheets.push('events')
 const targets=cast.map(x=>({...x,result:key==='lance'?'queue':!token(x)?'glass':people.includes(x.k)?'hit':'wreck'}))
 const kinds=new Set(targets.map(x=>x.result))
 if(kinds.has('hit'))sheets.push('hit','fallen')
 if(kinds.has('wreck'))sheets.push('wreck')
 const sound=key==='release'?'command':key==='bomb'?'detonation':key==='command'?'command':key==='lance'?key:key+'-'+(kinds.size>1?(kinds.has('glass')?'mixed':'hit'):targets[0].result)
 const files=Object.fromEntries(sheets.map(s=>[s,root+s+'.webp']))
 for(const {k} of key==='verdict'?[...cast,{k:'f8'}]:cast)files[k]='assets/'+k+'.webp'

 for(const {k,result} of targets){
   if(result==='hit'||result==='wreck')continue
   const [sheet]=reactionCells[k]
   files[sheet]='films/story/'+sheet+'.webp'
 }
 if(key==='command')files.chief='assets/'+source+'.webp'
 const cuts=key==='bomb'?sequence(targets,1.205):['release','command'].includes(key)?sequence(targets,1.04):[]
 const mirrored=key==='assassin'&&fromRight
 return {key,source,targets,files,cuts,mirrored,audio:root+sound+(mirrored?'-right':'')+'.mp3'}
}
export function cover(c,img,n,z=1,x=.5,y=.5,dx=0,dy=0,w=1280,h=720){
 const a=img.width/(n<0?1:2),b=img.height/(n<0?1:2)
 const s=Math.min(a/w,b/h)/z,sw=w*s,sh=h*s
 c.drawImage(img,(n<0?0:n%2*a)+(a-sw)*x,(n<0?0:n>>1?b:0)+(b-sh)*y,sw,sh,dx,dy,w,h)
}
export function glow(c,x,y,r,col,strength){
 if(strength<=0)return
 c.save();c.globalCompositeOperation='screen';c.globalAlpha*=clamp(strength)
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'#fff');g.addColorStop(.21,col);g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
export function veil(c,color,a){
 c.save();c.globalAlpha*=clamp(a);c.fillStyle=color;c.fillRect(0,0,1280,720);c.restore()
}
// Split a continuous texture along radial fractures, then tumble whole
// polygons around local axes. Each piece retains its part of the painting.
const rim=[[-.79,-.84],[-.37,-.96],[.31,-1],[.72,-.76],[.86,-.55],[.78,.29],[.66,.92],[.28,1],[-.51,.97],[-.94,.71],[-.88,.33],[-.91,-.42]]
const meshes=new Map()
function fractureMesh(k){
 if(meshes.has(k))return meshes.get(k)
 const [ox,oy]=(centers[k]||[.525,.42]).map(v=>2*v-1)
 const mid=rim.map(([x,y],j)=>[ox+(x-ox)*(.42+.14*Math.sin(j*4)),oy+(y-oy)*(.44+.11*Math.cos(j*3))])
 const pieces=rim.flatMap((a,j)=>{
 const k=(j+1)%rim.length
 return [[[ox,oy],mid[j],mid[k]],[mid[j],a,rim[k],mid[k]]]
}).map((p,j)=>{
 const x=p.reduce((s,v)=>s+v[0],0)/p.length,y=p.reduce((s,v)=>s+v[1],0)/p.length
 const d=Math.hypot(x-ox,y-oy),speed=1.15+.47*Math.sin(43*j)
 return {p,x,y,vx:(x-ox)/d*speed,vy:(y-oy)/d*speed,spin:Math.cos(j*21)*3,tilt:Math.sin(j*34)*5}
})
 meshes.set(k,pieces)
 return pieces
}
export function glass(c,img,time,k){
 const pieces=fractureMesh(k)
 const u=Math.max(0,time-.023),f=.065*(1-Math.exp(-u*34))+u*.72+u*u*.55
 for(const {p,x,y,vx,vy,spin,tilt} of pieces){
   c.save()
   c.translate(x+vx*f,y+vy*f-.57*u+1.47*u*u)
   c.rotate(spin*u*.76)
   const size=1+u*.15*tilt
   c.transform(Math.cos(tilt*u)*size,.14*Math.sin(u*spin),.21*Math.sin(tilt*u),size*Math.cos(spin*u*.64),0,0)
   c.translate(-x,-y)
   c.beginPath()
   for(const [a,b] of p)c.lineTo(a,b)
   c.closePath()
   c.lineJoin='round'
   c.globalAlpha*=clamp(1.55-u*1.12)
   const alpha=c.globalAlpha
   c.lineWidth=.022;c.strokeStyle='#134653';c.stroke()
   c.save();c.clip()
   c.drawImage(img,-1,-1,2,2)
   const shine=Math.pow(Math.abs(Math.sin(tilt*u+spin*.6)),10)
   c.globalAlpha=alpha*(.06+.68*shine)*clamp(.21+u*7)
   const g=c.createLinearGradient(x-.31,y-.27,x+.28,y+.22)
   g.addColorStop(0,'#27637e');g.addColorStop(.46,'#cefaff');g.addColorStop(.5,'#ffffff');g.addColorStop(.58,'#7ad4ec');g.addColorStop(1,'#113652')
   c.fillStyle=g;c.fillRect(-1,-1,2,2)
   c.restore()
   c.lineWidth=.009;c.strokeStyle='#ccffff';c.stroke()
   c.beginPath();c.moveTo(...p[0]);c.lineTo(...p[1])
   c.lineWidth=.014;c.strokeStyle='#ffffff';c.stroke()
   c.restore()
 }
}
export function rift(c,t){
 c.save()
 const r=clamp((t+.12)*5)*clamp((1.01-t)*3.6)
 c.scale(.71*r+.001,1.08*r+.001);c.rotate(t*3)
 for(let j=0;j<44;j++){
   const a=j*tau/44
   c.beginPath();c.arc(0,0,1+.046*Math.sin(3*j+5*t),a,a+.095)
   c.lineWidth=j%3?.012:.026;c.strokeStyle=j%3?'#cfffff':'#46d3ff';c.stroke()
   c.beginPath();c.moveTo(Math.cos(a),Math.sin(a))
   c.lineTo(Math.cos(a)*(j%4?.95:.87),Math.sin(a)*(j%4?.95:.87))
   c.lineWidth=.01;c.stroke()
 }
 c.restore()
}
// Feather the original art into the aqueduct before breaking it apart.
// Keep a separate, unmasked texture for the facets revealed at impact.
export function prepareArt(plan,images,canvas){
 for(const {k,result} of plan.targets){
   if(images[k+'-soft'])continue
   const img=images[k],sheet=canvas(720,720),c=sheet.getContext('2d')
   c.drawImage(img,0,0,720,720)
   c.globalCompositeOperation='destination-in'
   for(const vertical of [false,true]){
     const g=c.createLinearGradient(0,0,vertical?0:720,vertical?720:0),d=vertical?.095:.275
     for(const [at,col] of [[0,'#0000'],[d*.55,'#0008'],[d,'#000'],[1-d,'#000'],[1-d*.55,'#0008'],[1,'#0000']])g.addColorStop(at,col)
     c.fillStyle=g;c.fillRect(0,0,720,720)
   }
   images[k+'-soft']=sheet
   if(result==='glass'||result==='queue'){
     const [name,index]=reactionCells[k]
     const plate=canvas(832,468),pc=plate.getContext('2d')
     cover(pc,images[name],index,1.03,.5,.38,0,0,832,468)
     images[k+'-reaction']=plate
   }
   if(!plan.cuts.length&&plan.targets.length>1&&['hit','wreck'].includes(result)){
     const vehicle=result==='wreck',index=(vehicle?vehicles:people).indexOf(k)
     for(const down of [false,true]){
       const source=images[vehicle?'wreck':down?'fallen':'hit']
       const panel=canvas(540,484),pc=panel.getContext('2d')
       cover(pc,source,index,1.025,.5,.5,0,0,540,484)
       pc.globalCompositeOperation='destination-in'
       pc.translate(270,242);pc.scale(1,.89);pc.translate(-270,-242)
       const mask=pc.createRadialGradient(270,242,138,270,242,270)
       mask.addColorStop(0,'#000');mask.addColorStop(.62,'#000d');mask.addColorStop(1,'#0000')
       pc.fillStyle=mask;pc.fillRect(0,-40,540,570)
       images[k+(down?'-end':'-hit')]=panel
     }
   }
 }
}
function wake(c,t){
 const x=640+(t-2.045)*2480,y=353
 if(x<0||x>2450)return
 c.save();c.translate(x,y);c.rotate(-.16)
 c.globalCompositeOperation='screen'
 const trail=c.createLinearGradient(-1080,0,0,0)
 trail.addColorStop(0,'#078aff00');trail.addColorStop(.77,'#27caff');trail.addColorStop(1,'#faffff')
 c.fillStyle=trail
 for(let j=0;j<18;j++){
   c.globalAlpha=j===0?1:.32
   c.beginPath();c.moveTo(-1080,Math.sin(49*j)*63);c.lineTo(-66,-11+27*Math.sin(71*j));c.lineTo(-136,-52);c.lineTo(0,0);c.lineTo(-136,52);c.lineTo(-66,11+27*Math.sin(71*j));c.fill()
 }
 glow(c,-16,0,145,'#39ccff',1)
 c.restore()
}
// The nose of the painted round and the fracture mesh share the same point.
export function contact(k){
 const [u,v]=centers[k]||[.525,.42],r=720*.52*(1+.09*(2.045-1.57))
 return {x:640+(u*2-1)*r*(k==='engineer'?-1:1),y:360+(v*2-1)*r}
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
   const phase=x*.008+j*3.7
   const spread=w*(.06+.19*Math.sin(j*47))
   c.globalAlpha=.22+.2*Math.sin(j*13)
   c.beginPath();c.moveTo(-w*.82,spread)
   c.quadraticCurveTo(-w-len*.31,spread*.53+11*Math.sin(phase),-w-len*(.85+.15*Math.cos(phase)),spread*1.68)
   c.lineTo(-w*.91,spread+w*.065);c.closePath();c.fill()
 }
 c.globalAlpha=1;glow(c,-w,0,w*.56,'#89deff',.85)
 c.scale(w/97,w/97)
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-11,-16,-40,-23,-94,-23)
 c.quadraticCurveTo(-100,0,-94,23);c.bezierCurveTo(-55,23,-11,16,0,0)
 c.clip()
 c.drawImage(art,595,668,97,47,-97,-23,97,47)
 c.restore()
}
function flash(c,x,y,dt,warm,power){
 const a=Math.exp(-dt*14)*power
 glow(c,x,y,520,warm?'#ffb464':'#6adeff',1.48*a)
 veil(c,warm?'#fff2d4':'#ddffff',.59*a*a)
}
function montage(c,plan,images,t){
 const bomb=plan.key==='bomb',first=plan.cuts[0]
 if(t<first.start){
   if(bomb){
     const dt=t-.855
     if(dt<0)cover(c,images.events,0,1.03+.31*t*t,.53+.008*Math.sin(49*t),.48)
     else cover(c,images.events,1,1.03+1.68*dt,.48,.41)
     glow(c,634,320,730,'#75f3ff',dt<0?.54*Math.exp(dt*9):.96*Math.exp(-dt*5))
     if(dt>=0){
       veil(c,'#ddffff',.94*Math.exp(-dt*17))
       shock(c,dt)
     }
   }else{
     if(plan.key==='release'){
       cover(c,images[plan.targets[0].k],-1,1.28-t*.19,.49,.05)
       c.save();c.translate(640,360);c.scale(240,240);rift(c,t*.6);c.restore()
       return
     }
     // The spell starts at the Commander's book, globe, fan, glyph, dial or lantern.
     const anchors={c1:[.51,.36],c2:[.24,.215],c3:[.715,.23],c4:[.77,.55],c5:[.70,.173],c6:[.34,.61]}
     const [u,v]=anchors[plan.source],z=1.04+.25*t*t
     const x=1280*(z*u-(z-1)*.49),y=1280*(z*v-(z-.5625)*.19)
     cover(c,images.chief,-1,z,.49,.19)
     const a=clamp((t-.12)*1.11)
     c.save();c.translate(x,y);c.scale(71,71)
     c.globalAlpha=a*.88;rift(c,t*.68)
     c.restore()
     glow(c,x,y,45+250*a*a,'#68efff',a)
     if(t>.78)shock(c,t-.78,x,y)
     veil(c,'#bdf8ff',.5*a**8)
   }
   return
 }
 const idx=plan.cuts.findIndex(cut=>t<cut.end)
 const {start,at,end,target}=plan.cuts[idx<0?plan.cuts.length-1:idx]
 const dt=t-at,span=end-start,progress=clamp((t-start)/span)
 cover(c,images.shots,3,1.23-.17*progress,.3+.38*progress,.55)
 // Every painting gets a clean close-up, a point of contact and then
 // a burst. Keep the final pieces in flight until the cut to black.
 const local=dt<0?2.045-.48*clamp(-dt/(at-start)):2.045+dt*Math.max(1,1.07/(end-at))
 impact(c,images,target,local,640,360,1280,720,true)
 const {x,y}=contact(target.k)
 if(dt>=0)flash(c,x,y,local-2.045,target.result!=='glass',Math.min(.7,span*.71))
 else{
   const focus=clamp(1+dt/Math.min(.3,span*.35))
   glow(c,x,y,34+75*focus,'#a4f7ff',.61*focus*focus)
 }
}
function shock(c,dt,x=633,y=316){
 if(dt<=0)return
 const r=dt*2350
 c.save();c.translate(x,y);c.scale(1,.71)
 const g=c.createRadialGradient(0,0,r*.45,0,0,r)
 g.addColorStop(0,'#1cbaff00');g.addColorStop(.83,'#67cff868');g.addColorStop(.95,'#e9ffffcf');g.addColorStop(1,'#58c9dd00')
 c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
}
export function impact(c,images,target,t,x,y,w,h,solo){
 const {k,result}=target,dt=t-2.045
 c.save();c.translate(x,y)
 if((result==='hit'||result==='wreck')&&dt>=0){
   const down=dt>=.54,vehicle=result==='wreck'
   const frame=vehicle?vehicles.indexOf(k):people.indexOf(k)
   // These three poses lean away from a shot arriving from the right.
   if(!vehicle&&frame!==0)c.scale(-1,1)
   const img=images[vehicle?'wreck':down?'fallen':'hit']
   const z=k==='fighter'?1.062-.03*dt:vehicle?1.05+.14*dt:down?1.17-.11*(dt-.54):1.025+.19*dt
   if(solo)cover(c,img,frame,z,k==='fighter'?.9-dt*.44:vehicle?.5:down?.55:.67-.65*dt,k==='fighter'?.45:down?.61:.35,-w/2,-h/2,w,h)
   else{
     const width=Math.min(w*1.25,h*1.55),height=Math.min(h,w*1.12)
     c.drawImage(images[k+(down?'-end':'-hit')],-width/2,-height/2,width,height)
   }
   if(vehicle)glow(c,k==='fighter'?w*.17:0,0,w*.32,'#ff7520',.54*Math.exp(-dt*3)+.11+.045*Math.sin(41*dt))
   c.restore();return
 }
 // Hold the recoil for two painted exposures, then fracture the original
 // card art. A Lance carries the subject intact through the opening.
 const recoil=images[k+'-reaction']
 if(recoil&&dt>=0&&dt<(result==='glass'?.16:.24)){
   const z=1+.68*dt
   if(!solo){c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip()}
   cover(c,recoil,-1,z,.54,.32,-w/2,-h/2,w,h)
   if(result==='queue'){
     c.scale(h*.45,h*.45);rift(c,dt+.12)
   }
   c.restore();return
 }
 const radius=Math.min(w/2,h*.52)*(1+.09*(Math.min(t,2.045)-1.57))
 c.scale(result==='hit'&&k==='engineer'?-radius:radius,radius)
 if(result==='queue'){
   const s=clamp(dt/1.02),z=1-.99*s*s
   glow(c,0,0,1.64,'#47caff',Math.sin(s*Math.PI))
   rift(c,dt)
   c.rotate(-s*s*.54);c.scale(z,z);c.globalAlpha*=clamp((1-s)*3)
   c.drawImage(images[k+'-soft'],-1,-1,2,2)
 }else if(dt<0)c.drawImage(images[k+'-soft'],-1,-1,2,2)
 else glass(c,images[k],Math.max(0,dt-.16)*1.24,k)
 c.restore()
}
export function paintAction(c,plan,images,t){
 const {key,targets}=plan,{shots,events}=images
 const intro=t<1.625
 c.save();c.scale(c.canvas.width/1280,c.canvas.height/720)
 // Flip the whole shot, from the muzzle to the fall, never the UI.
 if(plan.mirrored){c.translate(1280,0);c.scale(-1,1)}
 if(plan.cuts.length){
   montage(c,plan,images,t)
 }else if(!intro){
   cover(c,shots,3,1.12-.04*(t-1.62))
   const n=targets.length,rows=Math.ceil(n/5),cols=Math.ceil(n/rows),h=720/rows,w=1280/cols
   for(let j=0;j<n;j++){
     const row=Math.floor(j/cols),count=Math.min(n-row*cols,cols)
     const x=640+(j%cols-(count-1)*.5)*w
     impact(c,images,targets[j],t,x,(row+.5)*h,w,h,n===1)
   }
   const dt=t-2.045
   if(key==='lance')wake(c,t)
   if(key==='assassin'){
     const {x,y}=contact(targets[0].k)
     const path=projectile(t,x,y)
     if(path)slug(c,shots,path)
     if(dt>=0){
       if(dt<.034)slug(c,shots,{x,y,w:66,angle:0})
       flash(c,x,y,dt,targets[0].result!=='glass',.8)
     }
   }else if(dt>=0)flash(c,640,300,dt,targets.every(v=>['hit','wreck'].includes(v.result)),.75)
   if(key==='lance')glow(c,640,355,420,'#62dcff',1-Math.abs(dt-.98)*7)
 }else if(key==='assassin'){
   if(t<.79)cover(c,shots,0,1.02+t*.125,.71,.39)
   else if(t<1.02){
     cover(c,shots,1,1.16-(t-.79)*.54,.46,.37)
     glow(c,932,268,650,'#ffd494',1.4*Math.exp(-14*(t-.79)))
     veil(c,'#fff6da',.92*Math.exp(-23*(t-.79)))
   }else{
     const u=(t-1.02)/.605
     cover(c,images.passage,-1,1.91-.26*u,u,.53-u*.14)
     slug(c,shots,{x:110+845*u+439*u**7,y:352-45*u+18*u*u,w:278+44*Math.sin(u*Math.PI),angle:-.038+.02*u})
   }
 }else if(key==='lance'){
   if(t<.77)cover(c,events,2,1.29-t*.31,.98-t,.1+t)
   else cover(c,events,3,1.72-.76*(t-.77),.995-.37*(t-.77),.04+.3*(t-.77))
   glow(c,1110,124,260,'#8af9ff',.33+.18*Math.sin(t*14))
 }else cover(c,images.f8,-1,1.06+t*.145,.88,.25)
 const shade=c.createRadialGradient(640,341,295,640,341,770)
 shade.addColorStop(0,'#180c0300');shade.addColorStop(1,'#22100467')
 c.fillStyle=shade;c.fillRect(0,0,1280,720)
 veil(c,'#000',Math.max(1-12*t,(t-3.43)*3.3))
 c.restore()
}
