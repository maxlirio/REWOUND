// Paint the same short sequence in both seats, using the media clock and
// public unit art. One sheet holds four matching views of the same location.
import {token} from './engine.js?v=10'
const people=['infantry','revolutionary','engineer','paratrooper']
const vehicles=['armor','artillery','fighter']
const clamp=x=>Math.min(1,Math.max(0,x)),tau=2*Math.PI
const root='films/action/'
export function actionPlan(key,cast,fromRight=false){
 const sheets=['shots']
 if(key==='bomb'||key==='lance')sheets.push('events')
 const targets=cast.map(x=>({...x,result:key==='lance'?'queue':!token(x)?'glass':people.includes(x.k)?'hit':'wreck'}))
 const kinds=new Set(targets.map(x=>x.result))
 if(kinds.has('hit'))sheets.push('hit','fallen')
 if(kinds.has('wreck'))sheets.push('wreck')
 const sound=key==='lance'?key:key+'-'+(kinds.size>1?(kinds.has('glass')?'mixed':'hit'):targets[0].result)
 const files=Object.fromEntries(sheets.map(s=>[s,root+s+'.webp']))
 for(const {k} of key==='verdict'?[...cast,{k:'f8'}]:cast)files[k]='assets/'+k+'.webp'
 const mirrored=key==='assassin'&&fromRight
 return {key,targets,files,mirrored,audio:root+sound+(mirrored?'-right':'')+'.mp3'}
}
function cover(c,img,n,z=1,x=.5,y=.5,dx=0,dy=0,w=1280,h=720){
 const a=img.width/(n<0?1:2),b=img.height/(n<0?1:2)
 const s=Math.min(a/w,b/h)/z,sw=w*s,sh=h*s
 c.drawImage(img,(n<0?0:n%2*a)+(a-sw)*x,(n<0?0:n>>1?b:0)+(b-sh)*y,sw,sh,dx,dy,w,h)
}
function glow(c,x,y,r,col,strength){
 if(strength<=0)return
 c.save();c.globalCompositeOperation='screen';c.globalAlpha*=clamp(strength)
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'#fff');g.addColorStop(.21,col);g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function veil(c,color,a){
 c.save();c.globalAlpha*=clamp(a);c.fillStyle=color;c.fillRect(0,0,1280,720);c.restore()
}
// Split a continuous texture along radial fractures, then tumble whole
// polygons around local axes. Each piece retains its part of the painting.
const rim=[[-.79,-.84],[-.37,-.96],[.31,-1],[.72,-.76],[.86,-.55],[.78,.29],[.66,.92],[.28,1],[-.51,.97],[-.94,.71],[-.88,.33],[-.91,-.42]]
const mid=rim.map(([x,y],j)=>[x*(.37+.16*Math.sin(j*4))+.06,y*(.4+.13*Math.cos(j*3))-.1])
const pieces=rim.flatMap((a,j)=>{
 const k=(j+1)%rim.length
 return [[[.05,-.16],mid[j],mid[k]],[mid[j],a,rim[k],mid[k]]]
}).map((p,j)=>{
 const x=p.reduce((s,v)=>s+v[0],0)/p.length,y=p.reduce((s,v)=>s+v[1],0)/p.length
 const d=Math.hypot(x,y+.16),speed=1.15+.47*Math.sin(43*j)
 return {p,x,y,vx:(x-.05)/d*speed,vy:(y+.16)/d*speed,spin:Math.cos(j*21)*3,tilt:Math.sin(j*34)*5}
})
export function glass(c,img,time){
 const u=Math.max(0,time),f=.065*(1-Math.exp(-u*34))+u*.72+u*u*.55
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
   c.globalAlpha=alpha*(.14+.69*shine)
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
function rift(c,t){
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
   if(plan.targets.length>1&&['hit','wreck'].includes(result)){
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
function impact(c,images,target,t,x,y,w,h,solo){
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
 const radius=Math.min(w*.5,h*.52)*(1+.09*(t-1.57))
 c.scale(result==='hit'&&k==='engineer'?-radius:radius,radius)
 if(result==='queue'){
   const s=clamp(dt/1.02),z=1-.99*s*s
   glow(c,0,0,1.64,'#47caff',Math.sin(s*Math.PI))
   rift(c,dt)
   c.rotate(-s*s*.54);c.scale(z,z);c.globalAlpha*=clamp((1-s)*3)
   c.drawImage(images[k+'-soft'],-1,-1,2,2)
 }else if(dt<0)c.drawImage(images[k+'-soft'],-1,-1,2,2)
 else glass(c,images[k],dt)
 c.restore()
}
export function paintAction(c,plan,images,t){
 const {key,targets}=plan,{shots,events}=images
 const intro=t<1.625
 c.save();c.scale(c.canvas.width/1280,c.canvas.height/720)
 // Flip the whole shot, from the muzzle to the fall, never the UI.
 if(plan.mirrored){c.translate(1280,0);c.scale(-1,1)}
 if(!intro){
   cover(c,shots,3,1.12-.04*(t-1.62))
   const n=targets.length,rows=Math.ceil(n/5),cols=Math.ceil(n/rows),h=720/rows,w=1280/cols
   for(let j=0;j<n;j++){
     const row=Math.floor(j/cols),count=Math.min(n-row*cols,cols)
     const x=640+(j%cols-(count-1)*.5)*w
     impact(c,images,targets[j],t,x,(row+.5)*h,w,h,n===1)
   }
   const dt=t-2.045
   if(key==='lance')wake(c,t)
   if(key==='bomb'&&dt>-.36&&dt<.23){
     const r=(dt+.36)*1590
     c.save();c.translate(640,328);c.scale(1,.61)
     const g=c.createRadialGradient(0,0,r*.36,0,0,r)
     g.addColorStop(0,'#1cbaff00');g.addColorStop(.85,'#67cff868');g.addColorStop(.94,'#e9ffffcf');g.addColorStop(1,'#58c9dd00')
     c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
   }
   if(key==='assassin'&&dt<0){
     const x=640+dt*3950
     const g=c.createLinearGradient(x-540,0,x,0)
     g.addColorStop(0,'#63deff00');g.addColorStop(1,'#ecffff')
     c.fillStyle=g;c.fillRect(x-540,303,540,5)
     glow(c,x,305,60,'#71eaff',.98)
   }
   if(dt>=0){
     const warm=targets.every(v=>['hit','wreck'].includes(v.result))
     glow(c,640,300,654,warm?'#ffc672':'#6adeff',1.5*Math.exp(-dt*13))
     veil(c,warm?'#fff2d4':'#ddffff',.8*Math.exp(-dt*22))
   }
   if(key==='lance')glow(c,640,355,420,'#62dcff',1-Math.abs(dt-.98)*7)
 }else if(key==='assassin'){
   if(t<.79)cover(c,shots,0,1.02+t*.125,.71,.39)
   else if(t<1.02){
     cover(c,shots,1,1.16-(t-.79)*.54,.46,.37)
     glow(c,932,268,650,'#ffd494',1.4*Math.exp(-14*(t-.79)))
     veil(c,'#fff6da',.92*Math.exp(-23*(t-.79)))
   }else{
     const u=(t-1.02)/.605
     cover(c,shots,2,1.63-.46*u,1-u*u,.48)
     glow(c,952+u*120,338,93,'#a8f7ff',.27)
   }
 }else if(key==='bomb'){
   const d=t-1.29
   if(d<0)cover(c,events,0,1.02+.16*t*t,.55+.015*Math.sin(48*t),.48)
   else cover(c,events,1,1.04+d*1.45,.48,.41)
   glow(c,674,309,750,'#72eaff',d<0?.48*Math.exp(d*7):.96*Math.exp(-d*6))
   veil(c,'#ddffff',d<0?0:.94*Math.exp(-d*19))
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
