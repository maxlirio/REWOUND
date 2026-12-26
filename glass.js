// A clock under fractured glass. Each facet samples the dial at a different
// offset. Cache the dial and texture so only light and refraction move.
let plate,facets,depth=0,angle=0,last=0
const TAU=2*Math.PI
const gold='#e4b976',ice='#75ebfc'
function build(w,h){
  let seed=1704
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  plate=document.createElement('canvas')
  plate.width=w;plate.height=h
  const g=plate.getContext('2d'),r=Math.min(w*.61,h*.63)
  const bg=g.createRadialGradient(w*.55,h*.35,0,w*.48,h*.48,Math.max(w,h)*.65)
  bg.addColorStop(0,'#20505b');bg.addColorStop(.56,'#11323e');bg.addColorStop(1,'#03121e')
  g.fillStyle=bg;g.fillRect(0,0,w,h)
  for(let n=0;n<w*h/11;n++){
    g.fillStyle=rnd()<.5?'#9bbdcf16':'#010f1f29'
    g.fillRect(rnd()*w,rnd()*h,rnd()*2+1,1)
  }
  function ring(rad,alpha,width=1,col=gold){
    g.strokeStyle=col;g.globalAlpha=alpha;g.lineWidth=width
    g.beginPath();g.arc(0,0,rad,0,TAU);g.stroke()
  }
  function dial(x,y,r,rot){
    g.save();g.translate(x,y);g.rotate(rot)
    for(const [size,a,b] of [[1,.46,3],[.985,.48,1],[.95,.23,2],[.825,.5,1],[.813,.34,3],[.77,.32,1],[.57,.22,1],[.55,.18,1],[.3,.3,1],[.12,.5,2]])ring(size*r,a,b)
    g.fillStyle=gold;g.textAlign='center';g.textBaseline='middle'
    g.font='normal '+Math.round(r*.078)+'px Georgia'
    const romans='XII I II III IV V VI VII VIII IX X XI'.split(' ')
    for(let j=0;j<240;j++){
      g.globalAlpha=j%5===0?.63:.29
      g.fillRect(-.7,-r*.977,j%5===0?2:1,r*(j%5===0?.032:.014))
      if(j%20===0){
        g.fillText(romans[j/20],0,-.886*r)
        g.globalAlpha=.28;g.fillRect(-1,-r*.795,2,r*.24)
        g.save();g.translate(0,-.78*r);g.rotate(Math.PI/4);g.fillRect(-4,-4,8,8);g.restore()
      }
      g.rotate(TAU/240)
    }
    g.restore()
  }
  dial(w/2,h*.47,r,-.22);dial(w*.04,h*.93,r*.54,.65);dial(w*.95,h*.09,r*.48,.2)
  g.globalAlpha=1
  facets=[]
  const cx=w*.35,cy=h*.57,extent=Math.hypot(w,h)*1.4
  let points=Array.from({length:19},(_,i)=>TAU*(i+rnd()*.68)/19)
  const ray=a=>[cx+extent*Math.cos(a),cy+extent*Math.sin(a)]
  for(let j=0;j<points.length;j++){
    const a=points[j],b=points[(j+1)%points.length],p=new Path2D()
    p.moveTo(cx,cy);p.lineTo(...ray(a));p.lineTo(...ray(b));p.closePath()
    facets.push({p,dx:rnd()*24-12,dy:rnd()*23-12,t:rnd()*TAU,a})
  }
}
export function drawGlass(ctx,w,h,t,current,still){
  if(!w||!h)return
  const scale=Math.min(1,1600/w)
  const W=Math.round(w*scale),H=Math.round(h*scale)
  if(plate?.width!==W||plate.height!==H)build(W,H)
  const now=still?0:t*.001,dt=Math.max(0,Math.min(.09,now-last))
  last=now
  depth+=((current||0)-depth)*(still?1:dt*2.8)
  angle=depth*TAU/12
  ctx.save();ctx.scale(w/W,h/H)
  ctx.drawImage(plate,0,0)
  for(let {p,dx,dy,t:s} of facets){
    const phase=now*.32+s+angle
    ctx.save();ctx.clip(p)
    ctx.drawImage(plate,dx+6*Math.sin(phase),dy+4*Math.cos(phase))
    ctx.fillStyle=Math.sin(s)>0?'#37b0be':'#020717'
    ctx.globalAlpha=.08+.06*Math.cos(phase);ctx.fillRect(0,0,W,H)
    ctx.translate(W*.5,H*.47)
    for(let j of [1,-1]){
      ctx.save();ctx.rotate(angle+now*(j===1?.10:-.037)+j*.68)
      let length=Math.min(W*.56,H*.56)*(j===1?.98:.66)
      ctx.globalAlpha=.45;ctx.fillStyle=j===1?gold:ice
      ctx.beginPath();ctx.moveTo(0,-length);ctx.lineTo(-5,12);ctx.lineTo(0,42);ctx.lineTo(5,12);ctx.fill()
      ctx.restore()
    }
    ctx.restore()
    ctx.strokeStyle=ice;ctx.lineWidth=.7;ctx.globalAlpha=.13+.085*Math.sin(phase);ctx.stroke(p)
  }
  // Broken seams catch a moving line of light.
  for(let [u,v,dir] of [[.13,.14,1],[.89,.87,-1],[.78,.07,1],[.18,.86,-1]]){
    let x=u*W,y=v*H
    for(let j=0;j<15;j++){
      const tx=x+(Math.cos(j*3.3+u*15)*39+dir*24),ty=y+dir*(26+17*Math.sin(j*7+v))
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty)
      const light=(1+Math.cos(j*.65-now*1.12+u*26))*.5
      ctx.strokeStyle=ice;ctx.lineWidth=4;ctx.globalAlpha=.075*light;ctx.stroke()
      ctx.strokeStyle='#c6feff';ctx.globalAlpha=.11+.54*light;ctx.lineWidth=.5+light;ctx.stroke()
      if(j%3===0){
        ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-39*dir,ty+17*dir);ctx.lineTo(tx-48*dir,ty+35*dir)
        ctx.globalAlpha=.28;ctx.lineWidth=.9;ctx.stroke()
      }
      x=tx;y=ty
    }
  }
  for(let n=0;n<42;n++){
    const a=n*13.721+now*.082
    ctx.save();ctx.translate(W*((n*.618)%1)+15*Math.sin(a),H*((n*.735)%1)+12*Math.cos(a))
    ctx.rotate(a);ctx.fillStyle=n%3?ice:gold
    ctx.globalAlpha=.12+.28*Math.pow(Math.cos(a*4),4)
    ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(0,-3-n%11);ctx.lineTo(2,6);ctx.closePath();ctx.fill();ctx.restore()
  }
  ctx.restore()
}
