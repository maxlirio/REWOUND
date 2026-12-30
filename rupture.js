import {tile,article} from './cast.js?v=4'
import {drawCel} from './cels.js?v=1'

// Stalker, Fighter and Shard units have full paintings. The older 3 × 3 sheets
// store the intact portrait in the first frame.
const portrait=(m,actor)=>actor.k==='fighter'?m.airborne:article(m,'glass-',actor)
function intact(c,sheet,actor,x,y,w,h){
 if(actor.k.startsWith('b')||['fighter','d2','s1','s5','s7'].includes(actor.k))c.drawImage(sheet,x,y,w,h)
 else tile(c,sheet,3,3,0,x,y,w,h)
}

// The source is the intact, transparent portrait. Never sample the stage,
// a neighbouring character, or the impact and debris cells of old sheets.
const W=640,H=360
const clamp=x=>Math.max(0,Math.min(1,x))
function smooth(x){x=clamp(x);return x*x*(3-2*x)}

// A registered wash shared by all poses. Broad undulations carry smaller
// whorls so the illuminated edge follows the same wind as the brush marks.
let wash
function flow(){
 if(wash)return wash
 const fold=new Float32Array(W*H),light=new Float32Array(W*H)
 const sin=Math.sin,cos=Math.cos
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
   const u=x+.28*y+14*sin(y*.045+x*.018)+4*cos(.094*y-.071*x)
   const v=y+.22*x+12*sin(.025*x-.052*y)+2*sin(.11*x+.18*y)
   const a=sin(.092*u+.036*v)+.65*cos(.13*v-.016*u)+.26*sin(.16*u-.15*v)
   const b=sin(.096*v-.03*u)+.44*cos(.08*u+.04*v)
   const vein=Math.min(Math.abs(a+.14*b),Math.abs(1.32*b-.26*a))
   light[i]=.40+.092*b+.085*a+.19/(1+vein*vein*25)+.52/(1+vein*vein*220)
   fold[i]=.057*a+.043*b+.031*sin(.43*v+.081*u)+.017*cos(.68*v-.06*u)
 }
 return wash={fold,light}
}

// Allocate one reusable transparent surface per active costume, not a
// copy of the screen per exposure. Decode the portrait once per costume.
const sources=new WeakMap()
export function preparePhase(m,actor,surface,center){
 if(!surface)return
 const sheet=portrait(m,actor)
 prepareWash(sheet,surface,center,ctx=>intact(ctx,sheet,actor,0,0,W,H))
}

// Iconoclast strikes the selected Legacy as a window into its own scene.
// Keep the public card image sharp until the moment of contact.
function windowArt(c,sheet){
 c.save()
 c.beginPath()
 c.moveTo(817,364);c.lineTo(849,204);c.lineTo(1250,160)
 c.lineTo(1215,414);c.lineTo(1140,530);c.lineTo(877,520);c.closePath()
 c.lineWidth=7;c.strokeStyle='#d9ffff'
 c.shadowBlur=28;c.shadowColor='#80edff'
 c.stroke();c.shadowBlur=0;c.clip()
 const size=Math.max(436/sheet.width,376/sheet.height)
 const w=sheet.width*size,h=sheet.height*size
 c.drawImage(sheet,1033-w/2,345-h/2,w,h)
 c.lineWidth=8;c.strokeStyle='#d3fbffe6';c.stroke()
 c.restore()
}
export function prepareLegacy(sheet,surface){
 if(surface)prepareWash(sheet,surface,[.64,.50],ctx=>{
   ctx.scale(W/1280,H/720);windowArt(ctx,sheet);ctx.resetTransform()
 },true)
}
export function eraseLegacy(c,sheet,phase){
 const t=phaseTime(phase)
 if(t>=1)return
 const state=sources.get(sheet)
 if(!state||!t)return windowArt(c,sheet)
 c.drawImage(dissolve(state,t),0,0,1280,720)
}

