// Time breaks along faults in the painting. The untouched road seen through
// the breach is a clean plate painted from that same camera position.
const sets=[
 ['d1'],['d2'],['d5'],['d6'],
 ['d7','d9','d11','d12'],['d13','d15','d18'],['f3','f6','f9'],['r1','r4','r5','r7'],
 ['p1'],['luther'],['c2','c4'],['c5'],
 ['infantry','engineer','paratrooper','revolutionary'],['armor','artillery','fighter'],
 ['p9','pope'],['c1','c3'],
 ['d20'],['c6'],['r9','p3','p5'],['f7']
]
const views=new Map(sets.flatMap((keys,n)=>keys.map(k=>[k,n])))
export function loadRoad(k,files){
 if(!views.has(k))throw Error('Missing empty landscape for '+k)
 const name='arches'+(views.get(k)>>2)
 files[name]='films/break/'+name+'.webp'
}
function road(c,m,k,cell){
 const n=views.get(k)
 cell(c,m['arches'+(n>>2)],n%4)
}
const sat=x=>Math.max(0,Math.min(1,x))
const ease=x=>sat(x)**2*(3-2*sat(x))
const faults=new Map()
// All joints are shared down to the brush stroke. A fork continues exactly
// where its neighbour ends, including after a seek or a mirrored shot.
function crack(rand,a,b){
 const {x,y}=a,dx=b.x-x,dy=b.y-y,L=Math.hypot(dx,dy)
 const points=[a],n=Math.max(3,Math.floor(L/32))
 for(let i=1;i<n;i++){
   const f=(i-.3+.6*rand())/n
   const dev=(rand()-.5)*Math.min(16,L*.049)/L
   const px=x+f*dx-dy*dev,py=y+f*dy+dx*dev
   points.push({x:px,y:py})
   if(rand()<.48)points.push({x:px+dx*.013+dy*dev*.63,y:py+dy*.013-dx*dev*.63})
 }
 points.push(b)
 return points
}
function makeFaults(k,hit){
 let seed=71231
 for(const ch of k)seed=Math.imul(seed,31)+ch.charCodeAt(0)
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const {x,y}=hit
 // Two long shears follow the painted lower-left to upper-right fracture.
 // The secondary forks cut some panes much earlier along the radius.
 const a=-.37+rand()*.13
 const angles=[0,.33,.92,1.48,2.19,2.72,Math.PI,3.4,3.85,4.31,4.87,5.26,5.91]
 const levels=[4,4,3,2,1,0,0,0,1,2,2,3,4]
 const joints=[-155,-65,0,73,167].map(offset=>({
   x:x+offset*Math.cos(a), y:y+offset*Math.sin(a)+(offset?(rand()-.5)*39:0)
 }))
 const spine=joints.slice(1).map((p,i)=>crack(rand,joints[i],p))
 const spokes=angles.map((angle,j)=>{
   const d=a+angle+(j===0||j===6?0:(rand()-.5)*.23)
   const ux=Math.cos(d),uy=Math.sin(d)
   const source=joints[levels[j]]
   const far={x:x+ux*1230,y:y+uy*1230}
   const r=187+rand()*191
   const joint={x:x+ux*r,y:y+uy*r}
   return {joint,far,inner:crack(rand,source,joint),outer:crack(rand,joint,far)}
 })
 const pieces=[]
 function pane(points,edge,inner){
   // Use the area centroid, including the parts of a pane outside the
   // camera gate. Different tilt axes allow the glass to turn edge-on.
   let area=0,cx=0,cy=0
   for(let j=0;j<points.length;j++){
     const p=points[j],q=points[(j+1)%points.length],v=p.x*q.y-p.y*q.x
     area+=v;cx+=(p.x+q.x)*v;cy+=(p.y+q.y)*v
   }
   cx/=3*area;cy/=3*area
   if(!inner){cx+=(x-cx)*.33;cy+=(y-cy)*.33}
   const angle=Math.atan2(cy-y,cx-x)+(rand()-.5)*.57
   const sign=rand()<.5?-1:1
   const distance=inner?433+rand()*331:368+rand()*269
   pieces.push({points,edge,cx,cy,inner,
     dx:distance*Math.cos(angle),dy:distance*Math.sin(angle),
     axis:angle+rand()*1.3,turn:sign*(1.28+rand()*2.13),roll:sign*(.1+rand()*.92),
     depth:rand()*1.14-.53,
     lag:inner?.12+rand()*.101:.22+rand()*.155,
     life:inner?.64+rand()*.19:.64+rand()*.11})
 }
 for(const [j,ray] of spokes.entries()){
   const next=spokes[(j+1)%spokes.length]
   const join=crack(rand,ray.joint,next.joint)
   const level=levels[j],other=levels[(j+1)%spokes.length]
   const end=level===other?[]:spine[Math.min(level,other)].slice(1,-1)
   if(level<other)end.reverse()
   pane([...ray.inner,...join.slice(1),...next.inner.slice(0,-1).reverse(),...end],ray.inner,true)
   pane([...ray.outer,...next.outer.slice().reverse(),...join.slice(1,-1).reverse()],ray.outer,false)
 }
 pieces.sort((a,b)=>a.depth-b.depth)
 return {pieces,spokes,spine}
}
function path(c,points){
 c.beginPath()
 c.moveTo(points[0].x,points[0].y)
 for(let j=1;j<points.length;j++)c.lineTo(points[j].x,points[j].y)
}
function flash(c,hit,size,power){
 if(power<=0)return
 const {x,y}=hit
 c.save()
 c.globalAlpha*=power
 const light=c.createRadialGradient(x,y,0,x,y,size)
 light.addColorStop(0,'#fffbe9')
 light.addColorStop(.087,'#f6fffddb')
 light.addColorStop(.27,'#b0f4fb79')
 light.addColorStop(.65,'#82dfe336')
 light.addColorStop(1,'#bdffff00')
 c.fillStyle=light;c.fillRect(x-size,y-size,size*2,size*2)
 c.restore()
}
function lightEdge(c,points,power){
 if(power<=.012)return
 c.save()
 c.globalAlpha*=Math.min(1,power)
 path(c,points)
 c.lineJoin='bevel'
 c.lineWidth=9;c.strokeStyle='#94e8ec55';c.stroke()
 c.lineWidth=3.1;c.strokeStyle='#b7fff8ac';c.stroke()
 c.lineWidth=1.45;c.strokeStyle='#fffbee';c.stroke()
 c.restore()
}
function breakPane(c,p,t,paint,returning){
 const u=sat((t-p.lag)/p.life)
 if(u===1)return
 const travel=u*(.15+u*.85)
 const tilt=p.turn*travel,depth=1/(1-p.depth*travel)
 const cut=Math.cos(tilt)
 if(Math.abs(cut)<.026)return
 const {cx,cy}=p
 const wx=cx+p.dx*travel,wy=cy+p.dy*travel+127*travel**2
 c.save()
 c.translate(wx,wy)
 c.rotate(p.roll*travel+p.axis)
 c.scale(depth,depth*cut)
 c.rotate(-p.axis)
 c.translate(-cx,-cy)
 c.globalAlpha*=1-ease((u-.62)/.38)
 path(c,p.points);c.closePath();c.clip()
 if(returning)paint('still')
 else{
   // Keep the initial recoil intact until the aperture is open. The missing
   // band in the artist's third pose then continues to open between pieces.
   const mix=ease((t-.22)/.28)
   if(mix<1)paint('shock')
   if(mix>0){c.save();c.globalAlpha*=mix;paint('fracture');c.restore()}
 }
 // As each face rolls away, the light catches just its leading lip.
 const spec=Math.sin(tilt)**4
 if(spec>.03){
   c.save();c.globalAlpha*=spec*.48
   c.fillStyle=tilt<0?'#dafcff':'#ffecc5'
   c.fillRect(0,0,1280,720)
   c.restore()
 }
 lightEdge(c,p.edge,ease(t/.19)*(1-u*.6))
 c.restore()
}
export function rupture(c,m,k,phase,hit,cell,paint,queue=false){
 if(!faults.has(k))faults.set(k,makeFaults(k,hit))
 const {pieces,spokes,spine}=faults.get(k)
 // The Lance cuts the unit out of this instant, then restores the intact
 // painting. No corpse, rubble or footprint is left by an erasure.
 const returning=queue&&phase>.62
 // The shortest story can end at 3.36 s, whose last sample is 3.2 s.
 // Accelerate only the departing edges so that sample is clear.
 const t=queue ? (returning?(1-phase)/.35:phase/.54)
               : phase+Math.max(0,phase-.67)*.88
 if(t<=.056){
   paint('still')
   if(!returning)flash(c,hit,166,.9)
   return
 }
 if(t<.15&&!returning){
   paint('shock')
   for(const {inner} of spokes)lightEdge(c,inner,.68)
   for(const segment of spine)lightEdge(c,segment,.92)
   flash(c,hit,247,.74)
   return
 }
 road(c,m,k,cell)
 if(t>=1)return
 flash(c,hit,460,Math.max(0,.73-t))
 for(const pane of pieces)breakPane(c,pane,t,paint,returning)
 flash(c,hit,190+210*t,.53*(1-ease((t-.14)/.39)))
}
