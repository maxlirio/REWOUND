// Transient, non-interactive layers. Their lifetime never drives the rules.
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const numbers='XII I II III IV V VI VII VIII IX X XI'.split(' ')
const dial='<svg viewBox="-180 -180 360 360" fill="none" stroke="currentColor">'+
 '<circle r="161" stroke-width=".65"/><circle r="154" stroke-width="2"/><circle r="129"/>'+
 '<circle r="117" stroke-width=".5" stroke-dasharray="1 4"/>'+
 repeat(120,i=>'<path transform="rotate('+i*3+')" d="M0 -154v'+(i%10===0?12:i%2===0?7:3)+'" stroke-width="'+(i%10===0?2:.8)+'"/>')+
 repeat(12,i=>'<g transform="rotate('+i*30+')"><text y="-132" font-size="12" text-anchor="middle" font-family="Georgia,serif" stroke="none" fill="currentColor">'+numbers[i]+'</text><path d="M0 -174l4 9 -4 5 -4 -5Z" fill="currentColor" stroke="none"/></g>')+
 '</svg>'
const orbit='<svg viewBox="-180 -180 360 360" fill="none" stroke="#97ffff">'+
 '<circle r="168" stroke-width=".7" stroke-dasharray="84 21 3 9"/><circle r="123" stroke-width="1.5" stroke-dasharray="160 32"/>'+
 repeat(3,i=>'<g transform="rotate('+i*120+')"><path fill="#d9ffff" d="M0 -169A169 169 0 0 1 146.36 -84.5 A173 173 0 0 0 0 -169Z"/><path d="M0 -181L2 -170L13 -168L2 -166L0 -155L-2 -166L-13 -168L-2 -170Z" fill="white"/></g>')+'</svg>'
function layer(className,p,size){
 const node=document.createElement('div')
 node.className='time-fx '+className
 node.setAttribute('aria-hidden','true')
 Object.assign(node.style,{left:p.x+'px',top:p.y+'px',width:size+'px',height:size+'px'})
 document.body.append(node)
 return node
}
function transient(node,keys,options){
 const a=node.animate(keys,options)
 a.oncancel=a.onfinish=()=>node.remove()
}
export function shards(p,delay=0,reverse=false,size=110){
 const node=layer('crystals',p,0)
 for(let j=0;j<16;j++){
   const shard=document.createElement('i'),angle=j*137.5
   node.append(shard)
   const frame=(d,spin,opacity)=>({opacity,transform:'rotate('+angle+'deg) translateY('+d+'px) rotateY('+spin+'deg) skewX(-12deg)'})
   shard.animate([frame(6,0,0),frame(.32*size,25,1),frame((.72+(j%5)*.1)*size,190,0)],{
     delay:delay+(j%4)*26,duration:480+(j%3)*60,direction:reverse?'reverse':'normal',easing:'ease-out',fill:'both'
   })
 }
 transient(node,[{opacity:1},{opacity:1}],{duration:delay+720})
}
export function timeGate(p,size,delay,duration,rewind){
 refraction(p,size*.53,delay,duration,rewind)
 const node=layer('time-gate',p,size),direction=rewind?-1:1
 node.innerHTML=dial+orbit
 const [clock,halo]=node.children
 const spin=(el,a,b)=>el.animate([{transform:'rotate('+a+'deg)'},{transform:'rotate('+b+'deg)'}],{duration,delay,easing:'cubic-bezier(.16,.66,.33,1)',fill:'both'})
 spin(clock,-direction*(rewind?280:80),direction*12)
 spin(halo,direction*160,-direction*100)
 transient(node,[
   {opacity:0,transform:'translate(-50%,-50%) scale(.24)'},
   {opacity:1,transform:'translate(-50%,-50%) scale(1.04)',offset:.30},
   {opacity:.96,transform:'translate(-50%,-50%) scale(.97)',offset:.64},
   {opacity:0,transform:'translate(-50%,-50%) scale(1.28)'}
 ],{duration,delay,fill:'backwards'})
 shards(p,delay+(rewind?0:duration*.3),rewind,size*.66)
}

