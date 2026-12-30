// The optical centre is different in every painted gait. Track the actor,
// not the rectangle they were painted in (measurements in 416px exposures).
const centre={
 d1:[158,164,175,191,189,205,221,234],
 d2:[165,166,177,190,185,213,221,225],
 d5:[181,170,176,192,187,189,199,200],
 d6:[182,170,181,191,191,199,210,225],
 d7:[163,173,175,173,181,182,189,192],
 d9:[188,197,202,211,206,206,208,221],
 d11:[161,176,183,185,195,200,201,218],
 d12:[167,167,177,187,187,194,209,242],
 d13:[179,181,189,187,190,202,205,216],
 d15:[205,196,195,195,192,176,182,201],
 d18:[149,147,159,160,162,159,162,163],
 d20:[149,159,164,166,160,162,161,188],
 f3:[232,236,238,244,244,212,211,222],
 f6:[191,194,191,188,185,194,200,229],
 f9:[199,195,204,210,219,219,232,250],
 r1:[268,274,283,285,295,303,303,276],
 r4:[265,272,278,295,295,284,269,274],
 r5:[219,220,224,221,230,233,250,266],
 r7:[238,228,217,207,220,231,253,280],
 r9:[155,153,155,160,159,170,191,239],
 p1:[177,158,168,179,195,202,214,246],
 p3:[176,169,172,182,185,184,185,207],
 p5:[182,183,173,180,181,188,209,198],
 p9:[144,144,158,171,154,159,179,188],
 luther:[164,167,171,171,181,171,186,203],
 pope:[158,158,161,167,169,178,185,201],
 f7:[185,179,194,200,209,196,226,245],
 s1:Array(8).fill(208),s5:Array(8).fill(208),s7:Array(8).fill(208),
 c1:[145,148,166,149,172,183,193,203],
 c2:[198,200,206,227,241,246,236,220],
 c3:[178,180,184,184,186,184,189,211],
 c4:[207,174,195,197,189,191,196,185],
 c5:[157,163,165,167,173,181,190,188],
 c6:[143,154,164,169,169,186,192,197],
 infantry:[238,240,250,245,237,233,226,222],
 engineer:[228,242,242,238,236,242,228,260],
 paratrooper:[185,189,204,206,207,207,207,209],
 revolutionary:[242,243,246,229,217,188,178,216],
 armor:[219,220,222,222,225,233,237,242],
 artillery:[228,222,219,209,202,202,213,236],
 fighter:[206,212,223,255,239,256,271,293]
}
export const file=name=>'films/cast/'+name+'.webp'
export function placeOf(scene,actors=[]){
 if(scene?.mode)return scene.mode
 for(const k of [scene?.source,...actors.map(x=>x.k)]){
   if(!k)continue
   if(k==='pope'||k==='luther')return 'p'
   if(k==='revolutionary')return 'f'
   if(k==='funding')return 's'
   if(/^b([npAB]|\d)/.test(k))return 'b'
   if(/^[frpws]\d/.test(k))return k[0]
   if(['infantry','artillery','fighter','paratrooper','armor','engineer'].includes(k))return 'w'
 }
 return 'f'
}
const sites={r10:4,p4:5,verdict:6,f4:7,f5:8,w7:9,w1:10,w9:11,f9:12,r6:13,w5:14,w3:15}
export function loadSet(files,scene,actors=[]){
 const place=placeOf(scene,actors)
 // The new laboratory is one complete painting. Negative tile numbers
 // select a full frame for the wide shot and the Assassin's close view.
 if(place==='b'){
   files.stage=file('messina')
   return -1
 }
 if(place==='s'){
   files.stage=file('shard')
   return -1
 }
 const site=sites[scene?.source]??'frpw'.indexOf(place)
 files.stage=file(['settings','interiors','fronts','rally'][site>>2])
 return site%4
}
export function loadActors(files,cast){
 for(const actor of cast)files['act-'+actor.k]=file('act-'+actor.k)
}
export function landscape(c,m,tile){
 if(tile<0){c.drawImage(m.stage,0,0,1280,720);return}
 const img=m.stage,w=img.width/2,h=img.height/2
 c.drawImage(img,w*(tile%2)+5,h*(tile>>1)+4,w-10,h-8,0,0,1280,720)
}
// Sheet edges are fully transparent. Inset a pixel to keep neighbouring
// exposures out of the filter footprint when drawn at mobile Queue size.
export function tile(c,img,cols,rows,i,x=0,y=0,w=1280,h=720){
 const u=img.width/cols,v=img.height/rows
 c.drawImage(img,i%cols*u+1,Math.floor(i/cols)*v+1,u-2,v-2,x,y,w,h)
}
export function shadow(c,x,y,size){
 c.save()
 c.translate(x,y);c.scale(size,size*.079)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,'#1f0e09a9');g.addColorStop(.54,'#341d1958');g.addColorStop(1,'#321c1c00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2)
 c.restore()
}
// Dye the wool on each actual pose, leaving warm gloves, white trim,
// highlights, deep shadows, and historical uniforms in their original colours.
const wardrobe=new WeakMap()
function costume(img,actor,surface){
 if(!surface||!actor.k.startsWith('d')||actor.i==null)return img
 const side=actor.i
 if(!wardrobe.has(img))wardrobe.set(img,[])
 const cache=wardrobe.get(img)
 if(cache[side])return cache[side]
 const canvas=surface(img.width,img.height)
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(img,0,0)
 const pixels=ctx.getImageData(0,0,img.width,img.height),d=pixels.data
 for(let j=0;j<d.length;j+=4){
   if(d[j+3]<56)continue
   const r=d[j],g=d[j+1],b=d[j+2],v=r*.28+g*.54+b*.18
   if(v<26||v>160||g>r+30||g>b+50||b>r+27||r>g*1.52)continue
   const f=Math.min(1,(v-26)/30,(160-v)/40)*.55
   d[j]=r+(v*(side?1.58:.62)-r)*f
   d[j+1]=g+(v*(side?.72:.95)-g)*f
   d[j+2]=b+(v*(side?.65:1.52)-b)*f
 }
 ctx.putImageData(pixels,0,0)
 return cache[side]=canvas
}
export function fitCostumes(m,actors,surface){
 for(const actor of actors){
   if(!actor?.k.startsWith('d')||actor.i==null)continue
   for(const type of ['act-','glass-']){
     const key=type+actor.k
     if(m[key])m[key+'-'+actor.i]=costume(m[key],actor,surface)
   }
 }
}
export const article=(m,key,actor)=>m[key+actor.k+'-'+actor.i]||m[key+actor.k]
export const step=i=>Math.min(7,Math.max(0,Math.floor(i)))
export function player(c,m,actor,index,x=640,height=688,flip=false,y=724){
 const {k}=actor,frame=step(index)
 const img=article(m,'act-',actor)
 const w=height*16/9
 c.save()
 if(flip){c.translate(2*x,0);c.scale(-1,1)}
 if(k==='armor'||k==='artillery')shadow(c,x,y-height*.115,w*.37)
 if(k==='s5')shadow(c,x,y-height*.08,w*.215)
 if(['d1','d2','d5','d6','d15','d18','d20','c3','c4','c6','paratrooper','s1','s7'].includes(k))shadow(c,x,y-height*(k==='paratrooper'?.12:.014),w*.23)
 if(k.startsWith('b')){
   shadow(c,x,y-height*.024,w*.15)
   tile(c,img,4,2,frame,x-w*.5,y-height,w,height)
 }else tile(c,img,4,2,frame,x-centre[k][frame]*w/416,y-height,w,height)
 c.restore()
}
export function lead(c,m,index,x=0,y=0,w=1280,h=720){
 tile(c,m.lead,4,4,Math.max(0,Math.min(15,index)),x,y,w,h)
}
