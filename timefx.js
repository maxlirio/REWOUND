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
