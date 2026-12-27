// Painted formations are visual scale only. Every exchange and casualty below
// comes from the immutable, pre-attrition roster sent by the host.
import {cover,glow,veil} from './action.js?v=3'
const sprites={
 infantry:['column',0,330,.46,.21,.77],armor:['column',1,523,.5,.3,.96],
 fighter:['column',2,419,.49,.31,.84],artillery:['column',3,463,.5,.29,.96],
 paratrooper:['support',0,362,.5,.33,.87],engineer:['support',1,343,.5,.45,.78]
}
const clamp=x=>Math.min(1,Math.max(0,x)),path='films/story/'
export function battlePlan(scene){
 const {i,source,cast,exchanges}=scene
 const location=Number(source.slice(1))/2-1
 const terrain=location===4?'winter':'fronts'
 const files={card:'assets/'+source+'.webp'}
 for(const name of [terrain,'column','support','battlefx'])files[name]=path+name+'.webp'
 const roster=new Map(cast.map(x=>[x.id,x]))
 for(const x of cast)if(!sprites[x.k])files[x.k]='assets/'+x.k+'.webp'
 const losses=new Map(),cuts=[]
 const beats=exchanges.map(({attacker,defender,mutual},index)=>{
   const a=roster.get(attacker),b=roster.get(defender)
   const duration=2.07/exchanges.length,start=.76+index*duration
   const fire=start+duration*.18,contact=start+duration*.51,reply=start+duration*.75
   const cue=(at,sample,gain)=>cuts.push({at,sample:path+sample+'.mp3',gain:gain/Math.sqrt(Math.max(1,exchanges.length*.48))})
   cue(fire,['armor','artillery'].includes(a.k)?'gun':a.k==='fighter'?'strafe':'volley',.84)
   cue(contact,'burst',.69)
   losses.set(b.id,contact)
   if(mutual){losses.set(a.id,reply);cue(reply,'burst',.57)}
   return {a,b,start,fire,contact,reply,mutual,duration}
 })
 const survivors=cast.filter(x=>!losses.has(x.id))
 return {key:'battle',scene,targets:cast.filter(x=>!sprites[x.k]),files,beats,cuts,terrain,tile:location%4,losses,survivors,
         victor:i,audio:path+(beats.length?'field':'capture')+'.mp3'}
}
function sprite(c,img,n,x,y,w,h){
 const a=img.width/2,b=img.height/2
 c.drawImage(img,(n%2)*a+2,Math.floor(n/2)*b+2,a-4,b-4,x,y,w,h)
}
function smoke(c,img,t,power){
 for(let j=0;j<3;j++){
   c.save();c.globalAlpha=power*(.75+.17*Math.cos(j+3*t))
   sprite(c,img,2,-490+575*j+103*t,295+115*j-42*t,950,320)
   c.restore()
 }
}
function drawUnit(c,images,unit,x,y,scale,d,t,alpha=1){
 const info=sprites[unit.k]
 const air=unit.k==='fighter',width=(info?.[2]||300)*scale,h=width*.5625
 c.save();c.translate(x,y);c.scale(d,1);c.globalAlpha*=alpha
 if(info){
   if(!air){
     const g=c.createRadialGradient(0,0,0,0,0,width*.45)
     g.addColorStop(0,'#170b04c2');g.addColorStop(1,'#29170500')
     c.save();c.scale(1,.114);c.fillStyle=g;c.fillRect(-width, -width,width*2,width*2);c.restore()
   }else c.rotate(.22+.042*Math.sin(t*8))
   const walking=['paratrooper','engineer','infantry'].includes(unit.k)
   if(walking)c.translate(0,-scale*5*Math.abs(Math.sin(Math.floor(t*10)*1.62+unit.id)))
   sprite(c,images[info[0]],info[1],-width*info[3],-h*(air?.5:.95),width,h)
 }else{
   c.drawImage(images[unit.k+'-soft']||images[unit.k],-width*.5,-width,width,width)
 }
 c.restore()
}
function army(c,p,images,roster,t){
 for(const seat of [0,1]){
   const units=roster.filter(x=>x.i===seat),d=seat===0?1:-1
   const ground=units.filter(x=>x.k!=='fighter'),air=units.filter(x=>x.k==='fighter')
   for(let j=0;j<air.length;j++)for(let n=0;n<3;n++){
     const phase=(t*.44+.18*j+.58)%1
     const x=(phase-.47)*1230-n*132
     drawUnit(c,images,air[j],640+d*x,97+67*n+30*j,.82-n*.14,d,t,.94-n*.11)
   }
   for(let line=0;line<3;line++){
     const count=ground.length*(line===2?1:3)
     for(let n=0;n<count;n++){
       const u=ground[n%ground.length]
       if(!sprites[u.k]&&line!==2)continue
       const size=(.38+line*.265)*Math.min(1,5/ground.length)
       const spread=ground.length===1&&line===2?.62:(n+.52)/count
       const x=640+d*(-655+spread*530+t*63)
       drawUnit(c,images,u,x,421+line*104+34*Math.sin(n*17+line),size,d,t,.53+line*.22)
     }
   }
 }
}
function tracer(c,images,a,b,u,power,air){
 if(u<0||u>1.16)return
 const angle=Math.atan2(b.y-a.y,b.x-a.x),dist=Math.hypot(b.y-a.y,b.x-a.x)
 c.save();c.translate(a.x,a.y);c.rotate(angle)
 const heat=Math.max(0,1-u*1.8)
 if(heat){
   c.globalAlpha=heat
   sprite(c,images.battlefx,1,-6,-67*power,300*power,134*power)
   glow(c,20,0,175*power,'#ffb150',heat)
 }
 c.globalAlpha=1
 for(let j=0;j<(air?4:1);j++){
   const phase=clamp(u-j*.11),x=phase*dist,y=air?Math.sin(j*5)*18:0
   const streak=c.createLinearGradient(x-137,y,x,y)
   streak.addColorStop(0,'#ff9d2200');streak.addColorStop(.84,'#ffb23b');streak.addColorStop(1,'#fffad3')
   c.fillStyle=streak
   c.fillRect(Math.max(0,x-137),y-2.4*power,Math.min(137,x),4.8*power)
   glow(c,x,y,33*power,'#ffb334',.9)
 }
 c.restore()
}
function exchange(c,p,images,beat,t){
 const {a,b,start,duration,mutual}=beat
 const phase=clamp((t-start)/duration)
 const place=(u,front)=>{
   const d=u.i===0?1:-1
   const flying=u.k==='fighter',x=640-d*(364-(front?phase:1-phase)*(flying?194:50))
   const y=flying?145+phase*75:front?602:518
   const s=front?1.18:.94,info=sprites[u.k],w=info[2]*s,h=w*.5625
   return {x,y,s,d,muzzle:{x:x+d*w*(info[5]-info[3]),y:y+h*(flying?-.04:info[4]-.95)},center:{x,y:y-h*(flying?0:.4)}}
 }
 const one=place(a,true),two=place(b,false)
 const u=(phase-.18)/.33
 const v=(phase-.39)/.36
 const recoil=Math.sin(clamp(u*1.7)*Math.PI)*21
 c.save()
 const shock=Math.max(0,Math.sin(clamp((phase-.51)*3.5)*Math.PI))*12
 c.translate(shock*Math.sin(phase*70),shock*Math.cos(phase*50))
 if(u<1)drawUnit(c,images,b,two.x,two.y,two.s,two.d,t)
 if(!mutual||v<1)drawUnit(c,images,a,one.x-recoil*one.d,one.y,one.s,one.d,t)
 tracer(c,images,one.muzzle,two.center,u,a.k==='armor'||a.k==='artillery'?1.3:.82,a.k==='fighter')
 if(mutual)tracer(c,images,two.muzzle,one.center,v,.8,b.k==='fighter')
 const explode=(obj,f)=>{
   if(f<0)return
   const w=360+260*Math.sqrt(f),x=obj.center.x,y=obj.center.y
   sprite(c,images.battlefx,f>.72?2:0,x-w*.5,y-w*.34,w,w*.54)
   glow(c,x,y,355,'#ff8425',1.25*Math.exp(-f*6))
   for(let j=0;j<23;j++){
     const dx=Math.sin(j*41.22)*Math.sqrt(f)*(150+j*6)
     const dy=-(180+13*j)*f+435*f*f
     c.fillStyle=j%3?'#42291e':'#ffb044'
     c.fillRect(x+dx,y+dy,4+j%7,3+j%3)
   }
 }
 explode(two,(phase-.51)*2)
 if(mutual)explode(one,(phase-.75)*2)
 c.restore()
}
function banner(c,seat,t){
 const x=seat===0?258:1022,d=seat===0?1:-1
 c.save();c.translate(x,93+22*(1-t));c.scale(d,1)
 c.fillStyle='#432d1c';c.fillRect(-7,0,14,623)
 c.fillStyle='#d9ad61';c.fillRect(-6,0,3,623)
 c.beginPath();c.moveTo(-12,8);c.lineTo(0,-39);c.lineTo(12,8);c.fill()
 const w=342,h=171
 for(let j=0;j<w;j+=2){
   const s=Math.sin(j*.039-t*5.3),y=18+Math.sin(j*.014-t*3.1)*j*.089
   c.fillStyle=seat===0?'#215374':'#912e22';c.fillRect(j,y,2.5,h)
   c.fillStyle='#d8b073';c.fillRect(j,y+8,2.5,4);c.fillRect(j,y+h-12,2.5,4)
   const rhombus=Math.max(0,52-Math.abs(j-w*.46)),hole=Math.max(0,rhombus-14)
   c.fillRect(j,y+h/2-rhombus,2.5,rhombus-hole);c.fillRect(j,y+h/2+hole,2.5,rhombus-hole)
   c.fillStyle=s<0?'rgba(18,12,5,'+(-s*.45)+')':'rgba(254,212,148,'+s*.29+')'
   c.fillRect(j,y,2.5,h)
 }
 c.restore()
}
export function paintBattle(c,p,images,time){
 const t=Math.floor(time*15)/15
 const beat=p.beats.find(b=>time>=b.start&&time<b.start+b.duration)
 const end=p.beats.length?2.83:2.28
 const unitTime=t>end?t-end:t
 const crop=beat?1.19:time>=end?1.09:1.03+t*.07
 cover(c,images[p.terrain],p.tile,crop,.45+.15*Math.sin(t),.59)
 if(time<.33){
   c.save();c.globalAlpha=1-clamp((time-.18)/.15);cover(c,images.card,-1,1.08+t*.4,.5,.47);c.restore()
 }
 if(time>.19){
   smoke(c,images.battlefx,t,.34)
   if(beat)exchange(c,p,images,beat,time)
   else army(c,p,images,time>=end?p.survivors:p.scene.cast,unitTime)
   smoke(c,images.battlefx,t,.16)
 }
 if(time>=end)banner(c,p.victor,t-end)
 if(p.tile===1||p.terrain==='winter')for(let j=1;j<=124;j++){
   c.fillStyle='#fff8e5ab';c.fillRect((1447+j*249-t*(67+j%9)*2)%1350,(j*199+t*(50+8*(j%9)))%720,2+j%4,2+j%3)
 }
 veil(c,'#402410',.085)
}