// The Courier's palm passes in front of a shard on the sunlit skyline.
// Only the three overlapping poses need a foreground matte. The dark
// glove is isolated against the light sky in this part of the painting.
function eventArt(c,sheet){
 c.save()
 c.beginPath()
 c.moveTo(825,315);c.lineTo(907,139);c.lineTo(1231,63)
 c.lineTo(1186,328);c.lineTo(1084,489);c.lineTo(898,462);c.closePath()
 c.lineWidth=8;c.strokeStyle='#c3faff'
 c.shadowColor='#53c5de';c.shadowBlur=24;c.stroke()
 c.shadowBlur=0;c.clip()
 const size=Math.max(408/sheet.width,428/sheet.height)
 const w=sheet.width*size,h=sheet.height*size
 c.drawImage(sheet,1028-w/2,276-h/2,w,h)
 c.lineWidth=9;c.strokeStyle='#e1ffffdf';c.stroke()
 c.restore()
}
export function prepareEvent(m,surface){
 if(!surface||sources.has(m))return
 prepareWash(m,surface,[.65,.4],ctx=>{
   ctx.scale(W/1280,H/720);eventArt(ctx,m.event);ctx.resetTransform()
 },true)
 const state=sources.get(m)
 state.gloves={}
 for(const j of [7,8,9]){
   const layer=surface(248,292),ctx=layer.getContext('2d')
   ctx.translate(-790,-106)
   drawCel(ctx,m.main,j,'d1')
   const im=ctx.getImageData(0,0,248,292)
   for(let i=0;i<im.data.length;i+=4)im.data[i+3]=255*smooth((185-im.data[i])/57)
   ctx.putImageData(im,0,0)
   state.gloves[j]=layer
 }
}
export function eraseEvent(c,m,phase,j){
 const t=phaseTime(phase)
 if(t>=1)return
 const state=sources.get(m)
 if(!state||!t)eventArt(c,m.event)
 else c.drawImage(dissolve(state,t),0,0,1280,720)
 if(state?.gloves[j])c.drawImage(state.gloves[j],790,106)
}
function prepareWash(sheet,surface,center,render,fromLeft=false){
 if(sources.has(sheet))return
 const canvas=surface(W,H),ctx=canvas.getContext('2d',{willReadFrequently:true})
 render(ctx)
 const src=ctx.getImageData(0,0,W,H)
 const data=src.data,{fold}=flow()
 const front=new Float32Array(W*H),radius=new Float32Array(W*H)
 const marks=[]
 let seed=7919
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
   if(!data[4*i+3])continue
   const u=x-W*center[0],v=y-H*center[1]
   const edge=(fromLeft ? .17+u/390 : .48-u/970)+v/1560+fold[i]*.87
   front[i]=edge
   radius[i]=Math.sqrt(u*u+v*v)/308+fold[i]*.44
   if(data[4*i+3]<112||rand()>.026)continue
   marks.push({x,y,edge,speed:.52+rand()*.78,swirl:(rand()-.5)*46,
     width:1+rand()**3*12,length:12+rand()*83,ink:rand(),tilt:rand()*6.28})
 }
 sources.set(sheet,{ctx,src,front,radius,marks,paint:ctx.createImageData(W,H)})
}

// The cloth and shadows remain legible as their pigment turns blue.
// A soft crest eats into the silhouette and sheds long, tapering wisps.
function dissolve(state,t){
 const {ctx,src,front,radius,paint,marks}=state
 const d=paint.data,s=src.data,{light}=wash
 for(let i=0,j=0;i<front.length;i++,j+=4){
   if(!s[j+3])continue
   const edge=t-front[i],a=smooth((.087-edge)*6.2)
   if(a<=0){d[j+3]=0;continue}
   const blue=smooth((t*3.9-radius[i]+.09)*2.25)*(.86+.14*smooth((t-.3)*4))
   const tone=.21*s[j]+.64*s[j+1]+.15*s[j+2]
   const shine=light[i]*.79+.32/(1+edge*edge*295)
   const lum=tone*.72+shine*138
   d[j]=s[j]+blue*(lum-48-s[j])
   d[j+1]=s[j+1]+blue*(lum+32-s[j+1])
   d[j+2]=s[j+2]+blue*(lum*.9+75-s[j+2])
   d[j+3]=s[j+3]*a*(1-blue*.20)*(1-smooth((t-.78)*5))
 }
 ctx.putImageData(paint,0,0)
 ctx.save()
 for(const m of marks){
   const p=(t-m.edge+.115)/.41
   if(p<=0||p>=1)continue
   const q=p*p*(2-p),arc=m.tilt+p*2
   const x=m.x+q*(162+108*p)*m.speed
   const y=m.y-q*(45+49*p)+p*m.swirl+12*p*Math.sin(arc+m.y*.067)
   if(x>W+5||y<0)continue
   const len=m.length*(.18+1.22*p)*m.speed
   const lift=.23*len+Math.sin(arc+m.y*.06)*len*.15
   const bend=Math.cos(m.x*.021+m.y*.033+q*4)*p*18
   const w=m.width*(1-p*.85)
   const flick=m.ink>.93
   ctx.globalAlpha=Math.sin(p*Math.PI)**.8*(flick?.9:.22)*(1-.5*q)*(1-smooth((t-.84)*6.25))
   ctx.fillStyle=flick?'#f0ffff':m.ink>.57?'#99f7ff':m.ink>.25?'#54bfde':'#227ca5'
   ctx.beginPath()
   ctx.moveTo(x-len*.28,y+lift*.28)
   ctx.quadraticCurveTo(x+len*.27,y-lift*.27+bend-w,x+len*.8,y-lift*.8)
   ctx.quadraticCurveTo(x+len*.26,y-lift*.26+bend+w,x-len*.28,y+lift*.28)
   ctx.fill()
 }
 ctx.restore()
 return ctx.canvas
}

function draw(c,m,actor,t,x=0,y=0,w=1280,h=720){
 if(t>=1)return
 const sheet=portrait(m,actor)
 const state=sources.get(sheet)
 if(t<=0||!state)return intact(c,sheet,actor,x,y,w,h)
 c.drawImage(dissolve(state,t),x,y,w,h)
}

// At five exposures per second, reserve a clean hold after the last wisp.
export function phaseTime(phase){
 return phase<0?0:clamp(.045+phase*1.13)
}
export function phaseAway(c,m,actor,phase,...box){
 draw(c,m,actor,phaseTime(phase),...box)
}
export function paintIntact(c,m,actor,x=0,y=0,w=1280,h=720){
 intact(c,portrait(m,actor),actor,x,y,w,h)
}
const solo=[0,0,0,0,.06,.10,.14,.18,.23,.29,.37,.46,.57,.66,.76,.88]
export function soloPhase(c,m,actor,frame){
 draw(c,m,actor,solo[frame]??1)
}