// Project spinning triangular glass prisms into a local layer. The pose,
// reflections and highlights all use the same camera-space vertices.
function refraction(p,radius,delay,duration,reverse){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 if(!ctx)return
 const size=Math.min(1100,Math.ceil(radius*4)),scale=Math.min(1.5,1200/size)
 c.width=c.height=Math.ceil(size*scale)
 c.className='time-fx refraction'
 c.setAttribute('aria-hidden','true')
 Object.assign(c.style,{left:p.x-size/2+'px',top:p.y-size/2+'px',width:size+'px',height:size+'px',zIndex:974})
 document.body.append(c)
 ctx.scale(scale,scale)
 ctx.translate(size/2,size/2)
 const start=performance.now()+delay,tau=Math.PI*2
 const shape=[[-.33,-.45,0],[0,-1.5,0],[.48,.33,0],[0,.95,0],[.04,-.07,.34],[.04,-.07,-.34]]
 const parts=Array.from({length:34},(_,i)=>({phase:i*2.4,spin:2+i%7,tilt:i*7.4,
   orbit:.7+.33*Math.sin(36*i),size:radius*(.027+.011*(i%5)),gold:i%6===1}))
 function frame(now){
   if(!c.isConnected)return
   if(now<start)return requestAnimationFrame(frame)
   const time=(now-start)/duration
   if(time>=1)return c.remove()
   const t=reverse?1-time:time,progress=1-(1-t)**3
   ctx.clearRect(-size/2,-size/2,size,size)
   ctx.globalAlpha=Math.min(1,time*6,(1-time)*4)
   const zoom=progress*.65+t*.64
   for(const glass of parts){
     const {phase,spin,tilt,orbit,size:s,gold}=glass
     const a=phase+progress*2.3+t*1.7
     const r=radius*(.48+orbit)*zoom
     const z=r*Math.sin(a)*.48+.26*r*Math.sin(tilt+t*4)
     const x=r*Math.cos(a),y=r*Math.sin(a)*.77
     const u=tilt+t*spin*1.9,cs=Math.cos(u),sn=Math.sin(u),roll=a+t*spin,cr=Math.cos(roll),sr=Math.sin(roll)
     const vertices=shape.map(([dx,dy,dz])=>{
       const l=cs*dx+sn*dz
       const depth=z+s*(cs*dz-sn*dx)
       const lens=1/(1-depth/(radius*3))
       return [(x+s*(cr*l-sr*dy))*lens,(y+s*(sr*l+cr*dy))*lens]
     })
     for(const h of [4,5])for(let j=0;j<4;j++){
       const A=vertices[j],B=vertices[(j+1)%4],D=vertices[h]
       const area=(B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0])
       if(h===4?area<0:area>=0)continue
       const light=Math.pow(.5+.5*Math.cos(u+roll*.62+j*1.27+h),5)
       ctx.beginPath();ctx.moveTo(...A);ctx.lineTo(...B);ctx.lineTo(...D);ctx.closePath()
       ctx.fillStyle='hsla('+(gold?39:186+j*7)+',94%,'+(32+light*65)+'%,'+(.38+.6*light)+')'
       ctx.fill()
       ctx.lineWidth=.6
       ctx.strokeStyle=gold?'#ffe5a8b8':'#c0fbffb5'
       ctx.stroke()
       if(light>.91&&j===0){
         const [px,py]=A,bloom=ctx.createRadialGradient(px,py,0,px,py,s*2.4)
         bloom.addColorStop(0,'#fff');bloom.addColorStop(.14,gold?'#ffce76ac':'#9cfbffca');bloom.addColorStop(1,'transparent')
         ctx.fillStyle=bloom;ctx.fillRect(px-s*2.4,py-s*2.4,s*4.8,s*4.8)
       }
     }
   }
   requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
